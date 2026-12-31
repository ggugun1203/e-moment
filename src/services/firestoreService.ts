import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  isTransientOfflineOrNetworkError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_AI_PROVIDERS,
  DEFAULT_INVITATION_SECTIONS,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  createDefaultInvitationContent,
} from '../data/defaultData';
import { INITIAL_TEMPLATES } from '../data/templateRegistry';
import { BLOG_SEED_POSTS, isBlogPostLive } from '../data/blogSeed';
import { DEFAULT_GIYMIC_PRICELIST, GIYMIC_VENDOR_ID } from '../data/giymicPricelistData';
import {
  AffiliateCodeDoc,
  AffiliateCommissionDoc,
  AffiliatePayoutDoc,
  AffiliateProfileDoc,
  AiProviderDoc,
  AiUsageLogDoc,
  BlogAnalyticsDailyDoc,
  BlogPostDoc,
  CouponDoc,
  GuestDoc,
  InvitationDoc,
  MarketplaceKitDoc,
  MediaAssetDoc,
  MusicTrackCategory,
  MusicTrackDoc,
  OrderSubmissionChannel,
  OrderSubmissionDoc,
  OrderSubmissionGiftAccount,
  OrderSubmissionStatus,
  OrderSubmissionStoryItem,
  PaymentDoc,
  PlatformSettingDoc,
  RsvpDoc,
  SubscriptionPlanDoc,
  SupportTicketDoc,
  SystemLogDoc,
  TemplateConfig,
  UserProfile,
  VendorPricelistDoc,
  WishDoc,
} from '../types';
import {
  AFFILIATE_DEFAULT_RATE,
  AFFILIATE_MIN_PAYOUT_IDR,
  getStoredReferral,
  isValidReferralCodeFormat,
  maskBuyerEmail,
  normalizeReferralCode,
  readRefCodeFromUrl,
  saveStoredReferral,
  shouldRecordReferralClick,
} from '../lib/affiliate';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : `wedding-${Math.random().toString(36).slice(2, 6)}`;
}

async function retryOnOffline<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error) {
      if (
        attempt >= maxRetries ||
        !isTransientOfflineOrNetworkError(error) ||
        (typeof navigator !== 'undefined' && navigator.onLine === false)
      ) {
        throw error;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, attempt * 700));
    }
  }
}

// ==================== USERS & PROFILE ====================

