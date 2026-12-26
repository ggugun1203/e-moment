import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Camera,
  Cpu,
  CreditCard,
  FileText,
  Film,
  Globe,
  Handshake,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  Music,
  Package,
  ScrollText,
  Search,
  Shield,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  AdminNavSection,
  AffiliateCodeDoc,
  AffiliateCommissionDoc,
  AffiliatePayoutDoc,
  AffiliateProfileDoc,
  AiProviderDoc,
  AiUsageLogDoc,
  CouponDoc,
  InvitationDoc,
  MediaAssetDoc,
  PaymentDoc,
  PlatformSettingDoc,
  SubscriptionPlanDoc,
  SupportTicketDoc,
  SystemLogDoc,
  TemplateConfig,
  UserProfile,
} from '../../types';
import {
  adminFetchAiProviders,
  adminFetchAiUsageLogs,
  adminFetchAllAffiliateCodes,
  adminFetchAllAffiliateCommissions,
  adminFetchAllAffiliatePayouts,
  adminFetchAllAffiliates,
  adminFetchAllCoupons,
  adminFetchAllInvitations,
  adminFetchAllMedia,
  adminFetchAllPayments,
  adminFetchAllTemplates,
  adminFetchAllTickets,
  adminFetchSystemLogs,
  adminListAdminRoles,
  adminListUsers,
  fetchPublicPlatformSettings,
  fetchSubscriptionPlans,
} from '../../services/firestoreService';
import { DEFAULT_PLATFORM_SETTINGS } from '../../data/defaultData';
import { BrandLogo } from '../ui/BrandLogo';
import {
  AdminAiProviderManagement,
  AdminAiUsageMonitoring,
  AdminDashboardOverview,
  AdminInvitationManagement,
  AdminTemplateManagement,
  AdminUserManagement,
} from './AdminCoreModules';
import {
  AdminCouponsView,
  AdminOpsModules,
  AdminPaymentsAndSubs,
  AdminPricingPackages,
  AdminWebsiteAndSeo,
} from './AdminCommerceAndOpsModules';
import { AdminAffiliateModule } from './AdminAffiliateModule';
import { AdminPromoVideoStudio } from './AdminPromoVideoStudio';
import { AdminBlogManager } from './AdminBlogManager';
import { AdminMusicLibrary } from './AdminMusicLibrary';
import { AdminPricelistManager } from './AdminPricelistManager';
import { AdminOrderSubmissionsModule } from './AdminOrderSubmissionsModule';
import { LuxuryLoader } from '../ui/LuxuryLoader';

interface SuperAdminShellProps {
  user: UserProfile;
  initialSection?: AdminNavSection;
  onExitAdmin: () => void;
  onOpenPublicSlug: (slug: string) => void;
  onOpenPublicPricelist: () => void;
  onTemplatesChanged: () => Promise<void>;
}

const ADMIN_NAV_ITEMS: Array<{ id: AdminNavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'admin-dashboard', label: 'Dasbor Admin', icon: LayoutDashboard },
  { id: 'admin-users', label: 'Manajemen Pengguna', icon: Users },
  { id: 'admin-invitations', label: 'Manajemen Undangan', icon: Heart },
  { id: 'admin-orders', label: 'Form Order & Pesanan', icon: ShoppingBag },
  { id: 'admin-templates', label: 'Manajemen Template', icon: Layers },
  { id: 'admin-pricelist', label: 'Pricelist Giymic Potret', icon: Camera },
  { id: 'admin-promo-video', label: 'Kit Shopee & Studio Video', icon: Film },
  { id: 'admin-ai-providers', label: 'Penyedia AI', icon: Cpu },
  { id: 'admin-ai-usage', label: 'Pemantauan AI', icon: Activity },
  { id: 'admin-subscriptions', label: 'Manajemen Langganan', icon: Package },
  { id: 'admin-payments', label: 'Verifikasi Pembayaran', icon: CreditCard },
  { id: 'admin-pricing', label: 'Harga & Paket', icon: BarChart3 },
  { id: 'admin-coupons', label: 'Kupon & Promo', icon: Tag },
  { id: 'admin-affiliates', label: 'Afiliasi & Komisi (30%)', icon: Handshake },
  { id: 'admin-transactions', label: 'Laporan Transaksi', icon: FileText },
  { id: 'admin-website', label: 'Pengaturan Situs', icon: Globe },
  { id: 'admin-seo', label: 'Manajemen SEO', icon: Search },
  { id: 'admin-blog', label: 'Blog & Jadwal Artikel', icon: BookOpen },
  { id: 'admin-music', label: 'Perpustakaan Musik', icon: Music },
  { id: 'admin-media', label: 'Pustaka Media', icon: ImageIcon },
  { id: 'admin-support', label: 'Bantuan & Keluhan', icon: LifeBuoy },
  { id: 'admin-logs', label: 'Log Sistem', icon: ScrollText },
  { id: 'admin-roles', label: 'Peran & Hak Akses Admin', icon: Shield },
];

