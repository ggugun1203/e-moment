export type UserRole = 'customer' | 'admin' | 'super_admin';
export type SubscriptionTier = 'free' | 'premium' | 'enterprise';
export type SubscriptionStatus = 'active' | 'expired' | 'suspended' | 'trial';

export type TemplateCategory =
  | 'Classic'
  | 'Luxury'
  | 'Minimalist'
  | 'Floral'
  | 'Rustic'
  | 'Botanical'
  | 'Traditional'
  | 'Islamic'
  | 'Modern'
  | 'Cultural Heritage';

export type HeroLayoutVariant =
  | 'framed-arch'
  | 'royal-crest'
  | 'minimal-monogram'
  | 'floral-wreath'
  | 'rustic-postcard'
  | 'botanical-split'
  | 'javanese-heritage'
  | 'islamic-mihrab'
  | 'editorial-magazine'
  | 'cultural-medallion'
  | 'sand-botanical'
  | 'misty-sage-highland'
  | 'misty-sakura-garden'
  | 'misty-azure-hydrangea'
  | 'misty-lavender-valley'
  | 'misty-amber-autumn'
  | 'misty-terracotta-oasis'
  | 'misty-emerald-terrace'
  | 'misty-glacier-fjord'
  | 'misty-twilight-alpine'
  | 'batak-ulos-ribbon'
  | 'sage-watercolor-deck'
  | 'noir-aysha-spotlight'
  | 'ivory-lantern-arch'
  | 'phinisi-blush-ribbon'
  | 'carousel-cinema-noir'
  | 'carousel-polaroid-story'
  | 'carousel-editorial-vogue'
  | 'carousel-3d-coverflow'
  | 'carousel-atelier-arch'
  | 'korean-romance'
  | 'fullbleed-modern'
  | 'riviera-editorial'
  | 'dark-boho'
  | 'velvet-burgundy'
  | 'porcelain-celadon'
  | 'terracotta-desert'
  | 'midnight-celestial';

export type OrnamentMotif =
  | 'white-roses'
  | 'gold-filigree'
  | 'minimal-line'
  | 'blush-petals'
  | 'rustic-wreath'
  | 'olive-botanical'
  | 'batik-corner'
  | 'islamic-arch'
  | 'editorial-rule'
  | 'songket-crest'
  | 'garden-butterfly'
  | 'botanical-petals';

export type AnimationPreset =
  | 'fade-up'
  | 'floral-drift'
  | 'royal-reveal'
  | 'slide-right'
  | 'slide-left'
  | 'zoom-soft'
  | 'curtain-rise'
  | 'minimal-clean';

export interface TemplateConfig {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  thumbnail: string;
  previewImage: string;
  isPremium: boolean;
  isPublished: boolean;
  theme: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    mutedText: string;
    accent: string;
    border: string;
    isDark: boolean;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    accentFont: string;
    headingScale: 'classic' | 'grand' | 'minimal';
  };
  background: {
    pattern: 'linen' | 'botanical' | 'velvet' | 'arch' | 'dots' | 'none';
    imageUrl?: string;
    overlayOpacity: number;
  };
  decorations: {
    motif: OrnamentMotif;
    frameStyle: 'arch' | 'double-line' | 'floral-corner' | 'minimal' | 'ornate-gold';
    dividerStyle: 'flourish' | 'diamond' | 'botanical' | 'hairline';
  };
  layout: {
    heroVariant: HeroLayoutVariant;
    cardRadius: string;
    spacing: 'airy' | 'balanced' | 'compact';
    alignment: 'center' | 'editorial';
  };
  animation: {
    preset: AnimationPreset;
    durationMs: number;
  };
  responsive: {
    maxContentWidth: string;
    mobilePadding: string;
  };
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SectionType =
  | 'splash'
  | 'couple_intro'
  | 'profiles'
  | 'parents'
  | 'wedding_date'
  | 'ceremony'
  | 'reception'
  | 'countdown'
  | 'love_story'
  | 'gallery'
  | 'location'
  | 'maps'
  | 'music'
  | 'rsvp'
  | 'guestbook'
  | 'wishes'
  | 'gift'
  | 'qrcode'
  | 'whatsapp_share'
  | 'closing';

export interface InvitationSectionConfig {
  id: SectionType;
  label: string;
  enabled: boolean;
  order: number;
}

export interface LoveStoryItem {
  id: string;
  year: string;
  title: string;
  description: string;
  photoUrl?: string;
}