export async function ensureUserProfile(authUser: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<UserProfile> {
  const path = `users/${authUser.uid}`;
  const ref = doc(db, 'users', authUser.uid);

  let snap;
  try {
    snap = await retryOnOffline(() => getDoc(ref));
  } catch (error) {
    if (isTransientOfflineOrNetworkError(error)) {
      throw new Error('client-offline: Koneksi ke server sedang terputus.');
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const isSuperAdmin = authUser.email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
  const storedRef = getStoredReferral();
  const validRef =
    storedRef && storedRef.affiliateUid !== authUser.uid ? storedRef : null;
  const newProfile: UserProfile = {
    uid: authUser.uid,
    email: (authUser.email || 'user@e-moment.web.id').slice(0, 200),
    displayName: (authUser.displayName || authUser.email?.split('@')[0] || 'e-Moment Member').slice(0, 120),
    photoURL: (authUser.photoURL || '').slice(0, 500),
    role: isSuperAdmin ? 'super_admin' : 'customer',
    subscriptionTier: isSuperAdmin ? 'enterprise' : 'free',
    subscriptionStatus: 'active',
    subscriptionExpiresAt: isSuperAdmin ? '2028-12-31' : '',
    favoriteTemplates: ['tpl-classic-ivory'],
    ...(validRef
      ? {
          referredByCode: validRef.code.slice(0, 24),
          referredByUid: validRef.affiliateUid.slice(0, 128),
        }
      : {}),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await retryOnOffline(() => setDoc(ref, newProfile));
    return newProfile;
  } catch (error) {
    if (isTransientOfflineOrNetworkError(error)) {
      throw new Error('client-offline: Koneksi ke server sedang terputus.');
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'photoURL' | 'favoriteTemplates'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = updates.displayName.slice(0, 120);
    if (updates.photoURL !== undefined) payload.photoURL = updates.photoURL.slice(0, 500);
    if (updates.favoriteTemplates !== undefined) payload.favoriteTemplates = updates.favoriteTemplates.slice(0, 50);
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminListUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminUpdateUser(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'role' | 'subscriptionTier' | 'subscriptionStatus' | 'subscriptionExpiresAt' | 'isActive'
    >
  >
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ==================== TEMPLATES REGISTRY ====================

export async function fetchPublishedTemplates(): Promise<TemplateConfig[]> {
  try {
    const q = query(collection(db, 'templates'), where('isPublished', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_TEMPLATES;
    }
    const dbTemplates = snap.docs.map((d) => d.data() as TemplateConfig);
    const ids = new Set(dbTemplates.map((t) => t.id));
    return [...INITIAL_TEMPLATES.filter((t) => !ids.has(t.id)), ...dbTemplates];
  } catch {
    return INITIAL_TEMPLATES;
  }
}

export async function adminFetchAllTemplates(): Promise<TemplateConfig[]> {
  try {
    const q = query(collection(db, 'templates'), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return INITIAL_TEMPLATES;
    const dbTemplates = snap.docs.map((d) => d.data() as TemplateConfig);
    const ids = new Set(dbTemplates.map((t) => t.id));
    return [...INITIAL_TEMPLATES.filter((t) => !ids.has(t.id)), ...dbTemplates];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'templates');
  }
}

export async function adminSeedTemplatesIfEmpty(): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'templates'), limit(5)));
    if (!snap.empty) return 0;
    let count = 0;
    for (const tpl of INITIAL_TEMPLATES) {
      await setDoc(doc(db, 'templates', tpl.id), {
        ...tpl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'templates');
  }
}

export async function adminSaveTemplate(template: TemplateConfig, isNew: boolean): Promise<void> {
  const path = `templates/${template.id}`;
  try {
    const ref = doc(db, 'templates', template.id);
    if (isNew) {
      await setDoc(ref, {
        ...template,
        name: template.name.slice(0, 100),
        description: template.description.slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          ...template,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          name: template.name.slice(0, 100),
          category: template.category,
          description: template.description.slice(0, 400),
          thumbnail: (template.thumbnail || '').slice(0, 500),
          previewImage: (template.previewImage || '').slice(0, 500),
          isPremium: template.isPremium,
          isPublished: template.isPublished,
          theme: template.theme,
          typography: template.typography,
          background: template.background,
          decorations: template.decorations,
          layout: template.layout,
          animation: template.animation,
          responsive: template.responsive,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteTemplate(templateId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `templates/${templateId}`);
  }
}

// ==================== INVITATIONS ====================

export async function fetchUserInvitations(ownerId: string): Promise<InvitationDoc[]> {
  try {
    const q = query(collection(db, 'invitations'), where('ownerId', '==', ownerId), limit(50));
    const snap = await retryOnOffline(() => getDocs(q));
    return snap.docs.map((d) => d.data() as InvitationDoc);
  } catch (error) {
    if (isTransientOfflineOrNetworkError(error)) {
      throw new Error('client-offline: Koneksi ke server sedang terputus.');
    }
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}

export async function adminFetchAllInvitations(): Promise<InvitationDoc[]> {
  try {
    const q = query(collection(db, 'invitations'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InvitationDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}

export async function fetchPublicInvitationBySlug(slug: string): Promise<InvitationDoc | null> {
  try {
    const clean = sanitizeSlug(slug);
    const q = query(
      collection(db, 'invitations'),
      where('slug', '==', clean),
      where('isPublished', '==', true),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as InvitationDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}

export async function incrementPublicInvitationView(invitation: InvitationDoc): Promise<void> {
  try {
    await updateDoc(doc(db, 'invitations', invitation.id), {
      viewCount: (invitation.viewCount || 0) + 1,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking view counter update
  }
}

export async function createInvitationProject(params: {
  ownerId: string;
  groomName: string;
  brideName: string;
  slug?: string;
  templateId: string;
  isPublished?: boolean;
}): Promise<InvitationDoc> {
  const id = makeId('inv');
  const slug = sanitizeSlug(params.slug || `${params.groomName}-${params.brideName}`);
  const newInv: InvitationDoc = {
    id,
    ownerId: params.ownerId,
    slug,
    title: `${params.groomName} & ${params.brideName}`.slice(0, 140),
    templateId: params.templateId,
    isPublished: params.isPublished ?? true,
    content: createDefaultInvitationContent(params.groomName, params.brideName),
    styleOverrides: {},
    sections: DEFAULT_INVITATION_SECTIONS,
    music: {
      enabled: true,
      trackTitle: 'Clair de Lune (Piano Romance)',
      artist: 'e-Moment Ensemble',
      autoplayOnOpen: true,
    },
    seo: {
      metaTitle: `The Wedding of ${params.groomName} & ${params.brideName}`,
      metaDescription: `You are cordially invited to celebrate the wedding of ${params.groomName} & ${params.brideName}.`,
    },
    viewCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'invitations', id), newInv);
    return newInv;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invitations/${id}`);
  }
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function updateInvitationProject(
  invitationId: string,
  updates: Partial<
    Pick<
      InvitationDoc,
      'slug' | 'title' | 'templateId' | 'isPublished' | 'content' | 'styleOverrides' | 'sections' | 'music' | 'seo'
    >
  >
): Promise<void> {
  try {
    const cleaned = stripUndefinedDeep(updates) as Record<string, unknown>;
    const payload: Record<string, unknown> = {
      ...cleaned,
      updatedAt: serverTimestamp(),
    };
    if (updates.slug) payload.slug = sanitizeSlug(updates.slug);
    if (updates.title) payload.title = updates.title.slice(0, 140);
    await updateDoc(doc(db, 'invitations', invitationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invitations/${invitationId}`);
  }
}

export async function deleteInvitationProject(invitationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'invitations', invitationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}`);
  }
}

// ==================== GUESTS, RSVPS & WISHES ====================

export async function fetchInvitationGuests(invitationId: string, ownerId: string): Promise<GuestDoc[]> {
  const path = `invitations/${invitationId}/guests`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GuestDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInvitationGuest(
  invitationId: string,
  ownerId: string,
  guest: Omit<GuestDoc, 'id' | 'invitationId' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<GuestDoc> {
  const id = makeId('gst');
  const path = `invitations/${invitationId}/guests/${id}`;
  const docData: GuestDoc = {
    id,
    invitationId,
    ownerId,
    name: guest.name.trim().slice(0, 120),
    phone: (guest.phone || '').trim().slice(0, 40),
    category: (guest.category || 'Family & Friends').trim().slice(0, 60),
    invitationStatus: guest.invitationStatus || 'not_sent',
    rsvpStatus: guest.rsvpStatus || 'pending',
    attendeesCount: Math.max(0, Math.min(20, Number(guest.attendeesCount) || 1)),
    notes: (guest.notes || '').slice(0, 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, `invitations/${invitationId}/guests`, id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInvitationGuest(
  invitationId: string,
  guestId: string,
  updates: Partial<Pick<GuestDoc, 'name' | 'phone' | 'category' | 'invitationStatus' | 'rsvpStatus' | 'attendeesCount' | 'notes'>>
): Promise<void> {
  const path = `invitations/${invitationId}/guests/${guestId}`;
  try {
    await updateDoc(doc(db, `invitations/${invitationId}/guests`, guestId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvitationGuest(invitationId: string, guestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, `invitations/${invitationId}/guests`, guestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/guests/${guestId}`);
  }
}

export async function fetchInvitationRsvps(invitationId: string, ownerId: string): Promise<RsvpDoc[]> {
  const path = `invitations/${invitationId}/rsvps`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RsvpDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPublicRsvp(params: {
  invitationId: string;
  ownerId: string;
  guestName: string;
  phone?: string;
  status: 'attending' | 'not_attending' | 'pending';
  attendeesCount: number;
  session?: string;
  message?: string;
}): Promise<RsvpDoc> {
  const id = makeId('rsvp');
  const path = `invitations/${params.invitationId}/rsvps/${id}`;
  const docData: RsvpDoc = {
    id,
    invitationId: params.invitationId,
    ownerId: params.ownerId,
    guestName: params.guestName.trim().slice(0, 120),
    phone: (params.phone || '').trim().slice(0, 40),
    status: params.status,
    attendeesCount: Math.max(0, Math.min(20, Number(params.attendeesCount) || 1)),
    session: (params.session || 'Akad & Reception').slice(0, 80),
    message: (params.message || '').slice(0, 500),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, `invitations/${params.invitationId}/rsvps`, id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteInvitationRsvp(invitationId: string, rsvpId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, `invitations/${invitationId}/rsvps`, rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/rsvps/${rsvpId}`);
  }
}

export async function fetchPublicWishes(invitationId: string): Promise<WishDoc[]> {
  const path = `invitations/${invitationId}/wishes`;
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WishDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPublicWish(params: {
  invitationId: string;
  ownerId: string;
  authorName: string;
  relation?: string;
  message: string;
  attendanceBadge?: 'attending' | 'not_attending' | 'pending';
}): Promise<WishDoc> {
  const id = makeId('wish');
  const path = `invitations/${params.invitationId}/wishes/${id}`;
  const docData: WishDoc = {
    id,
    invitationId: params.invitationId,
    ownerId: params.ownerId,
    isPublic: true,
    authorName: params.authorName.trim().slice(0, 100),
    relation: (params.relation || 'Dear Guest').trim().slice(0, 80),
    message: params.message.trim().slice(0, 600),
    attendanceBadge: params.attendanceBadge || 'attending',
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, `invitations/${params.invitationId}/wishes`, id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteInvitationWish(invitationId: string, wishId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, `invitations/${invitationId}/wishes`, wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}/wishes/${wishId}`);
  }
}

// ==================== SUBSCRIPTIONS, PAYMENTS & COUPONS ====================

const TIER_ORDER: Array<'free' | 'premium' | 'enterprise'> = ['free', 'premium', 'enterprise'];

export function sanitizeSubscriptionPlanForSave(plan: SubscriptionPlanDoc): SubscriptionPlanDoc {
  const defaultPlan =
    DEFAULT_SUBSCRIPTION_PLANS.find((d) => d.tier === plan.tier) || DEFAULT_SUBSCRIPTION_PLANS[0];
  const cleanFeatures = (Array.isArray(plan.features) ? plan.features : defaultPlan.features || [])
    .map((f) => String(f || '').trim())
    .filter(Boolean)
    .slice(0, 20);

  return {
    id: (plan.id || defaultPlan.id).trim() || defaultPlan.id,
    tier: plan.tier,
    name: (plan.name || '').trim().slice(0, 80) || defaultPlan.name,
    tagline: (plan.tagline || '').trim().slice(0, 160),
    priceIdr: Math.max(0, Math.round(Number(plan.priceIdr) || 0)),
    priceUsd: Math.max(0, Math.round(Number(plan.priceUsd) || 0)),
    durationDays: Math.max(1, Math.round(Number(plan.durationDays) || defaultPlan.durationDays)),
    maxInvitations: Math.max(1, Math.round(Number(plan.maxInvitations) || 1)),
    maxGuestsPerInvitation: Math.max(1, Math.round(Number(plan.maxGuestsPerInvitation) || 50)),
    allowPremiumTemplates: Boolean(plan.allowPremiumTemplates),
    allowAiStudio: plan.allowAiStudio !== false,
    allowResellerMode: Boolean(plan.allowResellerMode),
    features: cleanFeatures,
  };
}

export function mergeSubscriptionPlansWithDefaults(
  remotePlans: SubscriptionPlanDoc[]
): SubscriptionPlanDoc[] {
  const byTier = new Map<string, SubscriptionPlanDoc>();
  for (const item of remotePlans) {
    if (!item || !item.tier) continue;
    const prev = byTier.get(item.tier);
    // Prefer canonical id (`plan-${tier}`) if multiple docs exist for the same tier
    if (!prev || item.id === `plan-${item.tier}`) {
      byTier.set(item.tier, item);
    }
  }

  return TIER_ORDER.map((tier) => {
    const def = DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.tier === tier)!;
    const remote = byTier.get(tier);
    if (!remote) return def;
    return {
      ...def,
      ...remote,
      features:
        Array.isArray(remote.features) && remote.features.length > 0
          ? remote.features
          : def.features,
    };
  });
}

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlanDoc[]> {
  try {
    const q = query(
      collection(db, 'subscriptionPlans'),
      where('tier', 'in', ['free', 'premium', 'enterprise']),
      limit(10)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SUBSCRIPTION_PLANS;
    const plans = snap.docs.map((d) => d.data() as SubscriptionPlanDoc);
    return mergeSubscriptionPlansWithDefaults(plans);
  } catch {
    return DEFAULT_SUBSCRIPTION_PLANS;
  }
}

export async function adminSaveSubscriptionPlan(plan: SubscriptionPlanDoc): Promise<void> {
  const safePlan = sanitizeSubscriptionPlanForSave(plan);
  try {
    await setDoc(doc(db, 'subscriptionPlans', safePlan.id), {
      ...safePlan,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subscriptionPlans/${safePlan.id}`);
  }
}

export async function adminRestoreDefaultSubscriptionPlans(opts?: {
  onlyMissing?: boolean;
}): Promise<number> {
  try {
    let existingTiers = new Set<string>();
    if (opts?.onlyMissing) {
      const q = query(
        collection(db, 'subscriptionPlans'),
        where('tier', 'in', ['free', 'premium', 'enterprise']),
        limit(10)
      );
      const snap = await getDocs(q);
      existingTiers = new Set(snap.docs.map((d) => (d.data() as SubscriptionPlanDoc).tier));
    }

    let restoredCount = 0;
    for (const def of DEFAULT_SUBSCRIPTION_PLANS) {
      if (opts?.onlyMissing && existingTiers.has(def.tier)) continue;
      const safe = sanitizeSubscriptionPlanForSave(def);
      await setDoc(doc(db, 'subscriptionPlans', safe.id), {
        ...safe,
        updatedAt: serverTimestamp(),
      });
      restoredCount += 1;
    }
    return restoredCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'subscriptionPlans');
  }
}

export async function fetchUserPayments(userId: string): Promise<PaymentDoc[]> {
  try {
    const q = query(collection(db, 'payments'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PaymentDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function adminFetchAllPayments(): Promise<PaymentDoc[]> {
  try {
    const q = query(collection(db, 'payments'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PaymentDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function createPendingPayment(params: {
  userId: string;
  userEmail: string;
  planId: string;
  targetTier: 'free' | 'premium' | 'enterprise';
  method: 'bank_transfer' | 'qris' | 'gateway';
  amountIdr: number;
  couponCode?: string;
  referralCode?: string;
  referredByUid?: string;
  referenceNote?: string;
}): Promise<PaymentDoc> {
  const id = makeId('pay');
  const safeRefUid =
    params.referredByUid && params.referredByUid !== params.userId
      ? params.referredByUid.slice(0, 128)
      : '';
  const safeRefCode = safeRefUid && params.referralCode
    ? normalizeReferralCode(params.referralCode)
    : '';
  const docData: PaymentDoc = {
    id,
    userId: params.userId,
    userEmail: params.userEmail.slice(0, 200),
    planId: params.planId,
    targetTier: params.targetTier,
    method: params.method,
    amountIdr: Math.max(0, Number(params.amountIdr) || 0),
    couponCode: (params.couponCode || '').slice(0, 40),
    ...(safeRefCode && safeRefUid
      ? { referralCode: safeRefCode, referredByUid: safeRefUid }
      : {}),
    referenceNote: (params.referenceNote || '').slice(0, 200),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'payments', id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${id}`);
  }
}

export async function adminUpdatePaymentStatus(
  paymentId: string,
  status: 'pending' | 'verified' | 'rejected' | 'refunded',
  referenceNote?: string
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (referenceNote !== undefined) payload.referenceNote = referenceNote.slice(0, 200);
    await updateDoc(doc(db, 'payments', paymentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${paymentId}`);
  }
}

export async function fetchActiveCoupons(): Promise<CouponDoc[]> {
  try {
    const q = query(collection(db, 'coupons'), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CouponDoc);
  } catch {
    return [];
  }
}

export async function adminFetchAllCoupons(): Promise<CouponDoc[]> {
  try {
    const q = query(collection(db, 'coupons'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CouponDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

export async function adminSaveCoupon(coupon: Omit<CouponDoc, 'createdAt'>, isNew: boolean): Promise<void> {
  try {
    const ref = doc(db, 'coupons', coupon.id);
    if (isNew) {
      await setDoc(ref, { ...coupon, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, {
        code: coupon.code.slice(0, 40),
        discountPercent: coupon.discountPercent,
        isActive: coupon.isActive,
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        expiresAt: coupon.expiresAt || '',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${coupon.id}`);
  }
}

export async function adminDeleteCoupon(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
  }
}

// ==================== AI PROVIDERS & USAGE LOGS ====================

const DEPRECATED_CLOUDFLARE_SLOT_IDS = new Set([
  'provider-cloudflare-slot-2',
  'provider-cloudflare-slot-3',
  'provider-cloudflare-slot-4',
  'provider-cloudflare-slot-5',
]);

export async function adminFetchAiProviders(): Promise<AiProviderDoc[]> {
  try {
    const q = query(collection(db, 'aiProviders'), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_AI_PROVIDERS;
    const filtered = snap.docs
      .map((d) => d.data() as AiProviderDoc)
      .filter((p) => !DEPRECATED_CLOUDFLARE_SLOT_IDS.has(p.id));
    return filtered.length > 0 ? filtered : DEFAULT_AI_PROVIDERS;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'aiProviders');
  }
}

export async function adminSaveAiProvider(provider: AiProviderDoc): Promise<void> {
  try {
    await setDoc(doc(db, 'aiProviders', provider.id), {
      ...provider,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `aiProviders/${provider.id}`);
  }
}

export async function adminRestoreDefaultAiProviders(): Promise<void> {
  try {
    await Promise.all([
      ...DEFAULT_AI_PROVIDERS.map((provider) =>
        setDoc(doc(db, 'aiProviders', provider.id), {
          ...provider,
          updatedAt: serverTimestamp(),
        })
      ),
      ...Array.from(DEPRECATED_CLOUDFLARE_SLOT_IDS).map((deprecatedId) =>
        deleteDoc(doc(db, 'aiProviders', deprecatedId)).catch(() => undefined)
      ),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'aiProviders');
  }
}

export async function logAiUsage(log: Omit<AiUsageLogDoc, 'id' | 'createdAt'>): Promise<void> {
  const id = makeId('ailog');
  try {
    await setDoc(doc(db, 'aiUsageLogs', id), {
      ...log,
      id,
      promptSummary: log.promptSummary.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not block studio UX if usage telemetry fails
  }
}

export async function adminFetchAiUsageLogs(): Promise<AiUsageLogDoc[]> {
  try {
    const q = query(collection(db, 'aiUsageLogs'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AiUsageLogDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'aiUsageLogs');
  }
}

// ==================== SUPPORT, MEDIA, SETTINGS & LOGS ====================

export async function fetchUserTickets(userId: string): Promise<SupportTicketDoc[]> {
  try {
    const q = query(collection(db, 'supportTickets'), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SupportTicketDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
  }
}

export async function adminFetchAllTickets(): Promise<SupportTicketDoc[]> {
  try {
    const q = query(collection(db, 'supportTickets'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SupportTicketDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
  }
}

export async function createSupportTicket(params: {
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
}): Promise<SupportTicketDoc> {
  const id = makeId('tkt');
  const docData: SupportTicketDoc = {
    id,
    userId: params.userId,
    userEmail: params.userEmail.slice(0, 200),
    subject: params.subject.trim().slice(0, 140),
    message: params.message.trim().slice(0, 1000),
    status: 'open',
    adminReply: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'supportTickets', id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportTickets/${id}`);
  }
}

export async function adminReplyTicket(
  ticketId: string,
  status: 'open' | 'in_progress' | 'resolved',
  adminReply: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      adminReply: adminReply.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function fetchUserMedia(ownerId: string): Promise<MediaAssetDoc[]> {
  try {
    const q = query(collection(db, 'mediaItems'), where('ownerId', '==', ownerId), limit(100));
    const snap = await retryOnOffline(() => getDocs(q));
    return snap.docs.map((d) => d.data() as MediaAssetDoc);
  } catch (error) {
    if (isTransientOfflineOrNetworkError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, 'mediaItems');
  }
}

export async function adminFetchAllMedia(): Promise<MediaAssetDoc[]> {
  try {
    const q = query(collection(db, 'mediaItems'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MediaAssetDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaItems');
  }
}

export async function addMediaAsset(params: {
  ownerId: string;
  invitationId?: string;
  title: string;
  url: string;
  category: string;
}): Promise<MediaAssetDoc> {
  const id = makeId('med');
  const trimmedUrl = params.url.trim();
  const isDataImage = /^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,/i.test(trimmedUrl);
  const docData: MediaAssetDoc = {
    id,
    ownerId: params.ownerId,
    invitationId: (params.invitationId || '').slice(0, 128),
    title: params.title.trim().slice(0, 120),
    url: isDataImage ? trimmedUrl.slice(0, 280000) : trimmedUrl.slice(0, 600),
    category: params.category.trim().slice(0, 60),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'mediaItems', id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaItems/${id}`);
  }
}

export async function deleteMediaAsset(mediaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaItems', mediaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaItems/${mediaId}`);
  }
}

export async function fetchPublicPlatformSettings(): Promise<PlatformSettingDoc> {
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'public_site'));
    if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
    return snap.data() as PlatformSettingDoc;
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function adminSavePlatformSettings(settings: PlatformSettingDoc): Promise<void> {
  try {
    await setDoc(doc(db, 'platformSettings', 'public_site'), {
      ...settings,
      id: 'public_site',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformSettings/public_site');
  }
}

export async function adminCreateSystemLog(params: {
  actorUid: string;
  actorEmail: string;
  level: 'info' | 'warning' | 'error';
  action: string;
  details: string;
}): Promise<void> {
  const id = makeId('log');
  try {
    await setDoc(doc(db, 'systemLogs', id), {
      id,
      actorUid: params.actorUid,
      actorEmail: params.actorEmail.slice(0, 200),
      level: params.level,
      action: params.action.slice(0, 120),
      details: params.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit write
  }
}

export async function adminFetchSystemLogs(): Promise<SystemLogDoc[]> {
  try {
    const q = query(collection(db, 'systemLogs'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SystemLogDoc);
  } catch {
    try {
      const snap = await getDocs(query(collection(db, 'systemLogs'), limit(100)));
      return snap.docs.map((d) => d.data() as SystemLogDoc);
    } catch {
      return [];
    }
  }
}

export async function adminListAdminRoles(): Promise<
  Array<{ uid: string; email: string; role: 'admin' | 'super_admin'; permissions?: string[] }>
> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map(
      (d) => d.data() as { uid: string; email: string; role: 'admin' | 'super_admin'; permissions?: string[] }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function adminGrantAdminRole(params: {
  uid: string;
  email: string;
  role: 'admin' | 'super_admin';
  permissions: string[];
}): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', params.uid), {
      uid: params.uid,
      email: params.email.slice(0, 200),
      role: params.role,
      permissions: params.permissions.slice(0, 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${params.uid}`);
  }
}

export async function adminRevokeAdminRole(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

// ==================== AFFILIATE PROGRAM (30% REVENUE SHARE) ====================

export async function lookupAffiliateCode(rawCode: string): Promise<AffiliateCodeDoc | null> {
  const code = normalizeReferralCode(rawCode);
  if (!isValidReferralCodeFormat(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'affiliateCodes', code));
    if (!snap.exists()) return null;
    return snap.data() as AffiliateCodeDoc;
  } catch {
    return null;
  }
}

export async function captureReferralFromUrl(): Promise<AffiliateCodeDoc | null> {
  const code = readRefCodeFromUrl();
  if (!code) return null;
  const info = await lookupAffiliateCode(code);
  if (!info || !info.isActive) return null;

  saveStoredReferral({
    code: info.code,
    affiliateUid: info.affiliateUid,
    displayName: info.displayName,
    capturedAt: new Date().toISOString(),
  });

  if (shouldRecordReferralClick(info.code)) {
    try {
      await updateDoc(doc(db, 'affiliateCodes', info.code), {
        clicksCount: (Number(info.clicksCount) || 0) + 1,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking click increment
    }
  }
  return info;
}

export async function fetchMyAffiliateProfile(uid: string): Promise<AffiliateProfileDoc | null> {
  const path = `affiliates/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'affiliates', uid));
    if (!snap.exists()) return null;
    return snap.data() as AffiliateProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchMyAffiliateCode(code: string): Promise<AffiliateCodeDoc | null> {
  const clean = normalizeReferralCode(code);
  if (!isValidReferralCodeFormat(clean)) return null;
  try {
    const snap = await getDoc(doc(db, 'affiliateCodes', clean));
    if (!snap.exists()) return null;
    return snap.data() as AffiliateCodeDoc;
  } catch {
    return null;
  }
}

export async function registerAsAffiliate(params: {
  uid: string;
  email: string;
  displayName: string;
  referralCode: string;
  whatsapp?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
}): Promise<AffiliateProfileDoc> {
  const code = normalizeReferralCode(params.referralCode);
  if (!isValidReferralCodeFormat(code)) {
    throw new Error('Kode referral harus 4–24 karakter (huruf besar, angka, garis bawah, atau tanda hubung).');
  }

  const existingCode = await lookupAffiliateCode(code);
  if (existingCode) {
    throw new Error(`Kode referral "${code}" sudah digunakan mitra lain. Silakan pilih kode lain.`);
  }

  const profileData: AffiliateProfileDoc = {
    uid: params.uid,
    referralCode: code,
    displayName: params.displayName.trim().slice(0, 120) || 'Mitra e-Moment',
    email: params.email.trim().slice(0, 200),
    whatsapp: (params.whatsapp || '').trim().slice(0, 30),
    bankName: (params.bankName || '').trim().slice(0, 60),
    bankAccountNumber: (params.bankAccountNumber || '').trim().slice(0, 50),
    bankAccountHolder: (params.bankAccountHolder || '').trim().slice(0, 120),
    commissionRatePercent: AFFILIATE_DEFAULT_RATE,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const codeData: AffiliateCodeDoc = {
    code,
    affiliateUid: params.uid,
    displayName: profileData.displayName,
    commissionRatePercent: AFFILIATE_DEFAULT_RATE,
    isActive: true,
    clicksCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'affiliates', params.uid), profileData);
    batch.set(doc(db, 'affiliateCodes', code), codeData);
    await batch.commit();
    return profileData;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `affiliates/${params.uid}`);
  }
}

export async function updateMyAffiliateProfile(
  uid: string,
  referralCode: string,
  updates: Partial<Pick<AffiliateProfileDoc, 'displayName' | 'whatsapp' | 'bankName' | 'bankAccountNumber' | 'bankAccountHolder'>>
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const profilePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) {
      profilePayload.displayName = updates.displayName.trim().slice(0, 120) || 'Mitra e-Moment';
    }
    if (updates.whatsapp !== undefined) profilePayload.whatsapp = updates.whatsapp.trim().slice(0, 30);
    if (updates.bankName !== undefined) profilePayload.bankName = updates.bankName.trim().slice(0, 60);
    if (updates.bankAccountNumber !== undefined) {
      profilePayload.bankAccountNumber = updates.bankAccountNumber.trim().slice(0, 50);
    }
    if (updates.bankAccountHolder !== undefined) {
      profilePayload.bankAccountHolder = updates.bankAccountHolder.trim().slice(0, 120);
    }
    batch.update(doc(db, 'affiliates', uid), profilePayload);
    if (updates.displayName !== undefined && isValidReferralCodeFormat(referralCode)) {
      batch.update(doc(db, 'affiliateCodes', referralCode), {
        displayName: updates.displayName.trim().slice(0, 120) || 'Mitra e-Moment',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `affiliates/${uid}`);
  }
}

export async function fetchMyAffiliateCommissions(uid: string): Promise<AffiliateCommissionDoc[]> {
  try {
    const q = query(
      collection(db, 'affiliateCommissions'),
      where('affiliateUid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AffiliateCommissionDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliateCommissions');
  }
}

export async function fetchMyAffiliatePayouts(uid: string): Promise<AffiliatePayoutDoc[]> {
  try {
    const q = query(
      collection(db, 'affiliatePayouts'),
      where('affiliateUid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AffiliatePayoutDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliatePayouts');
  }
}

export async function requestAffiliatePayout(params: {
  affiliate: AffiliateProfileDoc;
  amountIdr: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
}): Promise<AffiliatePayoutDoc> {
  const amount = Math.round(Number(params.amountIdr) || 0);
  if (amount < AFFILIATE_MIN_PAYOUT_IDR) {
    throw new Error(`Minimal penarikan dana adalah Rp ${AFFILIATE_MIN_PAYOUT_IDR.toLocaleString('id-ID')}.`);
  }
  if (!params.bankName.trim() || !params.bankAccountNumber.trim() || !params.bankAccountHolder.trim()) {
    throw new Error('Lengkapi nama bank, nomor rekening, dan nama pemilik rekening terlebih dahulu.');
  }

  const id = makeId('payo');
  const docData: AffiliatePayoutDoc = {
    id,
    affiliateUid: params.affiliate.uid,
    affiliateName: params.affiliate.displayName.slice(0, 120),
    affiliateCode: params.affiliate.referralCode,
    amountIdr: amount,
    bankName: params.bankName.trim().slice(0, 60),
    bankAccountNumber: params.bankAccountNumber.trim().slice(0, 50),
    bankAccountHolder: params.bankAccountHolder.trim().slice(0, 120),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'affiliatePayouts', id), docData);
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `affiliatePayouts/${id}`);
  }
}

// Admin Affiliate Operations

export async function adminFetchAllAffiliates(): Promise<AffiliateProfileDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'affiliates'), limit(200)));
    return snap.docs.map((d) => d.data() as AffiliateProfileDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliates');
  }
}

export async function adminFetchAllAffiliateCodes(): Promise<AffiliateCodeDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'affiliateCodes'), limit(200)));
    return snap.docs.map((d) => d.data() as AffiliateCodeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliateCodes');
  }
}

export async function adminFetchAllAffiliateCommissions(): Promise<AffiliateCommissionDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'affiliateCommissions'), limit(200)));
    return snap.docs.map((d) => d.data() as AffiliateCommissionDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliateCommissions');
  }
}

export async function adminFetchAllAffiliatePayouts(): Promise<AffiliatePayoutDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'affiliatePayouts'), limit(200)));
    return snap.docs.map((d) => d.data() as AffiliatePayoutDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliatePayouts');
  }
}

export async function adminUpdateAffiliate(
  uid: string,
  referralCode: string,
  updates: { status?: 'active' | 'suspended'; commissionRatePercent?: number }
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const affPayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const codePayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status !== undefined) {
      affPayload.status = updates.status;
      codePayload.isActive = updates.status === 'active';
    }
    if (updates.commissionRatePercent !== undefined) {
      const clamped = Math.max(1, Math.min(70, Math.round(updates.commissionRatePercent)));
      affPayload.commissionRatePercent = clamped;
      codePayload.commissionRatePercent = clamped;
    }
    batch.update(doc(db, 'affiliates', uid), affPayload);
    if (isValidReferralCodeFormat(referralCode)) {
      batch.update(doc(db, 'affiliateCodes', referralCode), codePayload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `affiliates/${uid}`);
  }
}

export async function adminRecordCommissionForVerifiedPayment(
  payment: PaymentDoc
): Promise<AffiliateCommissionDoc | null> {
  if (!payment.referralCode || !payment.referredByUid) return null;
  if (payment.referredByUid === payment.userId) return null;
  if ((Number(payment.amountIdr) || 0) <= 0) return null;

  const commId = `comm_${payment.id}`;
  const ref = doc(db, 'affiliateCommissions', commId);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    return existing.data() as AffiliateCommissionDoc;
  }

  let rate = AFFILIATE_DEFAULT_RATE;
  const affSnap = await getDoc(doc(db, 'affiliates', payment.referredByUid));
  if (affSnap.exists()) {
    const affData = affSnap.data() as AffiliateProfileDoc;
    if (affData.status !== 'active') return null;
    if (typeof affData.commissionRatePercent === 'number' && affData.commissionRatePercent >= 1) {
      rate = Math.min(70, affData.commissionRatePercent);
    }
  }

  const gross = Math.round(Number(payment.amountIdr) || 0);
  const commAmount = Math.round((gross * rate) / 100);
  const commDoc: AffiliateCommissionDoc = {
    id: commId,
    affiliateUid: payment.referredByUid,
    affiliateCode: normalizeReferralCode(payment.referralCode),
    paymentId: payment.id,
    buyerUid: payment.userId,
    buyerLabel: maskBuyerEmail(payment.userEmail || ''),
    planTier: payment.targetTier,
    grossAmountIdr: gross,
    commissionRatePercent: rate,
    commissionAmountIdr: commAmount,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, commDoc);
    return commDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `affiliateCommissions/${commId}`);
  }
}

