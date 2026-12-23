import { getEnv } from './apiCore';

export interface MidtransApiResult {
  status: number;
  body: Record<string, unknown>;
}

interface MidtransRuntimeConfig {
  isProduction: boolean;
  merchantId: string;
  clientKey: string;
  serverKey: string;
  signatureKey: string;
  coreBaseUrl: string;
  snapBaseUrl: string;
  snapJsUrl: string;
  simulatorUrl: string;
  configured: boolean;
  clientKeyLooksSandbox: boolean;
  clientKeyLooksProduction: boolean;
  serverKeyLooksSandbox: boolean;
  serverKeyLooksProduction: boolean;
  modeMismatch: boolean;
}

interface VerifiedWebhookRecord {
  orderId: string;
  transactionId: string;
  transactionStatus: string;
  fraudStatus: string;
  paymentType: string;
  grossAmount: string;
  verifiedAt: string;
  paid: boolean;
}

const SANDBOX_CORE_URL = 'https://api.sandbox.midtrans.com';
const PRODUCTION_CORE_URL = 'https://api.midtrans.com';
const SANDBOX_SNAP_URL = 'https://app.sandbox.midtrans.com';
const PRODUCTION_SNAP_URL = 'https://app.midtrans.com';
const SANDBOX_QRIS_SIMULATOR_URL = 'https://simulator.sandbox.midtrans.com/qris/index';

const ORDER_ID_PATTERN = /^[a-zA-Z0-9_-]{4,50}$/;
const MAX_VERIFIED_RECORDS = 500;
const verifiedWebhookStore = new Map<string, VerifiedWebhookRecord>();

function recordVerifiedWebhook(entry: VerifiedWebhookRecord): void {
  if (verifiedWebhookStore.size >= MAX_VERIFIED_RECORDS) {
    const oldestKey = verifiedWebhookStore.keys().next().value;
    if (oldestKey) {
      verifiedWebhookStore.delete(oldestKey);
    }
  }
  verifiedWebhookStore.set(entry.orderId, entry);
}

function getMidtransConfig(): MidtransRuntimeConfig {
  const isProduction = getEnv('MIDTRANS_IS_PRODUCTION')?.trim().toLowerCase() === 'true';
  const merchantId = getEnv('MIDTRANS_MERCHANT_ID')?.trim() || '';
  const clientKey = getEnv('MIDTRANS_CLIENT_KEY')?.trim() || '';
  const serverKey = getEnv('MIDTRANS_SERVER_KEY')?.trim() || '';
  const signatureKey = getEnv('MIDTRANS_SIGNATURE_KEY')?.trim() || serverKey;

  const clientKeyLooksSandbox = clientKey.startsWith('SB-Mid-client-');
  const clientKeyLooksProduction = clientKey.startsWith('Mid-client-');
  const serverKeyLooksSandbox = serverKey.startsWith('SB-Mid-server-');
  const serverKeyLooksProduction = serverKey.startsWith('Mid-server-');

  const modeMismatch = isProduction
    ? clientKeyLooksSandbox || serverKeyLooksSandbox
    : clientKeyLooksProduction || serverKeyLooksProduction;

  return {
    isProduction,
    merchantId,
    clientKey,
    serverKey,
    signatureKey,
    coreBaseUrl: isProduction ? PRODUCTION_CORE_URL : SANDBOX_CORE_URL,
    snapBaseUrl: isProduction ? PRODUCTION_SNAP_URL : SANDBOX_SNAP_URL,
    snapJsUrl: isProduction
      ? `${PRODUCTION_SNAP_URL}/snap/snap.js`
      : `${SANDBOX_SNAP_URL}/snap/snap.js`,
    simulatorUrl: isProduction ? '' : SANDBOX_QRIS_SIMULATOR_URL,
    configured: Boolean(serverKey),
    clientKeyLooksSandbox,
    clientKeyLooksProduction,
    serverKeyLooksSandbox,
    serverKeyLooksProduction,
    modeMismatch,
  };
}

function buildBasicAuthHeader(serverKey: string): string {
  const encoded = btoa(`${serverKey}:`);
  return `Basic ${encoded}`;
}

function sanitizeText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function parsePositiveIdrAmount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < 1000 || rounded > 100_000_000) return null;
  return rounded;
}

