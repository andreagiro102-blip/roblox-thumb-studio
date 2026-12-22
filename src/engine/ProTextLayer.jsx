import React, { useEffect, useRef, useState } from 'react';
import { bleedCssStyle, getCanvasBleed, NO_BLEED } from '../../shared/layerBleed.js';
import { renderProTextToCanvas } from './ProTextEngine.js';

export function ProTextLayer({ layer, isEditingText, onCommitText }) {
  const canvasRef = useRef(null);
  const [bleed, setBleed] = useState(NO_BLEED);
  const fontFamily = `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;

  useEffect(() => {
    if (isEditingText) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const paint = () => {
      if (cancelled) return;
      renderProTextToCanvas(canvas, layer);
      const next = getCanvasBleed(canvas);
      setBleed((prev) => (['left', 'top', 'right', 'bottom'].every((k) => prev[k] === next[k]) ? prev : next));
    };

    paint();
    // Re-paint cleanly once Google Fonts finish loading so exported/preview text is always crisp
    if (document.fonts?.ready) {
      document.fonts.ready.then(paint).catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [
    isEditingText,
    layer.width,
    layer.height,
    layer.text,
    layer.fontFamily,
    layer.fontSize,
    layer.fontWeight,
    layer.letterSpacing,
    layer.lineHeight,
    layer.align,
    layer.uppercase,
    layer.fillStart,
    layer.fillMid,
    layer.fillEnd,
    layer.fillPattern,
    layer.accentColor,
    layer.strokeColor,
    layer.strokeWidth,
    layer.outerStrokeWidth,
    layer.outerStrokeColor,
    layer.extrudeDepth,
    layer.extrudeColor,
    layer.extrudeAngle,
    layer.skewX,
    layer.warpType,
    layer.warpAmount,
    layer.glossy,
    layer.innerBevel,
    layer.sparkles,
    layer.glowColor,
    layer.glowBlur,
  ]);

  if (isEditingText) {
    return (
      <textarea
        autoFocus
        defaultValue={layer.text || ''}
        onBlur={(e) => onCommitText?.(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onCommitText?.(e.currentTarget.value);
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onCommitText?.(e.currentTarget.value);
          }
        }}
        style={{
          width: '100%',
          height: '100%',
          background: 'rgba(6,8,16,0.72)',
          border: '4px solid #2563eb',
          borderRadius: 12,
          color: '#ffffff',
          outline: 'none',
          resize: 'none',
          padding: 12,
          fontFamily,
          fontSize: `${Math.max(24, (layer.fontSize || 150) * 0.65)}px`,
          fontWeight: layer.fontWeight || 900,
          textAlign: layer.align || 'left',
          textTransform: layer.uppercase ? 'uppercase' : 'none',
        }}
      />
    );
  }

  const perspectiveStyle = layer.perspectiveTilt
    ? `perspective(900px) rotateY(${layer.perspectiveTilt}deg)`
    : undefined;

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas="text"
      style={{
        ...bleedCssStyle(bleed, Math.max(64, Math.round(layer.width || 900)), Math.max(48, Math.round(layer.height || 260))),
        display: 'block',
        pointerEvents: 'none',
        transform: perspectiveStyle,
      }}
    />
  );
}