export const SuperAdminShell: React.FC<SuperAdminShellProps> = ({
  user,
  initialSection = 'admin-dashboard',
  onExitAdmin,
  onOpenPublicSlug,
  onOpenPublicPricelist,
  onTemplatesChanged,
}) => {
  const [section, setSection] = useState<AdminNavSection>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invitations, setInvitations] = useState<InvitationDoc[]>([]);
  const [templates, setTemplates] = useState<TemplateConfig[]>([]);
  const [providers, setProviders] = useState<AiProviderDoc[]>([]);
  const [aiLogs, setAiLogs] = useState<AiUsageLogDoc[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanDoc[]>([]);
  const [payments, setPayments] = useState<PaymentDoc[]>([]);
  const [coupons, setCoupons] = useState<CouponDoc[]>([]);
  const [settings, setSettings] = useState<PlatformSettingDoc>(DEFAULT_PLATFORM_SETTINGS);
  const [mediaItems, setMediaItems] = useState<MediaAssetDoc[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [logs, setLogs] = useState<SystemLogDoc[]>([]);
  const [adminRoles, setAdminRoles] = useState<
    Array<{ uid: string; email: string; role: 'admin' | 'super_admin'; permissions?: string[] }>
  >([]);
  const [affiliates, setAffiliates] = useState<AffiliateProfileDoc[]>([]);
  const [affiliateCodes, setAffiliateCodes] = useState<AffiliateCodeDoc[]>([]);
  const [affiliateCommissions, setAffiliateCommissions] = useState<AffiliateCommissionDoc[]>([]);
  const [affiliatePayouts, setAffiliatePayouts] = useState<AffiliatePayoutDoc[]>([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [u, inv, tpl, prov, al, pl, pay, cpn, st, med, tkt, lg, adm, aff, affC, affComm, affPay] =
        await Promise.all([
          adminListUsers(),
          adminFetchAllInvitations(),
          adminFetchAllTemplates(),
          adminFetchAiProviders(),
          adminFetchAiUsageLogs(),
          fetchSubscriptionPlans(),
          adminFetchAllPayments(),
          adminFetchAllCoupons(),
          fetchPublicPlatformSettings(),
          adminFetchAllMedia(),
          adminFetchAllTickets(),
          adminFetchSystemLogs(),
          adminListAdminRoles(),
          adminFetchAllAffiliates().catch(() => [] as AffiliateProfileDoc[]),
          adminFetchAllAffiliateCodes().catch(() => [] as AffiliateCodeDoc[]),
          adminFetchAllAffiliateCommissions().catch(() => [] as AffiliateCommissionDoc[]),
          adminFetchAllAffiliatePayouts().catch(() => [] as AffiliatePayoutDoc[]),
        ]);
      setUsers(u);
      setInvitations(inv);
      setTemplates(tpl);
      setProviders(prov);
      setAiLogs(al);
      setPlans(pl);
      setPayments(pay);
      setCoupons(cpn);
      setSettings(st);
      setMediaItems(med);
      setTickets(tkt);
      setLogs(lg);
      setAdminRoles(adm);
      setAffiliates(aff);
      setAffiliateCodes(affC);
      setAffiliateCommissions(affComm);
      setAffiliatePayouts(affPay);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  // Strict RBAC guard
  if (user.role !== 'admin' && user.role !== 'super_admin') {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
        <div className="max-w-md bg-[#FFFDF9] border border-[#E6DCCB] rounded-2xl p-8 text-center">
          <h2 className="font-serif text-xl font-semibold text-[#24201C] mb-2">Akses Dibatasi</h2>
          <p className="text-sm text-[#756B61] mb-5">
            Diperlukan hak akses administrator untuk membuka Panel Super Admin e-Moment.
          </p>
          <button
            type="button"
            onClick={onExitAdmin}
            className="px-5 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold"
          >
            Kembali ke Dasbor Pelanggan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#24201C]">
      {/* Dark Charcoal Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#181614] text-[#EAE2D6] flex flex-col border-r border-[#2E2924] transition-transform lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0 px-5 py-5 border-b border-[#2B2621] flex items-center justify-between">
          <BrandLogo size="md" variant="gold" subtitle="Konsol Super Admin" />
          <button type="button" onClick={() => setMobileMenu(false)} className="lg:hidden text-[#A89E92]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenu(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition-colors text-left ${
                  active
                    ? 'bg-[#B8894A] text-white'
                    : 'text-[#C6BCB0] hover:bg-[#26221E] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="shrink-0 p-3 border-t border-[#2B2621] bg-[#181614]">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full py-2.5 px-3 rounded-xl bg-[#27231F] hover:bg-[#332E29] text-xs font-medium text-[#EAE2D6] flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#DFBA74]" />
            <span>Dasbor Pelanggan</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-5 bg-[#FFFDF9] border-b border-[#EAE1D3] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E4D9C7]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-[#756B61]">
              Super Admin /{' '}
              <strong className="text-[#24201C]">
                {ADMIN_NAV_ITEMS.find((i) => i.id === section)?.label}
              </strong>
            </span>
          </div>
          <div className="text-xs text-[#595047] truncate">
            {user.displayName} ({user.role === 'super_admin' ? 'Super Admin' : 'Admin'})
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 overflow-y-auto max-w-[1440px] w-full mx-auto">
          {loading ? (
            <LuxuryLoader
              variant="compact"
              kicker="Konsol Super Admin"
              title="Memuat Data Platform"
            />
          ) : (
            <>
              {section === 'admin-dashboard' && (
                <AdminDashboardOverview
                  users={users}
                  invitations={invitations}
                  payments={payments}
                  aiLogs={aiLogs}
                />
              )}
              {section === 'admin-users' && (
                <AdminUserManagement actor={user} users={users} onRefresh={loadAll} />
              )}
              {section === 'admin-invitations' && (
                <AdminInvitationManagement
                  actor={user}
                  invitations={invitations}
                  onOpenPublicSlug={onOpenPublicSlug}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-orders' && (
                <AdminOrderSubmissionsModule
                  actor={user}
                  platformSettings={settings}
                  onOpenPublicSlug={onOpenPublicSlug}
                  onRefreshParent={loadAll}
                />
              )}
              {section === 'admin-templates' && (
                <AdminTemplateManagement
                  actor={user}
                  templates={templates}
                  onRefresh={async () => {
                    await loadAll();
                    await onTemplatesChanged();
                  }}
                />
              )}
              {section === 'admin-promo-video' && (
                <AdminPromoVideoStudio templates={templates} platformSettings={settings} />
              )}
              {section === 'admin-ai-providers' && (
                <AdminAiProviderManagement actor={user} providers={providers} onRefresh={loadAll} />
              )}
              {section === 'admin-ai-usage' && (
                <AdminAiUsageMonitoring aiLogs={aiLogs} onRefresh={loadAll} />
              )}
              {section === 'admin-subscriptions' && (
                <AdminPaymentsAndSubs
                  mode="subscriptions"
                  actor={user}
                  users={users}
                  payments={payments}
                  plans={plans}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-payments' && (
                <AdminPaymentsAndSubs
                  mode="payments"
                  actor={user}
                  users={users}
                  payments={payments}
                  plans={plans}
                  platformSettings={settings}
                  onEditPaymentInfo={() => setSection('admin-website')}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-transactions' && (
                <AdminPaymentsAndSubs
                  mode="transactions"
                  actor={user}
                  users={users}
                  payments={payments}
                  plans={plans}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-pricing' && (
                <AdminPricingPackages
                  actor={user}
                  plans={plans}
                  onRefresh={async () => {
                    await loadAll();
                    await onTemplatesChanged();
                  }}
                />
              )}
              {section === 'admin-coupons' && (
                <AdminCouponsView coupons={coupons} onRefresh={loadAll} />
              )}
              {section === 'admin-affiliates' && (
                <AdminAffiliateModule
                  actor={user}
                  affiliates={affiliates}
                  affiliateCodes={affiliateCodes}
                  commissions={affiliateCommissions}
                  payouts={affiliatePayouts}
                  platformSettings={settings}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-website' && (
                <AdminWebsiteAndSeo
                  mode="website"
                  settings={settings}
                  onRefresh={async () => {
                    await loadAll();
                    await onTemplatesChanged();
                  }}
                />
              )}
              {section === 'admin-seo' && (
                <AdminWebsiteAndSeo mode="seo" settings={settings} onRefresh={loadAll} />
              )}
              {section === 'admin-blog' && <AdminBlogManager />}
              {section === 'admin-music' && <AdminMusicLibrary actor={user} />}
              {section === 'admin-pricelist' && (
                <AdminPricelistManager
                  actor={user}
                  onOpenPublicPricelist={onOpenPublicPricelist}
                />
              )}
              {section === 'admin-media' && (
                <AdminOpsModules
                  mode="media"
                  mediaItems={mediaItems}
                  tickets={tickets}
                  logs={logs}
                  adminRoles={adminRoles}
                  users={users}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-support' && (
                <AdminOpsModules
                  mode="support"
                  mediaItems={mediaItems}
                  tickets={tickets}
                  logs={logs}
                  adminRoles={adminRoles}
                  users={users}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-logs' && (
                <AdminOpsModules
                  mode="logs"
                  mediaItems={mediaItems}
                  tickets={tickets}
                  logs={logs}
                  adminRoles={adminRoles}
                  users={users}
                  onRefresh={loadAll}
                />
              )}
              {section === 'admin-roles' && (
                <AdminOpsModules
                  mode="roles"
                  mediaItems={mediaItems}
                  tickets={tickets}
                  logs={logs}
                  adminRoles={adminRoles}
                  users={users}
                  onRefresh={loadAll}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