function generateOrderId(prefix = 'EMO'): string {
  const ts = Date.now().toString(36).toUpperCase();
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const rand = Array.from(randBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `${prefix}-${ts}-${rand}`.slice(0, 50);
}

function resolveOrderId(raw: unknown): string {
  if (typeof raw === 'string' && ORDER_ID_PATTERN.test(raw.trim())) {
    return raw.trim();
  }
  return generateOrderId('EMO');
}

function isAllowedMidtransUrl(url: unknown, allowedPrefixes: string[]): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  return allowedPrefixes.some((prefix) => trimmed.startsWith(prefix)) ? trimmed : '';
}

function isPaidTransaction(transactionStatus: string, fraudStatus: string): boolean {
  if (transactionStatus === 'settlement') return true;
  if (transactionStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept')) return true;
  return false;
}

async function sha512Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-512', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length !== normB.length || normA.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

function buildCustomerSplit(name: string): { firstName: string; lastName: string } {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: parts[0] || 'Pelanggan', lastName: '' };
  }
  return {
    firstName: parts[0].slice(0, 40),
    lastName: parts.slice(1).join(' ').slice(0, 40),
  };
}

function normalizeEmail(raw: unknown): string {
  const str = sanitizeText(raw, 'customer@e-moment.web.id', 120);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
    return str;
  }
  return 'customer@e-moment.web.id';
}

function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/[^0-9+]/g, '').slice(0, 20);
  return digits.length >= 8 ? digits : '';
}

function extractQrImageUrl(actions: unknown): string {
  if (!Array.isArray(actions)) return '';
  const match = actions.find(
    (item) =>
      item &&
      typeof item === 'object' &&
      (item as { name?: unknown }).name === 'generate-qr-code' &&
      typeof (item as { url?: unknown }).url === 'string'
  ) as { url?: string } | undefined;

  return isAllowedMidtransUrl(match?.url, [
    `${SANDBOX_CORE_URL}/`,
    `${PRODUCTION_CORE_URL}/`,
  ]);
}

function mapMidtransHttpError(status: number, payload: Record<string, unknown>): string {
  const msg =
    typeof payload.status_message === 'string' && payload.status_message.trim()
      ? payload.status_message.trim()
      : Array.isArray(payload.error_messages) && payload.error_messages.length > 0
        ? String(payload.error_messages[0])
        : '';

  if (status === 401) {
    return 'Server Key Midtrans tidak valid atau tidak sesuai mode Sandbox/Production.';
  }
  if (status === 404) {
    return 'Transaksi dengan Order ID tersebut belum ditemukan di Midtrans.';
  }
  return msg || 'Layanan Midtrans gagal memproses permintaan saat ini.';
}

// ==================== PUBLIC HANDLERS ====================

/**
 * Returns non-secret Midtrans client configuration so the frontend knows
 * whether live QRIS / Snap checkout is active. Never exposes Server Key.
 */
export function handleMidtransConfig(): MidtransApiResult {
  const cfg = getMidtransConfig();
  return {
    status: 200,
    body: {
      configured: cfg.configured,
      snapReady: cfg.configured && Boolean(cfg.clientKey),
      mode: cfg.isProduction ? 'production' : 'sandbox',
      isProduction: cfg.isProduction,
      merchantIdConfigured: Boolean(cfg.merchantId),
      modeMismatch: cfg.modeMismatch,
      clientKey: cfg.clientKey,
      snapJsUrl: cfg.snapJsUrl,
      simulatorUrl: cfg.simulatorUrl,
    },
  };
}

/**
 * Safely verifies whether the configured MIDTRANS_SERVER_KEY is accepted by
 * Midtrans Sandbox or Production API (read-only status check; never leaks secrets).
 */
