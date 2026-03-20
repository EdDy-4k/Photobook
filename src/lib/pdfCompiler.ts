import { PDFDocument, rgb } from 'pdf-lib';
import type { BookConfig, PageState, CropState } from '../types';

function toPt(value: number, unit: 'in' | 'mm'): number {
  return unit === 'in' ? value * 72 : (value / 25.4) * 72;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8)  & 255) / 255,
    b: ( num        & 255) / 255,
  };
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = url;
  });
}

async function renderPageToCanvas(
  page: PageState,
  pxW: number,
  pxH: number,
  fileMap: Map<string, ArrayBuffer>,
  offsetX = 0,
  existingCanvas?: HTMLCanvasElement,
): Promise<HTMLCanvasElement> {
  const canvas = existingCanvas ?? document.createElement('canvas');
  if (!existingCanvas) { canvas.width = pxW; canvas.height = pxH; }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No 2D context');

  // Background
  if (page.background) {
    const { type, color, color2, angle } = page.background;
    if (type === 'gradient' && color2) {
      const rad = ((angle ?? 135) * Math.PI) / 180;
      const grd = ctx.createLinearGradient(
        offsetX + pxW / 2 - Math.cos(rad) * pxW / 2,
        pxH / 2 - Math.sin(rad) * pxH / 2,
        offsetX + pxW / 2 + Math.cos(rad) * pxW / 2,
        pxH / 2 + Math.sin(rad) * pxH / 2,
      );
      grd.addColorStop(0, color);
      grd.addColorStop(1, color2);
      ctx.fillStyle = grd;
    } else {
      ctx.fillStyle = color;
    }
  } else {
    ctx.fillStyle = '#ffffff';
  }
  ctx.fillRect(offsetX, 0, pxW, pxH);

  for (const frame of page.frames) {
    const fileName = page.frameImageMap[frame.id];
    if (!fileName) continue;
    const ab = fileMap.get(fileName);
    if (!ab) continue;

    const crop: CropState = page.frameCropState[frame.id] ?? {
      translateX: 0, translateY: 0, scale: 1,
    };

    const objectUrl = URL.createObjectURL(new Blob([ab]));
    try {
      const img = await loadImage(objectUrl);

      const fX = offsetX + Math.round(frame.x * pxW);
      const fY = Math.round(frame.y * pxH);
      const fW = Math.round(frame.width  * pxW);
      const fH = Math.round(frame.height * pxH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(fX, fY, fW, fH);
      ctx.clip();

      const scaleToFill =
        Math.max(fW / img.naturalWidth, fH / img.naturalHeight) * crop.scale;
      const drawW = img.naturalWidth  * scaleToFill;
      const drawH = img.naturalHeight * scaleToFill;
      const panScale = pxW / 720;
      const drawX = fX + (fW - drawW) / 2 + crop.translateX * panScale;
      const drawY = fY + (fH - drawH) / 2 + crop.translateY * panScale;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch (err) {
      console.error(`[PDF] Frame "${fileName}":`, err);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return canvas;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('canvas.toBlob null')); return; }
        blob.arrayBuffer()
          .then((buf) => resolve(new Uint8Array(buf as ArrayBuffer)))
          .catch(reject);
      },
      'image/jpeg', 0.95,
    );
  });
}

export async function compilePDF(
  pages: PageState[],
  config: BookConfig,
  mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[],
  onProgress: (current: number, total: number) => void,
): Promise<Blob> {
  const { dimensions, dpi } = config;
  const { unit } = dimensions;
  const spreadMode = config.spreadMode;

  const fileMap = new Map<string, ArrayBuffer>();
  for (const mf of mediaFiles) fileMap.set(mf.fileName, mf.arrayBuffer);

  const pdfDoc   = await PDFDocument.create();
  const pageWPt  = toPt(dimensions.width,  unit);
  const pageHPt  = toPt(dimensions.height, unit);
  const dpiMult  = unit === 'in' ? dpi : dpi / 25.4;
  const pxW      = Math.round(dimensions.width  * dpiMult);
  const pxH      = Math.round(dimensions.height * dpiMult);

  if (spreadMode && pages.length >= 2) {
    const spreadWPt  = pageWPt * 2;
    const totalPairs = Math.ceil(pages.length / 2);
    let   pairCount  = 0;

    for (let i = 0; i < pages.length; i += 2) {
      const leftPage  = pages[i];
      const rightPage = pages[i + 1];

      if (rightPage) {
        const spreadCanvas = document.createElement('canvas');
        spreadCanvas.width  = pxW * 2;
        spreadCanvas.height = pxH;
        const ctx = spreadCanvas.getContext('2d', { alpha: false })!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pxW * 2, pxH);

        await renderPageToCanvas(leftPage,  pxW, pxH, fileMap, 0,   spreadCanvas);
        await renderPageToCanvas(rightPage, pxW, pxH, fileMap, pxW, spreadCanvas);

        const jpegBytes = await canvasToJpegBytes(spreadCanvas);
        const pdfPage   = pdfDoc.addPage([spreadWPt, pageHPt]);
        const img       = await pdfDoc.embedJpg(jpegBytes);
        pdfPage.drawImage(img, { x: 0, y: 0, width: spreadWPt, height: pageHPt });
      } else {
        const canvas    = await renderPageToCanvas(leftPage, pxW, pxH, fileMap);
        const jpegBytes = await canvasToJpegBytes(canvas);
        const pdfPage   = pdfDoc.addPage([pageWPt, pageHPt]);
        const img       = await pdfDoc.embedJpg(jpegBytes);
        pdfPage.drawImage(img, { x: 0, y: 0, width: pageWPt, height: pageHPt });
      }

      pairCount++;
      onProgress(pairCount, totalPairs);
      await yieldToMain();
    }
  } else {
    for (let pi = 0; pi < pages.length; pi++) {
      const canvas    = await renderPageToCanvas(pages[pi], pxW, pxH, fileMap);
      const jpegBytes = await canvasToJpegBytes(canvas);
      const pdfPage   = pdfDoc.addPage([pageWPt, pageHPt]);

      const bg = pages[pi].background;
      if (bg?.type === 'solid') {
        const { r, g, b } = hexToRgb(bg.color);
        pdfPage.drawRectangle({
          x: 0, y: 0, width: pageWPt, height: pageHPt,
          color: rgb(r, g, b),
        });
      } else {
        pdfPage.drawRectangle({
          x: 0, y: 0, width: pageWPt, height: pageHPt,
          color: rgb(1, 1, 1),
        });
      }

      const img = await pdfDoc.embedJpg(jpegBytes);
      pdfPage.drawImage(img, { x: 0, y: 0, width: pageWPt, height: pageHPt });

      onProgress(pi + 1, pages.length);
      await yieldToMain();
    }
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([new Uint8Array(pdfBytes.buffer as ArrayBuffer)], {
    type: 'application/pdf',
  });
}
