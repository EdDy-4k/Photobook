import { useState, useEffect } from 'react';
import type { Frame, LayoutPreset } from '../types';
import { useBookStore } from '../store/bookStore';
import { getAllPresets, savePreset, deletePreset } from '../store/db';

// ─── 32 Built-in Presets ───────────────────────────────────────────────────────

const BUILT_IN_PRESETS: LayoutPreset[] = [
  // 1-Photo Layouts
  { id: '1-full', name: 'Full Bleed', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 1 }] },
  { id: '1-center', name: 'Centered Focus', isCustom: false, createdAt: 0, frames: [{ x: 0.1, y: 0.1, width: 0.8, height: 0.8 }] },
  { id: '1-polaroid', name: 'Polaroid Single', isCustom: false, createdAt: 0, frames: [{ x: 0.2, y: 0.1, width: 0.6, height: 0.7 }] },
  
  // 2-Photo Layouts
  { id: '2-col', name: '2 Column', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 1 }, { x: 0.5, y: 0, width: 0.5, height: 1 }] },
  { id: '2-row', name: '2 Row', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.5 }, { x: 0, y: 0.5, width: 1, height: 0.5 }] },
  { id: '2-diag', name: 'Diagonal Split', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.5 }, { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }] },
  { id: '2-overlap', name: 'Overlapping Duo', isCustom: false, createdAt: 0, frames: [{ x: 0.1, y: 0.1, width: 0.5, height: 0.6, zIndex: 1 }, { x: 0.4, y: 0.3, width: 0.5, height: 0.6, zIndex: 2 }] },
  
  // 3-Photo Layouts
  { id: '3-col', name: '3 Column', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 1 }, { x: 0.333, y: 0, width: 0.334, height: 1 }, { x: 0.667, y: 0, width: 0.333, height: 1 }] },
  { id: '3-row', name: '3 Row', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.333 }, { x: 0, y: 0.333, width: 1, height: 0.334 }, { x: 0, y: 0.667, width: 1, height: 0.333 }] },
  { id: '3-feat-l', name: 'Feature Left', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.6, height: 1 }, { x: 0.6, y: 0, width: 0.4, height: 0.5 }, { x: 0.6, y: 0.5, width: 0.4, height: 0.5 }] },
  { id: '3-feat-r', name: 'Feature Right', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.4, height: 0.5 }, { x: 0, y: 0.5, width: 0.4, height: 0.5 }, { x: 0.4, y: 0, width: 0.6, height: 1 }] },
  { id: '3-feat-t', name: 'Feature Top', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.6 }, { x: 0, y: 0.6, width: 0.5, height: 0.4 }, { x: 0.5, y: 0.6, width: 0.5, height: 0.4 }] },
  { id: '3-feat-b', name: 'Feature Bottom', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.4 }, { x: 0.5, y: 0, width: 0.5, height: 0.4 }, { x: 0, y: 0.4, width: 1, height: 0.6 }] },
  { id: '3-overlap', name: 'Layered Trio', isCustom: false, createdAt: 0, frames: [{ x: 0.05, y: 0.1, width: 0.4, height: 0.5, zIndex: 1 }, { x: 0.55, y: 0.1, width: 0.4, height: 0.5, zIndex: 2 }, { x: 0.3, y: 0.4, width: 0.4, height: 0.5, zIndex: 3 }] },

  // 4-Photo Layouts
  { id: '4-quad', name: '4 Equal (Quad)', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.5 }, { x: 0.5, y: 0, width: 0.5, height: 0.5 }, { x: 0, y: 0.5, width: 0.5, height: 0.5 }, { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }] },
  { id: '4-col', name: '4 Column', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.25, height: 1 }, { x: 0.25, y: 0, width: 0.25, height: 1 }, { x: 0.5, y: 0, width: 0.25, height: 1 }, { x: 0.75, y: 0, width: 0.25, height: 1 }] },
  { id: '4-row', name: '4 Row', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.25 }, { x: 0, y: 0.25, width: 1, height: 0.25 }, { x: 0, y: 0.5, width: 1, height: 0.25 }, { x: 0, y: 0.75, width: 1, height: 0.25 }] },
  { id: '4-hero-t', name: 'Hero + 3 Strip', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.65 }, { x: 0, y: 0.65, width: 0.333, height: 0.35 }, { x: 0.333, y: 0.65, width: 0.334, height: 0.35 }, { x: 0.667, y: 0.65, width: 0.333, height: 0.35 }] },
  { id: '4-hero-b', name: '3 Strip + Hero', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 0.35 }, { x: 0.333, y: 0, width: 0.334, height: 0.35 }, { x: 0.667, y: 0, width: 0.333, height: 0.35 }, { x: 0, y: 0.35, width: 1, height: 0.65 }] },
  { id: '4-hero-l', name: 'Hero Left + 3', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 1 }, { x: 0.5, y: 0, width: 0.5, height: 0.333 }, { x: 0.5, y: 0.333, width: 0.5, height: 0.334 }, { x: 0.5, y: 0.667, width: 0.5, height: 0.333 }] },
  { id: '4-center', name: 'Center Block', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 1, height: 0.25 }, { x: 0, y: 0.25, width: 0.25, height: 0.5 }, { x: 0.75, y: 0.25, width: 0.25, height: 0.5 }, { x: 0, y: 0.75, width: 1, height: 0.25 }] },
  
  // 5-Photo Layouts
  { id: '5-grid-t', name: 'Top Heavy Grid', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 0.5 }, { x: 0.333, y: 0, width: 0.334, height: 0.5 }, { x: 0.667, y: 0, width: 0.333, height: 0.5 }, { x: 0, y: 0.5, width: 0.5, height: 0.5 }, { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }] },
  { id: '5-grid-b', name: 'Bottom Heavy Grid', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.5 }, { x: 0.5, y: 0, width: 0.5, height: 0.5 }, { x: 0, y: 0.5, width: 0.333, height: 0.5 }, { x: 0.333, y: 0.5, width: 0.334, height: 0.5 }, { x: 0.667, y: 0.5, width: 0.333, height: 0.5 }] },
  { id: '5-film', name: 'Film Strip', isCustom: false, createdAt: 0, frames: [{ x: 0.3, y: 0, width: 0.4, height: 0.2 }, { x: 0.3, y: 0.2, width: 0.4, height: 0.2 }, { x: 0.3, y: 0.4, width: 0.4, height: 0.2 }, { x: 0.3, y: 0.6, width: 0.4, height: 0.2 }, { x: 0.3, y: 0.8, width: 0.4, height: 0.2 }] },
  { id: '5-masonry', name: 'Masonry Block', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.4 }, { x: 0, y: 0.4, width: 0.5, height: 0.6 }, { x: 0.5, y: 0, width: 0.5, height: 0.7 }, { x: 0.5, y: 0.7, width: 0.5, height: 0.3 }, { x: 0.25, y: 0.35, width: 0.5, height: 0.3, zIndex: 5 }] },

  // 6+ Photo Layouts (Collages & Grids)
  { id: '6-grid-h', name: '6 Grid (Horizontal)', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 0.5 }, { x: 0.333, y: 0, width: 0.334, height: 0.5 }, { x: 0.667, y: 0, width: 0.333, height: 0.5 }, { x: 0, y: 0.5, width: 0.333, height: 0.5 }, { x: 0.333, y: 0.5, width: 0.334, height: 0.5 }, { x: 0.667, y: 0.5, width: 0.333, height: 0.5 }] },
  { id: '6-grid-v', name: '6 Grid (Vertical)', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.5, height: 0.333 }, { x: 0.5, y: 0, width: 0.5, height: 0.333 }, { x: 0, y: 0.333, width: 0.5, height: 0.334 }, { x: 0.5, y: 0.333, width: 0.5, height: 0.334 }, { x: 0, y: 0.667, width: 0.5, height: 0.333 }, { x: 0.5, y: 0.667, width: 0.5, height: 0.333 }] },
  { id: '8-grid', name: '8 Grid Collage', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.25, height: 0.5 }, { x: 0.25, y: 0, width: 0.25, height: 0.5 }, { x: 0.5, y: 0, width: 0.25, height: 0.5 }, { x: 0.75, y: 0, width: 0.25, height: 0.5 }, { x: 0, y: 0.5, width: 0.25, height: 0.5 }, { x: 0.25, y: 0.5, width: 0.25, height: 0.5 }, { x: 0.5, y: 0.5, width: 0.25, height: 0.5 }, { x: 0.75, y: 0.5, width: 0.25, height: 0.5 }] },
  { id: '9-grid', name: '9 Grid Matrix', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 0.333 }, { x: 0.333, y: 0, width: 0.334, height: 0.333 }, { x: 0.667, y: 0, width: 0.333, height: 0.333 }, { x: 0, y: 0.333, width: 0.333, height: 0.334 }, { x: 0.333, y: 0.333, width: 0.334, height: 0.334 }, { x: 0.667, y: 0.333, width: 0.333, height: 0.334 }, { x: 0, y: 0.667, width: 0.333, height: 0.333 }, { x: 0.333, y: 0.667, width: 0.334, height: 0.333 }, { x: 0.667, y: 0.667, width: 0.333, height: 0.333 }] },
  { id: 'stairs', name: 'Staircase', isCustom: false, createdAt: 0, frames: [{ x: 0, y: 0, width: 0.333, height: 0.333 }, { x: 0.333, y: 0.333, width: 0.334, height: 0.334 }, { x: 0.667, y: 0.667, width: 0.333, height: 0.333 }] },
  { id: 'center-corners', name: 'Center + Corners', isCustom: false, createdAt: 0, frames: [{ x: 0.25, y: 0.25, width: 0.5, height: 0.5, zIndex: 2 }, { x: 0, y: 0, width: 0.3, height: 0.3, zIndex: 1 }, { x: 0.7, y: 0, width: 0.3, height: 0.3, zIndex: 1 }, { x: 0, y: 0.7, width: 0.3, height: 0.3, zIndex: 1 }, { x: 0.7, y: 0.7, width: 0.3, height: 0.3, zIndex: 1 }] },
];