export async function handleMidtransTestConnection(): Promise<MidtransApiResult> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return {
      status: 200,
      body: {
        ok: false,
        configured: false,
        mode: cfg.isProduction ? 'production' : 'sandbox',
        message: 'MIDTRANS_SERVER_KEY belum diisi pada environment server.',
      },
    };
  }

  const probeUrl = (baseUrl: string) =>
    fetch(`${baseUrl}/v2/EMO-CONNECTION-CHECK/status`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: buildBasicAuthHeader(cfg.serverKey),
      },
    }).then((res) => res.status);

  try {
    const [sandboxStatus, prodStatus] = await Promise.all([
      probeUrl(SANDBOX_CORE_URL).catch(() => 0),
      probeUrl(PRODUCTION_CORE_URL).catch(() => 0),
    ]);

    const acceptedBy = (status: number) => status === 200 || status === 404;
    const worksInSandbox = acceptedBy(sandboxStatus);
    const worksInProd = acceptedBy(prodStatus);
    const worksInCurrentMode = cfg.isProduction ? worksInProd : worksInSandbox;

    let message = '';
    if (worksInCurrentMode) {
      message = cfg.isProduction
        ? 'Koneksi Midtrans Production berhasil dan Server Key valid.'
        : 'Koneksi Midtrans Sandbox berhasil dan Server Key valid.';
    } else if (!cfg.isProduction && worksInProd) {
      message =
        'Server Key Anda adalah kunci PRODUCTION (Mid-server-...), tetapi mode saat ini SANDBOX (MIDTRANS_IS_PRODUCTION=false). Ganti dengan kunci Sandbox (SB-Mid-server-...) atau ubah MIDTRANS_IS_PRODUCTION=true.';
    } else if (cfg.isProduction && worksInSandbox) {
      message =
        'Server Key Anda adalah kunci SANDBOX (SB-Mid-server-...), tetapi mode saat ini PRODUCTION (MIDTRANS_IS_PRODUCTION=true). Ubah MIDTRANS_IS_PRODUCTION=false atau ganti dengan kunci Production.';
    } else {
      message =
        'Server Key ditolak oleh Midtrans Sandbox maupun Production (HTTP 401). Pastikan tidak tertukar dengan Client Key, tidak ada spasi tambahan, dan key belum dicabut/kedaluwarsa.';
    }

    return {
      status: 200,
      body: {
        ok: worksInCurrentMode,
        configured: true,
        mode: cfg.isProduction ? 'production' : 'sandbox',
        modeMismatch: cfg.modeMismatch,
        worksInSandbox,
        worksInProduction: worksInProd,
        clientKeyConfigured: Boolean(cfg.clientKey),
        clientKeyPrefix: cfg.clientKey ? `${cfg.clientKey.slice(0, 7)}...` : '',
        serverKeyPrefix: `${cfg.serverKey.slice(0, 7)}...`,
        message,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        configured: true,
        message: 'Tidak dapat menghubungi server Midtrans untuk memeriksa koneksi.',
      },
    };
  }
}

/**
 * Creates a direct Midtrans Core API QRIS charge (Sandbox or Production).
 */
export async function handleMidtransCreateQris(
  body: Record<string, unknown> | null | undefined
): Promise<MidtransApiResult> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      body: {
        code: 'MIDTRANS_NOT_CONFIGURED',
        error:
          'Integrasi Midtrans belum aktif. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di pengaturan environment server.',
      },
    };
  }

  const payload = body && typeof body === 'object' ? body : {};
  const amountIdr = parsePositiveIdrAmount(payload.amountIdr);
  if (amountIdr === null) {
    return {
      status: 400,
      body: {
        error: 'Nominal pembayaran tidak valid (minimal Rp1.000 dan maksimal Rp100.000.000).',
      },
    };
  }

  const orderId = resolveOrderId(payload.orderId);
  const planId = sanitizeText(payload.planId, 'premium', 50);
  const planName = sanitizeText(payload.planName, 'Upgrade Paket e-Moment', 50);
  const customerName = sanitizeText(payload.customerName, 'Pelanggan e-Moment', 80);
  const customerEmail = normalizeEmail(payload.customerEmail);
  const customerPhone = normalizePhone(payload.customerPhone);
  const { firstName, lastName } = buildCustomerSplit(customerName);

  const chargeBody = {
    payment_type: 'qris',
    transaction_details: {
      order_id: orderId,
      gross_amount: amountIdr,
    },
    item_details: [
      {
        id: planId,
        price: amountIdr,
        quantity: 1,
        name: planName,
      },
    ],
    customer_details: {
      first_name: firstName,
      last_name: lastName,
      email: customerEmail,
      ...(customerPhone ? { phone: customerPhone } : {}),
    },
    qris: {
      acquirer: 'gopay',
    },
    custom_expiry: {
      expiry_duration: 30,
      unit: 'minute',
    },
  };

  try {
    const res = await fetch(`${cfg.coreBaseUrl}/v2/charge`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(cfg.serverKey),
      },
      body: JSON.stringify(chargeBody),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const statusCode = String(data.status_code || res.status);

    if (!res.ok || (statusCode !== '200' && statusCode !== '201')) {
      return {
        status: res.ok ? 400 : res.status >= 400 && res.status < 600 ? res.status : 502,
        body: {
          code: 'MIDTRANS_CHARGE_FAILED',
          statusCode,
          error: mapMidtransHttpError(res.status, data),
        },
      };
    }

    const qrImageUrl = extractQrImageUrl(data.actions);
    const qrString = typeof data.qr_string === 'string' ? data.qr_string : '';

    return {
      status: 200,
      body: {
        orderId: typeof data.order_id === 'string' ? data.order_id : orderId,
        transactionId: typeof data.transaction_id === 'string' ? data.transaction_id : '',
        transactionStatus:
          typeof data.transaction_status === 'string' ? data.transaction_status : 'pending',
        grossAmount: amountIdr,
        qrString,
        qrImageUrl,
        expiryTime: typeof data.expiry_time === 'string' ? data.expiry_time : '',
        paymentType: 'qris',
        isProduction: cfg.isProduction,
        simulatorUrl: cfg.simulatorUrl,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        error: 'Tidak dapat menghubungi server Midtrans. Silakan coba beberapa saat lagi.',
      },
    };
  }
}

