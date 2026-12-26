import { auth } from '../lib/firebase';

export interface R2StatusResponse {
  configured: boolean;
  bucketName: string | null;
  publicUrl: string | null;
  maxAudioBytes: number;
  allowedExtensions: string[];
  missingVars: string[];
  invalidPublicUrl?: boolean;
}

export interface R2UploadAudioResponse {
  r2Key: string;
  audioUrl: string;
  mimeType: string;
  fileSizeBytes: number;
  suggestedTitle: string;
}

export async function fetchR2Status(): Promise<R2StatusResponse> {
  try {
    const res = await fetch('/api/media/r2/status', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        configured: false,
        bucketName: null,
        publicUrl: null,
        maxAudioBytes: 10 * 1024 * 1024,
        allowedExtensions: ['mp3', 'm4a', 'ogg', 'wav', 'aac', 'webm'],
        missingVars: [],
      };
    }
    return (await res.json()) as R2StatusResponse;
  } catch {
    return {
      configured: false,
      bucketName: null,
      publicUrl: null,
      maxAudioBytes: 10 * 1024 * 1024,
      allowedExtensions: ['mp3', 'm4a', 'ogg', 'wav', 'aac', 'webm'],
      missingVars: [],
    };
  }
}

export async function uploadAudioToR2(
  file: File,
  options?: { title?: string }
): Promise<R2UploadAudioResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan login terlebih dahulu sebelum mengunggah file musik.');
  }

  const idToken = await user.getIdToken();
  const contentType =
    file.type && file.type.startsWith('audio/') ? file.type : 'application/octet-stream';

  const res = await fetch('/api/media/r2/upload-audio', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': contentType,
      'X-Audio-Filename': encodeURIComponent(file.name),
      'X-Audio-Title': encodeURIComponent((options?.title || '').trim()),
    },
    body: file,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<R2UploadAudioResponse> & {
    error?: string;
  };

  if (!res.ok || !data.audioUrl || !data.r2Key) {
    throw new Error(data.error || `Gagal mengunggah audio ke Cloudflare R2 (${res.status}).`);
  }

  return {
    r2Key: data.r2Key,
    audioUrl: data.audioUrl,
    mimeType: data.mimeType || contentType,
    fileSizeBytes: data.fileSizeBytes || file.size,
    suggestedTitle: data.suggestedTitle || file.name.replace(/\.[^/.]+$/, ''),
  };
}

export async function deleteAudioFromR2(r2Key: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan login terlebih dahulu untuk menghapus file musik.');
  }

  const idToken = await user.getIdToken();
  const res = await fetch('/api/media/r2/audio', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ r2Key }),
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || `Gagal menghapus file audio dari Cloudflare R2 (${res.status}).`);
  }
}

export interface R2UploadImageResponse {
  r2Key: string;
  imageUrl: string;
  mimeType: string;
  fileSizeBytes: number;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/data:([^;]+);/i);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadImageToR2(
  input: File | Blob | string,
  options?: { filename?: string }
): Promise<R2UploadImageResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan login terlebih dahulu sebelum mengunggah foto.');
  }

  const blob = typeof input === 'string' ? dataUrlToBlob(input) : input;
  const contentType =
    blob.type && /^image\/(jpeg|jpg|png|webp)$/i.test(blob.type) ? blob.type : 'image/jpeg';
  const defaultExt = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const filename = (options?.filename || (input instanceof File ? input.name : `foto-undangan.${defaultExt}`)).trim();

  const idToken = await user.getIdToken();
  const res = await fetch('/api/media/r2/upload-image', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': contentType,
      'X-Image-Filename': encodeURIComponent(filename),
    },
    body: blob,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<R2UploadImageResponse> & {
    error?: string;
  };

  if (!res.ok || !data.imageUrl || !data.r2Key) {
    throw new Error(data.error || `Gagal mengunggah foto ke Cloudflare R2 (${res.status}).`);
  }

  return {
    r2Key: data.r2Key,
    imageUrl: data.imageUrl,
    mimeType: data.mimeType || contentType,
    fileSizeBytes: data.fileSizeBytes || blob.size,
  };
}

export async function uploadOrderImageToR2(
  input: File | Blob | string,
  options?: { filename?: string; orderRef?: string }
): Promise<R2UploadImageResponse> {
  const blob = typeof input === 'string' ? dataUrlToBlob(input) : input;
  const contentType =
    blob.type && /^image\/(jpeg|jpg|png|webp)$/i.test(blob.type) ? blob.type : 'image/jpeg';
  const defaultExt = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const filename = (
    options?.filename || (input instanceof File ? input.name : `foto-order.${defaultExt}`)
  ).trim();
  const orderRef = (options?.orderRef || 'order').trim().slice(0, 48);

  const res = await fetch('/api/orders/upload-image', {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
      'X-Image-Filename': encodeURIComponent(filename),
      'X-Order-Ref': encodeURIComponent(orderRef),
    },
    body: blob,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<R2UploadImageResponse> & {
    error?: string;
  };

  if (!res.ok || !data.imageUrl || !data.r2Key) {
    throw new Error(
      data.error || `Gagal mengunggah foto (${res.status}). Anda bisa tempel tautan Google Drive.`
    );
  }

  return {
    r2Key: data.r2Key,
    imageUrl: data.imageUrl,
    mimeType: data.mimeType || contentType,
    fileSizeBytes: data.fileSizeBytes || blob.size,
  };
}

