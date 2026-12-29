import type { WallpaperVisibility } from '../types/models';

export const ALLOWED_WALLPAPER_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_WALLPAPER_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw upload cap
export const MAX_WALLPAPER_EDGE_PX = 2560;
export const MIN_WALLPAPER_EDGE_PX = 64;

export interface WallpaperVisibilityPreset {
  id: WallpaperVisibility;
  label: string;
  description: string;
  imageOpacity: number;
  scrimAlpha: number;
  blurPx: number;
  tintAlpha: number;
}

export const WALLPAPER_VISIBILITY_PRESETS: Record<WallpaperVisibility, WallpaperVisibilityPreset> = {
  subtle: {
    id: 'subtle',
    label: 'Subtle',
    description: 'Moody backdrop with gentle blur',
    imageOpacity: 0.55,
    scrimAlpha: 0.46,
    blurPx: 4,
    tintAlpha: 0.14,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    description: 'Brighter wallpaper, soft blur, dark mood',
    imageOpacity: 0.74,
    scrimAlpha: 0.28,
    blurPx: 3,
    tintAlpha: 0.09,
  },
  visible: {
    id: 'visible',
    label: 'Visible',
    description: 'Luminous backdrop showing clearly through glass',
    imageOpacity: 0.88,
    scrimAlpha: 0.16,
    blurPx: 2,
    tintAlpha: 0.05,
  },
};

export const WALLPAPER_VISIBILITY_LIST: WallpaperVisibilityPreset[] = [
  WALLPAPER_VISIBILITY_PRESETS.subtle,
  WALLPAPER_VISIBILITY_PRESETS.balanced,
  WALLPAPER_VISIBILITY_PRESETS.visible,
];

export interface WallpaperValidationError {
  ok: false;
  message: string;
}

export interface WallpaperMetadataCheck {
  ok: true;
  mimeType: (typeof ALLOWED_WALLPAPER_MIME_TYPES)[number];
}

/**
 * Pure pre-decode validation so unsupported or oversized files fail fast
 * with a clear, friendly error before reading pixel data.
 */
export function validateWallpaperFileMeta(file: {
  type: string;
  size: number;
  name: string;
}): WallpaperMetadataCheck | WallpaperValidationError {
  const normalizedType = file.type.toLowerCase();
  if (
    !ALLOWED_WALLPAPER_MIME_TYPES.includes(
      normalizedType as (typeof ALLOWED_WALLPAPER_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      message: 'Please choose a static JPG, PNG, or WebP image (SVG and GIF are not supported).',
    };
  }
  if (file.size <= 0) {
    return { ok: false, message: 'The selected file is empty.' };
  }
  if (file.size > MAX_WALLPAPER_FILE_BYTES) {
    return {
      ok: false,
      message: 'Image is larger than 15 MB. Please select a smaller file.',
    };
  }
  return {
    ok: true,
    mimeType: normalizedType as (typeof ALLOWED_WALLPAPER_MIME_TYPES)[number],
  };
}

export interface ProcessedWallpaper {
  blob: Blob;
  mimeType: string;
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Safely decodes, validates dimensions, and downscales oversized images onto an
 * offscreen canvas (max 2560px edge) so desktop GPU memory stays crisp and light.
 */
export async function processWallpaperFile(file: File): Promise<ProcessedWallpaper> {
  const metaCheck = validateWallpaperFileMeta(file);
  if (!metaCheck.ok) {
    throw new Error(metaCheck.message);
  }

  let bitmap: ImageBitmap | null = null;
  let width = 0;
  let height = 0;

  try {
    bitmap = await createImageBitmap(file);
    width = bitmap.width;
    height = bitmap.height;
  } catch {
    throw new Error('Could not decode that image. It may be corrupted or unsupported.');
  }

  if (width < MIN_WALLPAPER_EDGE_PX || height < MIN_WALLPAPER_EDGE_PX) {
    bitmap.close();
    throw new Error(`Image is too small. Minimum size is ${MIN_WALLPAPER_EDGE_PX}×${MIN_WALLPAPER_EDGE_PX}px.`);
  }

  const longest = Math.max(width, height);
  const scale = longest > MAX_WALLPAPER_EDGE_PX ? MAX_WALLPAPER_EDGE_PX / longest : 1;
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  // If image is already compact (< 2.5 MB and within max edge), keep original static blob cleanly
  if (scale === 1 && file.size <= 2.5 * 1024 * 1024) {
    bitmap.close();
    return {
      blob: file.slice(0, file.size, metaCheck.mimeType),
      mimeType: metaCheck.mimeType,
      fileName: file.name,
      width,
      height,
      sizeBytes: file.size,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Your browser could not prepare the image canvas.');
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const outBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/webp', 0.88);
  });
  const finalBlob =
    outBlob ??
    (await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88);
    }));

  if (!finalBlob) {
    throw new Error('Failed to optimize the wallpaper image.');
  }

  return {
    blob: finalBlob,
    mimeType: finalBlob.type || 'image/webp',
    fileName: file.name,
    width: targetW,
    height: targetH,
    sizeBytes: finalBlob.size,
  };
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