// ─── Grid frame builder ───────────────────────────────────────────────────────

function buildGridFrames(rows: number, cols: number): Omit<Frame, 'id'>[] {
  const frames: Omit<Frame, 'id'>[] = [];
  const cw = 1 / cols;
  const ch = 1 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      frames.push({ x: c * cw, y: r * ch, width: cw, height: ch });
    }
  }
  return frames;
}

// ─── Dynamic preset builder — users specify frame positions manually ──────────

interface DynFrame { x: string; y: string; w: string; h: string; }

function DynamicPresetBuilder({
  onApply,
}: {
  onApply: (frames: Omit<Frame, 'id'>[], name: string) => void;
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
    const frames: Omit<Frame, 'id'>[] = dynFrames
      .map((f) => ({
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
  // NEW: We now grab `config` and `pages` so we know if Spread Mode is active
  const { config, pages, currentPageIndex, applyLayoutPreset } = useBookStore();
  const [customPresets, setCustomPresets] = useState<LayoutPreset[]>([]);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [showDynBuilder, setShowDynBuilder] = useState(false);
  
  // NEW: Track which page the user wants to apply the layout to
  const [targetSide, setTargetSide] = useState<'left' | 'right'>('left');

  useEffect(() => {
    getAllPresets().then(setCustomPresets).catch(console.error);
  }, []);

  // NEW: Math to figure out exactly which page index should get the layout
  const isRightAvailable = config.spreadMode && currentPageIndex + 1 < pages.length;
  const targetIndex = (config.spreadMode && targetSide === 'right' && isRightAvailable)
    ? currentPageIndex + 1
    : currentPageIndex;

  function applyPreset(preset: LayoutPreset) {
    applyLayoutPreset(targetIndex, preset.frames); // Uses our new target math!
  }

  function applyGrid() {
    const frames = buildGridFrames(
      Math.max(1, Math.min(10, rows)),
      Math.max(1, Math.min(10, cols))
    );
    applyLayoutPreset(targetIndex, frames); // Uses our new target math!
  }

  async function handleApplyDynamic(frames: Omit<Frame, 'id'>[], name: string) {
    applyLayoutPreset(targetIndex, frames); // Uses our new target math!
    
    const presetToSave: LayoutPreset = {
      id: crypto.randomUUID(), name, 
      frames: frames.map(f => ({ ...f, id: crypto.randomUUID() })),
      isCustom: true, createdAt: Date.now(),
    };
    await savePreset(presetToSave);
    const updated = await getAllPresets();
    setCustomPresets(updated);
  }

  async function handleDeletePreset(id: string) {
    await deletePreset(id);
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <aside className="setup-panel" style={{ overflowY: 'auto', maxHeight: '100vh', paddingBottom: '2rem' }}>
      <h2 className="panel-title">Layout</h2>

      {/* NEW: Target Page Toggle (Only shows up in Spread Mode) */}
      {config.spreadMode && (
        <div style={{ display: 'flex', background: '#222', borderRadius: '6px', padding: '4px', marginBottom: '16px' }}>
          <button
            style={{
              flex: 1, padding: '6px 0', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold',
              background: targetSide === 'left' ? '#c8a96e' : 'transparent',
              color: targetSide === 'left' ? '#000' : '#fff',
            }}
            onClick={() => setTargetSide('left')}
          >
            Apply to Left
          </button>
          <button
            style={{
              flex: 1, padding: '6px 0', border: 'none', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
              background: targetSide === 'right' ? '#c8a96e' : 'transparent',
              color: targetSide === 'right' ? '#000' : '#888',
              cursor: isRightAvailable ? 'pointer' : 'not-allowed',
            }}
            onClick={() => isRightAvailable && setTargetSide('right')}
            disabled={!isRightAvailable}
            title={!isRightAvailable ? "Add a page to the book first!" : ""}
          >
            Apply to Right
          </button>
        </div>
      )}

      {/* Built-in presets */}
      <section className="panel-section">
        <label className="section-label">Presets ({BUILT_IN_PRESETS.length})</label>
        <div className="preset-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {BUILT_IN_PRESETS.map((p) => (
            <button key={p.id} className="preset-btn" onClick={() => applyPreset(p)} title={p.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', background: 'transparent', border: 'none', cursor: 'pointer' }}>
              <PresetThumb frames={p.frames as Frame[]} />
              <span className="preset-name" style={{ fontSize: '10px', color: '#ccc', textAlign: 'center' }}>{p.name}</span>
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
  const sortedFrames = [...frames].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  
  return (
    <svg viewBox="0 0 100 67" className="preset-thumb" style={{ width: '100%', height: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: '4px' }}>
      {sortedFrames.map((f, i) => (
        <rect key={i}
          x={f.x * 100 + 1} y={f.y * 67 + 1}
          width={f.width * 100 - 2} height={f.height * 67 - 2}
          fill="rgba(200,169,110,0.3)" stroke="#c8a96e"
          strokeWidth="1.5" rx="2"
        />
      ))}
    </svg>
  );
}