export async function adminCancelCommissionForPayment(paymentId: string): Promise<void> {
  const commId = `comm_${paymentId}`;
  try {
    const ref = doc(db, 'affiliateCommissions', commId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking if commission does not exist
  }
}

export async function adminUpdateCommissionStatus(
  commissionId: string,
  status: 'approved' | 'paid' | 'cancelled',
  payoutId?: string
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (payoutId !== undefined) payload.payoutId = payoutId.slice(0, 128);
    await updateDoc(doc(db, 'affiliateCommissions', commissionId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `affiliateCommissions/${commissionId}`);
  }
}

export async function adminUpdatePayoutStatus(
  payoutId: string,
  status: 'pending' | 'processing' | 'paid' | 'rejected',
  adminNote?: string,
  proofReference?: string
): Promise<void> {
  try {
    const payload: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (adminNote !== undefined) payload.adminNote = adminNote.trim().slice(0, 300);
    if (proofReference !== undefined) payload.proofReference = proofReference.trim().slice(0, 200);
    await updateDoc(doc(db, 'affiliatePayouts', payoutId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `affiliatePayouts/${payoutId}`);
  }
}

// ==================== BLOG & DAILY SCHEDULER ====================

function mapBlogPostSnapshot(id: string, data: Record<string, unknown>): BlogPostDoc {
  const pubRaw = data.publishAt;
  let publishAtIso = new Date().toISOString();
  if (pubRaw instanceof Timestamp) {
    publishAtIso = pubRaw.toDate().toISOString();
  } else if (typeof pubRaw === 'string') {
    publishAtIso = pubRaw;
  }
  const toIso = (val: unknown): string | undefined => {
    if (val instanceof Timestamp) return val.toDate().toISOString();
    if (typeof val === 'string') return val;
    return undefined;
  };
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    metaTitle: String(data.metaTitle || data.title || ''),
    metaDescription: String(data.metaDescription || data.excerpt || ''),
    focusKeyword: String(data.focusKeyword || ''),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String).slice(0, 10) : [],
    category: (String(data.category || 'Undangan Digital')) as BlogPostDoc['category'],
    excerpt: String(data.excerpt || ''),
    contentMarkdown: String(data.contentMarkdown || ''),
    coverImage: String(data.coverImage || '/assets/blog/blog_digital_invite.jpg'),
    coverAlt: String(data.coverAlt || data.title || ''),
    authorName: String(data.authorName || 'Tim Editorial e-Moment'),
    readingMinutes: Math.max(1, Math.min(60, Number(data.readingMinutes) || 5)),
    status: (String(data.status || 'published')) as BlogPostDoc['status'],
    publishAt: publishAtIso,
    faqs: Array.isArray(data.faqs)
      ? data.faqs
          .map((item) => {
            const f = item as { question?: string; answer?: string };
            return f?.question && f?.answer
              ? { question: String(f.question), answer: String(f.answer) }
              : null;
          })
          .filter((item): item is { question: string; answer: string } => Boolean(item))
      : [],
    source: 'firestore',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function fetchLiveBlogPosts(): Promise<BlogPostDoc[]> {
  const nowMs = Date.now();
  const bySlug = new Map<string, BlogPostDoc>();
  for (const seed of BLOG_SEED_POSTS) {
    if (isBlogPostLive(seed, nowMs)) bySlug.set(seed.slug, { ...seed, source: 'seed' });
  }
  try {
    const q = query(
      collection(db, 'blogPosts'),
      where('status', 'in', ['published', 'scheduled']),
      where('publishAt', '<=', Timestamp.now()),
      orderBy('publishAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const post = mapBlogPostSnapshot(d.id, d.data() as Record<string, unknown>);
      if (isBlogPostLive(post, nowMs)) {
        bySlug.set(post.slug, post);
      }
    }
  } catch {
    // Gracefully show built-in editorial calendar while rules/index propagate
  }
  return Array.from(bySlug.values()).sort(
    (a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt)
  );
}

export async function adminFetchAllBlogPosts(): Promise<BlogPostDoc[]> {
  const byId = new Map<string, BlogPostDoc>();
  for (const seed of BLOG_SEED_POSTS) {
    byId.set(seed.id, { ...seed, source: 'seed' });
  }
  try {
    const q = query(collection(db, 'blogPosts'), orderBy('publishAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      byId.set(d.id, mapBlogPostSnapshot(d.id, d.data() as Record<string, unknown>));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogPosts');
  }
  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.publishAt) - Date.parse(a.publishAt)
  );
}

export async function adminSaveBlogPost(
  post: Omit<BlogPostDoc, 'createdAt' | 'updatedAt' | 'source'>
): Promise<void> {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `blog-${Date.now()}`;
  const safeSlug = post.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  const parsedDate = new Date(post.publishAt);
  const publishTimestamp = Number.isNaN(parsedDate.getTime())
    ? Timestamp.now()
    : Timestamp.fromDate(parsedDate);

  const payload = {
    id: safeId,
    slug: safeSlug || safeId.toLowerCase(),
    title: post.title.trim().slice(0, 160),
    metaTitle: (post.metaTitle || post.title).trim().slice(0, 100),
    metaDescription: (post.metaDescription || post.excerpt).trim().slice(0, 200),
    focusKeyword: post.focusKeyword.trim().slice(0, 100),
    keywords: (post.keywords || []).map((k) => k.trim()).filter(Boolean).slice(0, 10),
    category: post.category,
    excerpt: post.excerpt.trim().slice(0, 400),
    contentMarkdown: post.contentMarkdown.trim().slice(0, 25000),
    coverImage: (post.coverImage || '/assets/blog/blog_digital_invite.jpg').trim().slice(0, 500),
    coverAlt: (post.coverAlt || post.title).trim().slice(0, 200),
    authorName: (post.authorName || 'Tim Editorial e-Moment').trim().slice(0, 100),
    readingMinutes: Math.max(1, Math.min(60, Math.round(Number(post.readingMinutes) || 5))),
    status: post.status,
    publishAt: publishTimestamp,
    faqs: (post.faqs || [])
      .filter((f) => f.question.trim() && f.answer.trim())
      .slice(0, 10)
      .map((f) => ({ question: f.question.trim().slice(0, 200), answer: f.answer.trim().slice(0, 600) })),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'blogPosts', safeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { id: _omitId, ...updateFields } = payload;
      void _omitId;
      await updateDoc(ref, updateFields);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `blogPosts/${safeId}`);
  }
}

export async function adminDeleteBlogPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blogPosts/${postId}`);
  }
}

export async function adminSeedBlogSchedule(overwriteExisting = false): Promise<number> {
  let count = 0;
  try {
    // Chunk into batches <= 7 docs per skill guideline
    for (let i = 0; i < BLOG_SEED_POSTS.length; i += 7) {
      const chunk = BLOG_SEED_POSTS.slice(i, i + 7);
      const batch = writeBatch(db);
      let chunkCount = 0;
      for (const seed of chunk) {
        const ref = doc(db, 'blogPosts', seed.id);
        const existingSnap = await getDoc(ref);
        if (!existingSnap.exists() || overwriteExisting) {
          const payload = {
            id: seed.id,
            slug: seed.slug,
            title: seed.title,
            metaTitle: seed.metaTitle,
            metaDescription: seed.metaDescription,
            focusKeyword: seed.focusKeyword,
            keywords: seed.keywords,
            category: seed.category,
            excerpt: seed.excerpt,
            contentMarkdown: seed.contentMarkdown,
            coverImage: seed.coverImage,
            coverAlt: seed.coverAlt,
            authorName: seed.authorName,
            readingMinutes: seed.readingMinutes,
            status: seed.status,
            publishAt: Timestamp.fromDate(new Date(seed.publishAt)),
            faqs: seed.faqs || [],
            updatedAt: serverTimestamp(),
          };
          if (existingSnap.exists()) {
            batch.set(ref, payload, { merge: true });
          } else {
            batch.set(ref, { ...payload, createdAt: serverTimestamp() });
          }
          chunkCount++;
          count++;
        }
      }
      if (chunkCount > 0) {
        await batch.commit();
      }
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'blogPosts');
    return count;
  }
}

// ==================== BLOG VISITOR ANALYTICS (SEARCH CONSOLE-STYLE) ====================

export type BlogTrafficSource = 'organicSearch' | 'social' | 'direct' | 'referral';
export type BlogDeviceType = 'deviceMobile' | 'deviceDesktop';

export function getWibDateKey(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function classifyBlogReferrer(rawReferrer: string): BlogTrafficSource {
  const ref = (rawReferrer || '').trim().toLowerCase();
  if (!ref) return 'direct';
  try {
    const refUrl = new URL(ref);
    const host = refUrl.hostname.toLowerCase();
    const currentHost = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    if (currentHost && host === currentHost) return 'direct';
    if (
      host.includes('google.') ||
      host.includes('bing.') ||
      host.includes('yahoo.') ||
      host.includes('duckduckgo.') ||
      host.includes('yandex.') ||
      host.includes('ecosia.') ||
      host.includes('search.brave.')
    ) {
      return 'organicSearch';
    }
    if (
      host.includes('instagram.') ||
      host.includes('facebook.') ||
      host.includes('fb.com') ||
      host.includes('l.facebook.') ||
      host.includes('t.co') ||
      host.includes('x.com') ||
      host.includes('twitter.') ||
      host.includes('tiktok.') ||
      host.includes('threads.net') ||
      host.includes('pinterest.') ||
      host.includes('linkedin.') ||
      host.includes('youtube.') ||
      host.includes('youtu.be') ||
      host.includes('whatsapp.') ||
      host.includes('wa.me') ||
      host.includes('t.me') ||
      host.includes('telegram.')
    ) {
      return 'social';
    }
    return 'referral';
  } catch {
    return 'direct';
  }
}

export function detectBlogDevice(): BlogDeviceType {
  if (typeof navigator === 'undefined') return 'deviceDesktop';
  const ua = navigator.userAgent || '';
  const isMobileUa = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile/i.test(ua);
  const isNarrow = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  return isMobileUa || isNarrow ? 'deviceMobile' : 'deviceDesktop';
}

function sanitizeStatSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
}

export async function recordBlogArticleView(params: {
  slug: string;
  title: string;
  category: string;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  const safeSlug = sanitizeStatSlug(params.slug);
  if (safeSlug.length < 2) return;
  const dateKey = getWibDateKey();
  const dedupeKey = `emoment_bview_${dateKey}_${safeSlug}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey) === '1') return;
  } catch {
    // sessionStorage unavailable
  }

  const statId = `${dateKey}_${safeSlug}`;
  const ref = doc(db, 'blogAnalyticsDaily', statId);
  const source = classifyBlogReferrer(document.referrer || '');
  const device = detectBlogDevice();

  try {
    await updateDoc(ref, {
      views: increment(1),
      [source]: increment(1),
      [device]: increment(1),
      updatedAt: serverTimestamp(),
    });
    try {
      window.sessionStorage.setItem(dedupeKey, '1');
    } catch {
      // ignore storage quota errors
    }
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'not-found') {
      try {
        await setDoc(ref, {
          id: statId,
          dateKey,
          slug: safeSlug,
          title: (params.title || safeSlug).slice(0, 160),
          category: (params.category || 'Umum').slice(0, 50),
          views: 1,
          engagedViews: 0,
          organicSearch: source === 'organicSearch' ? 1 : 0,
          social: source === 'social' ? 1 : 0,
          direct: source === 'direct' ? 1 : 0,
          referral: source === 'referral' ? 1 : 0,
          deviceMobile: device === 'deviceMobile' ? 1 : 0,
          deviceDesktop: device === 'deviceDesktop' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
        try {
          window.sessionStorage.setItem(dedupeKey, '1');
        } catch {
          // ignore
        }
      } catch (createErr) {
        console.warn('Blog analytics initial write skipped:', createErr);
      }
    } else {
      console.warn('Blog analytics view update skipped:', err);
    }
  }
}

