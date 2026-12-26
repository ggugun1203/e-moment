export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  initialQuality?: number;
  maxTargetBytes?: number;
  preferJpeg?: boolean;
}

let webpSupportedCache: boolean | null = null;

function supportsWebpEncoding(): boolean {
  if (webpSupportedCache !== null) return webpSupportedCache;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    webpSupportedCache = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webpSupportedCache = false;
  }
  return webpSupportedCache;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.round((base64Len * 3) / 4);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compresses an uploaded image file client-side into a crisp, lightweight WebP/JPEG data URL
 * so invitations load fast on mobile networks and stay safely within Firestore document limits.
 */
export async function compressImageFile(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  const maxWidth = options.maxWidth ?? 960;
  const maxHeight = options.maxHeight ?? 1200;
  const initialQuality = options.initialQuality ?? 0.8;
  const maxTargetBytes = options.maxTargetBytes ?? 140 * 1024; // 140 KB default target

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      el.src = objectUrl;
    });

    const ratio = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    let targetW = Math.max(1, Math.round(img.naturalWidth * ratio));
    let targetH = Math.max(1, Math.round(img.naturalHeight * ratio));

    const useWebp = !options.preferJpeg && supportsWebpEncoding();
    const mime = useWebp ? 'image/webp' : 'image/jpeg';
    const format: 'webp' | 'jpeg' = useWebp ? 'webp' : 'jpeg';

    const renderToDataUrl = (w: number, h: number, quality: number) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas browser tidak tersedia.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (!useWebp) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL(mime, quality);
    };

    let quality = initialQuality;
    let dataUrl = renderToDataUrl(targetW, targetH, quality);
    let compressedBytes = estimateDataUrlBytes(dataUrl);

    // Iteratively step down quality/resolution if still above target byte budget
    let attempts = 0;
    while (compressedBytes > maxTargetBytes && attempts < 4) {
      attempts += 1;
      if (quality > 0.56) {
        quality = Math.max(0.52, Number((quality - 0.1).toFixed(2)));
      } else {
        targetW = Math.max(360, Math.round(targetW * 0.84));
        targetH = Math.max(360, Math.round(targetH * 0.84));
      }
      dataUrl = renderToDataUrl(targetW, targetH, quality);
      compressedBytes = estimateDataUrlBytes(dataUrl);
    }

    return {
      dataUrl,
      originalBytes: file.size,
      compressedBytes,
      width: targetW,
      height: targetH,
      format,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
