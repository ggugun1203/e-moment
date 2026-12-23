import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

let cachedProjectId: string | null = null;
let cachedJwks: { keys: Map<string, JwkEntry>; expiresAt: number } | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const fromEnv = (process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '').trim();
  if (fromEnv) {
    cachedProjectId = fromEnv;
    return cachedProjectId;
  }
  try {
    const configPath = path.resolve(__dirname, '../firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (parsed.projectId && parsed.projectId.trim()) {
      cachedProjectId = parsed.projectId.trim();
      return cachedProjectId;
    }
  } catch {
    // ignore
  }
  return '';
}

function getR2Config(): R2Config | null {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = (process.env.R2_BUCKET_NAME || '').trim();
  const rawPublicUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');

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
    const value = (process.env[name] || '').trim();
    if (!value) return true;
    if (name === 'R2_PUBLIC_URL' && !/^https?:\/\//i.test(value)) return true;
    return false;
  });
}

export function getR2Status() {
  const missingVars = getR2MissingEnvVars();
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
    },
  };
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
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
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf-8')) as {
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

    const publicKey = crypto.createPublicKey({
      key: { kty: 'RSA', n: jwk.n, e: jwk.e },
      format: 'jwk',
    });

    const signedData = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf-8');
    const signature = base64UrlDecode(parts[2]);
    const ok = crypto.verify('RSA-SHA256', signedData, publicKey, signature);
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

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf-8').digest();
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

function signR2Request(params: {
  config: R2Config;
  method: 'PUT' | 'DELETE';
  objectKey: string;
  payloadHash: string;
  contentType?: string;
  cacheControl?: string;
}): { url: string; headers: Record<string, string> } {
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
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf-8').digest('hex');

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

function hasValidAudioSignature(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  const asciiPrefix = buf.subarray(0, 32).toString('latin1').trimStart().toLowerCase();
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
  if (buf[0] === 0x4d && buf[1] === 0x5a) return false;
  if (buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return false;

  // MP3 ID3 tag
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  // MP3 / AAC ADTS frame sync
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  // WAV (RIFF....WAVE)
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WAVE') return true;
  // OGG
  if (buf.subarray(0, 4).toString('ascii') === 'OggS') return true;
  // M4A / MP4 (ftyp box)
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') return true;
  // WebM / Matroska
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;
  // FLAC
  if (buf.subarray(0, 4).toString('ascii') === 'fLaC') return true;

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

  if (!Buffer.isBuffer(params.body)) {
    return {
      status: 400,
      body: { error: 'Data file audio tidak diterima oleh server.' },
    };
  }

  const audioBuffer = params.body;
  if (audioBuffer.length < MIN_AUDIO_BYTES) {
    return {
      status: 400,
      body: { error: 'File audio kosong atau terlalu kecil.' },
    };
  }
  if (audioBuffer.length > MAX_AUDIO_BYTES) {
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

  if (!hasValidAudioSignature(audioBuffer)) {
    return {
      status: 400,
      body: { error: 'Isi file bukan audio yang valid atau rusak. Pastikan Anda mengunggah file musik asli.' },
    };
  }

  const contentType = MIME_BY_EXT[resolvedExt] || 'audio/mpeg';
  const safeUid = user.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user';
  const slug = slugifyAudioName(rawTitle || originalName);
  const rand = crypto.randomBytes(4).toString('hex');
  const objectKey = `music/${safeUid}/${slug}-${Date.now().toString(36)}-${rand}.${resolvedExt}`;

  const payloadHash = sha256Hex(audioBuffer);
  const signed = signR2Request({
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
        'Content-Length': String(audioBuffer.length),
      },
      body: new Uint8Array(audioBuffer),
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
        fileSizeBytes: audioBuffer.length,
        suggestedTitle: (rawTitle || originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Musik Undangan').slice(0, 120),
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

  const signed = signR2Request({
    config,
    method: 'DELETE',
    objectKey: key,
    payloadHash: sha256Hex(''),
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