export async function recordBlogArticleEngaged(slug: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const safeSlug = sanitizeStatSlug(slug);
  if (!safeSlug) return;
  const dateKey = getWibDateKey();
  const dedupeKey = `emoment_beng_${dateKey}_${safeSlug}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey) === '1') return;
  } catch {
    // ignore
  }
  const statId = `${dateKey}_${safeSlug}`;
  const ref = doc(db, 'blogAnalyticsDaily', statId);
  try {
    await updateDoc(ref, {
      engagedViews: increment(1),
      updatedAt: serverTimestamp(),
    });
    try {
      window.sessionStorage.setItem(dedupeKey, '1');
    } catch {
      // ignore
    }
  } catch (err) {
    console.warn('Blog analytics engaged update skipped:', err);
  }
}

export async function adminFetchBlogAnalytics(days: 7 | 28 | 90): Promise<BlogAnalyticsDailyDoc[]> {
  try {
    const start = new Date();
    start.setDate(start.getDate() - (days - 1));
    const startDateKey = getWibDateKey(start);
    const q = query(
      collection(db, 'blogAnalyticsDaily'),
      where('dateKey', '>=', startDateKey),
      orderBy('dateKey', 'desc'),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        dateKey: String(data.dateKey || ''),
        slug: String(data.slug || ''),
        title: String(data.title || data.slug || ''),
        category: String(data.category || ''),
        views: Number(data.views || 0),
        engagedViews: Number(data.engagedViews || 0),
        organicSearch: Number(data.organicSearch || 0),
        social: Number(data.social || 0),
        direct: Number(data.direct || 0),
        referral: Number(data.referral || 0),
        deviceMobile: Number(data.deviceMobile || 0),
        deviceDesktop: Number(data.deviceDesktop || 0),
        updatedAt:
          data.updatedAt && typeof (data.updatedAt as { toDate?: () => Date }).toDate === 'function'
            ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
            : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogAnalyticsDaily');
    return [];
  }
}

// ==================== MUSIC LIBRARY (CLOUDFLARE R2 METADATA) ====================

function sortByCreatedDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return items.sort((a, b) => {
    const ta =
      a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === 'function'
        ? (a.createdAt as { toMillis: () => number }).toMillis()
        : 0;
    const tb =
      b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === 'function'
        ? (b.createdAt as { toMillis: () => number }).toMillis()
        : 0;
    return tb - ta;
  });
}

export async function fetchMusicLibraryTracks(ownerUid?: string): Promise<MusicTrackDoc[]> {
  const byId = new Map<string, MusicTrackDoc>();
  try {
    const publicQuery = query(
      collection(db, 'musicTracks'),
      where('isPublicLibrary', '==', true),
      limit(100)
    );
    const pubSnap = await getDocs(publicQuery);
    pubSnap.docs.forEach((d) => {
      byId.set(d.id, d.data() as MusicTrackDoc);
    });
  } catch (err) {
    console.warn('Public musicTracks read warning:', err);
  }

  if (ownerUid) {
    try {
      const mineQuery = query(
        collection(db, 'musicTracks'),
        where('uploadedBy', '==', ownerUid),
        limit(100)
      );
      const mineSnap = await getDocs(mineQuery);
      mineSnap.docs.forEach((d) => {
        byId.set(d.id, d.data() as MusicTrackDoc);
      });
    } catch (err) {
      console.warn('User musicTracks read warning:', err);
    }
  }

  return sortByCreatedDesc(Array.from(byId.values()));
}

export async function adminFetchAllMusicTracks(): Promise<MusicTrackDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'musicTracks'), limit(200)));
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as MusicTrackDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'musicTracks');
  }
}

export async function saveMusicTrackDoc(params: {
  title: string;
  artist: string;
  category: MusicTrackCategory;
  mood?: string;
  audioUrl: string;
  r2Key: string;
  fileSizeBytes: number;
  mimeType: string;
  isPublicLibrary: boolean;
  uploadedBy: string;
  uploadedByEmail?: string;
}): Promise<MusicTrackDoc> {
  const id = `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    id,
    title: params.title.trim().slice(0, 120),
    artist: params.artist.trim().slice(0, 120) || 'e-Moment Library',
    category: params.category,
    mood: (params.mood || '').trim().slice(0, 80),
    audioUrl: params.audioUrl.trim().slice(0, 500),
    r2Key: params.r2Key.trim().slice(0, 300),
    fileSizeBytes: params.fileSizeBytes,
    mimeType: params.mimeType.trim().slice(0, 80),
    isPublicLibrary: params.isPublicLibrary,
    uploadedBy: params.uploadedBy,
    uploadedByEmail: (params.uploadedByEmail || '').trim().slice(0, 200),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'musicTracks', id), payload);
    return {
      ...payload,
      createdAt: undefined,
      updatedAt: undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `musicTracks/${id}`);
  }
}

