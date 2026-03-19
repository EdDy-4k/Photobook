import { PDFDocument, rgb } from 'pdf-lib';
import type { BookConfig, PageState, CropState } from '../types';

// ─── Unit conversions ────────────────────────────────────────────────────────

function toPt(value: number, unit: 'in' | 'mm'): number {
  return unit === 'in' ? value * 72 : (value / 25.4) * 72;
}

// ─── Render one image frame to JPEG bytes ────────────────────────────────────

async function renderFrameToJpeg(
  arrayBuffer: ArrayBuffer,
  frame: { x: number; y: number; width: number; height: number },
  crop: CropState,
  pagePixelW: number,
  pagePixelH: number
): Promise<Uint8Array> {
  const frameW = Math.max(1, Math.round(frame.width * pagePixelW));
  const frameH = Math.max(1, Math.round(frame.height * pagePixelH));

  const blob = new Blob([arrayBuffer]);
  const bitmap = await createImageBitmap(blob);

  // Use a regular canvas (works in main thread, no OffscreenCanvas issues)
  const canvas = document.createElement('canvas');
  canvas.width = frameW;
  canvas.height = frameH;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas 2D context');

  const scaledW = bitmap.width * crop.scale;
  const scaledH = bitmap.height * crop.scale;
  const drawX = (frameW - scaledW) / 2 + crop.translateX;
  const drawY = (frameH - scaledH) / 2 + crop.translateY;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, frameW, frameH);
  ctx.drawImage(bitmap, drawX, drawY, scaledW, scaledH);
  bitmap.close();

  // Convert canvas to JPEG bytes
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('canvas.toBlob returned null')); return; }
        blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
      },
      'image/jpeg',
      0.95
    );
  });
}

// ─── Yield to browser between pages to keep UI responsive ───────────────────

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ─── Main export function ────────────────────────────────────────────────────

export async function compilePDF(
  pages: PageState[],
  config: BookConfig,
  mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[],
  onProgress: (current: number, total: number) => void
): Promise<Blob> {
  const { dimensions, dpi } = config;
  const { unit } = dimensions;

  const fileMap = new Map<string, ArrayBuffer>();
  for (const mf of mediaFiles) {
    fileMap.set(mf.fileName, mf.arrayBuffer);
  }

  const pdfDoc = await PDFDocument.create();
  const pageWidthPt = toPt(dimensions.width, unit);
  const pageHeightPt = toPt(dimensions.height, unit);

  // Full resolution pixel size
  const dpiMultiplier = unit === 'in' ? dpi : dpi / 25.4;
  const pxW = Math.round(dimensions.width * dpiMultiplier);
  const pxH = Math.round(dimensions.height * dpiMultiplier);

  for (let pi = 0; pi < pages.length; pi++) {
    const page = pages[pi];
    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    pdfPage.drawRectangle({
      x: 0, y: 0,
      width: pageWidthPt, height: pageHeightPt,
      color: rgb(1, 1, 1),
    });

    for (const frame of page.frames) {
      const fileName = page.frameImageMap[frame.id];
      if (!fileName) continue;

      const arrayBuffer = fileMap.get(fileName);
      if (!arrayBuffer) continue;

      const crop: CropState = page.frameCropState[frame.id] ?? {
        translateX: 0, translateY: 0, scale: 1,
      };

      try {
        const jpegBytes = await renderFrameToJpeg(arrayBuffer, frame, crop, pxW, pxH);
        const embeddedImage = await pdfDoc.embedJpg(jpegBytes);

        // PDF origin is bottom-left; our canvas is top-left — flip Y
        const xPt = frame.x * pageWidthPt;
        const yPt = pageHeightPt - (frame.y + frame.height) * pageHeightPt;
        const wPt = frame.width * pageWidthPt;
        const hPt = frame.height * pageHeightPt;

        pdfPage.drawImage(embeddedImage, { x: xPt, y: yPt, width: wPt, height: hPt });
      } catch (err) {
        console.error(`[PDF] Failed to embed "${fileName}":`, err);
        // Continue with other frames rather than aborting the whole export
      }
    }

    onProgress(pi + 1, pages.length);

    // Yield between pages so the progress bar updates and the tab stays alive
    await yieldToMain();
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
}
