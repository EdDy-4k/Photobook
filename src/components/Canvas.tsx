import { useRef } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import { FrameCell } from './FrameCell';
import type { Frame } from '../types';

const CANVAS_PREVIEW_WIDTH = 720; // px wide per page

export function Canvas() {
  const {
    config, pages, currentPageIndex,
    selectFrame, selectedFrameId, cropFrameId, exitCrop,
  } = useBookStore();
  const { getFile } = useMediaStore();
  const canvasRef = useRef<HTMLDivElement>(null);

  const page = pages[currentPageIndex];
  if (!page) return null;

  const { dimensions, margins, spreadMode } = config;
  const { width, height, unit } = dimensions;

  // In spread mode the canvas shows TWO pages side by side.
  // Each individual page still has CANVAS_PREVIEW_WIDTH pixels.
  const singlePageW = CANVAS_PREVIEW_WIDTH;
  const canvasW     = spreadMode ? singlePageW * 2 : singlePageW;
  const canvasH     = Math.round(singlePageW * (height / width));

  // Margin percentages — calculated against a SINGLE page width/height
  const mTopPct    = (margins.top    / height) * 100;
  const mBottomPct = (margins.bottom / height) * 100;
  const mLeftPct   = (margins.left   / width)  * 100;
  const mRightPct  = (margins.right  / width)  * 100;

  // In spread mode each page half is 50% of the total canvas width.
  // We render margin guides for the LEFT page and the RIGHT page separately
  // so each gets its own independent left/right margins.
  const halfPct = 50; // each page = 50% of the spread canvas

  function handleCanvasClick(e: React.MouseEvent) {
    if (e.target === canvasRef.current) {
      selectFrame(null);
      if (cropFrameId) exitCrop();
    }
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }

  // ── Margin guide rendering ────────────────────────────────────────────────

  // Single-page margin guides (used when spreadMode = false)
  const singleMarginGuides = (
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

  // Spread margin guides — each page half gets its own independent margin guides.
  // LEFT page:  occupies 0% → 50% of canvas width
  // RIGHT page: occupies 50% → 100% of canvas width
  // We express each guide's position and size as a percentage of the FULL canvas.
  const leftMarginInCanvas  = mLeftPct  * halfPct / 100; // margin.left  relative to full canvas
  const rightMarginInCanvas = mRightPct * halfPct / 100; // margin.right relative to full canvas

  const spreadMarginGuides = (
    <>
      {/* Top & bottom span the full width */}
      <div className="margin-guide margin-guide-top"
        style={{ top: 0, left: 0, right: 0, height: `${mTopPct}%` }} />
      <div className="margin-guide margin-guide-bottom"
        style={{ bottom: 0, left: 0, right: 0, height: `${mBottomPct}%` }} />

      {/* LEFT page — left margin */}
      <div className="margin-guide margin-guide-left"
        style={{ top: 0, bottom: 0, left: 0, width: `${leftMarginInCanvas}%` }} />
      {/* LEFT page — right margin (inner edge) */}
      <div className="margin-guide margin-guide-right"
        style={{
          top: 0, bottom: 0,
          left: `${halfPct - rightMarginInCanvas}%`,
          width: `${rightMarginInCanvas}%`,
        }} />

      {/* RIGHT page — left margin (inner edge) */}
      <div className="margin-guide margin-guide-left"
        style={{
          top: 0, bottom: 0,
          left: `${halfPct}%`,
          width: `${leftMarginInCanvas}%`,
        }} />
      {/* RIGHT page — right margin */}
      <div className="margin-guide margin-guide-right"
        style={{
          top: 0, bottom: 0,
          right: 0,
          width: `${rightMarginInCanvas}%`,
        }} />

      {/* Centre spine line */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0,
        left: '50%', width: 1,
        background: 'rgba(0,120,255,0.3)',
        zIndex: 10, pointerEvents: 'none',
      }} />
    </>
  );

  // ── Size label ────────────────────────────────────────────────────────────

  const displayW = unit === 'in' ? `${width}"` : `${width}mm`;
  const displayH = unit === 'in' ? `${height}"` : `${height}mm`;

  return (
    <div className="canvas-viewport">
      <div
        ref={canvasRef}
        className="canvas-page"
        style={{
          width: canvasW,
          height: canvasH,
          position: 'relative',
          background: '#ffffff',
          boxShadow: '0 8px 64px rgba(0,0,0,0.7)',
          overflow: 'hidden',
          cursor: 'default',
          flexShrink: 0,
        }}
        onClick={handleCanvasClick}
        onDragOver={handleDragOver}
      >
        {/* Margin guides */}
        {spreadMode ? spreadMarginGuides : singleMarginGuides}

        {/* Frames */}
        {page.frames.map((frame: Frame) => {
          const fileName = page.frameImageMap[frame.id];
          const file     = fileName ? getFile(fileName) : undefined;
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
            />
          );
        })}

        {page.frames.length === 0 && (
          <div className="canvas-empty">
            <span className="canvas-empty-icon">⊞</span>
            <p>Choose a layout preset or build a grid</p>
          </div>
        )}
      </div>

      {/* Info bar */}
      <div className="canvas-info-bar">
        <span>
          Page {currentPageIndex + 1} of {pages.length}
          {spreadMode ? ' · Spread view' : ''}
        </span>
        <span>
          {displayW} × {displayH} · {config.dpi} DPI
          {spreadMode && <span style={{ color: 'var(--accent-dim)', marginLeft: 8 }}>
            each page
          </span>}
        </span>
      </div>
    </div>
  );
}