export async function updateMusicTrackDoc(
  trackId: string,
  patch: Partial<Pick<MusicTrackDoc, 'title' | 'artist' | 'category' | 'mood' | 'isPublicLibrary'>>
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.title !== undefined) payload.title = patch.title.trim().slice(0, 120);
  if (patch.artist !== undefined) payload.artist = patch.artist.trim().slice(0, 120);
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.mood !== undefined) payload.mood = patch.mood.trim().slice(0, 80);
  if (patch.isPublicLibrary !== undefined) payload.isPublicLibrary = patch.isPublicLibrary;

  try {
    await updateDoc(doc(db, 'musicTracks', trackId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `musicTracks/${trackId}`);
  }
}

export async function deleteMusicTrackDoc(trackId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'musicTracks', trackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `musicTracks/${trackId}`);
  }
}

export function subscribeInvitationActivity(params: {
  invitationId: string;
  ownerId: string;
  onNewRsvp: (rsvp: RsvpDoc) => void;
  onNewWish: (wish: WishDoc) => void;
}): () => void {
  const rsvpSeen = new Set<string>();
  let rsvpReady = false;
  const rsvpQuery = query(
    collection(db, `invitations/${params.invitationId}/rsvps`),
    where('ownerId', '==', params.ownerId),
    limit(200)
  );

  const unsubRsvp = onSnapshot(
    rsvpQuery,
    (snap) => {
      if (!rsvpReady) {
        snap.docs.forEach((d) => rsvpSeen.add(d.id));
        rsvpReady = true;
        return;
      }
      snap.docChanges().forEach((change) => {
        if (change.type === 'added' && !rsvpSeen.has(change.doc.id)) {
          rsvpSeen.add(change.doc.id);
          params.onNewRsvp(change.doc.data() as RsvpDoc);
        }
      });
    },
    () => {
      // Silently ignore listener disconnect/permission changes
    }
  );

  const wishSeen = new Set<string>();
  let wishReady = false;
  const wishQuery = query(
    collection(db, `invitations/${params.invitationId}/wishes`),
    where('ownerId', '==', params.ownerId),
    limit(200)
  );

  const unsubWish = onSnapshot(
    wishQuery,
    (snap) => {
      if (!wishReady) {
        snap.docs.forEach((d) => wishSeen.add(d.id));
        wishReady = true;
        return;
      }
      snap.docChanges().forEach((change) => {
        if (change.type === 'added' && !wishSeen.has(change.doc.id)) {
          wishSeen.add(change.doc.id);
          params.onNewWish(change.doc.data() as WishDoc);
        }
      });
    },
    () => {
      // Silently ignore listener disconnect/permission changes
    }
  );

  return () => {
    unsubRsvp();
    unsubWish();
  };
}

