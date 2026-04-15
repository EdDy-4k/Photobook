import { useRef, useState, useEffect, useCallback } from 'react';
import type { Frame, CropState } from '../types';
import { useBookStore } from '../store/bookStore';

interface Props {
  frame: Frame;
  canvasW: number;
  canvasH: number;
  imageFile?: File;
  cropState?: CropState;
  isSelected: boolean;
  isCropping: boolean;
  pageBg?: string;
}

export function FrameCell({
  frame, canvasW, canvasH,
  imageFile, cropState,
  isSelected, isCropping, pageBg,
}: Props) {
  const { selectFrame, enterCrop, exitCrop, updateCrop, assignImage, clearFrameImage } =
    useBookStore();

  const [imgUrl, setImgUrl]           = useState<string | null>(null);
  const [imgNatW, setImgNatW]         = useState(0);
  const [imgNatH, setImgNatH]         = useState(0);
  const [showRemoveBtn, setShowRemoveBtn] = useState(false);

  const dragRef = useRef<{
    startX: number; startY: number;
    tx: number; ty: number;
  } | null>(null);

  // ── Frame pixel dimensions ──────────────────────────────────────────────────
  const px = frame.x      * canvasW;
  const py = frame.y      * canvasH;
  const pw = frame.width  * canvasW;
  const ph = frame.height * canvasH;

  const crop: CropState = cropState ?? { translateX: 0, translateY: 0, scale: 1 };

  // ── Load image and capture natural dimensions ───────────────────────────────
  useEffect(() => {
    if (!imageFile) { setImgUrl(null); setImgNatW(0); setImgNatH(0); return; }
    const url = URL.createObjectURL(imageFile);
    const img = new Image();
    img.onload = () => {
      setImgNatW(img.naturalWidth);
      setImgNatH(img.naturalHeight);
    };
    img.src = url;
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // ── Compute image display size that FILLS the frame (object-fit: cover) ─────
  const { baseW, baseH } = (() => {
    if (!imgNatW || !imgNatH) return { baseW: pw, baseH: ph };
    const scaleX = pw / imgNatW;
    const scaleY = ph / imgNatH;
    const scale  = Math.max(scaleX, scaleY); // cover behaviour
    return {
      baseW: imgNatW * scale,
      baseH: imgNatH * scale,
    };
  })();

  // Apply user zoom on top of cover scale
  const displayW = baseW * crop.scale;
  const displayH = baseH * crop.scale;

  // Centre the image then apply pan offset
  const maxTx = (displayW - pw) / 2;
  const maxTy = (displayH - ph) / 2;
  const clampedTx = Math.max(-maxTx, Math.min(maxTx, crop.translateX));
  const clampedTy = Math.max(-maxTy, Math.min(maxTy, crop.translateY));

  const imgLeft = (pw - displayW) / 2 + clampedTx;
  const imgTop  = (ph - displayH) / 2 + clampedTy;

  // ── Interactions ────────────────────────────────────────────────────────────

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (!isCropping) selectFrame(frame.id);
  }

  function handleDoubleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (imageFile) enterCrop(frame.id);
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (!isCropping) return;
    e.preventDefault();
    dragRef.current = {
      startX: e.clientX, startY: e.clientY,
      tx: crop.translateX, ty: crop.translateY,
    };
  }

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragRef.current || !isCropping) return;
    const rawTx = dragRef.current.tx + (e.clientX - dragRef.current.startX);
    const rawTy = dragRef.current.ty + (e.clientY - dragRef.current.startY);
    const mTx = (displayW - pw) / 2;
    const mTy = (displayH - ph) / 2;
    updateCrop(frame.id, {
      ...crop,
      translateX: Math.max(-mTx, Math.min(mTx, rawTx)),
      translateY: Math.max(-mTy, Math.min(mTy, rawTy)),
    });
  }, [isCropping, crop, frame.id, updateCrop, displayW, displayH, pw, ph]);

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  useEffect(() => {
    if (!isCropping) return;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup',   handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup',   handleMouseUp);
    };
  }, [isCropping, handleMouseMove, handleMouseUp]);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const fileName = e.dataTransfer.getData('text/plain');
    if (fileName) assignImage(frame.id, fileName);
  }

  function handleRemove(e: React.MouseEvent) {
    e.stopPropagation();
    clearFrameImage(frame.id);
    setShowRemoveBtn(false);
  }

  // ── Styles ──────────────────────────────────────────────────────────────────

  // NEW: Safely grab the styles from the store (with fallbacks if they haven't been set yet)
  const customBorderRadius = frame.style?.borderRadius || 0;
  const customBorderWidth = frame.style?.borderWidth || 0;
  const customBorderColor = frame.style?.borderColor || '#000000';

  // Determine the actual CSS border
  const border = customBorderWidth > 0 
    ? `${customBorderWidth}px solid ${customBorderColor}`
    : (!imageFile ? '1px dashed rgba(150,150,150,0.35)' : 'none');

  // Use a box-shadow for the selection/crop state so it doesn't mess up the custom borders
  const boxShadow = isCropping
    ? '0 0 0 3px #f59e0b'
    : isSelected
    ? '0 0 0 3px #c8a96e'
    : 'none';

  return (
    <div
      style={{
        position: 'absolute',
        left: px, top: py, width: pw, height: ph,
        border, // Applies our custom border
        borderRadius: `${customBorderRadius}px`, // Applies our custom rounded corners
        boxShadow, // Applies our selection glow
        overflow: 'hidden', // This is the magic that forces the image to respect the rounded corners!
        cursor: isCropping ? 'grab' : imageFile ? 'pointer' : 'default',
        boxSizing: 'border-box',
        userSelect: 'none',
        background: pageBg ?? '#ffffff',
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={() => { if (imageFile && !isCropping) setShowRemoveBtn(true); }}
      onMouseLeave={() => setShowRemoveBtn(false)}
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
    >
      {/* ── Image rendered with manually computed position ── */}
      {imgUrl && imgNatW > 0 && (
        <img
          src={imgUrl}
          alt=""
          draggable={false}
          style={{
            position: 'absolute',
            left: imgLeft,
            top:  imgTop,
            width:  displayW,
            height: displayH,
            maxWidth: 'none',  
            maxHeight: 'none', 
            pointerEvents: 'none',
            display: 'block',
          }}
        />
      )}

      {/* ── Empty frame placeholder ── */}
      {!imageFile && (
        <div style={{
          width: '100%', height: '100%',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 4,
          color: 'rgba(150,130,90,0.45)',
          fontSize: Math.min(pw, ph) * 0.12,
          fontFamily: 'var(--font-mono)',
        }}>
          <span>+</span>
          <span style={{ fontSize: Math.min(pw, ph) * 0.06 }}>drop image</span>
        </div>
      )}

      {/* ── Remove button — shown on hover when image is placed ── */}
      {showRemoveBtn && imageFile && !isCropping && (
        <button
          onClick={handleRemove}
          title="Remove image from frame"
          style={{
            position: 'absolute',
            top: 6, right: 6,
            width: 24, height: 24,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.75)',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '50%',
            color: '#fff',
            fontSize: 13,
            cursor: 'pointer',
            zIndex: 20,
            lineHeight: 1,
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = '#c0392b';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,0,0,0.75)';
          }}
        >
          ✕
        </button>
      )}

      {/* ── Adjust mode toolbar ── */}
      {isCropping && (
        <div
          style={{
            position: 'absolute', bottom: 6, left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(0,0,0,0.85)', borderRadius: 4,
            padding: '5px 12px', zIndex: 20, whiteSpace: 'nowrap',
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span style={{ color: '#aaa', fontSize: 10, fontFamily: 'var(--font-mono)' }}>
            drag to pan
          </span>
          <span style={{ color: '#444' }}>|</span>
          <span style={{ color: '#aaa', fontSize: 10, fontFamily: 'var(--font-mono)' }}>
            zoom
          </span>
          <input
            type="range" min={1} max={4} step={0.05}
            value={crop.scale}
            style={{ width: 80, accentColor: '#c8a96e' }}
            onChange={(e) => {
              const newScale = parseFloat(e.target.value);
              const newDisplayW = baseW * newScale;
              const newDisplayH = baseH * newScale;
              const newMaxTx = (newDisplayW - pw) / 2;
              const newMaxTy = (newDisplayH - ph) / 2;
              updateCrop(frame.id, {
                scale: newScale,
                translateX: Math.max(-newMaxTx, Math.min(newMaxTx, crop.translateX)),
                translateY: Math.max(-newMaxTy, Math.min(newMaxTy, crop.translateY)),
              });
            }}
          />
          <span style={{ color: '#aaa', fontSize: 10, fontFamily: 'var(--font-mono)', minWidth: 28 }}>
            {Math.round(crop.scale * 100)}%
          </span>
          <button
            style={{
              background: 'transparent',
              border: '1px solid #555',
              color: '#ccc', fontSize: 10,
              padding: '2px 8px', cursor: 'pointer',
              borderRadius: 2, fontFamily: 'var(--font-mono)',
            }}
            onClick={(e) => { e.stopPropagation(); exitCrop(); }}
          >
            Done
          </button>
        </div>
      )}

      {/* ── Selection hint ── */}
      {isSelected && !isCropping && imageFile && !showRemoveBtn && (
        <div style={{
          position: 'absolute', top: 4, right: 4,
          background: 'rgba(0,0,0,0.6)', color: '#c8a96e',
          fontSize: 9, padding: '2px 5px', borderRadius: 2,
          fontFamily: 'var(--font-mono)', pointerEvents: 'none',
        }}>
          dbl-click to adjust
        </div>
      )}
    </div>
  );
}