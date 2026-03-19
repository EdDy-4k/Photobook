import { useState } from 'react';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';
import { compilePDF } from '../lib/pdfCompiler';
import {
  exportAsImages,
  estimateFileSizeKB,
  FORMAT_META,
  type ImageFormat,
  type ExportImageOptions,
} from '../lib/imageExporter';

type ExportFormat = 'pdf' | ImageFormat;

interface FormatOption {
  value: ExportFormat;
  label: string;
  ext: string;
  group: 'document' | 'image';
  lossy: boolean;
  description: string;
}

const FORMAT_OPTIONS: FormatOption[] = [
  { value: 'pdf',         label: 'PDF',  ext: 'pdf',  group: 'document', lossy: false, description: 'Print-ready document — all pages in one file' },
  { value: 'image/jpeg',  label: 'JPEG', ext: 'jpg',  group: 'image',    lossy: true,  description: 'Best for photos — smaller file size' },
  { value: 'image/png',   label: 'PNG',  ext: 'png',  group: 'image',    lossy: false, description: 'Lossless — best for sharp edges & text' },
  { value: 'image/webp',  label: 'WebP', ext: 'webp', group: 'image',    lossy: true,  description: 'Modern format — small size, great quality' },
  { value: 'image/gif',   label: 'GIF',  ext: 'gif',  group: 'image',    lossy: false, description: 'Limited colors — not ideal for photos' },
  { value: 'image/bmp',   label: 'BMP',  ext: 'bmp',  group: 'image',    lossy: false, description: 'Uncompressed — very large files' },
];

const QUALITY_PRESETS = [
  { label: 'Low',    value: 0.5,  hint: 'Smallest file' },
  { label: 'Medium', value: 0.75, hint: 'Balanced' },
  { label: 'High',   value: 0.9,  hint: 'Recommended' },
  { label: 'Max',    value: 1.0,  hint: 'Largest file' },
];