// ==================== VENDOR PRICELIST (GIYMIC POTRET) ====================

export async function fetchVendorPricelist(
  vendorId: string = GIYMIC_VENDOR_ID
): Promise<VendorPricelistDoc> {
  const safeId = vendorId.replace(/[^a-zA-Z0-9_-]/g, '') || GIYMIC_VENDOR_ID;
  try {
    const snap = await getDoc(doc(db, 'vendorPricelists', safeId));
    if (!snap.exists()) {
      return DEFAULT_GIYMIC_PRICELIST;
    }
    const raw = snap.data() as Partial<VendorPricelistDoc>;
    return {
      ...DEFAULT_GIYMIC_PRICELIST,
      ...raw,
      id: safeId,
      packages: Array.isArray(raw.packages) ? raw.packages : DEFAULT_GIYMIC_PRICELIST.packages,
      addons: Array.isArray(raw.addons) ? raw.addons : DEFAULT_GIYMIC_PRICELIST.addons,
    };
  } catch {
    return DEFAULT_GIYMIC_PRICELIST;
  }
}

export async function adminSaveVendorPricelist(
  pricelist: VendorPricelistDoc
): Promise<VendorPricelistDoc> {
  const safeId = pricelist.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || GIYMIC_VENDOR_ID;
  const cleanWa = (pricelist.whatsappNumber || '6281234567890')
    .replace(/[^\d+]/g, '')
    .slice(0, 30);

  const sanitizedPackages = (pricelist.packages || []).slice(0, 24).map((pkg, idx) => ({
    id: (pkg.id || `pkg-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80),
    category: pkg.category === 'pernikahan' ? ('pernikahan' as const) : ('lamaran' as const),
    categoryPrefix: (pkg.categoryPrefix || (pkg.category === 'pernikahan' ? 'Pernikahan' : 'Lamaran'))
      .trim()
      .slice(0, 60),
    name: (pkg.name || 'Paket').trim().slice(0, 80),
    badgeLabel: (pkg.badgeLabel || '').trim().slice(0, 50),
    subtitle: (pkg.subtitle || '').trim().slice(0, 300),
    originalPriceIdr: Math.max(0, Math.round(Number(pkg.originalPriceIdr) || 0)),
    priceIdr: Math.max(0, Math.round(Number(pkg.priceIdr) || 0)),
    unitLabel: (pkg.unitLabel || '/ paket').trim().slice(0, 30),
    idealForNote: (pkg.idealForNote || '').trim().slice(0, 260),
    features: (pkg.features || [])
      .map((f) => String(f).trim())
      .filter(Boolean)
      .slice(0, 24)
      .map((f) => f.slice(0, 200)),
    highlighted: Boolean(pkg.highlighted),
    sortOrder: Number.isFinite(pkg.sortOrder) ? Math.round(pkg.sortOrder) : idx + 1,
    isActive: pkg.isActive !== false,
  }));

  const sanitizedAddons = (pricelist.addons || []).slice(0, 20).map((addon, idx) => ({
    id: (addon.id || `addon-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80),
    name: (addon.name || 'Plugin Tambahan').trim().slice(0, 100),
    tag: (addon.tag || '').trim().slice(0, 50),
    priceIdr: Math.max(0, Math.round(Number(addon.priceIdr) || 0)),
    unitLabel: (addon.unitLabel || '/ acara').trim().slice(0, 30),
    description: (addon.description || '').trim().slice(0, 320),
    isActive: addon.isActive !== false,
    sortOrder: Number.isFinite(addon.sortOrder) ? Math.round(addon.sortOrder) : idx + 1,
  }));

  const payload = {
    id: safeId,
    brandName: (pricelist.brandName || 'Giymic Potret').trim().slice(0, 100),
    tagline: (pricelist.tagline || '').trim().slice(0, 160),
    headline: (pricelist.headline || 'Pricelist Dokumentasi Lamaran & Pernikahan').trim().slice(0, 160),
    subtitle: (pricelist.subtitle || '').trim().slice(0, 400),
    whatsappNumber: cleanWa.length >= 6 ? cleanWa : '6281234567890',
    instagramHandle: (pricelist.instagramHandle || '').trim().slice(0, 80),
    locationLabel: (pricelist.locationLabel || '').trim().slice(0, 160),
    footerNote: (pricelist.footerNote || '').trim().slice(0, 400),
    packages: sanitizedPackages,
    addons: sanitizedAddons,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'vendorPricelists', safeId), payload);
    return {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `vendorPricelists/${safeId}`);
  }
}

