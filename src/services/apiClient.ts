import QRCode from 'qrcode';
import { AiDesignResult, AiThemeCodeResult, SubscriptionTier } from '../types';

export interface AiStatusResponse {
  primaryProvider: {
    id: string;
    name: string;
    model: string;
    configured: boolean;
    status: 'connected' | 'not_configured';
  };
  configuredAccountCount?: number;
  maxAccountSlots?: number;
  imageGenerationAvailable?: boolean;
  imageModel?: string;
  fallbackDemoAvailable: boolean;
}

export interface AiFreshImageResult {
  mode: 'live_api';
  provider: string;
  model: string;
  slotIndex: number;
  imageDataUrl: string;
  overlayTone: 'dark' | 'light';
  promptUsed: string;
}

export async function fetchAiProviderStatus(): Promise<AiStatusResponse> {
  const res = await fetch('/api/ai/status');
  if (!res.ok) {
    throw new Error('Tidak dapat terhubung ke layanan status penyedia AI.');
  }
  return res.json();
}

export async function requestAiDesign(payload: {
  prompt: string;
  stylePreference?: string;
  mainColor?: string;
  secondaryColor?: string;
  typographyPreference?: string;
  backgroundPreference?: string;
  decorativePreference?: string;
  layoutPreference?: string;
  animationPreference?: string;
  elementToRegenerate?: 'all' | 'palette' | 'typography' | 'wording' | 'layout' | 'cover';
  variationSeed?: number;
  previousConceptTitle?: string;
  previousTemplateId?: string;
  demoMode?: boolean;
}): Promise<AiDesignResult> {
  const res = await fetch('/api/ai/generate-design', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || 'Permintaan desain AI gagal.') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as AiDesignResult;
}

