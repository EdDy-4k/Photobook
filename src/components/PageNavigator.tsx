import { useRef, useState } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import type { PageState } from '../types';

// ─── Mini page thumbnail ──────────────────────────────────────────────────────

function MiniPage({ page, aspectRatio }: { page: PageState; aspectRatio: number }) {
  const { items } = useMediaStore();

  // Build CSS background string from page background setting
  let bgStyle = '#ffffff';
  if (page.background) {
    const { type, color, color2, angle } = page.background;
    bgStyle = type === 'gradient' && color2
      ? `linear-gradient(${angle ?? 135}deg, ${color}, ${color2})`
      : color;
  }

  return (
    <div
      className="page-nav-mini"
      style={{ aspectRatio: String(aspectRatio), background: bgStyle }}
    >
      {page.frames.map((f) => {
        const fileName = page.frameImageMap[f.id];
        const mediaItem = fileName ? items.find((i) => i.fileName === fileName) : undefined;
        return (
          <div
            key={f.id}
            style={{
              position: 'absolute',
              left: `${f.x * 100}%`, top: `${f.y * 100}%`,
              width: `${f.width * 100}%`, height: `${f.height * 100}%`,
              overflow: 'hidden',
            }}
          >
            {mediaItem ? (
              <img
                src={mediaItem.thumbnailUrl}
                alt=""
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div style={{
                width: '100%', height: '100%',
                background: 'rgba(200,169,110,0.1)',
                border: '0.5px solid rgba(200,169,110,0.3)',
                boxSizing: 'border-box',
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main navigator ───────────────────────────────────────────────────────────

export function PageNavigator() {
  const { pages, currentPageIndex, goToPage, addPage, deletePage, reorderPages, config } =
    useBookStore();

  const aspectRatio = config.dimensions.width / config.dimensions.height;

  // ── Drag-to-reorder state ──────────────────────────────────────────────────
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  function handleDragStart(e: React.DragEvent, index: number) {
    dragIndexRef.current = index;
    e.dataTransfer.effectAllowed = 'move';
    // Set drag image to nothing so the ghost doesn't flicker
    const ghost = document.createElement('div');
    ghost.style.opacity = '0';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  }

  function handleDragEnter(index: number) {
    if (dragIndexRef.current === null || dragIndexRef.current === index) return;
    setDragOverIndex(index);
  }

  function handleDragEnd() {
    if (dragIndexRef.current !== null && dragOverIndex !== null) {
      reorderPages(dragIndexRef.current, dragOverIndex);
    }
    dragIndexRef.current = null;
    setDragOverIndex(null);
  }

  return (
    <div className="page-navigator">
      <div className="page-nav-scroll">
        {pages.map((page, i) => (
          <div
            key={page.id}
            className={`page-nav-item${i === currentPageIndex ? ' active' : ''}${dragOverIndex === i ? ' drag-over' : ''}`}
            draggable
            onDragStart={(e) => handleDragStart(e, i)}
            onDragEnter={() => handleDragEnter(i)}
            onDragOver={(e) => e.preventDefault()}
            onDragEnd={handleDragEnd}
          >
            {/* Page thumbnail — click to navigate */}
            <button
              className="page-nav-thumb-btn"
              onClick={() => goToPage(i)}
              title={`Go to page ${i + 1}`}
            >
              <MiniPage page={page} aspectRatio={aspectRatio} />
              <span className="page-nav-label">{i + 1}</span>
            </button>

            {/* Delete button — always visible, dimmed unless hovered */}
            <button
              className="page-nav-delete-btn"
              disabled={pages.length <= 1}
              onClick={(e) => { e.stopPropagation(); deletePage(i); }}
              title={`Delete page ${i + 1}`}
            >
              ✕
            </button>

            {/* Drag handle indicator */}
            <div className="page-nav-drag-handle" title="Drag to reorder">⠿</div>
          </div>
        ))}

        <button className="page-nav-add" onClick={addPage} title="Add page">+</button>
      </div>

      {/* Bottom navigation controls */}
      <div className="page-nav-controls">
        <button
          className="nav-arrow"
          disabled={currentPageIndex === 0}
          onClick={() => goToPage(currentPageIndex - 1)}
          title="Previous (←)"
        >‹</button>
        <span className="page-counter">{currentPageIndex + 1} / {pages.length}</span>
        <button
          className="nav-arrow"
          disabled={currentPageIndex === pages.length - 1}
          onClick={() => goToPage(currentPageIndex + 1)}
          title="Next (→)"
        >›</button>
      </div>
    </div>
  );
}
