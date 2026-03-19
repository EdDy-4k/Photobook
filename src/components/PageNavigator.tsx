import { useBookStore } from '../store/bookStore';

export function PageNavigator() {
  const { pages, currentPageIndex, goToPage, addPage, deletePage, config } = useBookStore();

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
            {/* Mini page thumbnail */}
            <div
              className="page-nav-mini"
              style={{
                aspectRatio: `${config.dimensions.width} / ${config.dimensions.height}`,
              }}
            >
              {page.frames.map((f) => (
                <div
                  key={f.id}
                  className="page-nav-frame"
                  style={{
                    position: 'absolute',
                    left: `${f.x * 100}%`,
                    top: `${f.y * 100}%`,
                    width: `${f.width * 100}%`,
                    height: `${f.height * 100}%`,
                  }}
                />
              ))}
            </div>
            <span className="page-nav-label">{i + 1}</span>
          </button>
        ))}

        {/* Add page button */}
        <button className="page-nav-add" onClick={addPage} title="Add page">
          +
        </button>
      </div>

      {/* Navigation controls */}
      <div className="page-nav-controls">
        <button
          className="nav-arrow"
          disabled={currentPageIndex === 0}
          onClick={() => goToPage(currentPageIndex - 1)}
          title="Previous page (←)"
        >
          ‹
        </button>
        <span className="page-counter">
          {currentPageIndex + 1} / {pages.length}
        </span>
        <button
          className="nav-arrow"
          disabled={currentPageIndex === pages.length - 1}
          onClick={() => goToPage(currentPageIndex + 1)}
          title="Next page (→)"
        >
          ›
        </button>
        <button
          className="nav-delete"
          disabled={pages.length <= 1}
          onClick={() => deletePage(currentPageIndex)}
          title="Delete this page"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