export function ExportPanel() {
  const {
    pages, config, currentPageIndex,
    isExporting, exportProgress,
    setExporting, setExportProgress,
  } = useBookStore();
  const { items } = useMediaStore();

  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [quality, setQuality] = useState(0.9);
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [exportLabel, setExportLabel] = useState('');

  const totalFramesWithImages = pages.reduce(
    (sum, p) => sum + Object.keys(p.frameImageMap).length, 0
  );

  const selectedFormat = FORMAT_OPTIONS.find((f) => f.value === format)!;
  const isLossy = selectedFormat.lossy;
  const isImageFormat = format !== 'pdf';
  const exportCount = scope === 'current' ? 1 : pages.length;

  const sizeEstimate =
    isImageFormat && config.dimensions.unit === 'in'
      ? estimateFileSizeKB(config.dimensions.width, config.dimensions.height, config.dpi, format as ImageFormat, quality)
      : null;

  async function gatherMediaFiles(pageList: typeof pages) {
    const neededFileNames = new Set<string>();
    for (const page of pageList) {
      Object.values(page.frameImageMap).forEach((fn) => neededFileNames.add(fn));
    }
    if (neededFileNames.size === 0) return null;
    const mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[] = [];
    for (const fileName of neededFileNames) {
      const item = items.find((i) => i.fileName === fileName);
      if (!item) continue;
      mediaFiles.push({ fileName, arrayBuffer: await item.file.arrayBuffer() });
    }
    return mediaFiles;
  }

  async function handleExport() {
    if (isExporting) return;
    if (totalFramesWithImages === 0) {
      alert('Place at least one image on a page before exporting.');
      return;
    }
    setExporting(true);
    setExportLabel(`Exporting ${selectedFormat.label}…`);
    const pageList = scope === 'current' ? [pages[currentPageIndex]] : pages;

    try {
      const mediaFiles = await gatherMediaFiles(pageList);
      if (!mediaFiles) { alert('No images found on the selected pages.'); setExporting(false); return; }

      if (format === 'pdf') {
        const pdfBlob = await compilePDF(pageList, config, mediaFiles,
          (c, t) => setExportProgress(Math.round((c / t) * 100)));
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url; a.download = `photobook-${Date.now()}.pdf`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } else {
        const options: ExportImageOptions = { format: format as ImageFormat, quality, dpi: config.dpi, scope, currentPageIndex };
        await exportAsImages(pageList, config, mediaFiles, options,
          (c, t) => setExportProgress(Math.round((c / t) * 100)));
      }
    } catch (err) {
      console.error('[Export] Failed:', err);
      alert(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setExporting(false);
      setExportLabel('');
    }
  }

  return (
    <aside className="setup-panel">
      <h2 className="panel-title">Export</h2>

      {/* Stats */}
      <section className="panel-section">
        <div className="export-stats">
          {([
            ['Pages', pages.length],
            ['Images placed', totalFramesWithImages],
            ['DPI', config.dpi],
            ['Size', `${config.dimensions.width}×${config.dimensions.height} ${config.dimensions.unit}`],
          ] as [string, string | number][]).map(([label, value]) => (
            <div key={label} className="stat-row">
              <span className="stat-label">{label}</span>
              <span className="stat-value">{value}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Format selector */}
      <section className="panel-section">
        <label className="section-label">Format</label>
        <div className="format-grid">
          {FORMAT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`format-btn${format === opt.value ? ' active' : ''}`}
              onClick={() => setFormat(opt.value)}
              title={opt.description}
            >
              <span className="format-ext">.{opt.ext}</span>
              <span className="format-label">{opt.label}</span>
            </button>
          ))}
        </div>
        <p className="hint-text" style={{ marginTop: 8 }}>{selectedFormat.description}</p>
      </section>

      {/* Quality — lossy formats only */}
      {isLossy && (
        <section className="panel-section">
          <label className="section-label">
            Quality — {Math.round(quality * 100)}%
            {sizeEstimate && <span style={{ marginLeft: 8, color: 'var(--accent-dim)' }}>{sizeEstimate}/page</span>}
          </label>
          <div className="quality-presets">
            {QUALITY_PRESETS.map((p) => (
              <button
                key={p.label}
                className={`quality-preset-btn${quality === p.value ? ' active' : ''}`}
                onClick={() => setQuality(p.value)}
                title={p.hint}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            <input
              type="range" min={0.1} max={1.0} step={0.05}
              value={quality}
              className="quality-slider"
              onChange={(e) => setQuality(parseFloat(e.target.value))}
            />
            <div className="quality-labels">
              <span>Smaller file</span>
              <span>Better quality</span>
            </div>
          </div>
        </section>
      )}

      {/* Lossless notice */}
      {!isLossy && isImageFormat && (
        <section className="panel-section">
          <div className="lossless-badge">
            ✓ Lossless — no quality loss
            {sizeEstimate && <span> · {sizeEstimate}/page</span>}
          </div>
        </section>
      )}

      {/* Scope — image formats only */}
      {isImageFormat && (
        <section className="panel-section">
          <label className="section-label">Pages to export</label>
          <div className="scope-row">
            {(['all', 'current'] as const).map((s) => (
              <button
                key={s}
                className={`scope-btn${scope === s ? ' active' : ''}`}
                onClick={() => setScope(s)}
              >
                {s === 'all' ? `All pages (${pages.length})` : 'Current page only'}
              </button>
            ))}
          </div>
          {scope === 'all' && pages.length > 1 && (
            <p className="hint-text" style={{ marginTop: 6 }}>Downloads {pages.length} separate image files</p>
          )}
        </section>
      )}

      {/* Export button / progress */}
      <section className="panel-section">
        {isExporting ? (
          <div className="export-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${exportProgress}%` }} />
            </div>
            <p className="hint-text" style={{ marginTop: 6 }}>{exportLabel} {exportProgress}%</p>
          </div>
        ) : (
          <>
            <button className="export-btn" onClick={handleExport} disabled={totalFramesWithImages === 0}>
              Export {selectedFormat.label}{isImageFormat && exportCount > 1 ? ` (${exportCount} files)` : ''}
            </button>
            {totalFramesWithImages === 0 && (
              <p className="hint-text" style={{ marginTop: 6 }}>Place at least one image to export.</p>
            )}
            <p className="hint-text" style={{ marginTop: 8 }}>Everything stays on your device. Nothing is uploaded.</p>
          </>
        )}
      </section>

      {/* Shortcuts */}
      <section className="panel-section">
        <label className="section-label">Shortcuts</label>
        <div className="shortcuts">
          {[['← →', 'Navigate pages'], ['Delete', 'Clear frame'], ['Dbl-click', 'Crop mode'], ['Esc', 'Exit crop']].map(([key, desc]) => (
            <div key={key} className="shortcut-row">
              <kbd className="kbd">{key}</kbd>
              <span className="shortcut-desc">{desc}</span>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
