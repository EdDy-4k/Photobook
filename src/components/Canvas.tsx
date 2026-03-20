import { useRef } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import { FrameCell } from './FrameCell';
import type { Frame, PageBackground } from '../types';

const SINGLE_PAGE_W = 720;

function bgToCss(bg?: PageBackground): string {
  if (!bg) return '#ffffff';
  if (bg.type === 'gradient' && bg.color2) {
    return `linear-gradient(${bg.angle ?? 135}deg, ${bg.color}, ${bg.color2})`;
  }
  return bg.color;
}

export function Canvas() {
  const { config, pages, currentPageIndex, selectFrame, selectedFrameId, cropFrameId, exitCrop } =
    useBookStore();
  const { getFile } = useMediaStore();
  const canvasRef = useRef<HTMLDivElement>(null);

  const page = pages[currentPageIndex];
  if (!page) return null;

  const { dimensions, margins, spreadMode } = config;
  const { width, height, unit } = dimensions;

  const canvasW = spreadMode ? SINGLE_PAGE_W * 2 : SINGLE_PAGE_W;
  const canvasH = Math.round(SINGLE_PAGE_W * (height / width));

  const mTopPct    = (margins.top    / height) * 100;
  const mBottomPct = (margins.bottom / height) * 100;
  const mLeftPct   = (margins.left   / width)  * 100;
  const mRightPct  = (margins.right  / width)  * 100;
  const halfPct    = 50;
  const lInCanvas  = mLeftPct  * halfPct / 100;
  const rInCanvas  = mRightPct * halfPct / 100;

  const pageBg = bgToCss(page.background);

  function handleCanvasClick(e: React.MouseEvent) {
    if (e.target === canvasRef.current) { selectFrame(null); if (cropFrameId) exitCrop(); }
  }

  const singleGuides = (
    <>
      <div className="margin-guide margin-guide-top"
        style={{ top: 0, left: 0, right: 0, height: `${mTopPct}%` }} />
      <div className="margin-guide margin-guide-bottom"
        style={{ bottom: 0, left: 0, right: 0, height: `${mBottomPct}%` }} />
      <div className="margin-guide margin-guide-left"
        style={{ top: 0, left: 0, bottom: 0, width: `${mLeftPct}%` }} />
      <div className="margin-guide margin-guide-right"
        style={{ top: 0, right: 0, bottom: 0, width: `${mRightPct}%` }} />
    </>
  );

  const spreadGuides = (
    <>
      <div className="margin-guide margin-guide-top"
        style={{ top: 0, left: 0, right: 0, height: `${mTopPct}%` }} />
      <div className="margin-guide margin-guide-bottom"
        style={{ bottom: 0, left: 0, right: 0, height: `${mBottomPct}%` }} />
      <div className="margin-guide margin-guide-left"
        style={{ top: 0, bottom: 0, left: 0, width: `${lInCanvas}%` }} />
      <div className="margin-guide margin-guide-right"
        style={{ top: 0, bottom: 0, left: `${halfPct - rInCanvas}%`, width: `${rInCanvas}%` }} />
      <div className="margin-guide margin-guide-left"
        style={{ top: 0, bottom: 0, left: `${halfPct}%`, width: `${lInCanvas}%` }} />
      <div className="margin-guide margin-guide-right"
        style={{ top: 0, bottom: 0, right: 0, width: `${rInCanvas}%` }} />
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: '50%',
        width: 1, background: 'rgba(0,120,255,0.3)',
        zIndex: 10, pointerEvents: 'none',
      }} />
    </>
  );

  const dW = unit === 'in' ? `${width}"` : `${width}mm`;
  const dH = unit === 'in' ? `${height}"` : `${height}mm`;

  return (
    <div className="canvas-viewport">
      <div
        ref={canvasRef}
        style={{
          width: canvasW, height: canvasH,
          position: 'relative',
          background: pageBg,
          boxShadow: '0 8px 64px rgba(0,0,0,0.7)',
          overflow: 'hidden', cursor: 'default', flexShrink: 0,
        }}
        onClick={handleCanvasClick}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
      >
        {spreadMode ? spreadGuides : singleGuides}

        {page.frames.map((frame: Frame) => {
          const fileName = page.frameImageMap[frame.id];
          const file = fileName ? getFile(fileName) : undefined;
          return (
            <FrameCell
              key={frame.id}
              frame={frame}
              canvasW={canvasW}
              canvasH={canvasH}
              imageFile={file}
              cropState={page.frameCropState[frame.id]}
              isSelected={selectedFrameId === frame.id}
              isCropping={cropFrameId === frame.id}
              pageBg={pageBg}
            />
          );
        })}

        {page.frames.length === 0 && (
          <div className="canvas-empty">
            <span className="canvas-empty-icon">⊞</span>
            <p>Choose a layout preset or build a custom grid</p>
          </div>
        )}
      </div>

      <div className="canvas-info-bar">
        <span>Page {currentPageIndex + 1} of {pages.length}{spreadMode ? ' · Spread' : ''}</span>
        <span>{dW} × {dH} · {config.dpi} DPI{spreadMode ? ' (each page)' : ''}</span>
      </div>
    </div>
  );
}