// ==================== MARKETPLACE MARKETING KITS (SHOPEE & TOKOPEDIA) ====================

export async function adminFetchMarketplaceKits(): Promise<MarketplaceKitDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'marketplaceKits'), limit(120)));
    return snap.docs.map((d) => d.data() as MarketplaceKitDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'marketplaceKits');
  }
}

export async function adminSaveMarketplaceKit(
  kit: MarketplaceKitDoc
): Promise<MarketplaceKitDoc> {
  const safeTemplateId = kit.templateId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeTemplateId) {
    throw new Error('ID template tidak valid untuk penyimpanan kit pemasaran.');
  }

  const sanitizedFiles = (kit.customFiles || []).slice(0, 8).map((f, idx) => {
    const rawContent = (f.urlOrContent || '').trim();
    const boundedContent = rawContent.startsWith('data:')
      ? rawContent.slice(0, 110000)
      : rawContent.slice(0, 8000);
    return {
      id: (f.id || `file-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      fileName: (f.fileName || `aset-${idx + 1}.png`).trim().slice(0, 120),
      fileType: f.fileType,
      channel: f.channel,
      description: (f.description || '').trim().slice(0, 240),
      urlOrContent: boundedContent,
      mimeType: (f.mimeType || '').trim().slice(0, 80),
      createdAtIso: (f.createdAtIso || new Date().toISOString()).slice(0, 40),
    };
  });

  const payload = {
    templateId: safeTemplateId,
    storeName: (kit.storeName || 'e-Moment Official').trim().slice(0, 100),
    promoPriceIdr: Math.max(0, Math.min(50000000, Math.round(Number(kit.promoPriceIdr) || 0))),
    originalPriceIdr: Math.max(0, Math.min(50000000, Math.round(Number(kit.originalPriceIdr) || 0))),
    badgeText: (kit.badgeText || '').trim().slice(0, 60),
    headlineOverride: (kit.headlineOverride || '').trim().slice(0, 160),
    customTitleShopee: (kit.customTitleShopee || '').trim().slice(0, 160),
    customTitleTokopedia: (kit.customTitleTokopedia || '').trim().slice(0, 160),
    customDescription: (kit.customDescription || '').trim().slice(0, 5000),
    whatsappOrderNote: (kit.whatsappOrderNote || '').trim().slice(0, 200),
    packageTiersNote: (kit.packageTiersNote || '').trim().slice(0, 600),
    customFiles: sanitizedFiles,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'marketplaceKits', safeTemplateId), payload);
    return {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `marketplaceKits/${safeTemplateId}`);
  }
}

export async function adminDeleteMarketplaceKit(templateId: string): Promise<void> {
  const safeId = templateId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  try {
    await deleteDoc(doc(db, 'marketplaceKits', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `marketplaceKits/${safeId}`);
  }
}

// ==================== MARKETPLACE ORDER SUBMISSIONS (/form-order) ====================

export interface SubmitOrderFormInput {
  orderNumber: string;
  channel: OrderSubmissionChannel;
  packageName: string;
  buyerWhatsapp: string;
  buyerEmail?: string;
  templateId: string;
  templateName: string;
  desiredSlug?: string;
  groomName: string;
  groomFullName: string;
  groomFather?: string;
  groomMother?: string;
  groomInstagram?: string;
  brideName: string;
  brideFullName: string;
  brideFather?: string;
  brideMother?: string;
  brideInstagram?: string;
  weddingDateIso: string;
  ceremonyDate: string;
  ceremonyTime: string;
  ceremonyVenue: string;
  ceremonyAddress: string;
  receptionDate?: string;
  receptionTime?: string;
  receptionVenue?: string;
  receptionAddress?: string;
  mapsUrl?: string;
  openingQuote?: string;
  musicRequest?: string;
  giftAccounts?: OrderSubmissionGiftAccount[];
  loveStory?: OrderSubmissionStoryItem[];
  hidePhotos?: boolean;
  coverPhoto?: string;
  groomPhoto?: string;
  bridePhoto?: string;
  galleryPhotos?: string[];
  photoDriveLink?: string;
  notes?: string;
}

function sanitizeOptionalUrl(raw?: string): string {
  const trimmed = (raw || '').trim().slice(0, 600);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) return trimmed;
  return '';
}

export async function submitOrderForm(input: SubmitOrderFormInput): Promise<OrderSubmissionDoc> {
  const id = makeId('ord');
  const safeTemplateId = (input.templateId || 'tpl-classic-ivory')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128) || 'tpl-classic-ivory';

  const cleanGifts = (input.giftAccounts || [])
    .map((g) => ({
      bankName: (g.bankName || '').trim().slice(0, 60),
      accountNumber: (g.accountNumber || '').trim().slice(0, 60),
      accountHolder: (g.accountHolder || '').trim().slice(0, 100),
    }))
    .filter((g) => g.bankName && g.accountNumber)
    .slice(0, 3);

  const cleanStories = (input.loveStory || [])
    .map((s) => ({
      year: (s.year || '').trim().slice(0, 24),
      title: (s.title || '').trim().slice(0, 100),
      description: (s.description || '').trim().slice(0, 400),
    }))
    .filter((s) => s.title || s.description)
    .slice(0, 6);

  const cleanGallery = (input.galleryPhotos || [])
    .map((u) => sanitizeOptionalUrl(u))
    .filter(Boolean)
    .slice(0, 8);

  const rawIso = (input.weddingDateIso || '').trim().slice(0, 40);
  const safeWeddingDateIso = rawIso.length >= 8 ? rawIso : '2027-01-25T08:00';
  const safePackageName = (input.packageName || 'Reguler').trim().slice(0, 80);
  const safeTemplateName = (input.templateName || 'Template Pilihan').trim().slice(0, 140);

  const isNoPhoto = Boolean(input.hidePhotos);

  const payload = {
    id,
    orderNumber: (input.orderNumber || '').trim().slice(0, 80),
    channel: input.channel,
    packageName: safePackageName.length >= 2 ? safePackageName : 'Varian Reguler',
    buyerWhatsapp: (input.buyerWhatsapp || '').trim().slice(0, 32),
    buyerEmail: (input.buyerEmail || '').trim().slice(0, 160),
    templateId: safeTemplateId,
    templateName: safeTemplateName.length >= 2 ? safeTemplateName : 'Template Pilihan',
    desiredSlug: input.desiredSlug ? sanitizeSlug(input.desiredSlug).slice(0, 80) : '',
    groomName: (input.groomName || '').trim().slice(0, 60),
    groomFullName: (input.groomFullName || input.groomName || '').trim().slice(0, 140),
    groomFather: (input.groomFather || '').trim().slice(0, 120),
    groomMother: (input.groomMother || '').trim().slice(0, 120),
    groomInstagram: (input.groomInstagram || '').trim().slice(0, 80),
    brideName: (input.brideName || '').trim().slice(0, 60),
    brideFullName: (input.brideFullName || input.brideName || '').trim().slice(0, 140),
    brideFather: (input.brideFather || '').trim().slice(0, 120),
    brideMother: (input.brideMother || '').trim().slice(0, 120),
    brideInstagram: (input.brideInstagram || '').trim().slice(0, 80),
    weddingDateIso: safeWeddingDateIso,
    ceremonyDate: (input.ceremonyDate || 'Segera dikonfirmasi').trim().slice(0, 100) || 'Segera dikonfirmasi',
    ceremonyTime: (input.ceremonyTime || '08.00 WIB - Selesai').trim().slice(0, 80) || '08.00 WIB - Selesai',
    ceremonyVenue: (input.ceremonyVenue || '').trim().slice(0, 160),
    ceremonyAddress: (input.ceremonyAddress || '').trim().slice(0, 400),
    receptionDate: (input.receptionDate || '').trim().slice(0, 100),
    receptionTime: (input.receptionTime || '').trim().slice(0, 80),
    receptionVenue: (input.receptionVenue || '').trim().slice(0, 160),
    receptionAddress: (input.receptionAddress || '').trim().slice(0, 400),
    mapsUrl: sanitizeOptionalUrl(input.mapsUrl),
    openingQuote: (input.openingQuote || '').trim().slice(0, 800),
    musicRequest: (input.musicRequest || '').trim().slice(0, 160),
    giftAccounts: cleanGifts,
    loveStory: cleanStories,
    hidePhotos: isNoPhoto,
    coverPhoto: isNoPhoto ? '' : sanitizeOptionalUrl(input.coverPhoto),
    groomPhoto: isNoPhoto ? '' : sanitizeOptionalUrl(input.groomPhoto),
    bridePhoto: isNoPhoto ? '' : sanitizeOptionalUrl(input.bridePhoto),
    galleryPhotos: isNoPhoto ? [] : cleanGallery,
    photoDriveLink: isNoPhoto ? '' : sanitizeOptionalUrl(input.photoDriveLink),
    notes: (input.notes || '').trim().slice(0, 1200),
    status: 'new' as OrderSubmissionStatus,
    adminNote: '',
    linkedInvitationId: '',
    linkedSlug: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orderSubmissions', id), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orderSubmissions/${id}`);
  }
}

export async function adminFetchOrderSubmissions(): Promise<OrderSubmissionDoc[]> {
  try {
    const q = query(
      collection(db, 'orderSubmissions'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderSubmissionDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orderSubmissions');
  }
}

export async function adminUpdateOrderSubmissionStatus(
  orderId: string,
  updates: {
    status: OrderSubmissionStatus;
    adminNote?: string;
    linkedInvitationId?: string;
    linkedSlug?: string;
  }
): Promise<void> {
  const safeId = orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const payload: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  if (updates.adminNote !== undefined) {
    payload.adminNote = updates.adminNote.trim().slice(0, 600);
  }
  if (updates.linkedInvitationId !== undefined) {
    payload.linkedInvitationId = updates.linkedInvitationId.trim().slice(0, 128);
  }
  if (updates.linkedSlug !== undefined) {
    payload.linkedSlug = updates.linkedSlug.trim().slice(0, 80);
  }
  try {
    await updateDoc(doc(db, 'orderSubmissions', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orderSubmissions/${safeId}`);
  }
}

export async function adminDeleteOrderSubmission(orderId: string): Promise<void> {
  const safeId = orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  try {
    await deleteDoc(doc(db, 'orderSubmissions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orderSubmissions/${safeId}`);
  }
}

export async function adminCreateInvitationFromOrder(
  order: OrderSubmissionDoc,
  ownerId: string
): Promise<InvitationDoc> {
  const invId = makeId('inv');
  const rawSlug =
    order.desiredSlug?.trim() || `${order.groomName}-${order.brideName}-${order.orderNumber.slice(-4)}`;
  const slug = sanitizeSlug(rawSlug);
  const baseContent = createDefaultInvitationContent(order.groomName, order.brideName);

  const cleanGiftAccounts = (order.giftAccounts || [])
    .filter((g) => g.bankName?.trim() && g.accountNumber?.trim())
    .map((g, idx) => ({
      id: `gift-${idx + 1}`,
      bankName: g.bankName.trim(),
      accountNumber: g.accountNumber.trim(),
      accountHolder: (g.accountHolder || '').trim(),
    }));

  const cleanLoveStory = (order.loveStory || [])
    .filter((s) => s.title?.trim() || s.description?.trim())
    .map((s, idx) => ({
      id: `story-${idx + 1}`,
      year: (s.year || '').trim(),
      title: (s.title || '').trim(),
      description: (s.description || '').trim(),
    }));

  const uploadedGallery = (order.galleryPhotos || []).filter((u) => Boolean(u && u.trim()));
  const hasAnyUploadedPhoto = Boolean(
    order.coverPhoto?.trim() ||
      order.groomPhoto?.trim() ||
      order.bridePhoto?.trim() ||
      uploadedGallery.length > 0
  );
  // Treat explicit "Tanpa Foto" OR zero uploaded photos as photo-free so stock demo faces never leak to guests
  const isPhotoFree = Boolean(order.hidePhotos) || !hasAnyUploadedPhoto;

  const coverPhoto = isPhotoFree
    ? ''
    : order.coverPhoto?.trim() || uploadedGallery[0] || '';
  const groomPhoto = isPhotoFree ? '' : order.groomPhoto?.trim() || '';
  const bridePhoto = isPhotoFree ? '' : order.bridePhoto?.trim() || '';
  const galleryPhotos = isPhotoFree ? [] : uploadedGallery;

  const groomFather = (order.groomFather || '').trim();
  const groomMother = (order.groomMother || '').trim();
  const brideFather = (order.brideFather || '').trim();
  const brideMother = (order.brideMother || '').trim();
  const hasParents = Boolean(groomFather || groomMother || brideFather || brideMother);

  const hasReception = Boolean(
    order.receptionVenue?.trim() ||
      order.receptionTime?.trim() ||
      order.receptionDate?.trim() ||
      order.receptionAddress?.trim()
  );

  const hasQuote = Boolean(order.openingQuote?.trim());
  const sections = DEFAULT_INVITATION_SECTIONS.map((sec) => {
    if (sec.id === 'parents' && !hasParents) return { ...sec, enabled: false };
    if (sec.id === 'reception' && !hasReception) return { ...sec, enabled: false };
    if (sec.id === 'love_story' && cleanLoveStory.length === 0) return { ...sec, enabled: false };
    if (sec.id === 'gallery' && (isPhotoFree || galleryPhotos.length === 0)) {
      return { ...sec, enabled: false };
    }
    if (sec.id === 'gift' && cleanGiftAccounts.length === 0) return { ...sec, enabled: false };
    return sec;
  });

  const newInv: InvitationDoc = {
    id: invId,
    ownerId,
    slug,
    title: `${order.groomName} & ${order.brideName}`.slice(0, 140),
    templateId: order.templateId || 'tpl-classic-ivory',
    isPublished: true,
    content: {
      ...baseContent,
      groomName: order.groomName,
      groomFullName: order.groomFullName || order.groomName,
      groomBio: '',
      groomFather,
      groomMother,
      groomInstagram: (order.groomInstagram || '').trim(),
      groomPhoto,
      brideName: order.brideName,
      brideFullName: order.brideFullName || order.brideName,
      brideBio: '',
      brideFather,
      brideMother,
      brideInstagram: (order.brideInstagram || '').trim(),
      bridePhoto,
      openingQuote: hasQuote ? order.openingQuote!.trim() : '',
      openingQuoteSource: '',
      weddingDateIso: order.weddingDateIso || baseContent.weddingDateIso,
      ceremonyDate: order.ceremonyDate || baseContent.ceremonyDate,
      ceremonyTime: order.ceremonyTime || baseContent.ceremonyTime,
      ceremonyVenue: order.ceremonyVenue || baseContent.ceremonyVenue,
      ceremonyAddress: order.ceremonyAddress || baseContent.ceremonyAddress,
      receptionDate: hasReception ? order.receptionDate?.trim() || order.ceremonyDate : '',
      receptionTime: hasReception ? order.receptionTime?.trim() || order.ceremonyTime : '',
      receptionVenue: hasReception ? order.receptionVenue?.trim() || order.ceremonyVenue : '',
      receptionAddress: hasReception ? order.receptionAddress?.trim() || order.ceremonyAddress : '',
      mapsUrl: (order.mapsUrl || '').trim(),
      mapsQuery: [order.ceremonyVenue, order.ceremonyAddress].filter(Boolean).join(', '),
      hidePhotos: isPhotoFree,
      coverPhoto,
      galleryPhotos,
      giftNote: cleanGiftAccounts.length > 0 ? baseContent.giftNote : '',
      giftAccounts: cleanGiftAccounts,
      loveStory: cleanLoveStory,
      storyPhotoMode: isPhotoFree ? 'none' : undefined,
      closingSignature: `${order.groomName} & ${order.brideName}`,
    },
    styleOverrides: {},
    sections,
    music: {
      enabled: true,
      trackTitle: order.musicRequest || 'Clair de Lune (Piano Romance)',
      artist: 'e-Moment Ensemble',
      autoplayOnOpen: true,
    },
    seo: {
      metaTitle: `The Wedding of ${order.groomName} & ${order.brideName}`,
      metaDescription: `Undangan pernikahan ${order.groomName} & ${order.brideName} — ${order.ceremonyDate} di ${order.ceremonyVenue}.`,
      ...(!isPhotoFree && coverPhoto && /^https?:\/\//i.test(coverPhoto)
        ? { ogImage: coverPhoto }
        : {}),
    },
    viewCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'invitations', invId), newInv);
    await adminUpdateOrderSubmissionStatus(order.id, {
      status: 'processing',
      linkedInvitationId: invId,
      linkedSlug: slug,
    });
    return newInv;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invitations/${invId}`);
  }
}