/**
 * Creates a Midtrans Snap transaction (supports QRIS, GoPay, ShopeePay, Virtual Account).
 */
export async function handleMidtransCreateSnap(
  body: Record<string, unknown> | null | undefined
): Promise<MidtransApiResult> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      body: {
        code: 'MIDTRANS_NOT_CONFIGURED',
        error:
          'Integrasi Midtrans belum aktif. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di pengaturan environment server.',
      },
    };
  }

  const payload = body && typeof body === 'object' ? body : {};
  const amountIdr = parsePositiveIdrAmount(payload.amountIdr);
  if (amountIdr === null) {
    return {
      status: 400,
      body: {
        error: 'Nominal pembayaran tidak valid (minimal Rp1.000 dan maksimal Rp100.000.000).',
      },
    };
  }

  const orderId = resolveOrderId(payload.orderId);
  const planId = sanitizeText(payload.planId, 'premium', 50);
  const planName = sanitizeText(payload.planName, 'Upgrade Paket e-Moment', 50);
  const customerName = sanitizeText(payload.customerName, 'Pelanggan e-Moment', 80);
  const customerEmail = normalizeEmail(payload.customerEmail);
  const customerPhone = normalizePhone(payload.customerPhone);
  const { firstName, lastName } = buildCustomerSplit(customerName);

  const snapBody = {
    transaction_details: {
      order_id: orderId,
      gross_amount: amountIdr,
    },
    item_details: [
      {
        id: planId,
        price: amountIdr,
        quantity: 1,
        name: planName,
      },
    ],
    customer_details: {
      first_name: firstName,
      last_name: lastName,
      email: customerEmail,
      ...(customerPhone ? { phone: customerPhone } : {}),
    },
    enabled_payments: [
      'qris',
      'gopay',
      'shopeepay',
      'bca_va',
      'bni_va',
      'bri_va',
      'permata_va',
      'other_va',
      'indomaret',
      'alfamart',
    ],
    expiry: {
      unit: 'minutes',
      duration: 60,
    },
  };

  try {
    const res = await fetch(`${cfg.snapBaseUrl}/snap/v1/transactions`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(cfg.serverKey),
      },
      body: JSON.stringify(snapBody),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || typeof data.token !== 'string') {
      return {
        status: res.ok ? 400 : res.status >= 400 && res.status < 600 ? res.status : 502,
        body: {
          code: 'MIDTRANS_SNAP_FAILED',
          error: mapMidtransHttpError(res.status, data),
        },
      };
    }

    const redirectUrl = isAllowedMidtransUrl(data.redirect_url, [
      `${SANDBOX_SNAP_URL}/`,
      `${PRODUCTION_SNAP_URL}/`,
    ]);

    return {
      status: 200,
      body: {
        orderId,
        token: data.token,
        redirectUrl,
        snapJsUrl: cfg.snapJsUrl,
        clientKey: cfg.clientKey,
        isProduction: cfg.isProduction,
        grossAmount: amountIdr,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        error: 'Tidak dapat menghubungi layanan Midtrans Snap. Silakan coba beberapa saat lagi.',
      },
    };
  }
}

/**
 * Checks authoritative transaction status directly against Midtrans API.
 */