export type StoryPhotoMode = 'single-cover' | 'per-story' | 'none';

export interface GiftAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface InvitationContent {
  groomName: string;
  groomFullName: string;
  groomBio: string;
  groomFather: string;
  groomMother: string;
  groomInstagram: string;
  groomPhoto: string;
  brideName: string;
  brideFullName: string;
  brideBio: string;
  brideFather: string;
  brideMother: string;
  brideInstagram: string;
  bridePhoto: string;
  coverTagline: string;
  openingQuote: string;
  openingQuoteSource: string;
  invitationHeadline: string;
  weddingDateIso: string; // YYYY-MM-DDTHH:mm
  ceremonyTitle: string;
  ceremonyDate: string;
  ceremonyTime: string;
  ceremonyVenue: string;
  ceremonyAddress: string;
  receptionTitle: string;
  receptionDate: string;
  receptionTime: string;
  receptionVenue: string;
  receptionAddress: string;
  mapsQuery: string;
  mapsUrl: string;
  coverPhoto: string;
  hidePhotos?: boolean;
  galleryPhotos: string[];
  loveStory: LoveStoryItem[];
  storyPhotoMode?: StoryPhotoMode;
  storyCoverPhoto?: string;
  giftNote: string;
  giftAccounts: GiftAccount[];
  closingMessage: string;
  closingSignature: string;
}

export type ProfileBlockStyle =
  | 'ogee-medallion'
  | 'sand-botanical-cards'
  | 'full-photo-card'
  | 'arch-sanctuary'
  | 'editorial-split'
  | 'polaroid-tilt'
  | 'diamond-crest'
  | 'overlap-showcase'
  | 'botanical-oval'
  | 'classic-circle';

export type CountdownBlockStyle =
  | 'sand-colon-bar'
  | 'arch-capsule'
  | 'royal-grid'
  | 'editorial-strip'
  | 'botanical-pill'
  | 'photo-banner';

export type EventBlockStyle =
  | 'highland-chapel-card'
  | 'arched-sanctuary'
  | 'gilded-plaque'
  | 'editorial-ledger'
  | 'garden-card'
  | 'postcard-stamp'
  | 'photo-backdrop-card';

export type StoryBlockStyle =
  | 'highland-dome-story'
  | 'sand-story-spray'
  | 'vertical-timeline'
  | 'editorial-chapters'
  | 'royal-chronicle'
  | 'postcard-notes'
  | 'photo-magazine';

export type GalleryBlockStyle =
  | 'sand-journal-grid'
  | 'arched-mosaic'
  | 'editorial-filmstrip'
  | 'polaroid-keepsake'
  | 'gilded-gallery'
  | 'masonry-showcase';

export interface SectionBackgroundConfig {
  imageUrl: string;
  overlayTone: 'dark' | 'light' | 'theme';
  overlayOpacity: number; // 0.35 - 0.85
  blurPx?: number; // 0 - 8
}

export type FontWeightPreset = 'light' | 'normal' | 'medium' | 'semibold' | 'bold';

export type AiHeroComposition =
  | 'carousel-spotlight'
  | 'carousel-arch-frame'
  | 'carousel-polaroid-stack'
  | 'carousel-editorial-cover'
  | 'royal-crested-stage'
  | 'split-editorial-cover'
  | 'floating-glass-portrait'
  | 'arch-sanctuary';

export type AiCarouselStyle =
  | 'luxury-gold-stage'
  | 'floating-polaroid'
  | 'editorial-spread'
  | 'coverflow-3d'
  | 'arch-atelier';

export type AiHeroFrameShape =
  | 'double-gold-rect'
  | 'scalloped-arch'
  | 'oval-medallion'
  | 'full-bleed-filigree'
  | 'editorial-border';

export type AiCardSurfaceStyle =
  | 'smoked-glass'
  | 'gilded-obsidian'
  | 'soft-translucent'
  | 'editorial-hairline'
  | 'alabaster-card';

export interface AiSectionKickers {
  heroKicker: string;
  quoteKicker: string;
  coupleKicker: string;
  coupleTitle: string;
  eventsKicker: string;
  eventsTitle: string;
  storyKicker: string;
  galleryKicker: string;
  rsvpKicker: string;
  giftKicker: string;
}

