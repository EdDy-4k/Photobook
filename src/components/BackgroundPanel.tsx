import { useState } from 'react';
import { useBookStore } from '../store/bookStore';
import type { BgType, PageBackground } from '../types';

const PRESET_COLORS = [
  '#ffffff', '#000000', '#1a1a2e', '#16213e', '#0f3460',
  '#e94560', '#f5f5f5', '#fef9ef', '#fff3e0', '#fce4ec',
  '#e8f5e9', '#e3f2fd', '#f3e5f5', '#795548', '#607d8b',
];

const PRESET_GRADIENTS: { label: string; color: string; color2: string; angle: number }[] = [
  { label: 'Dusk',     color: '#2c3e50', color2: '#3498db', angle: 135 },
  { label: 'Blush',    color: '#ee9ca7', color2: '#ffdde1', angle: 135 },
  { label: 'Forest',   color: '#134e5e', color2: '#71b280', angle: 135 },
  { label: 'Gold',     color: '#f7971e', color2: '#ffd200', angle: 135 },
  { label: 'Midnight', color: '#232526', color2: '#414345', angle: 135 },
  { label: 'Rose',     color: '#f953c6', color2: '#b91d73', angle: 135 },
  { label: 'Sky',      color: '#56ccf2', color2: '#2f80ed', angle: 135 },
  { label: 'Peach',    color: '#ffb347', color2: '#ffcc33', angle: 135 },
];

export function BackgroundPanel() {
  const { pages, currentPageIndex, setPageBackground } = useBookStore();
  const page = pages[currentPageIndex];
  if (!page) return null;

  const bg = page.background;
  const [bgType, setBgType] = useState<BgType>(bg?.type ?? 'solid');
  const [solidColor, setSolidColor] = useState(bg?.color ?? '#ffffff');
  const [gradColor1, setGradColor1] = useState(bg?.color ?? '#134e5e');
  const [gradColor2, setGradColor2] = useState(bg?.color2 ?? '#71b280');
  const [gradAngle, setGradAngle] = useState(bg?.angle ?? 135);

  function applyBg() {
    const newBg: PageBackground =
      bgType === 'solid'
        ? { type: 'solid', color: solidColor }
        : { type: 'gradient', color: gradColor1, color2: gradColor2, angle: gradAngle };
    setPageBackground(currentPageIndex, newBg);
  }

  function clearBg() {
    setSolidColor('#ffffff');
    setPageBackground(currentPageIndex, undefined);
  }

  function applyPresetGradient(g: typeof PRESET_GRADIENTS[0]) {
    setGradColor1(g.color);
    setGradColor2(g.color2);
    setGradAngle(g.angle);
    setBgType('gradient');
    setPageBackground(currentPageIndex, {
      type: 'gradient', color: g.color, color2: g.color2, angle: g.angle,
    });
  }

  // Live preview CSS
  const previewBg = bgType === 'solid'
    ? solidColor
    : `linear-gradient(${gradAngle}deg, ${gradColor1}, ${gradColor2})`;

  return (
    <aside className="setup-panel">
      <h2 className="panel-title">Background</h2>

      {/* Type toggle */}
      <section className="panel-section">
        <label className="section-label">Type</label>
        <div className="scope-row">
          {(['solid', 'gradient'] as BgType[]).map((t) => (
            <button
              key={t}
              className={`scope-btn${bgType === t ? ' active' : ''}`}
              onClick={() => setBgType(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </section>

      {/* Live preview */}
      <section className="panel-section">
        <label className="section-label">Preview — Page {currentPageIndex + 1}</label>
        <div style={{
          width: '100%', aspectRatio: '3/2',
          background: previewBg,
          borderRadius: 3,
          border: '1px solid var(--rule)',
          marginBottom: 8,
        }} />
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="action-btn" onClick={applyBg}>Apply to Page</button>
          <button className="action-btn" onClick={clearBg} style={{ flexShrink: 0, width: 60 }}>
            Clear
          </button>
        </div>
      </section>

      {/* Solid controls */}
      {bgType === 'solid' && (
        <section className="panel-section">
          <label className="section-label">Color</label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <input
              type="color"
              value={solidColor}
              onChange={(e) => setSolidColor(e.target.value)}
              style={{ width: 40, height: 32, border: 'none', background: 'none', cursor: 'pointer' }}
            />
            <input
              type="text"
              className="text-input"
              value={solidColor}
              onChange={(e) => setSolidColor(e.target.value)}
              style={{ flex: 1, fontFamily: 'var(--font-mono)' }}
            />
          </div>
          <label className="section-label">Quick Picks</label>
          <div className="color-swatches">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                className={`color-swatch${solidColor === c ? ' active' : ''}`}
                style={{ background: c }}
                title={c}
                onClick={() => setSolidColor(c)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Gradient controls */}
      {bgType === 'gradient' && (
        <>
          <section className="panel-section">
            <label className="section-label">Colors</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <p className="hint-text" style={{ marginBottom: 4 }}>Start</p>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="color" value={gradColor1}
                    onChange={(e) => setGradColor1(e.target.value)}
                    style={{ width: 32, height: 28, border: 'none', cursor: 'pointer' }} />
                  <input type="text" className="text-input" value={gradColor1}
                    onChange={(e) => setGradColor1(e.target.value)}
                    style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: 11 }} />
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <p className="hint-text" style={{ marginBottom: 4 }}>End</p>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="color" value={gradColor2}
                    onChange={(e) => setGradColor2(e.target.value)}
                    style={{ width: 32, height: 28, border: 'none', cursor: 'pointer' }} />
                  <input type="text" className="text-input" value={gradColor2}
                    onChange={(e) => setGradColor2(e.target.value)}
                    style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: 11 }} />
                </div>
              </div>
            </div>
            <label className="section-label">
              Angle — {gradAngle}°
            </label>
            <input
              type="range" min={0} max={360} step={5}
              value={gradAngle}
              className="quality-slider"
              onChange={(e) => setGradAngle(parseInt(e.target.value))}
            />
          </section>

          <section className="panel-section">
            <label className="section-label">Gradient Presets</label>
            <div className="gradient-preset-grid">
              {PRESET_GRADIENTS.map((g) => (
                <button
                  key={g.label}
                  className="gradient-preset-btn"
                  style={{ background: `linear-gradient(${g.angle}deg, ${g.color}, ${g.color2})` }}
                  title={g.label}
                  onClick={() => applyPresetGradient(g)}
                >
                  <span className="gradient-preset-label">{g.label}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </aside>
  );
}