export async function handleMidtransStatus(orderIdRaw: string): Promise<MidtransApiResult> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      body: {
        code: 'MIDTRANS_NOT_CONFIGURED',
        error: 'Integrasi Midtrans belum dikonfigurasi pada server.',
      },
    };
  }

  const orderId = (orderIdRaw || '').trim();
  if (!ORDER_ID_PATTERN.test(orderId)) {
    return {
      status: 400,
      body: { error: 'Format Order ID tidak valid.' },
    };
  }

  try {
    const res = await fetch(
      `${cfg.coreBaseUrl}/v2/${encodeURIComponent(orderId)}/status`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: buildBasicAuthHeader(cfg.serverKey),
        },
      }
    );

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        status: res.status === 404 ? 404 : res.status >= 400 && res.status < 600 ? res.status : 502,
        body: {
          code: 'MIDTRANS_STATUS_FAILED',
          error: mapMidtransHttpError(res.status, data),
        },
      };
    }

    const transactionStatus =
      typeof data.transaction_status === 'string' ? data.transaction_status : 'unknown';
    const fraudStatus = typeof data.fraud_status === 'string' ? data.fraud_status : '';
    const webhookRecord = verifiedWebhookStore.get(orderId);

    return {
      status: 200,
      body: {
        orderId: typeof data.order_id === 'string' ? data.order_id : orderId,
        transactionId: typeof data.transaction_id === 'string' ? data.transaction_id : '',
        transactionStatus,
        fraudStatus,
        paymentType: typeof data.payment_type === 'string' ? data.payment_type : '',
        grossAmount: typeof data.gross_amount === 'string' ? data.gross_amount : '',
        settlementTime: typeof data.settlement_time === 'string' ? data.settlement_time : '',
        paid: isPaidTransaction(transactionStatus, fraudStatus),
        webhookVerified: Boolean(webhookRecord),
        webhookVerifiedAt: webhookRecord?.verifiedAt || '',
        isProduction: cfg.isProduction,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        error: 'Gagal memeriksa status transaksi ke Midtrans.',
      },
    };
  }
}

/**
 * Receives Midtrans HTTP Notification (Webhook), strictly validates SHA-512 signature_key
 * using constant-time comparison before accepting the status update.
 */
export async function handleMidtransWebhook(
  body: Record<string, unknown> | null | undefined
): Promise<MidtransApiResult> {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    return {
      status: 503,
      body: { error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi pada server.' },
    };
  }

  const payload = body && typeof body === 'object' ? body : {};
  const orderId = typeof payload.order_id === 'string' ? payload.order_id.trim() : '';
  const statusCode = typeof payload.status_code === 'string' ? payload.status_code.trim() : '';
  const grossAmount = typeof payload.gross_amount === 'string' ? payload.gross_amount.trim() : '';
  const signatureKey =
    typeof payload.signature_key === 'string' ? payload.signature_key.trim() : '';

  if (!orderId || !ORDER_ID_PATTERN.test(orderId) || !statusCode || !grossAmount || !signatureKey) {
    return {
      status: 400,
      body: { error: 'Payload notifikasi Midtrans tidak lengkap.' },
    };
  }

  const expectedSignature = await sha512Hex(
    `${orderId}${statusCode}${grossAmount}${cfg.signatureKey}`
  );
  if (!timingSafeEqualHex(signatureKey, expectedSignature)) {
    return {
      status: 401,
      body: { error: 'Tanda tangan webhook Midtrans tidak valid.' },
    };
  }

  const transactionStatus =
    typeof payload.transaction_status === 'string' ? payload.transaction_status.trim() : 'unknown';
  const fraudStatus =
    typeof payload.fraud_status === 'string' ? payload.fraud_status.trim() : '';
  const paymentType =
    typeof payload.payment_type === 'string' ? payload.payment_type.trim() : '';
  const transactionId =
    typeof payload.transaction_id === 'string' ? payload.transaction_id.trim() : '';
  const paid = isPaidTransaction(transactionStatus, fraudStatus);

  recordVerifiedWebhook({
    orderId,
    transactionId,
    transactionStatus,
    fraudStatus,
    paymentType,
    grossAmount,
    verifiedAt: new Date().toISOString(),
    paid,
  });

  console.info(
    `[Midtrans Webhook] order=${orderId} status=${transactionStatus} paid=${paid} type=${paymentType}`
  );

  return {
    status: 200,
    body: {
      ok: true,
      orderId,
      transactionStatus,
      paid,
      receivedAt: new Date().toISOString(),
    },
  };
}