export interface AiCustomThemeSpec {
  themeId: string;
  heroComposition: AiHeroComposition;
  usesPhotoCarousel: boolean;
  carouselStyle: AiCarouselStyle;
  heroFrameShape: AiHeroFrameShape;
  cardSurfaceStyle: AiCardSurfaceStyle;
  cardRadius: string;
  profileStyle: ProfileBlockStyle;
  countdownStyle: CountdownBlockStyle;
  eventStyle: EventBlockStyle;
  storyStyle: StoryBlockStyle;
  galleryStyle: GalleryBlockStyle;
  ambientEffect: 'gold-dust' | 'falling-petals' | 'soft-glow' | 'minimal';
  navStyle: 'floating-pill' | 'sticky-dock' | 'floating-orb' | 'hamburger-drawer';
  sectionKickers: AiSectionKickers;
  sectionOrder?: SectionType[];
}

export interface InvitationStyleOverrides {
  freshAiMode?: boolean;
  aiCustomTheme?: AiCustomThemeSpec;
  aiGeneratedHtml?: string;
  aiGeneratedCodeMeta?: {
    provider: string;
    model: string;
    conceptTitle: string;
    generatedAt: string;
  };
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  displayFont?: string;
  bodyFont?: string;
  headingWeight?: FontWeightPreset;
  bodyWeight?: 'normal' | 'medium' | 'semibold';
  spacing?: 'airy' | 'balanced' | 'compact';
  ornamentMotif?: OrnamentMotif;
  animationPreset?: AnimationPreset;
  backgroundImage?: string;
  profileStyle?: ProfileBlockStyle;
  countdownStyle?: CountdownBlockStyle;
  eventStyle?: EventBlockStyle;
  storyStyle?: StoryBlockStyle;
  galleryStyle?: GalleryBlockStyle;
  sectionBackgrounds?: Partial<Record<SectionType, SectionBackgroundConfig>>;
}

export interface InvitationDoc {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  templateId: string;
  isPublished: boolean;
  content: InvitationContent;
  styleOverrides?: InvitationStyleOverrides;
  sections: InvitationSectionConfig[];
  music?: {
    enabled: boolean;
    trackId?: string;
    trackTitle: string;
    artist: string;
    autoplayOnOpen: boolean;
    sourceType?: 'library' | 'upload' | 'url';
    audioUrl?: string;
  };
  seo?: {
    metaTitle: string;
    metaDescription: string;
    ogImage?: string;
    whiteLabelEnabled?: boolean;
    brandName?: string;
    brandUrl?: string;
    hideWatermark?: boolean;
  };
  viewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuestDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  name: string;
  phone?: string;
  category: string;
  invitationStatus: 'not_sent' | 'sent' | 'opened';
  rsvpStatus: 'attending' | 'not_attending' | 'pending';
  attendeesCount: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RsvpDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  guestName: string;
  phone?: string;
  status: 'attending' | 'not_attending' | 'pending';
  attendeesCount: number;
  session?: string;
  message?: string;
  createdAt?: unknown;
}

