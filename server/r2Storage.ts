import { getEnv } from './apiCore';

const DEFAULT_FIREBASE_PROJECT_ID = 'massive-helix-n91ww';
const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'r12.ggunawan@gmail.com';
const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
const MIN_AUDIO_BYTES = 256;
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const R2_KEY_REGEX = /^music\/[a-zA-Z0-9._\-/]+$/;

const ALLOWED_EXTENSIONS = new Set(['mp3', 'm4a', 'ogg', 'wav', 'aac', 'webm']);
const MIME_BY_EXT: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  webm: 'audio/webm',
};
const EXT_BY_MIME: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/x-mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/ogg': 'ogg',
  'audio/opus': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/aac': 'aac',
  'audio/x-aac': 'aac',
  'audio/webm': 'webm',
};

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isBootstrappedAdmin: boolean;
}

interface JwkEntry {
  kid?: string;
  kty?: string;
  alg?: string;
  n?: string;
  e?: string;
}

let cachedJwks: { keys: Map<string, JwkEntry>; expiresAt: number } | null = null;

function getFirebaseProjectId(): string {
  const fromEnv = (getEnv('VITE_FIREBASE_PROJECT_ID') || getEnv('FIREBASE_PROJECT_ID') || '').trim();
  return fromEnv || DEFAULT_FIREBASE_PROJECT_ID;
}

function getR2Config(): R2Config | null {
  const accountId = (getEnv('R2_ACCOUNT_ID') || '').trim();
  const accessKeyId = (getEnv('R2_ACCESS_KEY_ID') || '').trim();
  const secretAccessKey = (getEnv('R2_SECRET_ACCESS_KEY') || '').trim();
  const bucketName = (getEnv('R2_BUCKET_NAME') || '').trim();
  const rawPublicUrl = (getEnv('R2_PUBLIC_URL') || '').trim().replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !rawPublicUrl) {
    return null;
  }
  if (!/^https?:\/\//i.test(rawPublicUrl)) {
    return null;
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl: rawPublicUrl,
  };
}

