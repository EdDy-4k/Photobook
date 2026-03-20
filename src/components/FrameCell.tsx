import { useRef, useState, useEffect } from 'react';
import type { Frame, CropState } from '../types';
import { useBookStore } from '../store/bookStore';
import { useMediaStore } from '../store/mediaStore';

interface Props {
  frame: Frame;
  canvasW: number;
  canvasH: number;
  imageFile?: File;
  cropState?: CropState;
  isSelected: boolean;
  isCropping: boolean;
}

export function FrameCell({ frame, canvasW, canvasH, imageFile, cropState, isSelected, isCropping }: Props) {
  const { selectFrame, enterCrop, exitCrop, updateCrop, assignImage } = useBookStore();
  const { items } = useMediaStore();
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; tx: number; ty: number } | null>(null);

  const px = frame.x * canvasW;
  const py = frame.y * canvasH;
  const pw = frame.width * canvasW;
  const ph = frame.height * canvasH;

  const crop: CropState = cropState ?? { translateX: 0, translateY: 0, scale: 1 };

  // Revoke old URL when file changes
  useEffect(() => {
    if (!imageFile) { setImgUrl(null); return; }
    const url = URL.createObjectURL(imageFile);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (!isCropping) selectFrame(frame.id);
  }

  function handleDoubleClick(e: React.MouseEvent) {
    e.stopPropagation();
    if (imageFile) enterCrop(frame.id);
  }

  // Drag pan in crop mode
  function handleMouseDown(e: React.MouseEvent) {
    if (!isCropping) return;
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, tx: crop.translateX, ty: crop.translateY };
  }

  useEffect(() => {
    if (!isCropping) return;
    function onMove(e: MouseEvent) {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      updateCrop(frame.id, {
        ...crop,
        translateX: dragRef.current.tx + dx,
        translateY: dragRef.current.ty + dy,
      });
    }
    function onUp() { dragRef.current = null; }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [isCropping, crop, frame.id, updateCrop]);

  // Drop handler: accept fileName from MediaLibrary drag
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const fileName = e.dataTransfer.getData('text/plain');
    if (fileName) assignImage(frame.id, fileName);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }

  const border = isCropping
    ? '2px solid #f59e0b'
    : isSelected
    ? '2px solid #c8a96e'
    : '1px dashed rgba(150,150,150,0.4)';

  return (
    <div
      style={{
        position: 'absolute',
        left: px,
        top: py,
        width: pw,
        height: ph,
        border,
        overflow: 'hidden',
        cursor: isCropping ? 'grab' : imageFile ? 'pointer' : 'default',
        boxSizing: 'border-box',
        userSelect: 'none',
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {/* Image */}
      {imgUrl && (
        <img
          src={imgUrl}
          alt=""
          draggable={false}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${crop.translateX}px, ${crop.translateY}px) scale(${crop.scale})`,
            transformOrigin: 'center center',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Empty frame placeholder */}
      {!imageFile && (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(200,169,110,0.04)',
            color: 'rgba(150,130,90,0.5)',
            fontSize: Math.min(pw, ph) * 0.12,
            fontFamily: 'var(--font-mono)',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span>+</span>
          <span style={{ fontSize: Math.min(pw, ph) * 0.06 }}>drop image</span>
        </div>
      )}

      {/* Crop controls */}
      {isCropping && (
        <div
          style={{
            position: 'absolute',
            bottom: 6,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(0,0,0,0.75)',
            borderRadius: 4,
            padding: '4px 10px',
            zIndex: 20,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span style={{ color: '#aaa', fontSize: 10, fontFamily: 'var(--font-mono)' }}>zoom</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={crop.scale}
            style={{ width: 80 }}
            onChange={(e) =>
              updateCrop(frame.id, { ...crop, scale: parseFloat(e.target.value) })
            }
          />
          <button
            style={{
              background: 'transparent',
              border: '1px solid #555',
              color: '#ccc',
              fontSize: 10,
              padding: '2px 6px',
              cursor: 'pointer',
              borderRadius: 2,
              fontFamily: 'var(--font-mono)',
            }}
            onClick={(e) => { e.stopPropagation(); exitCrop(); }}
          >
            Done
          </button>
        </div>
      )}

      {/* Selected indicator */}
      {isSelected && !isCropping && imageFile && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            background: 'rgba(0,0,0,0.6)',
            color: '#c8a96e',
            fontSize: 9,
            padding: '2px 5px',
            borderRadius: 2,
            fontFamily: 'var(--font-mono)',
            pointerEvents: 'none',
          }}
        >
          dbl-click to crop
        </div>
      )}
    </div>
  );
}
