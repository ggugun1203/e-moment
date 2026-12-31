import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  CheckCircle2,
  CreditCard,
  Crown,
  Edit3,
  Handshake,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Settings,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  AdminNavSection,
  AiDesignResult,
  CustomerNavSection,
  GuestDoc,
  InvitationDoc,
  MediaAssetDoc,
  PlatformSettingDoc,
  RsvpDoc,
  SubscriptionPlanDoc,
  TemplateConfig,
  UserProfile,
  WishDoc,
} from './types';
import {
  auth,
  isTransientOfflineOrNetworkError,
  refreshAuthUser,
  resendVerificationEmail,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import {
  captureReferralFromUrl,
  createInvitationProject,
  deleteInvitationProject,
  ensureUserProfile,
  fetchInvitationGuests,
  fetchInvitationRsvps,
  fetchPublicPlatformSettings,
  fetchPublicWishes,
  fetchPublishedTemplates,
  fetchSubscriptionPlans,
  fetchUserInvitations,
  fetchUserMedia,
  subscribeInvitationActivity,
  updateInvitationProject,
  updateOwnUserProfile,
} from './services/firestoreService';
import { formatIdr, validateSubscriptionAction } from './services/apiClient';
import { INITIAL_TEMPLATES } from './data/templateRegistry';
import { DEFAULT_PLATFORM_SETTINGS, DEFAULT_SUBSCRIPTION_PLANS } from './data/defaultData';
import { resolveEffectiveSubscription } from './lib/subscription';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen, EmailVerificationScreen } from './components/auth/AuthScreen';
import { LandingPage } from './pages/LandingPage';
import { PublicBlogPage } from './pages/BlogPages';
import { PublicLegalPage } from './pages/LegalPages';
import { PublicInvitationPage } from './pages/PublicInvitationPage';
import { GiymicPricelistPage } from './pages/GiymicPricelistPage';
import { OrderFormPage } from './pages/OrderFormPage';
import { isValidLegalSlug, LegalSlug } from './data/legalDocs';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { TemplateGalleryView } from './components/templates/TemplateGalleryView';
import { InvitationEditorView } from './components/editor/InvitationEditorView';
import { AiDesignStudioView } from './components/ai/AiDesignStudioView';
import { MyInvitationsView } from './components/invitations/MyInvitationsView';
import { GuestManagementView } from './components/guests/GuestManagementView';
import { RsvpManagementView } from './components/guests/RsvpManagementView';
import { PhotoGalleryView } from './components/gallery/PhotoGalleryView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import {
  AccountSettingsView,
  HelpCenterView,
  SubscriptionBillingView,
} from './components/billing/BillingAndAccountView';
import { AffiliateProgramView } from './components/affiliate/AffiliateProgramView';
import { SuperAdminShell } from './components/admin/SuperAdminShell';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { BrandLogo } from './components/ui/BrandLogo';
import { LuxuryLoader } from './components/ui/LuxuryLoader';
import {
  NotificationBellButton,
  OfflineIndicator,
  PWAInstallButton,
} from './components/pwa/PWAComponents';
import {
  AppNotificationItem,
  NotificationPrefs,
  loadNotificationPrefs,
  saveNotificationPrefs,
  showAppNotification,
} from './lib/pwa';

const CUSTOMER_NAV: Array<{
  id: CustomerNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
  { id: 'my-invitations', label: 'Undangan Saya', icon: Heart },
  { id: 'create-invitation', label: 'Buat Undangan', icon: PlusCircle },
  { id: 'templates', label: 'Galeri Template', icon: Layers },
  { id: 'ai-studio', label: 'AI Desain Studio', icon: Sparkles },
  { id: 'digital-invitation', label: 'Undangan Digital', icon: Edit3 },
  { id: 'guests', label: 'Manajemen Tamu', icon: Users },
  { id: 'rsvp', label: 'Manajemen RSVP', icon: CheckCircle2 },
  { id: 'gallery', label: 'Galeri Foto', icon: ImageIcon },
  { id: 'analytics', label: 'Analitik', icon: BarChart3 },
  { id: 'billing', label: 'Langganan & Tagihan', icon: CreditCard },
  { id: 'affiliate', label: 'Program Afiliasi', icon: Handshake },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
  { id: 'help', label: 'Pusat Bantuan', icon: HelpCircle },
];

function parsePublicRoute(): { slug: string; guestName?: string } | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/i\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  const params = new URLSearchParams(window.location.search);
  return {
    slug: match[1].toLowerCase(),
    guestName: params.get('to') || undefined,
  };
}

function parseBlogRoute(): { slug?: string } | null {
  if (typeof window === 'undefined') return null;
  if (/^\/blog\/?$/i.test(window.location.pathname)) return {};
  const match = window.location.pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  return { slug: match[1].toLowerCase() };
}

function parseLegalRoute(): LegalSlug | null {
  if (typeof window === 'undefined') return null;
  const cleaned = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleaned) return null;
  const aliasMap: Record<string, LegalSlug> = {
    terms: 'ketentuan-layanan',
    'terms-of-service': 'ketentuan-layanan',
    syarat: 'ketentuan-layanan',
    'syarat-dan-ketentuan': 'ketentuan-layanan',
    privacy: 'kebijakan-privasi',
    'privacy-policy': 'kebijakan-privasi',
    refund: 'kebijakan-pengembalian',
    'refund-policy': 'kebijakan-pengembalian',
    cookies: 'kebijakan-cookie',
    cookie: 'kebijakan-cookie',
    affiliate: 'ketentuan-afiliasi',
    about: 'tentang-kami',
    contact: 'tentang-kami',
    kontak: 'tentang-kami',
  };
  if (aliasMap[cleaned]) return aliasMap[cleaned];
  return isValidLegalSlug(cleaned) ? cleaned : null;
}

function parsePricelistRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return /^\/giymic(?:\/pricelist)?\/?$/i.test(window.location.pathname);
}

function parseOrderFormRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return /^\/(?:form-order|order-form|form-undangan)\/?$/i.test(window.location.pathname);
}

function AppInner() {
  const [publicRoute, setPublicRoute] = useState<{ slug: string; guestName?: string } | null>(
    parsePublicRoute
  );
  const [blogRoute, setBlogRoute] = useState<{ slug?: string } | null>(parseBlogRoute);
  const [legalRoute, setLegalRoute] = useState<LegalSlug | null>(parseLegalRoute);
  const [pricelistRoute, setPricelistRoute] = useState<boolean>(parsePricelistRoute);
  const [orderFormRoute, setOrderFormRoute] = useState<boolean>(parseOrderFormRoute);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [unverifiedUser, setUnverifiedUser] = useState<FirebaseUser | null>(null);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<'customer' | 'admin'>('customer');
  const [adminInitialSection, setAdminInitialSection] = useState<AdminNavSection>('admin-dashboard');
  const [activeNav, setActiveNav] = useState<CustomerNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [templates, setTemplates] = useState<TemplateConfig[]>(INITIAL_TEMPLATES);
  const [plans, setPlans] = useState<SubscriptionPlanDoc[]>(DEFAULT_SUBSCRIPTION_PLANS);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingDoc>(DEFAULT_PLATFORM_SETTINGS);

  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [activeInvitationId, setActiveInvitationId] = useState<string | null>(null);
  const [guests, setGuests] = useState<GuestDoc[]>([]);
  const [rsvps, setRsvps] = useState<RsvpDoc[]>([]);
  const [wishes, setWishes] = useState<WishDoc[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaAssetDoc[]>([]);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [offlineBootstrapPending, setOfflineBootstrapPending] = useState(false);
  const [retryingBootstrap, setRetryingBootstrap] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [notifItems, setNotifItems] = useState<AppNotificationItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'default' | 'danger' | 'warning' | 'success';
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleChangeNotifPrefs = useCallback((next: NotificationPrefs) => {
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const requestAppConfirm = (opts: {
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'default' | 'danger' | 'warning' | 'success';
    onConfirm: () => void | Promise<void>;
  }) => {
    setConfirmState(opts);
  };

  const executeAppConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  // Startup Firestore connectivity probe + referral code attribution (?ref=CODE)
  useEffect(() => {
    testFirestoreConnection();
    captureReferralFromUrl().catch(() => {});
  }, []);

  // Browser back/forward route sync
  useEffect(() => {
    const onPop = () => {
      setPublicRoute(parsePublicRoute());
      setBlogRoute(parseBlogRoute());
      setLegalRoute(parseLegalRoute());
      setPricelistRoute(parsePricelistRoute());
      setOrderFormRoute(parseOrderFormRoute());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Support PWA manifest shortcut URLs (/?nav=rsvp, /?nav=digital-invitation, etc.)
  // and Service Worker notificationclick navigation messages
  useEffect(() => {
    const validNavIds = new Set(CUSTOMER_NAV.map((n) => n.id));
    const applyNavFromUrl = (rawUrl: string) => {
      try {
        const parsed = new URL(rawUrl, window.location.origin);
        const navParam = parsed.searchParams.get('nav') as CustomerNavSection | null;
        if (navParam && validNavIds.has(navParam)) {
          setWorkspaceMode('customer');
          setActiveNav(navParam);
        }
      } catch {
        // Ignore malformed URL
      }
    };

    applyNavFromUrl(window.location.href);

    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'NOTIFICATION_NAVIGATE' && typeof event.data.url === 'string') {
        applyNavFromUrl(event.data.url);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  const navigateToPublicSlug = (slug: string, guestName?: string) => {
    const queryStr = guestName ? `?to=${encodeURIComponent(guestName)}` : '';
    window.history.pushState({}, '', `/i/${slug}${queryStr}`);
    setBlogRoute(null);
    setLegalRoute(null);
    setPricelistRoute(false);
    setPublicRoute({ slug, guestName });
  };

  const exitPublicRoute = () => {
    window.history.pushState({}, '', '/');
    setPublicRoute(null);
    setBlogRoute(null);
    setLegalRoute(null);
    setPricelistRoute(false);
  };

  const navigateToPricelist = () => {
    window.history.pushState({}, '', '/giymic/pricelist');
    setPublicRoute(null);
    setBlogRoute(null);
    setLegalRoute(null);
    setPricelistRoute(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitPricelistRoute = () => {
    window.history.pushState({}, '', '/');
    setPricelistRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToBlog = (slug?: string) => {
    const nextPath = slug ? `/blog/${slug.toLowerCase()}` : '/blog';
    window.history.pushState({}, '', nextPath);
    setPublicRoute(null);
    setLegalRoute(null);
    setPricelistRoute(false);
    setBlogRoute(slug ? { slug: slug.toLowerCase() } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitBlogRoute = () => {
    window.history.pushState({}, '', '/');
    setBlogRoute(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLegal = (slug: LegalSlug) => {
    window.history.pushState({}, '', `/${slug}`);
    setPublicRoute(null);
    setBlogRoute(null);
    setPricelistRoute(false);
    setLegalRoute(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitLegalRoute = () => {
    window.history.pushState({}, '', '/');
    setLegalRoute(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const refreshSharedCatalog = useCallback(async () => {
    const [tpls, pl, st] = await Promise.all([
      fetchPublishedTemplates(),
      fetchSubscriptionPlans(),
      fetchPublicPlatformSettings(),
    ]);
    setTemplates(tpls);
    setPlans(pl);
    setPlatformSettings(st);
  }, []);

  const loadInvitationSubdata = useCallback(async (inv: InvitationDoc | null, uid: string) => {
    if (!inv) {
      setGuests([]);
      setRsvps([]);
      setWishes([]);
      return;
    }
    const [g, r, w] = await Promise.all([
      fetchInvitationGuests(inv.id, uid),
      fetchInvitationRsvps(inv.id, uid),
      fetchPublicWishes(inv.id),
    ]);
    setGuests(g);
    setRsvps(r);
    setWishes(w);
  }, []);

  const bootstrapSignedInUser = useCallback(
    async (fbUser: FirebaseUser) => {
      const [profile] = await Promise.all([ensureUserProfile(fbUser), refreshSharedCatalog()]);
      setUser(profile);
      setUnverifiedUser(null);

      let userInvs = await fetchUserInvitations(profile.uid);
      if (userInvs.length === 0) {
        const starter = await createInvitationProject({
          ownerId: profile.uid,
          groomName: 'Rizky',
          brideName: 'Sinta',
          slug: `rizky-sinta-${profile.uid.slice(0, 4).toLowerCase()}`,
          templateId: 'tpl-classic-ivory',
          isPublished: true,
        });
        userInvs = [starter];
      }
      setInvitations(userInvs);
      const initialInv = userInvs[0] || null;
      setActiveInvitationId(initialInv?.id || null);
      const [med] = await Promise.all([
        fetchUserMedia(profile.uid),
        loadInvitationSubdata(initialInv, profile.uid),
      ]);
      setMediaItems(med);
    },
    [refreshSharedCatalog, loadInvitationSubdata]
  );

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setUnverifiedUser(null);
        setInvitations([]);
        setActiveInvitationId(null);
        refreshSharedCatalog().catch(() => {});
        setAuthReady(true);
        return;
      }

      if (!fbUser.emailVerified) {
        setUser(null);
        setInvitations([]);
        setActiveInvitationId(null);
        setUnverifiedUser(fbUser);
        refreshSharedCatalog().catch(() => {});
        setAuthReady(true);
        return;
      }

      try {
        await bootstrapSignedInUser(fbUser);
        setOfflineBootstrapPending(false);
      } catch (err) {
        if (isTransientOfflineOrNetworkError(err)) {
          setOfflineBootstrapPending(true);
        } else {
          console.error('Gagal memuat sesi pengguna:', err);
        }
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [refreshSharedCatalog, bootstrapSignedInUser]);

  const handleRetryBootstrap = useCallback(async () => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) return;
    setRetryingBootstrap(true);
    try {
      await testFirestoreConnection();
      await bootstrapSignedInUser(fbUser);
      setOfflineBootstrapPending(false);
      setToast('Berhasil terhubung kembali ke server.');
    } catch (err) {
      if (isTransientOfflineOrNetworkError(err)) {
        setOfflineBootstrapPending(true);
        setToast('Koneksi masih belum stabil. Coba lagi sesaat lagi.');
      }
    } finally {
      setRetryingBootstrap(false);
    }
  }, [bootstrapSignedInUser]);

  useEffect(() => {
    if (!offlineBootstrapPending || user) return;
    const onOnline = () => {
      handleRetryBootstrap().catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [offlineBootstrapPending, user, handleRetryBootstrap]);

  const activeInvitation =
    invitations.find((i) => i.id === activeInvitationId) || invitations[0] || null;

  useEffect(() => {
    if (user && activeInvitation) {
      loadInvitationSubdata(activeInvitation, user.uid).catch(() => {});
    }
  }, [activeInvitation?.id, user?.uid, loadInvitationSubdata]);

  // Real-time RSVP & Wish notifications for the active invitation
  useEffect(() => {
    if (!user || !activeInvitation) return;
    const invId = activeInvitation.id;
    const ownerId = user.uid;

    const unsub = subscribeInvitationActivity({
      invitationId: invId,
      ownerId,
      onNewRsvp: (rsvp) => {
        setRsvps((prev) => (prev.some((x) => x.id === rsvp.id) ? prev : [rsvp, ...prev]));
        if (!notifPrefs.enabled || !notifPrefs.rsvp) return;

        const statusLabel =
          rsvp.status === 'attending'
            ? `Hadir (${rsvp.attendeesCount} tamu)`
            : rsvp.status === 'not_attending'
              ? 'Berhalangan hadir'
              : 'Belum pasti hadir';
        const title = `RSVP Baru dari ${rsvp.guestName}`;
        const body = `${statusLabel}${rsvp.message ? ` — "${rsvp.message.slice(0, 70)}"` : ''}`;

        setNotifItems((prev) => [
          {
            id: `rsvp-${rsvp.id}`,
            kind: 'rsvp' as const,
            title,
            body,
            url: '/?nav=rsvp',
            createdAt: Date.now(),
            read: false,
          },
          ...prev,
        ].slice(0, 25));

        showToast(`${title}: ${statusLabel}`);
        showAppNotification({
          title,
          body,
          url: '/?nav=rsvp',
          tag: `emoment-rsvp-${rsvp.id}`,
          playSound: notifPrefs.sound,
        }).catch(() => {});
      },
      onNewWish: (wish) => {
        setWishes((prev) => (prev.some((x) => x.id === wish.id) ? prev : [wish, ...prev]));
        if (!notifPrefs.enabled || !notifPrefs.wishes) return;

        const title = `Ucapan Baru dari ${wish.authorName}`;
        const body = wish.message.slice(0, 90);

        setNotifItems((prev) => [
          {
            id: `wish-${wish.id}`,
            kind: 'wish' as const,
            title,
            body,
            url: '/?nav=rsvp',
            createdAt: Date.now(),
            read: false,
          },
          ...prev,
        ].slice(0, 25));

        showToast(`${title}`);
        showAppNotification({
          title,
          body,
          url: '/?nav=rsvp',
          tag: `emoment-wish-${wish.id}`,
          playSound: notifPrefs.sound,
        }).catch(() => {});
      },
    });

    return unsub;
  }, [activeInvitation?.id, user?.uid, notifPrefs.enabled, notifPrefs.rsvp, notifPrefs.wishes, notifPrefs.sound]);

  // 1. Standalone Public Digital Wedding Invitation Website (/i/:slug)
  if (publicRoute) {
    return (
      <PublicInvitationPage
        slug={publicRoute.slug}
        guestName={publicRoute.guestName}
        onBackToApp={exitPublicRoute}
      />
    );
  }

  // 1.5. Standalone Public Marketplace Buyer Order Form (/form-order)
  if (orderFormRoute) {
    return (
      <OrderFormPage
        templates={templates}
        onBackHome={() => {
          window.history.pushState({}, '', '/');
          setOrderFormRoute(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  // 1a. Public Vendor Pricelist Page (/giymic/pricelist & /giymic)
  if (pricelistRoute) {
    const isAdmin = Boolean(user && (user.role === 'admin' || user.role === 'super_admin'));
    return (
      <GiymicPricelistPage
        onBackHome={exitPricelistRoute}
        isAdminUser={isAdmin}
        onOpenAdminEditor={() => {
          setPricelistRoute(false);
          setAdminInitialSection('admin-pricelist');
          setWorkspaceMode('admin');
          window.history.pushState({}, '', '/');
        }}
      />
    );
  }

  // 1b. Public SEO Wedding Blog (/blog and /blog/:slug)
  if (blogRoute) {
    return (
      <PublicBlogPage
        slug={blogRoute.slug}
        onNavigateHome={exitBlogRoute}
        onNavigateBlog={navigateToBlog}
        onNavigateLegal={navigateToLegal}
        onGetStarted={() => {
          exitBlogRoute();
          setShowAuthScreen(true);
        }}
      />
    );
  }

  // 1c. Public Legal, Policy & Company Pages (/ketentuan-layanan, /kebijakan-privasi, etc.)
  if (legalRoute) {
    return (
      <PublicLegalPage
        slug={legalRoute}
        platformSettings={platformSettings}
        onNavigateLegal={navigateToLegal}
        onNavigateHome={exitLegalRoute}
        onNavigateBlog={() => navigateToBlog()}
        onGetStarted={() => {
          exitLegalRoute();
          setShowAuthScreen(true);
        }}
      />
    );
  }

  // Loading Auth Gate
  if (!authReady) {
    return <LuxuryLoader variant="studio" />;
  }

  // Email Verification Gate (email/password accounts must verify before Firestore access)
  if (unverifiedUser && !user) {
    return (
      <EmailVerificationScreen
        email={unverifiedUser.email || ''}
        onCheckVerified={async () => {
          const refreshed = await refreshAuthUser(unverifiedUser);
          if (!refreshed.emailVerified) {
            return false;
          }
          await bootstrapSignedInUser(refreshed);
          return true;
        }}
        onResendEmail={async () => {
          await resendVerificationEmail(unverifiedUser);
        }}
        onSignOut={async () => {
          await signOutUser();
          setUnverifiedUser(null);
        }}
      />
    );
  }

  // Unauthenticated Landing Page / Sign-In Screen
  if (!user) {
    const offlineBanner = offlineBootstrapPending ? (
      <div className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-center gap-3">
        <span>
          Koneksi internet sedang terputus sehingga sesi akun belum dapat dimuat dari server.
        </span>
        <button
          type="button"
          disabled={retryingBootstrap}
          onClick={() => handleRetryBootstrap()}
          className="px-3 py-1 rounded-full bg-amber-900 text-amber-50 font-medium hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
        >
          {retryingBootstrap ? 'Menghubungkan...' : 'Coba Hubungkan Ulang'}
        </button>
      </div>
    ) : null;

    if (showAuthScreen) {
      return (
        <>
          {offlineBanner}
          <AuthScreen
            onOpenSamplePublic={() => navigateToPublicSlug('rizky-sinta', 'Ahmad Fauzi')}
            onBackToLanding={() => setShowAuthScreen(false)}
            onOpenLegal={navigateToLegal}
          />
        </>
      );
    }
    return (
      <>
        {offlineBanner}
        <LandingPage
          templates={templates}
          plans={plans}
          platformSettings={platformSettings}
          onOpenAuth={() => setShowAuthScreen(true)}
          onOpenDemo={() => navigateToPublicSlug('rizky-sinta', 'Ahmad Fauzi')}
          onOpenBlog={() => navigateToBlog()}
          onOpenLegal={navigateToLegal}
        />
      </>
    );
  }

  // 2. Super Admin Panel (Strictly RBAC protected)
  if (workspaceMode === 'admin' && (user.role === 'admin' || user.role === 'super_admin')) {
    return (
      <SuperAdminShell
        user={user}
        initialSection={adminInitialSection}
        onExitAdmin={() => {
          setAdminInitialSection('admin-dashboard');
          setWorkspaceMode('customer');
        }}
        onOpenPublicSlug={(slug) => navigateToPublicSlug(slug)}
        onOpenPublicPricelist={navigateToPricelist}
        onTemplatesChanged={refreshSharedCatalog}
      />
    );
  }

  // ==================== CUSTOMER HANDLERS ====================

  const entitlement = resolveEffectiveSubscription(user, plans);
  const premiumPlan = plans.find((p) => p.tier === 'premium');
  const premiumTplCount = templates.filter((t) => t.isPremium).length;

  const handleSaveInvitation = async (updated: InvitationDoc) => {
    const safeSeo = updated.seo
      ? entitlement.limits.allowResellerMode
        ? updated.seo
        : {
            ...updated.seo,
            whiteLabelEnabled: false,
            brandName: '',
            brandUrl: '',
          }
      : undefined;
    const nextDoc: InvitationDoc = { ...updated, seo: safeSeo };
    await updateInvitationProject(nextDoc.id, {
      slug: nextDoc.slug,
      title: nextDoc.title,
      templateId: nextDoc.templateId,
      isPublished: nextDoc.isPublished,
      content: nextDoc.content,
      styleOverrides: nextDoc.styleOverrides,
      sections: nextDoc.sections,
      music: nextDoc.music,
      seo: nextDoc.seo,
    });
    setInvitations((prev) => prev.map((i) => (i.id === nextDoc.id ? nextDoc : i)));
  };

  const handleSelectTemplate = async (tpl: TemplateConfig) => {
    if (tpl.isPremium && !entitlement.limits.allowPremiumTemplates) {
      throw new Error('Template ini khusus untuk pelanggan paket Premium dan Enterprise.');
    }
    const check = await validateSubscriptionAction({
      tier: entitlement.effectiveTier,
      action: 'use_template',
      templateIsPremium: tpl.isPremium,
    }).catch(() => ({ allowed: true, reason: undefined }));
    if (!check.allowed && !entitlement.limits.allowPremiumTemplates) {
      throw new Error(check.reason || 'Upgrade ke paket Premium untuk menggunakan template ini.');
    }
    if (!activeInvitation) return;
    const prevOverrides = activeInvitation.styleOverrides || {};
    const {
      aiCustomTheme: _clearedCustom,
      aiGeneratedHtml: _clearedHtml,
      aiGeneratedCodeMeta: _clearedCodeMeta,
      ...restOverrides
    } = prevOverrides;
    const updated: InvitationDoc = {
      ...activeInvitation,
      templateId: tpl.id,
      styleOverrides: {
        ...restOverrides,
        freshAiMode: false,
      },
    };
    await handleSaveInvitation(updated);
    showToast(`Template diubah ke ${tpl.name}`);
  };

  const handleCreateInvitation = async (params: {
    groomName: string;
    brideName: string;
    slug: string;
    templateId: string;
  }) => {
    const tpl = templates.find((t) => t.id === params.templateId);
    if (invitations.length >= entitlement.limits.maxInvitations) {
      throw new Error(
        `Paket ${entitlement.effectiveTier.toUpperCase()} mendukung maksimal ${entitlement.limits.maxInvitations} proyek undangan. Upgrade untuk menambah kuota.`
      );
    }
    if (tpl?.isPremium && !entitlement.limits.allowPremiumTemplates) {
      throw new Error('Template yang dipilih memerlukan paket Premium atau Enterprise.');
    }

    const created = await createInvitationProject({
      ownerId: user.uid,
      ...params,
      isPublished: true,
    });
    setInvitations((prev) => [created, ...prev]);
    setActiveInvitationId(created.id);
    setActiveNav('digital-invitation');
    showToast(`Undangan "${created.title}" berhasil dibuat`);
  };

  const handleToggleFavoriteTemplate = async (templateId: string) => {
    const current = user.favoriteTemplates || [];
    const next = current.includes(templateId)
      ? current.filter((id) => id !== templateId)
      : [...current, templateId];
    await updateOwnUserProfile(user.uid, { favoriteTemplates: next });
    setUser((prev) => (prev ? { ...prev, favoriteTemplates: next } : prev));
  };

  const handleApplyAiStyle = async (params: {
    templateId: string;
    styleOverrides: InvitationDoc['styleOverrides'];
    applyWording: boolean;
    wording?: AiDesignResult['wording'];
    coverTagline?: string;
  }) => {
    if (!activeInvitation) return;
    const updated: InvitationDoc = {
      ...activeInvitation,
      templateId: params.templateId,
      styleOverrides: params.styleOverrides,
      content:
        params.applyWording && params.wording
          ? {
              ...activeInvitation.content,
              openingQuote: params.wording.openingQuote,
              invitationHeadline: params.wording.invitationHeadline,
              closingMessage: params.wording.closingNote,
              coverTagline: params.coverTagline || activeInvitation.content.coverTagline,
            }
          : activeInvitation.content,
    };
    await handleSaveInvitation(updated);
    showToast('Gaya AI berhasil diterapkan ke undangan Anda!');
  };

  const isAdminUser = user.role === 'admin' || user.role === 'super_admin';

  // 3. Customer SaaS Dashboard Shell
  return (
    <div className="min-h-screen w-full overflow-x-clip flex bg-[#FAF7F2] text-[#24201C]">
      {/* Dark Charcoal Navigation Sidebar (Reference Visual Direction) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#1E1B18] text-[#EAE2D6] flex flex-col border-r border-[#302B26] transition-transform lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="shrink-0 px-5 py-5 flex items-center justify-between border-b border-[#2D2823]">
          <BrandLogo size="md" variant="light" subtitle="Undangan Pernikahan" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-[#A89E92]"
            aria-label="Tutup navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 13 Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {CUSTOMER_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors text-left ${
                  active
                    ? 'bg-gradient-to-r from-[#B8894A] to-[#9E7339] text-white shadow-xs'
                    : 'text-[#C8BEB2] hover:bg-[#2A2520] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Upgrade & Role Switcher */}
        <div className="shrink-0 p-3.5 space-y-3 border-t border-[#2D2823] bg-[#1E1B18]">
          {entitlement.effectiveTier === 'free' && (
            <div className="p-3.5 rounded-xl bg-[#27231F] border border-[#3E352B] text-center space-y-2">
              <Crown className="w-5 h-5 text-[#DFBA74] mx-auto" />
              <p className="text-xs font-semibold text-[#F7EFE2]">Paket Premium</p>
              <p className="text-[11px] text-[#A89E92]">
                Buka {premiumTplCount} tema premium, CSV tamu &amp;{' '}
                {(premiumPlan?.maxGuestsPerInvitation || 500).toLocaleString('id-ID')} tamu mulai{' '}
                {formatIdr(premiumPlan?.priceIdr || 99000)}
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('billing')}
                className="w-full py-2 rounded-lg bg-[#DFBA74] hover:bg-[#CFA75E] text-[#1E1B18] text-xs font-semibold transition-colors"
              >
                Upgrade Sekarang
              </button>
            </div>
          )}

          <PWAInstallButton variant="sidebar" />

          {isAdminUser && (
            <button
              type="button"
              onClick={() => setWorkspaceMode('admin')}
              className="w-full py-2.5 px-3 rounded-xl bg-[#2D2721] hover:bg-[#3A322A] border border-[#493E32] text-[#DFBA74] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Shield className="w-4 h-4" />
              <span>Buka Panel Super Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveNav('settings')}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#2A2520] transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full bg-[#B8894A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F7EFE2] truncate">{user.displayName}</p>
              <p className="text-[11px] text-[#9E9386] capitalize truncate">
                Paket {entitlement.effectiveTier === 'free' ? 'Gratis' : entitlement.effectiveTier}
                {entitlement.isExpired ? ' (Kedaluwarsa)' : entitlement.isSuspended ? ' (Ditangguhkan)' : ''}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Contextual Top Bar */}
        <header className="h-14 px-5 bg-[#FFFDF9] border-b border-[#EAE1D3] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E4D9C7]"
              aria-label="Buka menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#756B61] truncate">
              e-Moment /{' '}
              <strong className="text-[#24201C]">
                {CUSTOMER_NAV.find((n) => n.id === activeNav)?.label}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {invitations.length > 0 && (
              <select
                value={activeInvitation?.id || ''}
                onChange={(e) => setActiveInvitationId(e.target.value)}
                aria-label="Pilih proyek undangan aktif"
                className="hidden sm:block px-3 py-1.5 rounded-xl border border-[#E4D9C7] bg-[#FAF7F2] text-xs font-medium text-[#24201C]"
              >
                {invitations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title}
                  </option>
                ))}
              </select>
            )}
            <PWAInstallButton variant="compact" />
            <NotificationBellButton
              items={notifItems}
              onMarkAllRead={() =>
                setNotifItems((prev) => prev.map((item) => ({ ...item, read: true })))
              }
              onOpenItem={(item) => {
                setNotifItems((prev) =>
                  prev.map((x) => (x.id === item.id ? { ...x, read: true } : x))
                );
                if (item.url.includes('nav=rsvp')) {
                  setActiveNav('rsvp');
                }
              }}
              onOpenSettings={() => setActiveNav('settings')}
            />
            {isAdminUser && (
              <button
                type="button"
                onClick={() => setWorkspaceMode('admin')}
                className="px-3 py-1.5 rounded-xl bg-[#1E1B18] text-[#DFBA74] text-xs font-semibold whitespace-nowrap hidden md:inline-flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" /> Super Admin
              </button>
            )}
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 min-w-0 overflow-x-clip p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {(entitlement.isExpired || entitlement.isSuspended) && activeNav !== 'billing' && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-3">
              <span>
                {entitlement.isSuspended
                  ? 'Langganan Anda sedang ditangguhkan sementara sehingga akses fitur dibatasi ke paket Gratis.'
                  : `Masa aktif paket ${entitlement.rawTier.toUpperCase()} Anda telah berakhir (${user.subscriptionExpiresAt || ''}). Fitur sementara kembali ke batas paket Gratis.`}
              </span>
              <button
                type="button"
                onClick={() => setActiveNav('billing')}
                className="px-3.5 py-1.5 rounded-lg bg-[#1E1B18] text-white font-semibold shrink-0"
              >
                Perpanjang Paket
              </button>
            </div>
          )}
          {activeNav === 'dashboard' && (
            <DashboardOverview
              user={user}
              invitations={invitations}
              activeInvitation={activeInvitation}
              templates={templates}
              guests={guests}
              rsvps={rsvps}
              baseDomain={platformSettings.baseDomain}
              onSelectInvitation={(inv) => setActiveInvitationId(inv.id)}
              onQuickSwitchTemplate={async (tplId) => {
                const tpl = templates.find((t) => t.id === tplId);
                if (!tpl) return;
                requestAppConfirm({
                  title: `Ganti Template ke "${tpl.name}"?`,
                  description:
                    'Desain undangan aktif akan diperbarui mengikuti template ini. Data mempelai, jadwal acara, dan tamu tetap tersimpan aman.',
                  confirmLabel: 'Ya, Ganti',
                  tone: 'default',
                  onConfirm: async () => {
                    try {
                      await handleSelectTemplate(tpl);
                    } catch (err) {
                      showToast(
                        err instanceof Error ? err.message : 'Perlu upgrade untuk template ini.'
                      );
                    }
                  },
                });
              }}
              onToggleSectionQuick={async (secId) => {
                if (!activeInvitation) return;
                const sec = activeInvitation.sections.find((s) => s.id === secId);
                if (!sec) return;
                const nextEnabled = !sec.enabled;
                requestAppConfirm({
                  title: nextEnabled
                    ? `Tampilkan Bagian "${sec.label}"?`
                    : `Sembunyikan Bagian "${sec.label}"?`,
                  description: nextEnabled
                    ? 'Bagian ini akan kembali ditampilkan di halaman undangan publik Anda.'
                    : 'Bagian ini tidak akan muncul di undangan publik sampai diaktifkan kembali.',
                  confirmLabel: nextEnabled ? 'Ya, Tampilkan' : 'Ya, Sembunyikan',
                  tone: nextEnabled ? 'default' : 'warning',
                  onConfirm: async () => {
                    const updated: InvitationDoc = {
                      ...activeInvitation,
                      sections: activeInvitation.sections.map((s) =>
                        s.id === secId ? { ...s, enabled: nextEnabled } : s
                      ),
                    };
                    await handleSaveInvitation(updated);
                  },
                });
              }}
              onNavigate={(sec) => setActiveNav(sec)}
              onOpenAiWithPrompt={(p) => {
                setAiInitialPrompt(p);
                setActiveNav('ai-studio');
              }}
              onOpenPublicSlug={(slug) => navigateToPublicSlug(slug)}
            />
          )}

          {(activeNav === 'my-invitations' || activeNav === 'create-invitation') && (
            <MyInvitationsView
              user={user}
              plans={plans}
              invitations={invitations}
              activeInvitation={activeInvitation}
              templates={templates}
              baseDomain={platformSettings.baseDomain}
              initialCreateOpen={activeNav === 'create-invitation'}
              onUpgradeClick={() => setActiveNav('billing')}
              onSelectAndEdit={(inv) => {
                setActiveInvitationId(inv.id);
                setActiveNav('digital-invitation');
              }}
              onCreateInvitation={handleCreateInvitation}
              onDeleteInvitation={async (invId) => {
                const target = invitations.find((i) => i.id === invId);
                requestAppConfirm({
                  title: 'Hapus Proyek Undangan?',
                  description: `Undangan "${target?.title || 'ini'}" akan dihapus permanen beserta tampilannya. Tindakan ini tidak dapat dibatalkan.`,
                  confirmLabel: 'Ya, Hapus',
                  tone: 'danger',
                  onConfirm: async () => {
                    await deleteInvitationProject(invId);
                    setInvitations((prev) => prev.filter((i) => i.id !== invId));
                    showToast('Proyek undangan telah dihapus.');
                  },
                });
              }}
              onTogglePublish={async (inv) => {
                const nextPublished = !inv.isPublished;
                requestAppConfirm({
                  title: nextPublished ? 'Publikasikan Undangan?' : 'Pindahkan ke Draf?',
                  description: nextPublished
                    ? `Undangan "${inv.title}" akan tampil publik melalui /i/${inv.slug}.`
                    : `Undangan "${inv.title}" akan disembunyikan sementara dari tautan publik.`,
                  confirmLabel: nextPublished ? 'Ya, Publikasikan' : 'Ya, Jadikan Draf',
                  tone: nextPublished ? 'success' : 'warning',
                  onConfirm: async () => {
                    await handleSaveInvitation({ ...inv, isPublished: nextPublished });
                    showToast(
                      inv.isPublished ? 'Dipindahkan ke Draf.' : 'Undangan berhasil dipublikasikan!'
                    );
                  },
                });
              }}
              onOpenPublicSlug={(slug) => navigateToPublicSlug(slug)}
            />
          )}

          {activeNav === 'templates' && (
            <TemplateGalleryView
              templates={templates}
              user={user}
              plans={plans}
              activeInvitation={activeInvitation}
              onToggleFavorite={handleToggleFavoriteTemplate}
              onSelectTemplate={handleSelectTemplate}
              onUpgradeClick={() => setActiveNav('billing')}
            />
          )}

          {activeNav === 'ai-studio' && (
            <AiDesignStudioView
              user={user}
              plans={plans}
              initialPrompt={aiInitialPrompt}
              activeInvitation={activeInvitation}
              templates={templates}
              onApplyAiStyle={handleApplyAiStyle}
              onUpgradeClick={() => setActiveNav('billing')}
            />
          )}

          {activeNav === 'digital-invitation' && (
            <InvitationEditorView
              invitation={activeInvitation}
              templates={templates}
              canUseWhiteLabel={entitlement.limits.allowResellerMode}
              onSaveInvitation={handleSaveInvitation}
              onOpenPublicSlug={(slug) => navigateToPublicSlug(slug)}
              onCreateNew={() => setActiveNav('create-invitation')}
            />
          )}

          {activeNav === 'guests' && (
            <GuestManagementView
              user={user}
              plans={plans}
              activeInvitation={activeInvitation}
              guests={guests}
              onRefreshGuests={async () => {
                if (activeInvitation) {
                  const list = await fetchInvitationGuests(activeInvitation.id, user.uid);
                  setGuests(list);
                }
              }}
              onUpgradeClick={() => setActiveNav('billing')}
            />
          )}

          {activeNav === 'rsvp' && (
            <RsvpManagementView
              activeInvitation={activeInvitation}
              rsvps={rsvps}
              wishes={wishes}
              onRefresh={async () => {
                await loadInvitationSubdata(activeInvitation, user.uid);
              }}
            />
          )}

          {activeNav === 'gallery' && (
            <PhotoGalleryView
              user={user}
              activeInvitation={activeInvitation}
              mediaItems={mediaItems}
              onRefreshMedia={async () => {
                const m = await fetchUserMedia(user.uid);
                setMediaItems(m);
              }}
              onAttachPhotoToInvitation={async (url) => {
                if (!activeInvitation) return;
                const photos = Array.from(new Set([...(activeInvitation.content.galleryPhotos || []), url]));
                await handleSaveInvitation({
                  ...activeInvitation,
                  content: { ...activeInvitation.content, galleryPhotos: photos },
                });
                showToast('Foto ditambahkan ke galeri undangan.');
              }}
              onRemovePhotoFromInvitation={async (url) => {
                if (!activeInvitation) return;
                requestAppConfirm({
                  title: 'Lepas Foto dari Undangan?',
                  description:
                    'Foto ini akan dihapus dari galeri undangan aktif, namun tetap tersimpan di pustaka media Anda.',
                  confirmLabel: 'Ya, Lepas',
                  tone: 'warning',
                  onConfirm: async () => {
                    const photos = (activeInvitation.content.galleryPhotos || []).filter(
                      (p) => p !== url
                    );
                    await handleSaveInvitation({
                      ...activeInvitation,
                      content: { ...activeInvitation.content, galleryPhotos: photos },
                    });
                    showToast('Foto dilepas dari galeri undangan.');
                  },
                });
              }}
            />
          )}

          {activeNav === 'analytics' && (
            <AnalyticsView
              invitations={invitations}
              guests={guests}
              rsvps={rsvps}
              wishes={wishes}
            />
          )}

          {activeNav === 'billing' && (
            <SubscriptionBillingView
              user={user}
              plans={plans}
              platformSettings={platformSettings}
            />
          )}

          {activeNav === 'affiliate' && (
            <AffiliateProgramView
              user={user}
              platformSettings={platformSettings}
            />
          )}

          {activeNav === 'settings' && (
            <AccountSettingsView
              user={user}
              onProfileUpdated={(name) => setUser((prev) => (prev ? { ...prev, displayName: name } : prev))}
              notifPrefs={notifPrefs}
              onChangeNotifPrefs={handleChangeNotifPrefs}
              onNotifyToast={showToast}
              onSignOut={() =>
                requestAppConfirm({
                  title: 'Keluar dari Akun?',
                  description: 'Pastikan seluruh perubahan yang sedang diedit sudah disimpan.',
                  confirmLabel: 'Ya, Keluar',
                  tone: 'warning',
                  onConfirm: () => signOutUser(),
                })
              }
            />
          )}

          {activeNav === 'help' && <HelpCenterView user={user} />}
        </main>
      </div>

      {/* Subtle Floating Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-[calc(100vw-2.5rem)] px-4 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-medium shadow-lg border border-[#3E352B]">
          {toast}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Ya, Lanjutkan'}
        tone={confirmState?.tone || 'default'}
        busy={confirmBusy}
        onConfirm={executeAppConfirm}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
