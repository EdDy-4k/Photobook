import type { BookConfig, PageState, CropState } from '../types';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ImageFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/bmp';

export interface ExportImageOptions {
  format: ImageFormat;
  quality: number;       // 0.0 – 1.0 (ignored for lossless formats)
  dpi: number;
  scope: 'all' | 'current';
  currentPageIndex: number;
}

export const FORMAT_META: Record<ImageFormat, {
  label: string; ext: string; lossy: boolean; description: string;
}> = {
  'image/jpeg': { label: 'JPEG', ext: 'jpg',  lossy: true,  description: 'Best for photos — smaller file size' },
  'image/png':  { label: 'PNG',  ext: 'png',  lossy: false, description: 'Lossless — best for sharp edges & text' },
  'image/webp': { label: 'WebP', ext: 'webp', lossy: true,  description: 'Modern format — small size, great quality' },
  'image/gif':  { label: 'GIF',  ext: 'gif',  lossy: false, description: 'Limited colors — not recommended for photos' },
  'image/bmp':  { label: 'BMP',  ext: 'bmp',  lossy: false, description: 'Uncompressed — very large files' },
};

// Chrome caps canvas at ~16384px per side. We stay well under that.
const MAX_CANVAS_PX = 8192;

function toExportPixels(sizeInInches: number, dpi: number): number {
  return Math.min(Math.round(sizeInInches * dpi), MAX_CANVAS_PX);
}

// ─── Load a File into an HTMLImageElement reliably ───────────────────────────

function loadImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image from URL`));
    img.src = objectUrl;
  });
}

// ─── Render a full page to a canvas at export resolution ────────────────────

async function renderPageToCanvas(
  page: PageState,
  config: BookConfig,
  fileMap: Map<string, ArrayBuffer>,
): Promise<HTMLCanvasElement> {
  const { dimensions, dpi } = config;
  const wIn = dimensions.unit === 'in' ? dimensions.width  : dimensions.width  / 25.4;
  const hIn = dimensions.unit === 'in' ? dimensions.height : dimensions.height / 25.4;

  const pxW = toExportPixels(wIn, dpi);
  const pxH = toExportPixels(hIn, dpi);

  const canvas = document.createElement('canvas');
  canvas.width  = pxW;
  canvas.height = pxH;

  // alpha: false improves JPEG quality — no transparency channel to compress
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Could not get canvas 2D context');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, pxW, pxH);

  for (const frame of page.frames) {
    const fileName = page.frameImageMap[frame.id];
    if (!fileName) continue;

    const arrayBuffer = fileMap.get(fileName);
    if (!arrayBuffer) continue;

    const crop: CropState = page.frameCropState[frame.id] ?? {
      translateX: 0, translateY: 0, scale: 1,
    };

    // Create a fresh object URL for each image draw
    const objectUrl = URL.createObjectURL(new Blob([arrayBuffer]));

    try {
      const img = await loadImage(objectUrl);

      const frameX = Math.round(frame.x * pxW);
      const frameY = Math.round(frame.y * pxH);
      const frameW = Math.round(frame.width  * pxW);
      const frameH = Math.round(frame.height * pxH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, frameW, frameH);
      ctx.clip();

      // Scale the image to fill the frame at full resolution, then apply crop
      const scaleToFillX = frameW / img.naturalWidth;
      const scaleToFillY = frameH / img.naturalHeight;
      const scaleToFill  = Math.max(scaleToFillX, scaleToFillY) * crop.scale;

      const drawW = img.naturalWidth  * scaleToFill;
      const drawH = img.naturalHeight * scaleToFill;

      // Centre + apply pan offset (translateX/Y are in preview pixels at 720px wide;
      // scale them to export resolution)
      const previewCanvasW = 720;
      const panScale = pxW / previewCanvasW;

      const drawX = frameX + (frameW - drawW) / 2 + crop.translateX * panScale;
      const drawY = frameY + (frameH - drawH) / 2 + crop.translateY * panScale;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch (err) {
      console.error(`[ImageExport] Failed to render "${fileName}":`, err);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return canvas;
}

// ─── Canvas → Blob with quality ──────────────────────────────────────────────

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Clamp quality to valid range; pass undefined for lossless formats
    const q = FORMAT_META[format].lossy
      ? Math.max(0.01, Math.min(1.0, quality))
      : undefined;

    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error(`canvas.toBlob returned null for ${format}`)); return; }
        resolve(blob);
      },
      format,
      q,
    );
  });
}

// ─── Trigger browser download ─────────────────────────────────────────────────

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ─── Main export function ─────────────────────────────────────────────────────

export async function exportAsImages(
  pages: PageState[],
  config: BookConfig,
  mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[],
  options: ExportImageOptions,
  onProgress: (current: number, total: number) => void,
): Promise<void> {
  // Build fileName → ArrayBuffer lookup
  const fileMap = new Map<string, ArrayBuffer>();
  for (const mf of mediaFiles) {
    fileMap.set(mf.fileName, mf.arrayBuffer);
  }

  const meta      = FORMAT_META[options.format];
  const timestamp = Date.now();
  const total     = pages.length;

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];

    const canvas = await renderPageToCanvas(page, config, fileMap);
    const blob   = await canvasToBlob(canvas, options.format, options.quality);

    const pageNum  = String(page.index + 1).padStart(2, '0');
    const filename = `photobook-${timestamp}-page-${pageNum}.${meta.ext}`;

    downloadBlob(blob, filename);

    // Small gap between downloads so browser queues them correctly
    if (i < total - 1) await new Promise((r) => setTimeout(r, 500));

    onProgress(i + 1, total);
    await yieldToMain();
  }
}

// ─── Rough file size estimate ─────────────────────────────────────────────────

export function estimateFileSizeKB(
  widthIn: number,
  heightIn: number,
  dpi: number,
  format: ImageFormat,
  quality: number,
): string {
  const pxW      = toExportPixels(widthIn,  dpi);
  const pxH      = toExportPixels(heightIn, dpi);
  const rawBytes = pxW * pxH * 3;

  let compressed: number;
  switch (format) {
    case 'image/jpeg': compressed = rawBytes * 0.1  * quality; break;
    case 'image/webp': compressed = rawBytes * 0.07 * quality; break;
    case 'image/png':  compressed = rawBytes * 0.4;             break;
    case 'image/bmp':  compressed = rawBytes;                   break;
    case 'image/gif':  compressed = rawBytes * 0.3;             break;
    default:           compressed = rawBytes * 0.5;
  }

  const kb = compressed / 1024;
  return kb > 1024 ? `~${(kb / 1024).toFixed(1)} MB` : `~${Math.round(kb)} KB`;
}