export interface WishDoc {
  id: string;
  invitationId: string;
  ownerId: string;
  isPublic: boolean;
  authorName: string;
  relation?: string;
  message: string;
  attendanceBadge?: 'attending' | 'not_attending' | 'pending';
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt?: string;
  favoriteTemplates?: string[];
  referredByCode?: string;
  referredByUid?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionPlanDoc {
  id: string;
  tier: SubscriptionTier;
  name: string;
  tagline?: string;
  priceIdr: number;
  priceUsd?: number;
  durationDays: number;
  maxInvitations: number;
  maxGuestsPerInvitation: number;
  allowPremiumTemplates: boolean;
  allowAiStudio: boolean;
  allowResellerMode?: boolean;
  features?: string[];
  updatedAt?: unknown;
}

export interface PaymentDoc {
  id: string;
  userId: string;
  userEmail?: string;
  planId: string;
  targetTier: SubscriptionTier;
  method: 'bank_transfer' | 'qris' | 'gateway';
  amountIdr: number;
  couponCode?: string;
  referralCode?: string;
  referredByUid?: string;
  referenceNote?: string;
  status: 'pending' | 'verified' | 'rejected' | 'refunded';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateProfileDoc {
  uid: string;
  referralCode: string;
  displayName: string;
  email: string;
  whatsapp?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  commissionRatePercent: number;
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateCodeDoc {
  code: string;
  affiliateUid: string;
  displayName: string;
  commissionRatePercent: number;
  isActive: boolean;
  clicksCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliateCommissionDoc {
  id: string;
  affiliateUid: string;
  affiliateCode: string;
  paymentId: string;
  buyerUid: string;
  buyerLabel: string;
  planTier: SubscriptionTier;
  grossAmountIdr: number;
  commissionRatePercent: number;
  commissionAmountIdr: number;
  status: 'approved' | 'paid' | 'cancelled';
  payoutId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliatePayoutDoc {
  id: string;
  affiliateUid: string;
  affiliateName: string;
  affiliateCode: string;
  amountIdr: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  status: 'pending' | 'processing' | 'paid' | 'rejected';
  adminNote?: string;
  proofReference?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CouponDoc {
  id: string;
  code: string;
  discountPercent: number;
  isActive: boolean;
  maxUses: number;
  usedCount: number;
  expiresAt?: string;
  createdAt?: unknown;
}

export interface AiProviderDoc {
  id: string;
  name: string;
  providerType: 'cloudflare' | 'gemini' | 'openai_compatible' | 'stability' | 'custom';
  endpoint?: string;
  secretEnvRef?: string;
  textModel: string;
  imageModel?: string;
  status: 'active' | 'standby' | 'disabled';
  dailyLimit: number;
  priority: number;
  isFallback: boolean;
  updatedAt?: unknown;
}

export interface AiUsageLogDoc {
  id: string;
  userId: string;
  providerId: string;
  model: string;
  promptSummary: string;
  mode: 'live_api' | 'demo_mode';
  status: 'success' | 'error';
  estimatedCostUsd: number;
  createdAt?: unknown;
}

export interface SupportTicketDoc {
  id: string;
  userId: string;
  userEmail?: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAssetDoc {
  id: string;
  ownerId: string;
  invitationId?: string;
  title: string;
  url: string;
  category: string;
  createdAt?: unknown;
}

export type MusicTrackCategory =
  | 'Romantic'
  | 'Piano'
  | 'Acoustic'
  | 'Classic'
  | 'Islamic'
  | 'Traditional';

export interface MusicTrackDoc {
  id: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformSettingDoc {
  id: string;
  siteName: string;
  baseDomain: string;
  seoTitle: string;
  seoDescription: string;
  supportWhatsapp?: string;
  bankTransferInfo?: string;
  maintenanceMode?: boolean;
  updatedAt?: unknown;
}

export interface SystemLogDoc {
  id: string;
  actorUid: string;
  actorEmail?: string;
  level: 'info' | 'warning' | 'error';
  action: string;
  details: string;
  createdAt?: unknown;
}

export interface AiDesignResult {
  mode: 'live_api' | 'demo_mode';
  provider: string;
  model: string;
  estimatedCostUsd: number;
  conceptTitle: string;
  conceptSummary: string;
  recommendedTemplateId: string;
  palette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    accent: string;
  };
  typography: {
    displayFont: string;
    bodyFont: string;
    styleNote: string;
  };
  background: {
    type: 'ivory-linen' | 'floral-wash' | 'dark-velvet' | 'botanical-mist' | 'minimal-paper';
    description: string;
  };
  decorative: {
    ornament: OrnamentMotif;
    description: string;
  };
  layout: {
    heroStyle: string;
    spacing: 'airy' | 'balanced' | 'compact';
    suggestedOrder: string[];
  };
  animation: AnimationPreset;
  wording: {
    openingQuote: string;
    invitationHeadline: string;
    ceremonyLead: string;
    closingNote: string;
  };
  coverDesign: {
    monogramStyle: string;
    tagline: string;
    ctaLabel: string;
  };
  customTheme?: AiCustomThemeSpec;
}

export interface AiThemeCodeResult {
  mode: 'live_api' | 'demo_mode';
  provider: string;
  model: string;
  html: string;
  conceptTitle: string;
  estimatedCostUsd: number;
}

export type CustomerNavSection =
  | 'dashboard'
  | 'my-invitations'
  | 'create-invitation'
  | 'templates'
  | 'ai-studio'
  | 'digital-invitation'
  | 'guests'
  | 'rsvp'
  | 'gallery'
  | 'analytics'
  | 'billing'
  | 'affiliate'
  | 'settings'
  | 'help';

export type AdminNavSection =
  | 'admin-dashboard'
  | 'admin-users'
  | 'admin-invitations'
  | 'admin-templates'
  | 'admin-promo-video'
  | 'admin-ai-providers'
  | 'admin-ai-usage'
  | 'admin-subscriptions'
  | 'admin-payments'
  | 'admin-pricing'
  | 'admin-coupons'
  | 'admin-affiliates'
  | 'admin-transactions'
  | 'admin-website'
  | 'admin-seo'
  | 'admin-blog'
  | 'admin-music'
  | 'admin-pricelist'
  | 'admin-media'
  | 'admin-orders'
  | 'admin-support'
  | 'admin-logs'
  | 'admin-roles';

export type PricelistCategory = 'pernikahan' | 'lamaran';

export interface PricelistPackageItem {
  id: string;
  category: PricelistCategory;
  name: string;
  categoryPrefix: string;
  badgeLabel?: string;
  subtitle: string;
  originalPriceIdr?: number;
  priceIdr: number;
  unitLabel: string;
  idealForNote?: string;
  features: string[];
  highlighted?: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface PricelistAddonItem {
  id: string;
  name: string;
  tag?: string;
  priceIdr: number;
  unitLabel: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
}

export interface VendorPricelistDoc {
  id: string;
  brandName: string;
  tagline: string;
  headline: string;
  subtitle: string;
  whatsappNumber: string;
  instagramHandle?: string;
  locationLabel?: string;
  footerNote?: string;
  packages: PricelistPackageItem[];
  addons: PricelistAddonItem[];
  updatedAt?: unknown;
}

export type MarketplacePlatform = 'shopee' | 'tokopedia';

export interface MarketplaceKitCustomFile {
  id: string;
  fileName: string;
  fileType: 'image' | 'video_link' | 'text_note' | 'asset_link';
  channel: 'both' | MarketplacePlatform;
  description: string;
  urlOrContent: string;
  mimeType?: string;
  createdAtIso: string;
}

export interface MarketplaceKitDoc {
  templateId: string;
  storeName: string;
  promoPriceIdr: number;
  originalPriceIdr: number;
  badgeText: string;
  headlineOverride?: string;
  customTitleShopee?: string;
  customTitleTokopedia?: string;
  customDescription?: string;
  whatsappOrderNote?: string;
  packageTiersNote?: string;
  customFiles: MarketplaceKitCustomFile[];
  updatedAt?: unknown;
}

export type BlogStatus = 'draft' | 'scheduled' | 'published';

export type BlogCategory =
  | 'Undangan Digital'
  | 'Anggaran'
  | 'Dekorasi & Tema'
  | 'Checklist'
  | 'Adat Nusantara'
  | 'Etika & Kata-Kata'
  | 'Prewedding'
  | 'Akad & Islami'
  | 'Fotografi'
  | 'Tamu & RSVP'
  | 'Venue'
  | 'Busana & MUA'
  | 'Musik'
  | 'Suvenir & Kado';

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogPostDoc {
  id: string;
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  category: BlogCategory;
  excerpt: string;
  contentMarkdown: string;
  coverImage: string;
  coverAlt: string;
  authorName: string;
  readingMinutes: number;
  status: BlogStatus;
  publishAt: string; // ISO 8601 string (e.g. 2026-12-23T08:00:00+07:00)
  faqs?: BlogFaqItem[];
  source?: 'seed' | 'firestore';
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogAnalyticsDailyDoc {
  id: string;
  dateKey: string; // YYYY-MM-DD (WIB)
  slug: string;
  title: string;
  category: string;
  views: number;
  engagedViews: number;
  organicSearch: number;
  social: number;
  direct: number;
  referral: number;
  deviceMobile: number;
  deviceDesktop: number;
  updatedAt?: string;
}

export type OrderSubmissionChannel = 'shopee' | 'tokopedia' | 'whatsapp' | 'other';
export type OrderSubmissionStatus =
  | 'new'
  | 'processing'
  | 'preview_sent'
  | 'completed'
  | 'cancelled';

export interface OrderSubmissionGiftAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface OrderSubmissionStoryItem {
  year: string;
  title: string;
  description: string;
}

export interface OrderSubmissionDoc {
  id: string;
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
  weddingDateIso: string; // YYYY-MM-DDTHH:mm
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
  giftAccounts: OrderSubmissionGiftAccount[];
  loveStory: OrderSubmissionStoryItem[];
  hidePhotos?: boolean;
  coverPhoto?: string;
  groomPhoto?: string;
  bridePhoto?: string;
  galleryPhotos: string[];
  photoDriveLink?: string;
  notes?: string;
  status: OrderSubmissionStatus;
  adminNote?: string;
  linkedInvitationId?: string;
  linkedSlug?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}


