import { useState, useEffect } from 'react';
import type { Frame, LayoutPreset } from '../types';
import { useBookStore } from '../store/bookStore';
import { getAllPresets, savePreset, deletePreset } from '../store/db';

// ─── 9 built-in presets ───────────────────────────────────────────────────────

const BUILT_IN_PRESETS: LayoutPreset[] = [
  {
    id: 'full-bleed', name: 'Full Bleed', isCustom: false, createdAt: 0,
    frames: [{ id: 'f0', x: 0, y: 0, width: 1, height: 1 }],
  },
  {
    id: '2-col', name: '2 Column', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,   y: 0, width: 0.5, height: 1 },
      { id: 'f1', x: 0.5, y: 0, width: 0.5, height: 1 },
    ],
  },
  {
    id: '3-col', name: '3 Column', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,     y: 0, width: 0.333, height: 1 },
      { id: 'f1', x: 0.333, y: 0, width: 0.334, height: 1 },
      { id: 'f2', x: 0.667, y: 0, width: 0.333, height: 1 },
    ],
  },
  {
    id: '2-row', name: '2 Row', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0,   width: 1, height: 0.5 },
      { id: 'f1', x: 0, y: 0.5, width: 1, height: 0.5 },
    ],
  },
  {
    id: '3-row', name: '3 Row', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0,     width: 1, height: 0.333 },
      { id: 'f1', x: 0, y: 0.333, width: 1, height: 0.334 },
      { id: 'f2', x: 0, y: 0.667, width: 1, height: 0.333 },
    ],
  },
  {
    id: 'asymmetric', name: 'Feature + 2', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,   y: 0,   width: 0.6, height: 1   },
      { id: 'f1', x: 0.6, y: 0,   width: 0.4, height: 0.5 },
      { id: 'f2', x: 0.6, y: 0.5, width: 0.4, height: 0.5 },
    ],
  },
  {
    id: 'asymmetric-r', name: '2 + Feature', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,   y: 0,   width: 0.4, height: 0.5 },
      { id: 'f1', x: 0,   y: 0.5, width: 0.4, height: 0.5 },
      { id: 'f2', x: 0.4, y: 0,   width: 0.6, height: 1   },
    ],
  },
  {
    id: 'hero-strip', name: 'Hero + Strip', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,     y: 0,   width: 1,     height: 0.65 },
      { id: 'f1', x: 0,     y: 0.65, width: 0.333, height: 0.35 },
      { id: 'f2', x: 0.333, y: 0.65, width: 0.334, height: 0.35 },
      { id: 'f3', x: 0.667, y: 0.65, width: 0.333, height: 0.35 },
    ],
  },
  {
    id: 'quad', name: '4 Equal', isCustom: false, createdAt: 0,
    frames: [
      { id: 'f0', x: 0,   y: 0,   width: 0.5, height: 0.5 },
      { id: 'f1', x: 0.5, y: 0,   width: 0.5, height: 0.5 },
      { id: 'f2', x: 0,   y: 0.5, width: 0.5, height: 0.5 },
      { id: 'f3', x: 0.5, y: 0.5, width: 0.5, height: 0.5 },
    ],
  },
];

// ─── Grid frame builder ───────────────────────────────────────────────────────

function buildGridFrames(rows: number, cols: number): Frame[] {
  const frames: Frame[] = [];
  const cw = 1 / cols;
  const ch = 1 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      frames.push({ id: crypto.randomUUID(), x: c * cw, y: r * ch, width: cw, height: ch });
    }
  }
  return frames;
}

// ─── Dynamic preset builder — users specify frame positions manually ──────────

interface DynFrame { x: string; y: string; w: string; h: string; }

