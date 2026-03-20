import { PDFDocument, rgb } from 'pdf-lib';
import type { ExportWorkerInput, ExportWorkerMessage, PageState, CropState } from '../types';

// Convert inches to PDF points (1in = 72pt)
function inToPt(inches: number): number {
  return inches * 72;
}

function mmToPt(mm: number): number {
  return (mm / 25.4) * 72;
}

function toPt(value: number, unit: 'in' | 'mm'): number {
  return unit === 'in' ? inToPt(value) : mmToPt(value);
}

async function renderFrameToBytes(
  arrayBuffer: ArrayBuffer,
  frame: { x: number; y: number; width: number; height: number },
  crop: CropState,
  targetW: number,
  targetH: number
): Promise<Uint8Array> {
  const frameW = Math.round(frame.width * targetW);
  const frameH = Math.round(frame.height * targetH);

  const blob = new Blob([arrayBuffer]);
  const bitmap = await createImageBitmap(blob);

  const canvas = new OffscreenCanvas(frameW, frameH);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D context in worker');

  // Apply crop transform: scale then translate
  const scaledW = bitmap.width * crop.scale;
  const scaledH = bitmap.height * crop.scale;

  // Center + user pan offset (normalised from preview pixels into ratio)
  const drawX = (frameW - scaledW) / 2 + crop.translateX;
  const drawY = (frameH - scaledH) / 2 + crop.translateY;

  ctx.drawImage(bitmap, drawX, drawY, scaledW, scaledH);
  bitmap.close();

  const outputBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 });
  const buf = await outputBlob.arrayBuffer();
  return new Uint8Array(buf);
}

async function compilePDF(input: ExportWorkerInput): Promise<ArrayBuffer> {
  const { pages, config, mediaFiles } = input;
  const { dimensions, dpi } = config;
  const unit = dimensions.unit;

  // Build a fileName→ArrayBuffer map
  const fileMap = new Map<string, ArrayBuffer>();
  for (const mf of mediaFiles) {
    fileMap.set(mf.fileName, mf.arrayBuffer);
  }

  const pdfDoc = await PDFDocument.create();
  const pageWidthPt = toPt(dimensions.width, unit);
  const pageHeightPt = toPt(dimensions.height, unit);

  // Full-res pixel dimensions
  const pxW = Math.round(dimensions.width * (unit === 'in' ? dpi : (dpi / 25.4)));
  const pxH = Math.round(dimensions.height * (unit === 'in' ? dpi : (dpi / 25.4)));

  const total = pages.length;

  for (let pi = 0; pi < pages.length; pi++) {
    const page: PageState = pages[pi];
    const pdfPage = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    // White background
    pdfPage.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidthPt,
      height: pageHeightPt,
      color: rgb(1, 1, 1),
    });

    for (const frame of page.frames) {
      const fileName = page.frameImageMap[frame.id];
      if (!fileName) continue;

      const arrayBuffer = fileMap.get(fileName);
      if (!arrayBuffer) continue;

      const crop: CropState = page.frameCropState[frame.id] ?? {
        translateX: 0,
        translateY: 0,
        scale: 1,
      };

      try {
        const jpegBytes = await renderFrameToBytes(arrayBuffer, frame, crop, pxW, pxH);
        const embeddedImage = await pdfDoc.embedJpg(jpegBytes);

        // PDF coordinate origin is bottom-left; canvas is top-left
        const xPt = frame.x * pageWidthPt;
        const yPt = pageHeightPt - (frame.y + frame.height) * pageHeightPt;
        const wPt = frame.width * pageWidthPt;
        const hPt = frame.height * pageHeightPt;

        pdfPage.drawImage(embeddedImage, { x: xPt, y: yPt, width: wPt, height: hPt });
      } catch (err) {
        console.error(`[PDF Worker] Failed to embed ${fileName}:`, err);
      }
    }

    // Signal progress
    const msg: ExportWorkerMessage = { type: 'progress', page: pi + 1, total };
    self.postMessage(msg);

    // Yield to allow GC between pages
    await new Promise((r) => setTimeout(r, 0));
  }

  const pdfBytes = await pdfDoc.save();
  return pdfBytes.buffer as ArrayBuffer;
}

self.onmessage = async (e: MessageEvent<ExportWorkerInput>) => {
  try {
    const pdfBytes = await compilePDF(e.data);
    const doneMsg: ExportWorkerMessage = { type: 'done', pdfBytes };
    self.postMessage(doneMsg, { transfer: [doneMsg.pdfBytes as ArrayBuffer] });
  } catch (err) {
    const errMsg: ExportWorkerMessage = {
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(errMsg);
  }
};
