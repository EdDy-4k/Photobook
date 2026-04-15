import { useRef, useState } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import type { PageState } from '../types';

// ─── Mini page thumbnail ──────────────────────────────────────────────────────

function MiniPage({ page, aspectRatio, isLeftHalf, isRightHalf }: { page: PageState; aspectRatio: number, isLeftHalf?: boolean, isRightHalf?: boolean }) {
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
      style={{ 
        aspectRatio: String(aspectRatio), 
        background: bgStyle,
        position: 'relative',
        width: isLeftHalf || isRightHalf ? '50%' : '100%',
        borderRight: isLeftHalf ? '1px solid rgba(0,0,0,0.1)' : 'none',
        borderLeft: isRightHalf ? '1px solid rgba(0,0,0,0.1)' : 'none',
        flexShrink: 0
      }}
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

  // ── Group Pages into Views (Singles or Spreads) ───────────────────────────
  const views = [];
  if (config.spreadMode) {
    for (let i = 0; i < pages.length; i += 2) {
      views.push({
        id: `spread-${i}`,
        startIndex: i,
        left: pages[i],
        right: pages[i + 1] // Might be undefined if odd number of pages
      });
    }
  } else {
    for (let i = 0; i < pages.length; i++) {
      views.push({
        id: `page-${i}`,
        startIndex: i,
        left: pages[i]
      });
    }
  }

  return (
    <div className="page-nav-navigator">
      <div className="page-nav-scroll" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px', overflowY: 'auto' }}>
        {views.map((view) => {
          // Determine if this view is the active one
          const isActive = config.spreadMode
            ? (currentPageIndex === view.startIndex || currentPageIndex === view.startIndex + 1)
            : currentPageIndex === view.startIndex;

          return (
            <div
              key={view.id}
              className={`page-nav-item${isActive ? ' active' : ''}${dragOverIndex === view.startIndex && !config.spreadMode ? ' drag-over' : ''}`}
              draggable={!config.spreadMode} // Disable drag in spread mode to prevent visual bugs
              onDragStart={(e) => !config.spreadMode && handleDragStart(e, view.startIndex)}
              onDragEnter={() => !config.spreadMode && handleDragEnter(view.startIndex)}
              onDragOver={(e) => e.preventDefault()}
              onDragEnd={handleDragEnd}
              style={{ position: 'relative', opacity: dragIndexRef.current === view.startIndex ? 0.5 : 1 }}
            >
              {/* Thumbnail Button */}
              <button
                className="page-nav-thumb-btn"
                onClick={() => goToPage(view.startIndex)}
                title={config.spreadMode ? `Go to spread` : `Go to page ${view.startIndex + 1}`}
                style={{ 
                  display: 'flex', 
                  flexDirection: 'row', 
                  width: '100%', 
                  background: 'transparent', 
                  border: isActive ? '2px solid #c8a96e' : '2px solid transparent',
                  padding: 2,
                  borderRadius: 4
                }}
              >
                <MiniPage page={view.left} aspectRatio={aspectRatio} isLeftHalf={config.spreadMode} />
                
                {config.spreadMode && (
                  view.right ? (
                    <MiniPage page={view.right} aspectRatio={aspectRatio} isRightHalf={true} />
                  ) : (
                    <div style={{ aspectRatio: String(aspectRatio), width: '50%', background: 'rgba(0,0,0,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#aaa' }}>+ Add</span>
                    </div>
                  )
                )}
              </button>

              {/* Labels below the thumbnail */}
              <div style={{ textAlign: 'center', fontSize: '10px', color: '#888', marginTop: '4px' }}>
                {config.spreadMode 
                  ? (view.right ? `${view.startIndex + 1}-${view.startIndex + 2}` : `${view.startIndex + 1}`) 
                  : view.startIndex + 1}
              </div>

              {/* Left Delete Button (or single page delete) */}
              <button
                className="page-nav-delete-btn"
                disabled={pages.length <= 1}
                onClick={(e) => { e.stopPropagation(); deletePage(view.startIndex); }}
                title={config.spreadMode ? "Delete left page" : "Delete page"}
                style={config.spreadMode ? { right: 'auto', left: '4px' } : {}}
              >✕</button>

              {/* Right Delete Button (only in spread mode if right page exists) */}
              {config.spreadMode && view.right && (
                <button
                  className="page-nav-delete-btn"
                  disabled={pages.length <= 1}
                  onClick={(e) => { e.stopPropagation(); deletePage(view.startIndex + 1); }}
                  title="Delete right page"
                >✕</button>
              )}

              {/* Drag Handle (only in single mode) */}
              {!config.spreadMode && <div className="page-nav-drag-handle" title="Drag to reorder">⠿</div>}
            </div>
          );
        })}

        <button className="page-nav-add" onClick={addPage} title="Add page" style={{ marginTop: '8px' }}>+ Add Page</button>
      </div>

      {/* Bottom Navigation Controls */}
      <div className="page-nav-controls" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
        <button
          className="nav-arrow"
          disabled={currentPageIndex <= (config.spreadMode ? 1 : 0)}
          onClick={() => goToPage(config.spreadMode ? Math.max(0, currentPageIndex - 2) : currentPageIndex - 1)}
          title="Previous (←)"
        >‹</button>
        <span className="page-counter" style={{ fontSize: '12px', color: '#666' }}>
          {config.spreadMode 
            ? `Spread ${Math.floor(currentPageIndex / 2) + 1} of ${Math.ceil(pages.length / 2)}`
            : `${currentPageIndex + 1} of ${pages.length}`}
        </span>
        <button
          className="nav-arrow"
          disabled={config.spreadMode ? currentPageIndex >= pages.length - 2 : currentPageIndex === pages.length - 1}
          onClick={() => goToPage(config.spreadMode ? currentPageIndex + 2 : currentPageIndex + 1)}
          title="Next (→)"
        >›</button>
      </div>
    </div>
  );
}