function DynamicPresetBuilder({
  onApply,
}: {
  onApply: (frames: Frame[], name: string) => void;
}) {
  const [dynFrames, setDynFrames] = useState<DynFrame[]>([
    { x: '0', y: '0', w: '0.5', h: '1' },
    { x: '0.5', y: '0', w: '0.5', h: '1' },
  ]);
  const [presetName, setPresetName] = useState('');

  function updateFrame(i: number, key: keyof DynFrame, val: string) {
    setDynFrames((prev) => prev.map((f, idx) => idx === i ? { ...f, [key]: val } : f));
  }

  function addFrame() {
    setDynFrames((prev) => [...prev, { x: '0', y: '0', w: '0.5', h: '0.5' }]);
  }

  function removeFrame(i: number) {
    setDynFrames((prev) => prev.filter((_, idx) => idx !== i));
  }

  function handleApply() {
    const frames: Frame[] = dynFrames
      .map((f) => ({
        id: crypto.randomUUID(),
        x: Math.max(0, Math.min(1, parseFloat(f.x) || 0)),
        y: Math.max(0, Math.min(1, parseFloat(f.y) || 0)),
        width:  Math.max(0.01, Math.min(1, parseFloat(f.w) || 0.5)),
        height: Math.max(0.01, Math.min(1, parseFloat(f.h) || 0.5)),
      }));
    if (!frames.length) return;
    onApply(frames, presetName.trim() || 'Custom Layout');
    setPresetName('');
  }

  return (
    <div className="dyn-builder">
      <label className="section-label" style={{ marginBottom: 6 }}>
        Dynamic Layout Builder
      </label>
      <p className="hint-text" style={{ marginBottom: 8 }}>
        All values 0–1 (fraction of page). x/y = position, w/h = size.
      </p>

      {dynFrames.map((f, i) => (
        <div key={i} className="dyn-frame-row">
          <span className="dyn-frame-num">{i + 1}</span>
          {(['x','y','w','h'] as (keyof DynFrame)[]).map((k) => (
            <label key={k} className="dyn-field">
              <span>{k}</span>
              <input
                type="number" min={0} max={1} step={0.05}
                className="num-input dyn-input"
                value={f[k]}
                onChange={(e) => updateFrame(i, k, e.target.value)}
              />
            </label>
          ))}
          <button
            className="dyn-remove-btn"
            onClick={() => removeFrame(i)}
            disabled={dynFrames.length <= 1}
            title="Remove frame"
          >✕</button>
        </div>
      ))}

      <button className="action-btn" style={{ marginTop: 6 }} onClick={addFrame}>
        + Add Frame
      </button>

      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <input
          type="text"
          className="text-input"
          placeholder="Name (optional)"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
        />
        <button className="action-btn" style={{ flexShrink: 0 }} onClick={handleApply}>
          Apply
        </button>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function LayoutPanel() {
  const { currentPageIndex, setFrames } = useBookStore();
  const [customPresets, setCustomPresets] = useState<LayoutPreset[]>([]);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [showDynBuilder, setShowDynBuilder] = useState(false);

  useEffect(() => {
    getAllPresets().then(setCustomPresets).catch(console.error);
  }, []);

  function applyPreset(preset: LayoutPreset) {
    const frames = preset.frames.map((f) => ({ ...f, id: crypto.randomUUID() }));
    setFrames(currentPageIndex, frames);
  }

  function applyGrid() {
    setFrames(currentPageIndex, buildGridFrames(
      Math.max(1, Math.min(10, rows)),
      Math.max(1, Math.min(10, cols)),
    ));
  }

  async function handleApplyDynamic(frames: Frame[], name: string) {
    setFrames(currentPageIndex, frames);
    // Auto-save as a custom preset
    const preset: LayoutPreset = {
      id: crypto.randomUUID(), name, frames,
      isCustom: true, createdAt: Date.now(),
    };
    await savePreset(preset);
    const updated = await getAllPresets();
    setCustomPresets(updated);
  }

  async function handleDeletePreset(id: string) {
    await deletePreset(id);
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <aside className="setup-panel">
      <h2 className="panel-title">Layout</h2>

      {/* Built-in presets */}
      <section className="panel-section">
        <label className="section-label">Presets</label>
        <div className="preset-grid">
          {BUILT_IN_PRESETS.map((p) => (
            <button key={p.id} className="preset-btn" onClick={() => applyPreset(p)} title={p.name}>
              <PresetThumb frames={p.frames} />
              <span className="preset-name">{p.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Grid builder */}
      <section className="panel-section">
        <label className="section-label">Grid Builder</label>
        <div className="row-2" style={{ marginBottom: 8 }}>
          <label className="field-label">
            Rows
            <input type="number" className="num-input" value={rows} min={1} max={10}
              onChange={(e) => setRows(parseInt(e.target.value) || 1)} />
          </label>
          <label className="field-label">
            Cols
            <input type="number" className="num-input" value={cols} min={1} max={10}
              onChange={(e) => setCols(parseInt(e.target.value) || 1)} />
          </label>
        </div>
        <button className="action-btn" onClick={applyGrid}>
          Apply Grid ({rows} × {cols})
        </button>
      </section>

      {/* Dynamic builder toggle */}
      <section className="panel-section">
        <button
          className="action-btn"
          onClick={() => setShowDynBuilder((v) => !v)}
        >
          {showDynBuilder ? '▲ Hide' : '▼ Custom Layout Builder'}
        </button>
        {showDynBuilder && (
          <div style={{ marginTop: 12 }}>
            <DynamicPresetBuilder onApply={handleApplyDynamic} />
          </div>
        )}
      </section>

      {/* Saved custom presets */}
      {customPresets.length > 0 && (
        <section className="panel-section">
          <label className="section-label">Saved Custom Presets</label>
          {customPresets.map((p) => (
            <div key={p.id} className="custom-preset-row">
              <button className="custom-preset-apply" onClick={() => applyPreset(p)}>
                {p.name}
              </button>
              <button className="custom-preset-delete"
                onClick={() => handleDeletePreset(p.id)} title="Delete">×</button>
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}

// ── Mini SVG thumbnail ────────────────────────────────────────────────────────

function PresetThumb({ frames }: { frames: Frame[] }) {
  return (
    <svg viewBox="0 0 100 67" className="preset-thumb">
      {frames.map((f, i) => (
        <rect key={i}
          x={f.x * 100 + 1} y={f.y * 67 + 1}
          width={f.width * 100 - 2} height={f.height * 67 - 2}
          fill="rgba(200,169,110,0.15)" stroke="#c8a96e"
          strokeWidth="1.5" rx="1"
        />
      ))}
    </svg>
  );
}
