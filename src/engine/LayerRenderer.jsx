import React, { useMemo } from 'react';
import { ThreeSceneLayer } from './ThreeSceneLayer';
import { VfxLayer } from './VfxLayer';
import { resolveApiUrl } from '../services/bridgeApi';

function buildExtrusionTextShadow(depth, color, glowColor, glowBlur) {
  const parts = [];
  const d = Math.max(0, Math.min(28, Math.round(depth || 0)));
  for (let i = 1; i <= d; i++) {
    parts.push(`${Math.round(i * 0.25)}px ${i}px 0 ${color || '#070912'}`);
  }
  parts.push(`0 ${d + 14}px 28px rgba(0, 0, 0, 0.72)`);
  if (glowColor && glowBlur > 0) {
    parts.push(`0 0 ${glowBlur}px ${glowColor}`);
  }
  return parts.join(', ');
}

export function LayerRenderer({ layer, bridgeUrl, isEditingText, onCommitText }) {
  const resolvedImageSrc = useMemo(() => {
    if (layer.type !== 'image') return '';
    if (layer.src) return layer.src;
    if (layer.robloxUser) {
      return resolveApiUrl(
        bridgeUrl,
        `/api/roblox/avatar?user=${encodeURIComponent(layer.robloxUser)}&type=${encodeURIComponent(
          layer.robloxType || 'full'
        )}&size=720`
      );
    }
    return '';
  }, [layer.type, layer.src, layer.robloxUser, layer.robloxType, bridgeUrl]);

  if (layer.type === 'three3d') {
    return <ThreeSceneLayer layer={layer} />;
  }

  if (layer.type === 'vfx') {
    return <VfxLayer layer={layer} />;
  }

  if (layer.type === 'image') {
    const filters = [];
    if (layer.brightness !== undefined && layer.brightness !== 1)
      filters.push(`brightness(${layer.brightness})`);
    if (layer.contrast !== undefined && layer.contrast !== 1)
      filters.push(`contrast(${layer.contrast})`);
    if (layer.saturate !== undefined && layer.saturate !== 1)
      filters.push(`saturate(${layer.saturate})`);
    if (layer.rimLightColor && layer.rimLightSize > 0) {
      filters.push(`drop-shadow(0 0 ${layer.rimLightSize}px ${layer.rimLightColor})`);
    }
    if (layer.strokeWidth > 0 && layer.strokeColor) {
      const s = layer.strokeWidth;
      const c = layer.strokeColor;
      filters.push(
        `drop-shadow(${s}px 0 0 ${c}) drop-shadow(-${s}px 0 0 ${c}) drop-shadow(0 ${s}px 0 ${c}) drop-shadow(0 -${s}px 0 ${c})`
      );
    }
    if (layer.shadow?.enabled) {
      filters.push(
        `drop-shadow(${layer.shadow.offsetX || 0}px ${layer.shadow.offsetY || 16}px ${
          layer.shadow.blur || 28
        }px ${layer.shadow.color || 'rgba(0,0,0,0.75)'})`
      );
    }

    if (!resolvedImageSrc) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            border: '3px dashed rgba(255,255,255,0.28)',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.6)',
            fontFamily: 'Inter, sans-serif',
            fontSize: 28,
            fontWeight: 600,
            background: 'rgba(15,23,42,0.45)',
          }}
        >
          Drop PNG or Set Roblox User
        </div>
      );
    }

    return (
      <img
        src={resolvedImageSrc}
        alt={layer.name}
        crossOrigin="anonymous"
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: layer.objectFit || 'contain',
          display: 'block',
          transform: layer.flipX ? 'scaleX(-1)' : undefined,
          filter: filters.length ? filters.join(' ') : undefined,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    );
  }

  if (layer.type === 'text') {
    const content = layer.uppercase ? (layer.text || '').toUpperCase() : layer.text || '';
    const fontFamily = `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;
    const baseTypo = {
      fontFamily,
      fontSize: `${layer.fontSize || 160}px`,
      fontWeight: layer.fontWeight || 900,
      letterSpacing: `${layer.letterSpacing ?? 2}px`,
      lineHeight: layer.lineHeight ?? 0.92,
      textAlign: layer.align || 'left',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent:
        layer.align === 'center'
          ? 'center'
          : layer.align === 'right'
          ? 'flex-end'
          : 'flex-start',
      transform: layer.skewX ? `skewX(${layer.skewX}deg)` : undefined,
    };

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
            background: 'rgba(0,0,0,0.55)',
            border: '4px solid #2563eb',
            borderRadius: 12,
            color: '#ffffff',
            outline: 'none',
            resize: 'none',
            padding: 12,
            fontFamily,
            fontSize: `${Math.max(24, (layer.fontSize || 160) * 0.72)}px`,
            fontWeight: layer.fontWeight || 900,
            textAlign: layer.align || 'left',
            textTransform: layer.uppercase ? 'uppercase' : 'none',
          }}
        />
      );
    }

    const extrusionShadow = buildExtrusionTextShadow(
      layer.extrudeDepth ?? 14,
      layer.extrudeColor || '#070912',
      layer.glowColor,
      layer.glowBlur
    );

    const gradientFill = `linear-gradient(180deg, ${layer.fillStart || '#fff8c5'} 0%, ${
      layer.fillMid || '#ffcb2b'
    } 48%, ${layer.fillEnd || '#ff6b00'} 100%)`;

    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}>
        {/* Back 3D Extrusion + Outer Stroke Layer */}
        <div
          aria-hidden="true"
          style={{
            ...baseTypo,
            position: 'absolute',
            inset: 0,
            color: layer.strokeColor || '#070912',
            WebkitTextStroke: `${layer.strokeWidth ?? 20}px ${layer.strokeColor || '#070912'}`,
            paintOrder: 'stroke fill',
            textShadow: extrusionShadow,
          }}
        >
          <span>{content}</span>
        </div>

        {/* Front Gradient Fill Layer */}
        <div
          style={{
            ...baseTypo,
            position: 'relative',
            background: gradientFill,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 2px 0 rgba(255,255,255,0.22))',
          }}
        >
          <span>{content}</span>
        </div>
      </div>
    );
  }

  if (layer.type === 'badge') {
    const isSlanted = layer.badgeStyle === 'slanted';
    const isRibbon = layer.badgeStyle === 'ribbon';
    const borderW = layer.borderWidth ?? 6;
    const shadowStr = layer.shadow?.enabled
      ? `0 ${layer.shadow.offsetY || 10}px ${layer.shadow.blur || 22}px ${
          layer.shadow.color || 'rgba(0,0,0,0.65)'
        }, 0 ${borderW + 3}px 0 ${layer.borderColor || '#070912'}`
      : `0 ${borderW + 2}px 0 ${layer.borderColor || '#070912'}`;

    if (isEditingText) {
      return (
        <input
          autoFocus
          defaultValue={layer.text || ''}
          onBlur={(e) => onCommitText?.(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter' || e.key === 'Escape') {
              onCommitText?.(e.currentTarget.value);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            background: '#111113',
            color: '#fff',
            border: '4px solid #2563eb',
            borderRadius: 12,
            textAlign: 'center',
            fontFamily: `'${layer.fontFamily || 'Lilita One'}', sans-serif`,
            fontSize: `${layer.fontSize || 42}px`,
            fontWeight: 900,
          }}
        />
      );
    }

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 26px',
          background: `linear-gradient(180deg, ${layer.bgStart || '#ff4b5c'} 0%, ${
            layer.bgEnd || '#b91c1c'
          } 100%)`,
          border: `${borderW}px solid ${layer.borderColor || '#070912'}`,
          borderRadius: isRibbon ? 8 : isSlanted ? 16 : 999,
          transform: isSlanted ? 'skewX(-10deg)' : undefined,
          boxShadow: `${shadowStr}, inset 0 6px 0 rgba(255,255,255,0.28)`,
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            fontFamily: `'${layer.fontFamily || 'Lilita One'}', sans-serif`,
            fontSize: `${layer.fontSize || 42}px`,
            fontWeight: 900,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: layer.textColor || '#ffffff',
            textShadow: '0 4px 0 rgba(0,0,0,0.55)',
            whiteSpace: 'nowrap',
            transform: isSlanted ? 'skewX(10deg)' : undefined,
          }}
        >
          {layer.text || 'BADGE'}
        </span>
      </div>
    );
  }

  if (layer.type === 'code') {
    return (
      <div
        style={{ width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'none' }}
        dangerouslySetInnerHTML={{
          __html: `${layer.css ? `<style>${layer.css}</style>` : ''}${layer.html || ''}`,
        }}
      />
    );
  }

  return null;
}
