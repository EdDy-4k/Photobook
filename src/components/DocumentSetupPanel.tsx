import { useBookStore } from '../store/bookStore';
import type { BookConfig, DPI, Unit } from '../types';

export function DocumentSetupPanel() {
  const { config, setConfig } = useBookStore();

  function update<K extends keyof BookConfig>(key: K, value: BookConfig[K]) {
    setConfig({ ...config, [key]: value });
  }

  return (
    <aside className="setup-panel">
      <h2 className="panel-title">Document</h2>

      {/* Dimensions */}
      <section className="panel-section">
        <label className="section-label">Page Size</label>
        <div className="row-2">
          <label className="field-label">
            W
            <input
              type="number"
              className="num-input"
              value={config.dimensions.width}
              min={1}
              step={0.1}
              onChange={(e) =>
                update('dimensions', { ...config.dimensions, width: parseFloat(e.target.value) || 1 })
              }
            />
          </label>
          <label className="field-label">
            H
            <input
              type="number"
              className="num-input"
              value={config.dimensions.height}
              min={1}
              step={0.1}
              onChange={(e) =>
                update('dimensions', { ...config.dimensions, height: parseFloat(e.target.value) || 1 })
              }
            />
          </label>
          <select
            className="unit-select"
            value={config.dimensions.unit}
            onChange={(e) =>
              update('dimensions', { ...config.dimensions, unit: e.target.value as Unit })
            }
          >
            <option value="in">in</option>
            <option value="mm">mm</option>
          </select>
        </div>
      </section>

      {/* Margins */}
      <section className="panel-section">
        <label className="section-label">Margins ({config.dimensions.unit})</label>
        <div className="margins-grid">
          {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
            <label key={side} className="field-label">
              {side.charAt(0).toUpperCase() + side.slice(1)}
              <input
                type="number"
                className="num-input"
                value={config.margins[side]}
                min={0}
                step={0.05}
                onChange={(e) =>
                  update('margins', { ...config.margins, [side]: parseFloat(e.target.value) || 0 })
                }
              />
            </label>
          ))}
        </div>
      </section>

      {/* DPI */}
      <section className="panel-section">
        <label className="section-label">Export DPI</label>
        <div className="dpi-row">
          {([72, 150, 300] as DPI[]).map((d) => (
            <button
              key={d}
              className={`dpi-btn${config.dpi === d ? ' active' : ''}`}
              onClick={() => update('dpi', d)}
            >
              {d}
            </button>
          ))}
        </div>
        {config.dpi < 300 && (
          <p className="dpi-warn">⚠ 300 DPI recommended for print</p>
        )}
      </section>

      {/* Spread mode */}
      <section className="panel-section">
        <label className="toggle-row">
          <span className="section-label" style={{ marginBottom: 0 }}>Spread Mode</span>
          <input
            type="checkbox"
            className="toggle-check"
            checked={config.spreadMode}
            onChange={(e) => update('spreadMode', e.target.checked)}
          />
          <span className="toggle-pill" />
        </label>
        <p className="hint-text">View two facing pages side-by-side</p>
      </section>
    </aside>
  );
}
