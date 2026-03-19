import { useRef } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import { FrameCell } from './FrameCell';
import type { Frame } from '../types';

// Convert page units to screen pixels for the canvas preview
const CANVAS_PREVIEW_WIDTH = 720; // px

function toMM(value: number, unit: 'in' | 'mm'): number {
  return unit === 'in' ? value * 25.4 : value;
}

export function Canvas() {
  const { config, pages, currentPageIndex, setFrames, selectFrame, selectedFrameId, cropFrameId, exitCrop } =
    useBookStore();
  const { getFile } = useMediaStore();
  const canvasRef = useRef<HTMLDivElement>(null);

  const page = pages[currentPageIndex];
  if (!page) return null;

  const { dimensions, margins, spreadMode } = config;
  const { width, height, unit } = dimensions;

  // Compute aspect ratio for canvas div
  const spreadMultiplier = spreadMode ? 2 : 1;
  const aspectRatio = (height / (width * spreadMultiplier));
  const canvasW = CANVAS_PREVIEW_WIDTH * spreadMultiplier;
  const canvasH = Math.round(CANVAS_PREVIEW_WIDTH * aspectRatio);

  // Margin guides as % of canvas
  const mTop = (margins.top / height) * 100;
  const mBottom = (margins.bottom / height) * 100;
  const mLeft = (margins.left / width) * 100;
  const mRight = (margins.right / width) * 100;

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
        {/* Margin guide overlays */}
        <div
          className="margin-guide margin-guide-top"
          style={{ top: 0, left: 0, right: 0, height: `${mTop}%` }}
        />
        <div
          className="margin-guide margin-guide-bottom"
          style={{ bottom: 0, left: 0, right: 0, height: `${mBottom}%` }}
        />
        <div
          className="margin-guide margin-guide-left"
          style={{ top: 0, left: 0, bottom: 0, width: `${mLeft}%` }}
        />
        <div
          className="margin-guide margin-guide-right"
          style={{ top: 0, right: 0, bottom: 0, width: `${mRight}%` }}
        />

        {/* Spread centre line */}
        {spreadMode && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: '50%',
              width: 1,
              background: 'rgba(0,120,255,0.25)',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Frames */}
        {page.frames.map((frame: Frame) => {
          const fileName = page.frameImageMap[frame.id];
          const file = fileName ? getFile(fileName) : undefined;
          const cropState = page.frameCropState[frame.id];
          return (
            <FrameCell
              key={frame.id}
              frame={frame}
              canvasW={canvasW}
              canvasH={canvasH}
              imageFile={file}
              cropState={cropState}
              isSelected={selectedFrameId === frame.id}
              isCropping={cropFrameId === frame.id}
            />
          );
        })}

        {/* Empty state */}
        {page.frames.length === 0 && (
          <div className="canvas-empty">
            <span className="canvas-empty-icon">⊞</span>
            <p>Choose a layout preset or build a grid</p>
          </div>
        )}
      </div>

      {/* Page info bar */}
      <div className="canvas-info-bar">
        <span>
          Page {currentPageIndex + 1} of {pages.length}
          {spreadMode ? ' (Spread)' : ''}
        </span>
        <span>
          {toMM(width, unit).toFixed(1)} × {toMM(height, unit).toFixed(1)} {unit === 'mm' ? 'mm' : 'in'} · {config.dpi} DPI
        </span>
      </div>
    </div>
  );
}
