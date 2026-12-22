import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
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
import {
  AiProviderDoc,
  AiUsageLogDoc,
  CouponDoc,
  GuestDoc,
  InvitationDoc,
  MediaAssetDoc,
  PaymentDoc,
  PlatformSettingDoc,
  RsvpDoc,
  SubscriptionPlanDoc,
  SupportTicketDoc,
  SystemLogDoc,
  TemplateConfig,
  UserProfile,
  WishDoc,
} from '../types';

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

// ==================== USERS & PROFILE ====================

export async function ensureUserProfile(authUser: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<UserProfile> {
  const path = `users/${authUser.uid}`;
  try {
    const ref = doc(db, 'users', authUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const isSuperAdmin = authUser.email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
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
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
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
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InvitationDoc);
  } catch (error) {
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

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlanDoc[]> {
  try {
    const q = query(collection(db, 'subscriptionPlans'), where('tier', 'in', ['free', 'premium', 'enterprise']), limit(10));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SUBSCRIPTION_PLANS;
    const plans = snap.docs.map((d) => d.data() as SubscriptionPlanDoc);
    const order = { free: 0, premium: 1, enterprise: 2 };
    return plans.sort((a, b) => order[a.tier] - order[b.tier]);
  } catch {
    return DEFAULT_SUBSCRIPTION_PLANS;
  }
}

export async function adminSaveSubscriptionPlan(plan: SubscriptionPlanDoc): Promise<void> {
  try {
    await setDoc(doc(db, 'subscriptionPlans', plan.id), {
      ...plan,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subscriptionPlans/${plan.id}`);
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
  referenceNote?: string;
}): Promise<PaymentDoc> {
  const id = makeId('pay');
  const docData: PaymentDoc = {
    id,
    userId: params.userId,
    userEmail: params.userEmail.slice(0, 200),
    planId: params.planId,
    targetTier: params.targetTier,
    method: params.method,
    amountIdr: Math.max(0, Number(params.amountIdr) || 0),
    couponCode: (params.couponCode || '').slice(0, 40),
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

export async function adminFetchAiProviders(): Promise<AiProviderDoc[]> {
  try {
    const q = query(collection(db, 'aiProviders'), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_AI_PROVIDERS;
    return snap.docs.map((d) => d.data() as AiProviderDoc);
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
    await Promise.all(
      DEFAULT_AI_PROVIDERS.map((provider) =>
        setDoc(doc(db, 'aiProviders', provider.id), {
          ...provider,
          updatedAt: serverTimestamp(),
        })
      )
    );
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
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MediaAssetDoc);
  } catch (error) {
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
