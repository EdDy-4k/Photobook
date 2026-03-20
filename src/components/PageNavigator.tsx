import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import type { PageState } from '../types';

// ─── Mini page thumbnail with real images ────────────────────────────────────

interface MiniPageProps {
  page: PageState;
  aspectRatio: number;
}

function MiniPage({ page, aspectRatio }: MiniPageProps) {
  const { items } = useMediaStore();

  return (
    <div
      className="page-nav-mini"
      style={{ aspectRatio: String(aspectRatio) }}
    >
      {page.frames.map((f) => {
        const fileName = page.frameImageMap[f.id];
        const mediaItem = fileName ? items.find((i) => i.fileName === fileName) : undefined;

        return (
          <div
            key={f.id}
            className="page-nav-frame"
            style={{
              position: 'absolute',
              left:   `${f.x      * 100}%`,
              top:    `${f.y      * 100}%`,
              width:  `${f.width  * 100}%`,
              height: `${f.height * 100}%`,
              overflow: 'hidden',
            }}
          >
            {mediaItem ? (
              <img
                src={mediaItem.thumbnailUrl}
                alt=""
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  pointerEvents: 'none',
                }}
              />
            ) : (
              // Empty frame — show subtle placeholder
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

// ─── Main navigator ──────────────────────────────────────────────────────────

export function PageNavigator() {
  const { pages, currentPageIndex, goToPage, addPage, deletePage, config } = useBookStore();

  const aspectRatio = config.dimensions.width / config.dimensions.height;

  return (
    <div className="page-navigator">
      <div className="page-nav-scroll">
        {pages.map((page, i) => (
          <button
            key={page.id}
            className={`page-nav-thumb${i === currentPageIndex ? ' active' : ''}`}
            onClick={() => goToPage(i)}
            title={`Page ${i + 1}`}
          >
            <MiniPage page={page} aspectRatio={aspectRatio} />
            <span className="page-nav-label">{i + 1}</span>
          </button>
        ))}

        <button className="page-nav-add" onClick={addPage} title="Add page">
          +
        </button>
      </div>

      <div className="page-nav-controls">
        <button
          className="nav-arrow"
          disabled={currentPageIndex === 0}
          onClick={() => goToPage(currentPageIndex - 1)}
          title="Previous page (←)"
        >‹</button>
        <span className="page-counter">
          {currentPageIndex + 1} / {pages.length}
        </span>
        <button
          className="nav-arrow"
          disabled={currentPageIndex === pages.length - 1}
          onClick={() => goToPage(currentPageIndex + 1)}
          title="Next page (→)"
        >›</button>
        <button
          className="nav-delete"
          disabled={pages.length <= 1}
          onClick={() => deletePage(currentPageIndex)}
          title="Delete this page"
        >✕</button>
      </div>
    </div>
  );
}
