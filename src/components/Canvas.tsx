import { useRef } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import { FrameCell } from './FrameCell';
import type { Frame } from '../types';

const CANVAS_PREVIEW_WIDTH = 720; // px wide per single page

export function Canvas() {
  const {
    config, pages, currentPageIndex,
    selectFrame, selectedFrameId, cropFrameId, exitCrop,
    toggleSpreadMode,
  } = useBookStore();
  const { getFile } = useMediaStore();
  const canvasRef = useRef<HTMLDivElement>(null);

  // We now grab TWO pages if spreadMode is on!
  const leftPage = pages[currentPageIndex];
  const rightPage = config.spreadMode ? pages[currentPageIndex + 1] : undefined;

  if (!leftPage) return null;

  const { dimensions, margins, spreadMode } = config;
  const { width, height, unit } = dimensions;

  const singlePageW = CANVAS_PREVIEW_WIDTH;
  const canvasW     = spreadMode ? singlePageW * 2 : singlePageW;
  const canvasH     = Math.round(singlePageW * (height / width));

  // Margin percentages
  const mTopPct    = (margins.top    / height) * 100;
  const mBottomPct = (margins.bottom / height) * 100;
  const mLeftPct   = (margins.left   / width)  * 100;
  const mRightPct  = (margins.right  / width)  * 100;
  const halfPct    = 50; 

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
  const singleMarginGuides = (
    <>
      <div className="margin-guide margin-guide-top" style={{ top: 0, left: 0, right: 0, height: `${mTopPct}%` }} />
      <div className="margin-guide margin-guide-bottom" style={{ bottom: 0, left: 0, right: 0, height: `${mBottomPct}%` }} />
      <div className="margin-guide margin-guide-left" style={{ top: 0, left: 0, bottom: 0, width: `${mLeftPct}%` }} />
      <div className="margin-guide margin-guide-right" style={{ top: 0, right: 0, bottom: 0, width: `${mRightPct}%` }} />
    </>
  );

  const leftMarginInCanvas  = mLeftPct  * halfPct / 100; 
  const rightMarginInCanvas = mRightPct * halfPct / 100; 

  const spreadMarginGuides = (
    <>
      <div className="margin-guide margin-guide-top" style={{ top: 0, left: 0, right: 0, height: `${mTopPct}%` }} />
      <div className="margin-guide margin-guide-bottom" style={{ bottom: 0, left: 0, right: 0, height: `${mBottomPct}%` }} />

      <div className="margin-guide margin-guide-left" style={{ top: 0, bottom: 0, left: 0, width: `${leftMarginInCanvas}%` }} />
      <div className="margin-guide margin-guide-right" style={{ top: 0, bottom: 0, left: `${halfPct - rightMarginInCanvas}%`, width: `${rightMarginInCanvas}%` }} />

      <div className="margin-guide margin-guide-left" style={{ top: 0, bottom: 0, left: `${halfPct}%`, width: `${leftMarginInCanvas}%` }} />
      <div className="margin-guide margin-guide-right" style={{ top: 0, bottom: 0, right: 0, width: `${rightMarginInCanvas}%` }} />

      <div style={{
        position: 'absolute', top: 0, bottom: 0,
        left: 'calc(50% - 20px)', width: 40,
        background: 'linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.15) 50%, rgba(0,0,0,0.05) 55%, rgba(0,0,0,0) 100%)',
        zIndex: 10, pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', top: 0, bottom: 0,
        left: '50%', width: 1, background: 'rgba(0,0,0,0.1)',
        zIndex: 10, pointerEvents: 'none',
      }} />
    </>
  );

  const displayW = unit === 'in' ? `${width}"` : `${width}mm`;
  const displayH = unit === 'in' ? `${height}"` : `${height}mm`;

  // Helper to render frames for a specific page
  function renderFrames(pageData: any, isRightSide: boolean) {
    if (!pageData) return null;
    return (
      <div style={{
        position: 'absolute',
        top: 0,
        left: isRightSide ? singlePageW : 0, // Push the right page to the right side
        width: singlePageW,
        height: canvasH,
      }}>
        {pageData.frames.map((frame: Frame) => {
          const fileName = pageData.frameImageMap[frame.id];
          const file     = fileName ? getFile(fileName) : undefined;
          return (
            <FrameCell
              key={frame.id}
              frame={frame}
              canvasW={singlePageW} // Always render relative to ONE page width
              canvasH={canvasH}
              imageFile={file}
              cropState={pageData.frameCropState[frame.id]}
              isSelected={selectedFrameId === frame.id}
              isCropping={cropFrameId === frame.id}
            />
          );
        })}
        {pageData.frames.length === 0 && (
          <div className="canvas-empty">
            <span className="canvas-empty-icon">⊞</span>
            <p>{isRightSide ? "Right Page: Choose layout" : "Left Page: Choose layout"}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="canvas-viewport" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
      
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
          transition: 'width 0.3s ease-in-out',
        }}
        onClick={handleCanvasClick}
        onDragOver={handleDragOver}
      >
        {spreadMode ? spreadMarginGuides : singleMarginGuides}

        {/* Render the Left Page */}
        {renderFrames(leftPage, false)}

        {/* Render the Right Page (if spread mode is on and the page exists) */}
        {spreadMode && rightPage && renderFrames(rightPage, true)}
        
        {/* If spread mode is on, but there is no right page yet (e.g., end of book) */}
        {spreadMode && !rightPage && (
          <div style={{
            position: 'absolute', top: 0, left: singlePageW, width: singlePageW, height: canvasH,
            display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafb'
          }}>
            <p style={{ color: '#9ca3af', fontFamily: 'var(--font-mono)', fontSize: 12 }}>+ Add Page to complete spread</p>
          </div>
        )}
      </div>

      <div className="canvas-info-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: canvasW, transition: 'width 0.3s ease-in-out' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <span>
            {spreadMode && rightPage 
              ? `Pages ${currentPageIndex + 1}-${currentPageIndex + 2} of ${pages.length}`
              : `Page ${currentPageIndex + 1} of ${pages.length}`}
          </span>
          <button 
            onClick={toggleSpreadMode}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff', padding: '4px 12px', borderRadius: '4px',
              cursor: 'pointer', fontSize: '12px', fontFamily: 'var(--font-mono)'
            }}
          >
            {spreadMode ? '📖 Switch to Single Page' : '📚 Switch to Spread View'}
          </button>
        </div>
        
        <span>
          {displayW} × {displayH} · {config.dpi} DPI
          {spreadMode && <span style={{ color: '#aaa', marginLeft: 8 }}>(each page)</span>}
        </span>
      </div>
    </div>
  );
}