export async function requestAiFreshImage(payload: {
  prompt: string;
  stylePreference?: string;
  mainColor?: string;
  secondaryColor?: string;
  backgroundPreference?: string;
  decorativePreference?: string;
  overlayTone?: 'dark' | 'light';
  variationSeed?: number;
}): Promise<AiFreshImageResult> {
  const res = await fetch('/api/ai/generate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || 'Pembuatan latar gambar AI gagal.') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as AiFreshImageResult;
}

export async function requestAiThemeCode(payload: {
  prompt: string;
  conceptTitle?: string;
  palette?: {
    primary?: string;
    secondary?: string;
    background?: string;
    surface?: string;
    text?: string;
    accent?: string;
  };
  typography?: {
    displayFont?: string;
    bodyFont?: string;
  };
  hasAiArtwork?: boolean;
  demoMode?: boolean;
  variationSeed?: number;
}): Promise<AiThemeCodeResult> {
  const res = await fetch('/api/ai/generate-theme-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Pembuatan kode tema AI gagal.') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as AiThemeCodeResult;
}

export async function validateSubscriptionAction(params: {
  tier: SubscriptionTier;
  action:
    | 'create_invitation'
    | 'use_template'
    | 'add_guest'
    | 'csv_import'
    | 'use_ai_studio'
    | 'white_label'
    | 'custom_seo';
  currentInvitationCount?: number;
  currentGuestCount?: number;
  templateIsPremium?: boolean;
}): Promise<{
  allowed: boolean;
  reason?: string;
  limits: {
    maxInvitations: number;
    maxGuestsPerInvitation: number;
    allowPremiumTemplates: boolean;
    allowAiStudio: boolean;
    allowCsvTools: boolean;
    allowResellerMode: boolean;
    allowCustomSeo: boolean;
  };
}> {
  const res = await fetch('/api/subscriptions/validate-action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

export async function testAdminAiProvider(params: {
  secretEnvRef: string;
  providerType: string;
}): Promise<{
  envRef: string;
  pairedAccountEnv?: string;
  accountIdValid?: boolean;
  slotIndex?: number;
  configuredAccountCount?: number;
  providerType: string;
  configured: boolean;
  status: 'healthy' | 'missing_secret';
  checkedAt: string;
}> {
  const res = await fetch('/api/admin/test-provider', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}

export function buildInvitationUrl(slug: string, guestName?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://e-moment.web.id';
  const base = `${origin}/i/${encodeURIComponent(slug)}`;
  if (guestName && guestName.trim()) {
    return `${base}?to=${encodeURIComponent(guestName.trim())}`;
  }
  return base;
}

export function buildDisplayDomainUrl(slug: string, baseDomain = 'e-moment.web.id', guestName?: string): string {
  const base = `https://${baseDomain}/i/${slug}`;
  if (guestName && guestName.trim()) {
    return `${base}?to=${encodeURIComponent(guestName.trim())}`;
  }
  return base;
}

export function buildWhatsAppShareUrl(params: {
  phone?: string;
  guestName?: string;
  coupleTitle: string;
  invitationUrl: string;
}): string {
  const greeting = params.guestName ? `Kepada Yth. ${params.guestName},` : 'Kepada Yth. Bapak/Ibu/Saudara/i,';
  const text = `${greeting}\n\nDengan penuh rasa syukur dan kebahagiaan, kami mengundang Anda untuk menghadiri hari bahagia pernikahan *${params.coupleTitle}*.\n\nBuka undangan digital personal Anda di tautan berikut:\n${params.invitationUrl}\n\nMerupakan kehormatan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.`;
  const cleanPhone = (params.phone || '').replace(/[^0-9]/g, '');
  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    color: {
      dark: '#1E1B18',
      light: '#FFFDF9',
    },
  });
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// ==================== MIDTRANS PAYMENT GATEWAY ====================

export interface MidtransConfigResponse {
  configured: boolean;
  snapReady: boolean;
  mode: 'sandbox' | 'production';
  isProduction: boolean;
  merchantIdConfigured: boolean;
  clientKey: string;
  snapJsUrl: string;
  simulatorUrl: string;
}

export interface MidtransQrisResponse {
  orderId: string;
  transactionId: string;
  transactionStatus: string;
  grossAmount: number;
  qrString: string;
  qrImageUrl: string;
  expiryTime: string;
  paymentType: 'qris';
  isProduction: boolean;
  simulatorUrl: string;
}

export interface MidtransSnapResponse {
  orderId: string;
  token: string;
  redirectUrl: string;
  snapJsUrl: string;
  clientKey: string;
  isProduction: boolean;
  grossAmount: number;
}

export interface MidtransStatusResponse {
  orderId: string;
  transactionId: string;
  transactionStatus: string;
  fraudStatus: string;
  paymentType: string;
  grossAmount: string;
  settlementTime: string;
  paid: boolean;
  webhookVerified: boolean;
  webhookVerifiedAt: string;
  isProduction: boolean;
}

export async function fetchMidtransConfig(): Promise<MidtransConfigResponse> {
  const res = await fetch('/api/payments/midtrans/config');
  if (!res.ok) {
    return {
      configured: false,
      snapReady: false,
      mode: 'sandbox',
      isProduction: false,
      merchantIdConfigured: false,
      clientKey: '',
      snapJsUrl: 'https://app.sandbox.midtrans.com/snap/snap.js',
      simulatorUrl: 'https://simulator.sandbox.midtrans.com/qris/index',
    };
  }
  return res.json();
}

export async function createMidtransQrisPayment(payload: {
  orderId?: string;
  planId: string;
  planName: string;
  amountIdr: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<MidtransQrisResponse> {
  const res = await fetch('/api/payments/midtrans/create-qris', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Gagal membuat kode QRIS Midtrans.') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as MidtransQrisResponse;
}

export async function createMidtransSnapPayment(payload: {
  orderId?: string;
  planId: string;
  planName: string;
  amountIdr: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<MidtransSnapResponse> {
  const res = await fetch('/api/payments/midtrans/create-snap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Gagal membuat sesi pembayaran Midtrans Snap.') as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as MidtransSnapResponse;
}

export async function checkMidtransPaymentStatus(orderId: string): Promise<MidtransStatusResponse> {
  const res = await fetch(`/api/payments/midtrans/status/${encodeURIComponent(orderId)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memeriksa status transaksi Midtrans.');
  }
  return data as MidtransStatusResponse;
}

export interface GeneratedBlogArticlePayload {
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  category: string;
  excerpt: string;
  contentMarkdown: string;
  coverImage: string;
  coverAlt: string;
  readingMinutes: number;
  faqs: Array<{ question: string; answer: string }>;
}

export async function generateAiBlogArticle(payload: {
  topic: string;
  category: string;
  focusKeyword?: string;
}): Promise<GeneratedBlogArticlePayload> {
  const res = await fetch('/api/admin/blog/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal membuat artikel blog dengan AI.');
  }
  return data as GeneratedBlogArticlePayload;
}

