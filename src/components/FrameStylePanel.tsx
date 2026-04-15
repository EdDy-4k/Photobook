import { useBookStore } from '../store/bookStore';

export function FrameStylePanel() {
  // 1. Get our memory tools from the store
  const selectedFrameId = useBookStore((state) => state.selectedFrameId);
  const updateFrameStyle = useBookStore((state) => state.updateFrameStyle);
  const pages = useBookStore((state) => state.pages);

  // 2. Find the frame the user just clicked on so we know its current styles
  let selectedFrame = null;
  if (selectedFrameId) {
    for (const page of pages) {
      const found = page.frames.find(f => f.id === selectedFrameId);
      if (found) {
        selectedFrame = found;
        break;
      }
    }
  }

  // 3. If no frame is clicked, just show a friendly hint
  if (!selectedFrameId || !selectedFrame) {
    return (
      <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #ddd' }}>
        <p style={{ margin: 0, color: '#666', fontSize: '14px', textAlign: 'center' }}>
          👆 Click a picture frame on the canvas to style it.
        </p>
      </div>
    );
  }

  // 4. If a frame IS clicked, grab its current styles (or default to 0 if it has none)
  const currentWidth = selectedFrame.style?.borderWidth || 0;
  const currentColor = selectedFrame.style?.borderColor || '#000000';
  const currentRadius = selectedFrame.style?.borderRadius || 0;

  // 5. Show the remote control!
  return (
    <div style={{ padding: '20px', background: '#ffffff', borderRadius: '8px', border: '1px solid #ddd', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold' }}>Frame Styling</h3>
      
      {/* Border Width Slider */}
      <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', fontWeight: '500' }}>
        Border Thickness ({currentWidth}px)
        <input 
          type="range" min="0" max="40" value={currentWidth}
          onChange={(e) => updateFrameStyle(selectedFrameId, { borderWidth: Number(e.target.value) })}
          style={{ cursor: 'pointer' }}
        />
      </label>

      {/* Border Color Picker */}
      <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', fontWeight: '500' }}>
        Border Color
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input 
            type="color" value={currentColor}
            onChange={(e) => updateFrameStyle(selectedFrameId, { borderColor: e.target.value })}
            style={{ width: '40px', height: '40px', padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '12px', color: '#666' }}>{currentColor}</span>
        </div>
      </label>

      {/* Border Radius Slider */}
      <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', fontWeight: '500' }}>
        Corner Roundness ({currentRadius}px)
        <input 
          type="range" min="0" max="150" value={currentRadius}
          onChange={(e) => updateFrameStyle(selectedFrameId, { borderRadius: Number(e.target.value) })}
          style={{ cursor: 'pointer' }}
        />
      </label>
    </div>
  );
}