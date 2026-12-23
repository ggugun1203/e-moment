export const AFFILIATE_DEFAULT_RATE = 30;
export const AFFILIATE_MIN_PAYOUT_IDR = 50000;

const REF_STORAGE_KEY = 'emoment_affiliate_ref_v1';
const REF_CLICK_PREFIX = 'emoment_ref_clicked_';

export interface StoredReferral {
  code: string;
  affiliateUid: string;
  displayName?: string;
  capturedAt: string;
}

export function normalizeReferralCode(raw: string): string {
  return raw
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function isValidReferralCodeFormat(code: string): boolean {
  return /^[A-Z0-9_-]{4,24}$/.test(code);
}

export function suggestReferralCode(displayName: string, uid: string): string {
  const base = displayName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'EM';
  const combined = `${base || 'MITRA'}${suffix}`.slice(0, 16);
  return combined.length >= 4 ? combined : `MITRA${suffix}`;
}

export function maskBuyerEmail(email: string): string {
  const clean = (email || '').trim();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return 'Pelanggan e-Moment';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function readRefCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('ref');
  if (!raw) return null;
  const normalized = normalizeReferralCode(raw);
  return isValidReferralCodeFormat(normalized) ? normalized : null;
}

export function saveStoredReferral(ref: StoredReferral): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(ref));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredReferral(): StoredReferral | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReferral>;
    if (!parsed.code || !parsed.affiliateUid) return null;
    if (!isValidReferralCodeFormat(parsed.code)) return null;
    return {
      code: parsed.code,
      affiliateUid: String(parsed.affiliateUid),
      displayName: parsed.displayName ? String(parsed.displayName).slice(0, 120) : undefined,
      capturedAt: String(parsed.capturedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function clearStoredReferral(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function shouldRecordReferralClick(code: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = `${REF_CLICK_PREFIX}${code}`;
    if (sessionStorage.getItem(key) === '1') return false;
    sessionStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}

export function computeAffiliateBalances(
  commissions: Array<{ status: 'approved' | 'paid' | 'cancelled'; commissionAmountIdr: number }>,
  payouts: Array<{ status: 'pending' | 'processing' | 'paid' | 'rejected'; amountIdr: number }>
) {
  const totalEarned = commissions
    .filter((c) => c.status !== 'cancelled')
    .reduce((s, c) => s + (Number(c.commissionAmountIdr) || 0), 0);
  const totalApprovedOrPaidComm = totalEarned;
  const pendingPayout = payouts
    .filter((p) => p.status === 'pending' || p.status === 'processing')
    .reduce((s, p) => s + (Number(p.amountIdr) || 0), 0);
  const paidPayout = payouts
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + (Number(p.amountIdr) || 0), 0);
  const availableBalance = Math.max(0, totalApprovedOrPaidComm - pendingPayout - paidPayout);

  return {
    totalEarned,
    pendingPayout,
    paidPayout,
    availableBalance,
  };
}