export function getR2MissingEnvVars(): string[] {
  const required = [
    'R2_ACCOUNT_ID',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET_NAME',
    'R2_PUBLIC_URL',
  ];
  return required.filter((name) => {
    const value = (getEnv(name) || '').trim();
    if (!value) return true;
    if (name === 'R2_PUBLIC_URL' && !/^https?:\/\//i.test(value)) return true;
    return false;
  });
}

export function getR2Status() {
  const missingVars = getR2MissingEnvVars();
  const rawPublicUrl = (getEnv('R2_PUBLIC_URL') || '').trim();
  const invalidPublicUrl = Boolean(rawPublicUrl && !/^https?:\/\//i.test(rawPublicUrl));
  const cfg = getR2Config();
  return {
    status: 200,
    body: {
      configured: Boolean(cfg),
      bucketName: cfg ? cfg.bucketName : null,
      publicUrl: cfg ? cfg.publicUrl : null,
      maxAudioBytes: MAX_AUDIO_BYTES,
      allowedExtensions: Array.from(ALLOWED_EXTENSIONS),
      missingVars,
      invalidPublicUrl,
    },
  };
}

function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toExactUint8Array(input: unknown): Uint8Array<ArrayBuffer> | null {
  if (input instanceof Uint8Array) {
    const copy = new Uint8Array(new ArrayBuffer(input.byteLength));
    copy.set(input);
    return copy;
  }
  if (input instanceof ArrayBuffer) {
    const copy = new Uint8Array(new ArrayBuffer(input.byteLength));
    copy.set(new Uint8Array(input));
    return copy;
  }
  return null;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function sha256Hex(data: Uint8Array<ArrayBuffer> | string): Promise<string> {
  const bytes = typeof data === 'string' ? toExactUint8Array(TEXT_ENCODER.encode(data))! : data;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(new Uint8Array(digest));
}

async function hmacSha256(key: Uint8Array<ArrayBuffer> | string, data: string): Promise<Uint8Array<ArrayBuffer>> {
  const keyBytes = typeof key === 'string' ? toExactUint8Array(TEXT_ENCODER.encode(key))! : key;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, toExactUint8Array(TEXT_ENCODER.encode(data))!);
  return new Uint8Array(sig);
}

function randomHex(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function fetchGoogleJwks(forceRefresh = false): Promise<Map<string, JwkEntry>> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAt > now) {
    return cachedJwks.keys;
  }
  const res = await fetch(JWKS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Gagal mengambil kunci verifikasi Google (${res.status}).`);
  }
  const data = (await res.json()) as { keys?: JwkEntry[] };
  const map = new Map<string, JwkEntry>();
  for (const key of data.keys || []) {
    if (key.kid) map.set(key.kid, key);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.max(300, Math.min(21600, Number(maxAgeMatch[1]))) : 3600;
  cachedJwks = { keys: map, expiresAt: now + ttlSec * 1000 };
  return map;
}

export async function verifyFirebaseBearerToken(authHeader?: string): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  try {
    const header = JSON.parse(TEXT_DECODER.decode(base64UrlDecode(parts[0]))) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(TEXT_DECODER.decode(base64UrlDecode(parts[1]))) as {
      iss?: string;
      aud?: string;
      sub?: string;
      user_id?: string;
      email?: string;
      email_verified?: boolean;
      exp?: number;
      iat?: number;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (payload.aud !== projectId) return null;
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;

    const uid = (payload.sub || payload.user_id || '').trim();
    if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return null;

    let keys = await fetchGoogleJwks(false);
    let jwk = keys.get(header.kid);
    if (!jwk) {
      keys = await fetchGoogleJwks(true);
      jwk = keys.get(header.kid);
    }
    if (!jwk || !jwk.n || !jwk.e) return null;

    const publicKey = await crypto.subtle.importKey(
      'jwk',
      { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signedData = toExactUint8Array(TEXT_ENCODER.encode(`${parts[0]}.${parts[1]}`))!;
    const signature = base64UrlDecode(parts[2]);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, signature, signedData);
    if (!ok) return null;

    const email = (payload.email || '').trim().toLowerCase();
    const emailVerified = payload.email_verified === true;
    return {
      uid,
      email,
      emailVerified,
      isBootstrappedAdmin: emailVerified && email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
    };
  } catch {
    return null;
  }
}

function encodeRfc3986(segment: string): string {
  return encodeURIComponent(segment).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeObjectPath(objectKey: string): string {
  return objectKey
    .split('/')
    .map((seg) => encodeRfc3986(seg))
    .join('/');
}

function toAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso, // YYYYMMDDTHHMMSSZ
    dateStamp: iso.slice(0, 8), // YYYYMMDD
  };
}

async function signR2Request(params: {
  config: R2Config;
  method: 'PUT' | 'DELETE';
  objectKey: string;
  payloadHash: string;
  contentType?: string;
  cacheControl?: string;
}): Promise<{ url: string; headers: Record<string, string> }> {
  const { config, method, objectKey, payloadHash, contentType, cacheControl } = params;
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(config.bucketName)}/${encodeObjectPath(objectKey)}`;
  const { amzDate, dateStamp } = toAmzDate(new Date());
  const region = 'auto';
  const service = 's3';

  const headersToSign: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (contentType) headersToSign['content-type'] = contentType;
  if (cacheControl) headersToSign['cache-control'] = cacheControl;

  const sortedHeaderKeys = Object.keys(headersToSign).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${headersToSign[k].trim()}\n`).join('');
  const signedHeaders = sortedHeaderKeys.join(';');

  const canonicalRequest = [
    method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = await hmacSha256(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, 'aws4_request');
  const signatureBytes = await hmacSha256(kSigning, stringToSign);
  const signature = bytesToHex(signatureBytes);

  const authorization = `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders: Record<string, string> = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: authorization,
  };
  if (contentType) outHeaders['Content-Type'] = contentType;
  if (cacheControl) outHeaders['Cache-Control'] = cacheControl;

  return {
    url: `https://${host}${canonicalUri}`,
    headers: outHeaders,
  };
}

function slugifyAudioName(raw: string): string {
  const withoutExt = raw.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'musik-undangan';
}

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = '';
  for (let i = start; i < end && i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function hasValidAudioSignature(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const asciiPrefix = readAscii(bytes, 0, 32).trimStart().toLowerCase();
  if (
    asciiPrefix.startsWith('<!doctype') ||
    asciiPrefix.startsWith('<html') ||
    asciiPrefix.startsWith('<svg') ||
    asciiPrefix.startsWith('<?xml') ||
    asciiPrefix.startsWith('<script') ||
    asciiPrefix.startsWith('{"error')
  ) {
    return false;
  }
  // Reject PE/ELF executables
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return false;
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) return false;

  // MP3 ID3 tag
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  // MP3 / AAC ADTS frame sync (check first 256 bytes in case of leading zero padding)
  const syncScanLimit = Math.min(bytes.length - 1, 256);
  for (let i = 0; i < syncScanLimit; i++) {
    if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) return true;
    if (bytes[i] !== 0x00) break;
  }
  // WAV (RIFF....WAVE)
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 12) === 'WAVE') return true;
  // OGG
  if (readAscii(bytes, 0, 4) === 'OggS') return true;
  // M4A / MP4 (ftyp box)
  if (readAscii(bytes, 4, 8) === 'ftyp') return true;
  // WebM / Matroska
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true;
  // FLAC
  if (readAscii(bytes, 0, 4) === 'fLaC') return true;

  return false;
}

function decodeHeaderValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export async function handleR2UploadAudio(params: {
  authHeader?: string;
  contentTypeHeader?: string;
  filenameHeader?: string;
  titleHeader?: string;
  body: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const config = getR2Config();
  if (!config) {
    return {
      status: 503,
      body: {
        error: 'Penyimpanan Cloudflare R2 belum dikonfigurasi di server.',
        missingVars: getR2MissingEnvVars(),
      },
    };
  }

  const user = await verifyFirebaseBearerToken(params.authHeader);
  if (!user) {
    return {
      status: 401,
      body: { error: 'Sesi login tidak valid. Silakan masuk ulang lalu coba unggah kembali.' },
    };
  }
  if (!user.emailVerified) {
    return {
      status: 403,
      body: { error: 'Akun email harus terverifikasi sebelum mengunggah file musik.' },
    };
  }

  const audioBytes = toExactUint8Array(params.body);
  if (!audioBytes) {
    return {
      status: 400,
      body: { error: 'Data file audio tidak diterima oleh server.' },
    };
  }

  if (audioBytes.byteLength < MIN_AUDIO_BYTES) {
    return {
      status: 400,
      body: { error: 'File audio kosong atau terlalu kecil.' },
    };
  }
  if (audioBytes.byteLength > MAX_AUDIO_BYTES) {
    return {
      status: 413,
      body: { error: 'Ukuran file melebihi batas maksimal 10 MB.' },
    };
  }

  const originalName = decodeHeaderValue(params.filenameHeader);
  const rawTitle = decodeHeaderValue(params.titleHeader);
  const rawMime = (params.contentTypeHeader || '').split(';')[0].trim().toLowerCase();

  const extMatch = originalName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const extFromName = extMatch ? extMatch[1] : '';
  const extFromMime = EXT_BY_MIME[rawMime] || '';
  const resolvedExt = ALLOWED_EXTENSIONS.has(extFromName)
    ? extFromName
    : ALLOWED_EXTENSIONS.has(extFromMime)
      ? extFromMime
      : '';

  if (!resolvedExt) {
    return {
      status: 400,
      body: { error: 'Format file tidak didukung. Gunakan MP3, M4A, OGG, WAV, AAC, atau WebM.' },
    };
  }

  if (!hasValidAudioSignature(audioBytes)) {
    return {
      status: 400,
      body: { error: 'Isi file bukan audio yang valid atau rusak. Pastikan Anda mengunggah file musik asli.' },
    };
  }

  const contentType = MIME_BY_EXT[resolvedExt] || 'audio/mpeg';
  const safeUid = user.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user';
  const slug = slugifyAudioName(rawTitle || originalName);
  const rand = randomHex(4);
  const objectKey = `music/${safeUid}/${slug}-${Date.now().toString(36)}-${rand}.${resolvedExt}`;

  const payloadHash = await sha256Hex(audioBytes);
  const signed = await signR2Request({
    config,
    method: 'PUT',
    objectKey,
    payloadHash,
    contentType,
    cacheControl: 'public, max-age=31536000, immutable',
  });

  try {
    const r2Res = await fetch(signed.url, {
      method: 'PUT',
      headers: {
        ...signed.headers,
        'Content-Length': String(audioBytes.byteLength),
      },
      body: audioBytes,
    });

    if (!r2Res.ok) {
      const errText = (await r2Res.text().catch(() => '')).slice(0, 240);
      console.error('R2 PUT failed:', r2Res.status, errText);
      return {
        status: 502,
        body: {
          error:
            r2Res.status === 403
              ? 'Akses ke bucket R2 ditolak (403). Periksa R2 Access Key ID, Secret Access Key, dan izin Object Read & Write.'
              : `Gagal menyimpan file ke Cloudflare R2 (${r2Res.status}).`,
        },
      };
    }

    const publicUrl = `${config.publicUrl}/${objectKey}`;
    return {
      status: 201,
      body: {
        r2Key: objectKey,
        audioUrl: publicUrl,
        mimeType: contentType,
        fileSizeBytes: audioBytes.byteLength,
        suggestedTitle: (
          rawTitle ||
          originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
          'Musik Undangan'
        ).slice(0, 120),
      },
    };
  } catch (err) {
    console.error('R2 upload error:', err);
    return {
      status: 502,
      body: { error: 'Koneksi server ke Cloudflare R2 gagal. Coba lagi beberapa saat.' },
    };
  }
}

export async function handleR2DeleteAudio(params: {
  authHeader?: string;
  r2Key?: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const config = getR2Config();
  if (!config) {
    return {
      status: 503,
      body: { error: 'Penyimpanan Cloudflare R2 belum dikonfigurasi di server.' },
    };
  }

  const user = await verifyFirebaseBearerToken(params.authHeader);
  if (!user || !user.emailVerified) {
    return {
      status: 401,
      body: { error: 'Sesi login tidak valid untuk menghapus file audio.' },
    };
  }

  const key = typeof params.r2Key === 'string' ? params.r2Key.trim() : '';
  if (!key || key.length > 300 || !R2_KEY_REGEX.test(key) || key.includes('..')) {
    return {
      status: 400,
      body: { error: 'Referensi file R2 tidak valid.' },
    };
  }

  const ownsObject = key.startsWith(`music/${user.uid}/`);
  if (!ownsObject && !user.isBootstrappedAdmin) {
    return {
      status: 403,
      body: { error: 'Anda tidak memiliki izin untuk menghapus file audio ini.' },
    };
  }

  const signed = await signR2Request({
    config,
    method: 'DELETE',
    objectKey: key,
    payloadHash: await sha256Hex(''),
  });

  try {
    const r2Res = await fetch(signed.url, {
      method: 'DELETE',
      headers: signed.headers,
    });
    if (!r2Res.ok && r2Res.status !== 404) {
      return {
        status: 502,
        body: { error: `Gagal menghapus file dari Cloudflare R2 (${r2Res.status}).` },
      };
    }
    return { status: 200, body: { deleted: true, r2Key: key } };
  } catch (err) {
    console.error('R2 delete error:', err);
    return {
      status: 502,
      body: { error: 'Koneksi server ke Cloudflare R2 gagal saat menghapus file.' },
    };
  }
}

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
const MIN_IMAGE_BYTES = 128;
const ALLOWED_IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);
const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const IMAGE_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function detectImageFormatFromBytes(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length < 12) return null;
  const asciiPrefix = readAscii(bytes, 0, 32).trimStart().toLowerCase();
  if (
    asciiPrefix.startsWith('<!doctype') ||
    asciiPrefix.startsWith('<html') ||
    asciiPrefix.startsWith('<svg') ||
    asciiPrefix.startsWith('<?xml') ||
    asciiPrefix.startsWith('<script')
  ) {
    return null;
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function handleR2UploadImage(params: {
  authHeader?: string;
  contentTypeHeader?: string;
  filenameHeader?: string;
  body: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const config = getR2Config();
  if (!config) {
    return {
      status: 503,
      body: {
        error: 'Penyimpanan Cloudflare R2 belum dikonfigurasi di server.',
        missingVars: getR2MissingEnvVars(),
      },
    };
  }

  const user = await verifyFirebaseBearerToken(params.authHeader);
  if (!user) {
    return {
      status: 401,
      body: { error: 'Sesi login tidak valid. Silakan masuk ulang lalu coba unggah kembali.' },
    };
  }

  const imageBytes = toExactUint8Array(params.body);
  if (!imageBytes) {
    return { status: 400, body: { error: 'Data gambar tidak diterima oleh server.' } };
  }
  if (imageBytes.byteLength < MIN_IMAGE_BYTES) {
    return { status: 400, body: { error: 'File gambar kosong atau terlalu kecil.' } };
  }
  if (imageBytes.byteLength > MAX_IMAGE_BYTES) {
    return { status: 413, body: { error: 'Ukuran gambar melebihi batas maksimal 3 MB.' } };
  }

  const detectedExt = detectImageFormatFromBytes(imageBytes);
  if (!detectedExt) {
    return {
      status: 400,
      body: { error: 'Format file gambar tidak valid. Gunakan JPEG, PNG, atau WebP asli.' },
    };
  }

  const originalName = decodeHeaderValue(params.filenameHeader);
  const rawMime = (params.contentTypeHeader || '').split(';')[0].trim().toLowerCase();
  const extFromName = (originalName.toLowerCase().match(/\.([a-z0-9]{2,5})$/) || [])[1] || '';
  const extFromMime = IMAGE_EXT_BY_MIME[rawMime] || '';
  if (
    (extFromName && !ALLOWED_IMAGE_EXT.has(extFromName)) ||
    (extFromMime && !ALLOWED_IMAGE_EXT.has(extFromMime))
  ) {
    return {
      status: 400,
      body: { error: 'Format gambar harus JPG, PNG, atau WebP.' },
    };
  }

  const contentType = IMAGE_MIME_BY_EXT[detectedExt] || 'image/jpeg';
  const safeUid = user.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user';
  const slug = slugifyAudioName(originalName || 'foto-undangan').slice(0, 36);
  const rand = randomHex(4);
  const objectKey = `images/${safeUid}/${slug}-${Date.now().toString(36)}-${rand}.${detectedExt}`;

  const payloadHash = await sha256Hex(imageBytes);
  const signed = await signR2Request({
    config,
    method: 'PUT',
    objectKey,
    payloadHash,
    contentType,
    cacheControl: 'public, max-age=31536000, immutable',
  });

  try {
    const r2Res = await fetch(signed.url, {
      method: 'PUT',
      headers: {
        ...signed.headers,
        'Content-Length': String(imageBytes.byteLength),
      },
      body: imageBytes,
    });

    if (!r2Res.ok) {
      const errText = (await r2Res.text().catch(() => '')).slice(0, 240);
      console.error('R2 image PUT failed:', r2Res.status, errText);
      return {
        status: 502,
        body: {
          error:
            r2Res.status === 403
              ? 'Akses tulis gambar ke bucket R2 ditolak (403).'
              : `Gagal menyimpan gambar ke Cloudflare R2 (${r2Res.status}).`,
        },
      };
    }

    const publicUrl = `${config.publicUrl}/${objectKey}`;
    return {
      status: 201,
      body: {
        r2Key: objectKey,
        imageUrl: publicUrl,
        mimeType: contentType,
        fileSizeBytes: imageBytes.byteLength,
      },
    };
  } catch (err) {
    console.error('R2 image upload error:', err);
    return {
      status: 502,
      body: { error: 'Koneksi server ke Cloudflare R2 gagal. Coba lagi beberapa saat.' },
    };
  }
}

const MAX_ORDER_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Public upload endpoint for /form-order buyer photos (Shopee/Tokopedia buyers
 * who are not signed into Google). Strictly validates JPEG/PNG/WebP magic bytes,
 * caps file size at 2 MB, and stores under an isolated order-uploads/ prefix
 * with unique random filenames so existing assets can never be overwritten.
 */
export async function handleR2UploadOrderImage(params: {
  orderRefHeader?: string;
  contentTypeHeader?: string;
  filenameHeader?: string;
  body: unknown;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const config = getR2Config();
  if (!config) {
    return {
      status: 503,
      body: {
        error: 'Penyimpanan foto sementara belum tersedia. Anda dapat melampirkan tautan Google Drive sebagai alternatif.',
      },
    };
  }

  const imageBytes = toExactUint8Array(params.body);
  if (!imageBytes) {
    return { status: 400, body: { error: 'Data foto tidak diterima oleh server.' } };
  }
  if (imageBytes.byteLength < MIN_IMAGE_BYTES) {
    return { status: 400, body: { error: 'File foto kosong atau terlalu kecil.' } };
  }
  if (imageBytes.byteLength > MAX_ORDER_IMAGE_BYTES) {
    return { status: 413, body: { error: 'Ukuran foto melebihi batas maksimal 2 MB setelah kompresi.' } };
  }

  const detectedExt = detectImageFormatFromBytes(imageBytes);
  if (!detectedExt) {
    return {
      status: 400,
      body: { error: 'Format foto tidak valid. Gunakan JPG, PNG, atau WebP asli.' },
    };
  }

  const originalName = decodeHeaderValue(params.filenameHeader);
  const rawMime = (params.contentTypeHeader || '').split(';')[0].trim().toLowerCase();
  const extFromName = (originalName.toLowerCase().match(/\.([a-z0-9]{2,5})$/) || [])[1] || '';
  const extFromMime = IMAGE_EXT_BY_MIME[rawMime] || '';
  if (
    (extFromName && !ALLOWED_IMAGE_EXT.has(extFromName)) ||
    (extFromMime && !ALLOWED_IMAGE_EXT.has(extFromMime))
  ) {
    return {
      status: 400,
      body: { error: 'Format foto harus JPG, PNG, atau WebP.' },
    };
  }

  const rawRef = decodeHeaderValue(params.orderRefHeader);
  const safeRef = slugifyAudioName(rawRef || 'order').slice(0, 32) || 'order';
  const slug = slugifyAudioName(originalName || 'foto').slice(0, 28) || 'foto';
  const rand = randomHex(5);
  const contentType = IMAGE_MIME_BY_EXT[detectedExt] || 'image/jpeg';
  const objectKey = `order-uploads/${safeRef}/${slug}-${Date.now().toString(36)}-${rand}.${detectedExt}`;

  const payloadHash = await sha256Hex(imageBytes);
  const signed = await signR2Request({
    config,
    method: 'PUT',
    objectKey,
    payloadHash,
    contentType,
    cacheControl: 'public, max-age=31536000, immutable',
  });

  try {
    const r2Res = await fetch(signed.url, {
      method: 'PUT',
      headers: {
        ...signed.headers,
        'Content-Length': String(imageBytes.byteLength),
      },
      body: imageBytes,
    });

    if (!r2Res.ok) {
      const errText = (await r2Res.text().catch(() => '')).slice(0, 200);
      console.error('R2 order image PUT failed:', r2Res.status, errText);
      return {
        status: 502,
        body: { error: 'Gagal menyimpan foto pesanan. Silakan coba lagi atau lampirkan link Google Drive.' },
      };
    }

    const publicUrl = `${config.publicUrl}/${objectKey}`;
    return {
      status: 201,
      body: {
        r2Key: objectKey,
        imageUrl: publicUrl,
        mimeType: contentType,
        fileSizeBytes: imageBytes.byteLength,
      },
    };
  } catch (err) {
    console.error('R2 order image upload error:', err);
    return {
      status: 502,
      body: { error: 'Koneksi penyimpanan foto sedang sibuk. Silakan coba lagi.' },
    };
  }
}

