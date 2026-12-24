import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreePropLayer } from './ThreePropLayer';
import { CharacterRigLayer } from './CharacterRigLayer';
import { CreatureLayer } from './CreatureLayer';
import { WorldLayer } from './WorldLayer';
import { ProTextLayer } from './ProTextLayer';
import { VfxLayer } from './VfxLayer';
import { renderLitSubjectToCanvas } from './ProCutoutEngine';
import { resolveApiUrl } from '../services/bridgeApi';
import { badgeTextPadding, fitLabelFontSize, labelStroke } from './labelFit.js';
import { bleedCssStyle, getCanvasBleed, NO_BLEED } from '../../shared/layerBleed.js';

function renderShapeSvg(layer) {
  const type = layer.shapeType || 'arrow-curve';
  const fill1 = layer.fillColor || '#ef4444';
  const fill2 = layer.fillEnd || '#991b1b';
  const stroke = layer.strokeColor || '#090b14';
  const sw = Math.max(0, Number(layer.strokeWidth ?? 10));
  const gradId = `sg_${layer.id}`;
  const filters = [];
  if (layer.glowColor && layer.glowBlur > 0) {
    filters.push(`drop-shadow(0 0 ${layer.glowBlur}px ${layer.glowColor})`);
  }
  if (layer.shadow?.enabled) {
    filters.push(
      `drop-shadow(${layer.shadow.offsetX || 0}px ${layer.shadow.offsetY || 10}px ${
        layer.shadow.blur || 18
      }px ${layer.shadow.color || 'rgba(0,0,0,0.65)'})`
    );
  }
  const transformFlip = `${layer.flipX ? 'scaleX(-1)' : ''} ${layer.flipY ? 'scaleY(-1)' : ''}`.trim();
  const h = layer.height || 96;
  const w = layer.width || 240;
  const hudFont = (label, ratio, pad, letterSpacing = 0) =>
    fitLabelFontSize(String(label).toUpperCase(), Math.max(10, Math.round(h * ratio)), w - pad, "'Lilita One', Impact, sans-serif", { letterSpacing });
  const hudStroke = `${labelStroke(h * 0.44, 3).toFixed(1)}px`;

  if (type === 'stat-card') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 24,
          background: `linear-gradient(160deg, ${fill1}ee, ${fill2}f4)`,
          border: `${Math.max(3, Math.round(sw * 0.6))}px solid ${stroke}`,
          boxShadow: 'inset 0 4px 0 rgba(255,255,255,0.34), 0 18px 40px rgba(0,0,0,0.62)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 20px',
          fontFamily: "'Lilita One', Impact, sans-serif",
          fontSize: `${hudFont(layer.label || 'SECRET 0.01%', 0.42, Math.min(52, w * 0.16), 0)}px`,
          color: layer.textColor || '#ffffff',
          textShadow: '0 4px 0 rgba(0,0,0,0.65)',
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {layer.label || 'SECRET 0.01%'}
      </div>
    );
  }

  if (type === 'boss-hp-bar' || type === 'level-bar') {
    const bw = Math.max(4, Math.round(sw * 0.65));
    const fillPct = type === 'level-bar' ? '86%' : '78%';
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 999,
          background: '#0a0d16',
          border: `${bw}px solid ${stroke}`,
          padding: 6,
          boxShadow: '0 14px 32px rgba(0,0,0,0.74), inset 0 4px 12px rgba(0,0,0,0.88)',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: fillPct,
            height: '100%',
            borderRadius: 999,
            background: `linear-gradient(180deg, ${fill1} 0%, ${fill2} 100%)`,
            boxShadow: `inset 0 6px 0 rgba(255,255,255,0.36), 0 0 24px ${fill1}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'Lilita One', Impact, sans-serif",
            fontSize: `${hudFont(layer.label || 'BOSS HP · 999M', 0.44, bw * 2 + Math.min(40, w * 0.1), 0.04)}px`,
            letterSpacing: '0.04em',
            color: layer.textColor || '#ffffff',
            WebkitTextStroke: `${hudStroke} #090b14`,
            paintOrder: 'stroke fill',
            textShadow: '0 4px 0 rgba(0,0,0,0.8)',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {layer.label || (type === 'level-bar' ? 'LVL 999 · MAX' : 'BOSS HP · 999M')}
        </div>
      </div>
    );
  }

  if (type === 'rarity-pill' || type === 'tier-badge') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: type === 'tier-badge' ? 16 : 22,
          background: `linear-gradient(135deg, ${fill1} 0%, ${fill2} 100%)`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: `inset 0 6px 0 rgba(255,255,255,0.4), 0 12px 30px rgba(0,0,0,0.68)${
            layer.glowColor && layer.glowBlur > 0 ? `, 0 0 ${layer.glowBlur}px ${layer.glowColor}` : ''
          }`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 22px',
          fontFamily: "'Lilita One', Impact, sans-serif",
          fontSize: `${hudFont(layer.label || 'MYTHIC · 0.001%', 0.46, bw * 2 + Math.min(44, w * 0.12), 0.05)}px`,
          letterSpacing: '0.05em',
          color: layer.textColor || '#ffffff',
          WebkitTextStroke: `${hudStroke} rgba(0,0,0,0.88)`,
          paintOrder: 'stroke fill',
          textShadow: '0 5px 0 rgba(0,0,0,0.65)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        {layer.label || (type === 'tier-badge' ? 'S+ TIER' : 'MYTHIC · 0.001%')}
      </div>
    );
  }

  if (type === 'countdown-timer') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 18,
          background: `linear-gradient(180deg, ${fill1 || '#dc2626'} 0%, ${fill2 || '#7f1d1d'} 100%)`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: `inset 0 5px 0 rgba(255,255,255,0.34), 0 14px 32px rgba(0,0,0,0.72), 0 0 24px ${fill1 || '#ef4444'}66`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: '0 22px',
          fontFamily: "'Bungee', 'Lilita One', Impact, sans-serif",
          fontSize: `${Math.max(20, Math.round(h * 0.44))}px`,
          color: layer.textColor || '#ffffff',
          textShadow: '0 4px 0 rgba(0,0,0,0.75)',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        <span>⏱</span>
        <span>{layer.label || 'LIVE EVENT · 24H'}</span>
      </div>
    );
  }

  if (type === 'vs-badge') {
    const bw = Math.max(5, Math.round(sw * 0.7));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          background: `radial-gradient(circle at 35% 30%, ${fill1 || '#fde047'}, ${fill2 || '#dc2626'})`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: `inset 0 6px 0 rgba(255,255,255,0.45), 0 14px 36px rgba(0,0,0,0.78), 0 0 34px ${fill1 || '#facc15'}88`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: "'Bangers', 'Lilita One', Impact, sans-serif",
          fontSize: `${Math.max(36, Math.round(Math.min(layer.width || 200, h) * 0.56))}px`,
          letterSpacing: '0.06em',
          color: layer.textColor || '#ffffff',
          WebkitTextStroke: '4px #090b14',
          paintOrder: 'stroke fill',
          textShadow: '0 6px 0 #090b14',
          transform: 'skewX(-8deg)',
          pointerEvents: 'none',
        }}
      >
        {layer.label || 'VS'}
      </div>
    );
  }

  if (type === 'robux-tag') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 22,
          background: `linear-gradient(180deg, ${fill1 || '#22c55e'} 0%, ${fill2 || '#15803d'} 100%)`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: 'inset 0 6px 0 rgba(255,255,255,0.36), 0 14px 28px rgba(0,0,0,0.68)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: '0 24px',
          fontFamily: "'Lilita One', Impact, sans-serif",
          fontSize: `${Math.max(22, Math.round(h * 0.46))}px`,
          color: layer.textColor || '#ffffff',
          WebkitTextStroke: '3px #07120a',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 0 rgba(0,0,0,0.6)',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            width: Math.round(h * 0.4),
            height: Math.round(h * 0.4),
            border: '4px solid #ffffff',
            borderRadius: 6,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 3px 0 rgba(0,0,0,0.45)',
          }}
        >
          <span
            style={{
              width: Math.round(h * 0.15),
              height: Math.round(h * 0.15),
              background: '#ffffff',
              borderRadius: 2,
            }}
          />
        </span>
        <span>{layer.label || 'FREE REWARD'}</span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}>
      <svg
        viewBox="0 0 320 220"
        preserveAspectRatio="none"
        style={{
          width: '100%',
          height: '100%',
          overflow: 'visible',
          transform: transformFlip || undefined,
          filter: filters.length ? filters.join(' ') : undefined,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fill1} />
            <stop offset="100%" stopColor={fill2} />
          </linearGradient>
        </defs>

        {type === 'arrow-curve' && (
          <path
            d="M 22 182 Q 95 45 218 72 L 210 26 L 304 94 L 214 166 L 222 118 Q 124 106 58 196 Z"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}

        {type === 'arrow-straight' && (
          <path
            d="M 18 76 L 196 76 L 196 28 L 304 110 L 196 192 L 196 144 L 18 144 Z"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}

        {type === 'starburst' && (
          <polygon
            points="160,8 190,56 248,26 238,82 308,88 260,126 304,174 240,174 236,216 184,186 160,218 136,186 84,216 80,174 16,174 60,126 12,88 82,82 72,26 130,56"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}

        {type === 'vs-divider' && (
          <polygon
            points="188,0 132,102 182,102 126,220 202,116 154,116 218,0"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth={Math.max(4, sw * 0.8)}
            strokeLinejoin="round"
          />
        )}

        {type === 'circle-ring' && (
          <ellipse
            cx="160"
            cy="110"
            rx="132"
            ry="88"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={Math.max(12, sw * 1.8)}
          />
        )}

        {type === 'speech-bubble' && (
          <path
            d="M 44 20 L 276 20 Q 304 20 304 48 L 304 142 Q 304 170 276 170 L 128 170 L 72 208 L 84 170 L 44 170 Q 16 170 16 142 L 16 48 Q 16 20 44 20 Z"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
        )}
      </svg>

      {layer.label && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: "'Lilita One', Impact, sans-serif",
            fontSize: `${Math.max(26, Math.round(Math.min(layer.width || 240, layer.height || 240) * 0.34))}px`,
            fontWeight: 900,
            color: layer.textColor || '#ffffff',
            WebkitTextStroke: `${Math.max(3, Math.round(sw * 0.75))}px ${stroke}`,
            paintOrder: 'stroke fill',
            textShadow: '0 8px 18px rgba(0,0,0,0.75)',
            transform: type === 'vs-divider' ? 'skewX(-8deg)' : undefined,
            letterSpacing: '0.03em',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {layer.label}
        </div>
      )}
    </div>
  );
}

function renderFrameLayer(layer) {
  const ft = layer.frameType || 'side-fade-left';
  const color = layer.color || '#050814';
  const accent = layer.accentColor || '#00d8ff';
  const intensity = Number(layer.intensity ?? 0.72);
  const thick = Number(layer.thickness ?? 14);

  if (ft === 'bottom-fade') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(180deg, transparent 42%, ${color} 100%)`,
          opacity: intensity,
          pointerEvents: 'none',
        }}
      />
    );
  }
  if (ft === 'side-fade-left') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(90deg, ${color} 0%, ${color}bb 32%, transparent 66%)`,
          opacity: intensity,
          pointerEvents: 'none',
        }}
      />
    );
  }
  if (ft === 'side-fade-right') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(270deg, ${color} 0%, ${color}bb 32%, transparent 66%)`,
          opacity: intensity,
          pointerEvents: 'none',
        }}
      />
    );
  }
  if (ft === 'cinema-bars') {
    const barH = Math.max(4, Math.min(20, Math.round(thick * 0.8)));
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${barH}%`, background: color, opacity: intensity }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${barH}%`, background: color, opacity: intensity }} />
      </div>
    );
  }
  if (ft === 'neon-border') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          border: `${thick}px solid ${accent}`,
          boxShadow: `inset 0 0 ${thick * 3}px ${accent}`,
          opacity: intensity,
          pointerEvents: 'none',
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: `radial-gradient(circle at 65% 48%, transparent 22%, ${color} 85%)`,
        opacity: intensity,
        pointerEvents: 'none',
      }}
    />
  );
}

/**
 * Pro Subject Image renderer: loads the image cleanly and paints it via
 * `renderLitSubjectToCanvas` when true directional rim-lighting, smooth sticker outline,
 * or contact shadow is active (instant high-quality visual integration with 3D worlds!).
 */
function LitImageLayer({ layer, resolvedImageSrc }) {
  const canvasRef = useRef(null);
  const [imgState, setImgState] = useState({ status: 'idle', img: null });
  const [bleed, setBleed] = useState(NO_BLEED);

  useEffect(() => {
    if (!resolvedImageSrc) {
      setImgState({ status: 'empty', img: null });
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setImgState({ status: 'loaded', img });
    };
    img.onerror = () => {
      if (!cancelled) setImgState({ status: 'error', img: null });
    };
    img.src = resolvedImageSrc;
    return () => {
      cancelled = true;
    };
  }, [resolvedImageSrc]);

  useEffect(() => {
    if (imgState.status !== 'loaded' || !imgState.img || !canvasRef.current) return;
    renderLitSubjectToCanvas(canvasRef.current, imgState.img, layer);
    const next = getCanvasBleed(canvasRef.current);
    setBleed((prev) => (['left', 'top', 'right', 'bottom'].every((k) => prev[k] === next[k]) ? prev : next));
  }, [
    imgState,
    layer.width,
    layer.height,
    layer.objectFit,
    layer.borderRadius,
    layer.flipX,
    layer.flipY,
    layer.brightness,
    layer.contrast,
    layer.saturate,
    layer.hueRotate,
    layer.rimLightColor,
    layer.rimLightSize,
    layer.rimLightAngle,
    layer.rimLight2Color,
    layer.rimLight2Size,
    layer.strokeWidth,
    layer.strokeColor,
    layer.bottomFade,
    layer.contactShadow,
    layer.shadow?.enabled,
    layer.shadow?.blur,
    layer.shadow?.color,
    layer.shadow?.offsetX,
    layer.shadow?.offsetY,
  ]);

  if (!resolvedImageSrc || imgState.status === 'error') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          border: '3px dashed rgba(255,255,255,0.28)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 18,
          color: 'rgba(255,255,255,0.72)',
          fontFamily: 'Inter, sans-serif',
          fontSize: 22,
          fontWeight: 600,
          background: 'rgba(15,23,42,0.55)',
        }}
      >
        <span>
          {imgState.status === 'error'
            ? `Immagine non disponibile (${layer.robloxUser || layer.robloxGameId || layer.name})`
            : 'Trascina PNG o imposta Avatar Roblox'}
        </span>
        {imgState.status === 'error' && (
          <span style={{ fontSize: 15, opacity: 0.7 }}>
            Verifica Bridge locale o username Roblox
          </span>
        )}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      data-layer-canvas="image"
      style={{
        ...bleedCssStyle(bleed, Math.max(32, Math.round(layer.width || 600)), Math.max(32, Math.round(layer.height || 600))),
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}

export function LayerRenderer({ layer, bridgeUrl, isEditingText, onCommitText }) {
  const resolvedImageSrc = useMemo(() => {
    if (layer.type !== 'image') return '';
    if (layer.src) return layer.src;
    if (layer.robloxAssetId) {
      return resolveApiUrl(
        bridgeUrl,
        `/api/roblox/asset-img/${encodeURIComponent(layer.robloxAssetId)}/420.png`
      );
    }
    if (layer.robloxGameId) {
      return resolveApiUrl(
        bridgeUrl,
        `/api/roblox/game-img/${encodeURIComponent(layer.robloxGameId)}/512.png`
      );
    }
    if (layer.robloxUser) {
      return resolveApiUrl(
        bridgeUrl,
        `/api/roblox/avatar-img/${encodeURIComponent(layer.robloxUser)}/${encodeURIComponent(
          layer.robloxType || 'full'
        )}/720.png`
      );
    }
    return '';
  }, [layer.type, layer.src, layer.robloxUser, layer.robloxType, layer.robloxGameId, layer.robloxAssetId, bridgeUrl]);

  if (layer.type === 'rig3d') {
    return <CharacterRigLayer layer={layer} />;
  }

  if (layer.type === 'creature3d') {
    return <CreatureLayer layer={layer} />;
  }

  if (layer.type === 'world3d') {
    return <WorldLayer layer={layer} />;
  }

  if (layer.type === 'model3d' || layer.type === 'prop3d') {
    return <ThreePropLayer layer={layer} />;
  }

  if (layer.type === 'vfx') {
    return <VfxLayer layer={layer} />;
  }

  if (layer.type === 'shape') {
    return renderShapeSvg(layer);
  }

  if (layer.type === 'frame') {
    return renderFrameLayer(layer);
  }

  if (layer.type === 'image') {
    return <LitImageLayer layer={layer} resolvedImageSrc={resolvedImageSrc} />;
  }

  if (layer.type === 'text') {
    return (
      <ProTextLayer
        layer={layer}
        isEditingText={isEditingText}
        onCommitText={onCommitText}
      />
    );
  }

  if (layer.type === 'badge') {
    const isSlanted = layer.badgeStyle === 'slanted';
    const isRibbon = layer.badgeStyle === 'ribbon';
    const isBurst = layer.badgeStyle === 'burst';
    const borderW = layer.borderWidth ?? 6;
    const shadowStr = layer.shadow?.enabled
      ? `0 ${layer.shadow.offsetY || 10}px ${layer.shadow.blur || 22}px ${
          layer.shadow.color || 'rgba(0,0,0,0.65)'
        }, 0 ${borderW + 3}px 0 ${layer.borderColor || '#070912'}`
      : `0 ${borderW + 2}px 0 ${layer.borderColor || '#070912'}`;

    const badgeH = layer.height || 92;
    const badgeW = layer.width || 440;
    const txt = layer.text || 'BADGE';
    // Smart font auto-fit so badge text NEVER clips vertically or horizontally!
    const maxByH = Math.round((badgeH - borderW * 2 - 14) * 0.62);
    const safeFontSize = fitLabelFontSize(
      txt.toUpperCase(),
      Math.max(8, Math.min(layer.fontSize || 42, maxByH)),
      badgeW - borderW * 2 - badgeTextPadding(layer),
      `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`,
      { letterSpacing: 0.02 }
    );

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
            fontSize: `${safeFontSize}px`,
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
          padding: '0 22px',
          background: `linear-gradient(180deg, ${layer.bgStart || '#ff4b5c'} 0%, ${
            layer.bgEnd || '#b91c1c'
          } 100%)`,
          border: `${borderW}px solid ${layer.borderColor || '#070912'}`,
          borderRadius: isRibbon ? 8 : isSlanted ? 16 : isBurst ? 22 : 999,
          transform: isSlanted ? 'skewX(-10deg)' : isBurst ? 'rotate(-2deg)' : undefined,
          boxShadow: `${shadowStr}, inset 0 6px 0 rgba(255,255,255,0.32)`,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <span
          style={{
            fontFamily: `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`,
            fontSize: `${safeFontSize}px`,
            lineHeight: 1,
            fontWeight: 900,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: layer.textColor || '#ffffff',
            WebkitTextStroke: '2.5px rgba(0,0,0,0.75)',
            paintOrder: 'stroke fill',
            textShadow: '0 4px 0 rgba(0,0,0,0.58)',
            whiteSpace: 'nowrap',
            transform: isSlanted ? 'skewX(10deg)' : undefined,
          }}
        >
          {txt}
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
