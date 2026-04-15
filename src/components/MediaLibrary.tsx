import { useRef, useState } from 'react';
import { useMediaStore } from '../store/mediaStore';
import { useBookStore } from '../store/bookStore';

export function MediaLibrary() {
  const { items, addFiles, isLoading } = useMediaStore();
  const { pages, currentPageIndex } = useBookStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  async function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (arr.length) await addFiles(arr);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }

  function naturalSort(a: string, b: string) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  }

  function handleAutofill() {
    if (!items.length) return;
    const page = pages[currentPageIndex];
    if (!page.frames.length) {
      alert('Add a layout to the page first, then autofill.');
      return;
    }
    const sorted = [...items].sort((a, b) => naturalSort(a.fileName, b.fileName));
    sorted.slice(0, page.frames.length).forEach((item, i) => {
      useBookStore.getState().assignImage(page.frames[i].id, item.fileName);
    });
  }

  return (
    <aside className="setup-panel media-panel">
      <h2 className="panel-title">Media</h2>

      <section className="panel-section">
        <div
          className={`drop-zone${dragOver ? ' drop-zone--active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
          />
          {isLoading ? (
            <span className="drop-zone-text">Processing…</span>
          ) : (
            <>
              <span className="drop-zone-icon">↑</span>
              <span className="drop-zone-text">Drop images or click to browse</span>
              <span className="drop-zone-hint">All files stay on your device</span>
            </>
          )}
        </div>
      </section>

      {items.length > 0 && (
        <section className="panel-section">
          <button className="action-btn" onClick={handleAutofill}>
            ⚡ Autofill Page ({items.length} images)
          </button>
          <p className="hint-text">Fills frames in filename order</p>
        </section>
      )}

      {items.length > 0 && (
        <section className="panel-section media-grid-section">
          <label className="section-label">
            {items.length} image{items.length !== 1 ? 's' : ''}
          </label>
          <div className="media-grid">
            {items.map((item) => (
              <div
                key={item.fileName}
                className="media-thumb"
                draggable
                title={item.fileName}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', item.fileName);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <img
                  src={item.thumbnailUrl}
                  alt={item.fileName}
                  className="media-thumb-img"
                  draggable={false}
                />
                <span className="media-thumb-name">
                  {item.fileName.length > 14
                    ? item.fileName.slice(0, 11) + '…'
                    : item.fileName}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {items.length === 0 && !isLoading && (
        <p className="hint-text" style={{ padding: '0 16px' }}>
          No images yet. Import from your device above.
        </p>
      )}
    </aside>
  );
}
