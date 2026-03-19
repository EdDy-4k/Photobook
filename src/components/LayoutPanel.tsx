import { useState, useEffect } from 'react';
import type { Frame, LayoutPreset } from '../types';
import { useBookStore } from '../store/bookStore';
import { getAllPresets, savePreset, deletePreset } from '../store/db';

// ─── Built-in presets ────────────────────────────────────────────────────────

const BUILT_IN_PRESETS: LayoutPreset[] = [
  {
    id: 'full-bleed',
    name: 'Full Bleed',
    isCustom: false,
    createdAt: 0,
    frames: [{ id: 'f0', x: 0, y: 0, width: 1, height: 1 }],
  },
  {
    id: '2-col',
    name: '2 Column',
    isCustom: false,
    createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0, width: 0.5, height: 1 },
      { id: 'f1', x: 0.5, y: 0, width: 0.5, height: 1 },
    ],
  },
  {
    id: '3-col',
    name: '3 Column',
    isCustom: false,
    createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0, width: 0.333, height: 1 },
      { id: 'f1', x: 0.333, y: 0, width: 0.334, height: 1 },
      { id: 'f2', x: 0.667, y: 0, width: 0.333, height: 1 },
    ],
  },
  {
    id: '2-row',
    name: '2 Row',
    isCustom: false,
    createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0, width: 1, height: 0.5 },
      { id: 'f1', x: 0, y: 0.5, width: 1, height: 0.5 },
    ],
  },
  {
    id: 'asymmetric',
    name: 'Feature + 2',
    isCustom: false,
    createdAt: 0,
    frames: [
      { id: 'f0', x: 0, y: 0, width: 0.6, height: 1 },
      { id: 'f1', x: 0.6, y: 0, width: 0.4, height: 0.5 },
      { id: 'f2', x: 0.6, y: 0.5, width: 0.4, height: 0.5 },
    ],
  },
];

function buildGridFrames(rows: number, cols: number): Frame[] {
  const frames: Frame[] = [];
  const cellW = 1 / cols;
  const cellH = 1 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      frames.push({
        id: crypto.randomUUID(),
        x: c * cellW,
        y: r * cellH,
        width: cellW,
        height: cellH,
      });
    }
  }
  return frames;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function LayoutPanel() {
  const { currentPageIndex, setFrames, pages } = useBookStore();
  const [customPresets, setCustomPresets] = useState<LayoutPreset[]>([]);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [newPresetName, setNewPresetName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAllPresets().then(setCustomPresets).catch(console.error);
  }, []);

  function applyPreset(preset: LayoutPreset) {
    const frames = preset.frames.map((f) => ({ ...f, id: crypto.randomUUID() }));
    setFrames(currentPageIndex, frames);
  }

  function applyGrid() {
    const r = Math.max(1, Math.min(10, rows));
    const c = Math.max(1, Math.min(10, cols));
    setFrames(currentPageIndex, buildGridFrames(r, c));
  }

  async function handleSavePreset() {
    const name = newPresetName.trim();
    if (!name) return;
    setSaving(true);
    const currentPage = pages[currentPageIndex];
    const preset: LayoutPreset = {
      id: crypto.randomUUID(),
      name,
      frames: currentPage.frames,
      isCustom: true,
      createdAt: Date.now(),
    };
    await savePreset(preset);
    const updated = await getAllPresets();
    setCustomPresets(updated);
    setNewPresetName('');
    setSaving(false);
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
            <input
              type="number"
              className="num-input"
              value={rows}
              min={1}
              max={10}
              onChange={(e) => setRows(parseInt(e.target.value) || 1)}
            />
          </label>
          <label className="field-label">
            Cols
            <input
              type="number"
              className="num-input"
              value={cols}
              min={1}
              max={10}
              onChange={(e) => setCols(parseInt(e.target.value) || 1)}
            />
          </label>
        </div>
        <button className="action-btn" onClick={applyGrid}>
          Apply Grid ({rows} × {cols})
        </button>
      </section>

      {/* Save current layout */}
      <section className="panel-section">
        <label className="section-label">Save Current Layout</label>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            className="text-input"
            placeholder="Preset name…"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSavePreset()}
          />
          <button className="action-btn" style={{ flexShrink: 0 }} onClick={handleSavePreset} disabled={saving}>
            {saving ? '…' : 'Save'}
          </button>
        </div>
      </section>

      {/* Custom presets */}
      {customPresets.length > 0 && (
        <section className="panel-section">
          <label className="section-label">Saved</label>
          {customPresets.map((p) => (
            <div key={p.id} className="custom-preset-row">
              <button className="custom-preset-apply" onClick={() => applyPreset(p)}>
                {p.name}
              </button>
              <button
                className="custom-preset-delete"
                onClick={() => handleDeletePreset(p.id)}
                title="Delete"
              >
                ×
              </button>
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}

// ── Mini SVG thumbnail of a preset ──────────────────────────────────────────

function PresetThumb({ frames }: { frames: Frame[] }) {
  return (
    <svg viewBox="0 0 100 67" className="preset-thumb">
      {frames.map((f, i) => (
        <rect
          key={i}
          x={f.x * 100 + 1}
          y={f.y * 67 + 1}
          width={f.width * 100 - 2}
          height={f.height * 67 - 2}
          fill="rgba(200,169,110,0.15)"
          stroke="#c8a96e"
          strokeWidth="1.5"
          rx="1"
        />
      ))}
    </svg>
  );
}
