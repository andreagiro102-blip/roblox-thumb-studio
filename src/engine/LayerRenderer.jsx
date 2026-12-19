import React, { useEffect, useMemo, useState } from 'react';
import { ThreeSceneLayer } from './ThreeSceneLayer';
import { ThreePropLayer } from './ThreePropLayer';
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

  if (type === 'stat-card') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 24,
          background: `linear-gradient(160deg, ${fill1}dd, ${fill2}ee)`,
          border: `${Math.max(2, Math.round(sw * 0.6))}px solid ${stroke}`,
          boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.28), 0 18px 40px rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 18,
          fontFamily: "'Lilita One', sans-serif",
          fontSize: 48,
          color: layer.textColor || '#ffffff',
          textShadow: '0 4px 0 rgba(0,0,0,0.6)',
          pointerEvents: 'none',
        }}
      >
        {layer.label || 'SECRET 0.01%'}
      </div>
    );
  }

  if (type === 'boss-hp-bar') {
    const bw = Math.max(4, Math.round(sw * 0.65));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 999,
          background: '#0d0f18',
          border: `${bw}px solid ${stroke}`,
          padding: 6,
          boxShadow: '0 14px 32px rgba(0,0,0,0.72), inset 0 4px 10px rgba(0,0,0,0.85)',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: '78%',
            height: '100%',
            borderRadius: 999,
            background: `linear-gradient(180deg, ${fill1} 0%, ${fill2} 100%)`,
            boxShadow: `inset 0 6px 0 rgba(255,255,255,0.3), 0 0 24px ${fill1}`,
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
            fontSize: `${Math.max(22, Math.round((layer.height || 90) * 0.44))}px`,
            letterSpacing: '0.04em',
            color: layer.textColor || '#ffffff',
            WebkitTextStroke: '4px #090b14',
            paintOrder: 'stroke fill',
            textShadow: '0 4px 0 rgba(0,0,0,0.75)',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {layer.label || 'BOSS HP · 999M'}
        </div>
      </div>
    );
  }

  if (type === 'rarity-pill') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 20,
          background: `linear-gradient(135deg, ${fill1} 0%, ${fill2} 100%)`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: `inset 0 6px 0 rgba(255,255,255,0.36), 0 12px 30px rgba(0,0,0,0.65)${
            layer.glowColor && layer.glowBlur > 0 ? `, 0 0 ${layer.glowBlur}px ${layer.glowColor}` : ''
          }`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 22px',
          fontFamily: "'Lilita One', Impact, sans-serif",
          fontSize: `${Math.max(24, Math.round((layer.height || 100) * 0.46))}px`,
          letterSpacing: '0.05em',
          color: layer.textColor || '#ffffff',
          WebkitTextStroke: '4px rgba(0,0,0,0.85)',
          paintOrder: 'stroke fill',
          textShadow: '0 5px 0 rgba(0,0,0,0.65)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        {layer.label || 'MYTHIC · 0.001%'}
      </div>
    );
  }

  if (type === 'robux-tag') {
    const bw = Math.max(4, Math.round(sw * 0.6));
    const h = layer.height || 96;
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 22,
          background: `linear-gradient(180deg, ${fill1 || '#22c55e'} 0%, ${fill2 || '#15803d'} 100%)`,
          border: `${bw}px solid ${stroke}`,
          boxShadow: 'inset 0 6px 0 rgba(255,255,255,0.34), 0 14px 28px rgba(0,0,0,0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: '0 24px',
          fontFamily: "'Lilita One', Impact, sans-serif",
          fontSize: `${Math.max(24, Math.round(h * 0.48))}px`,
          color: layer.textColor || '#ffffff',
          WebkitTextStroke: '4px #07120a',
          paintOrder: 'stroke fill',
          textShadow: '0 4px 0 rgba(0,0,0,0.6)',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            width: Math.round(h * 0.42),
            height: Math.round(h * 0.42),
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
              width: Math.round(h * 0.16),
              height: Math.round(h * 0.16),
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
            fontSize: `${Math.max(28, Math.round(Math.min(layer.width || 240, layer.height || 240) * 0.36))}px`,
            fontWeight: 900,
            color: layer.textColor || '#ffffff',
            WebkitTextStroke: `${Math.max(4, Math.round(sw * 0.9))}px ${stroke}`,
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
          background: `linear-gradient(90deg, ${color} 0%, ${color}bb 34%, transparent 68%)`,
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
  // spotlight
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

export function LayerRenderer({ layer, bridgeUrl, isEditingText, onCommitText }) {
  const [imgError, setImgError] = useState(false);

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

  useEffect(() => {
    setImgError(false);
  }, [resolvedImageSrc]);

  if (layer.type === 'three3d') {
    return <ThreeSceneLayer layer={layer} />;
  }

  if (layer.type === 'prop3d') {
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
    const filters = [];
    if (layer.brightness !== undefined && layer.brightness !== 1)
      filters.push(`brightness(${layer.brightness})`);
    if (layer.contrast !== undefined && layer.contrast !== 1)
      filters.push(`contrast(${layer.contrast})`);
    if (layer.saturate !== undefined && layer.saturate !== 1)
      filters.push(`saturate(${layer.saturate})`);
    if (layer.hueRotate && Number(layer.hueRotate) !== 0)
      filters.push(`hue-rotate(${layer.hueRotate}deg)`);
    if (layer.rimLightColor && layer.rimLightSize > 0) {
      filters.push(`drop-shadow(-6px 0 ${layer.rimLightSize}px ${layer.rimLightColor})`);
    }
    if (layer.rimLight2Color && layer.rimLight2Size > 0) {
      filters.push(`drop-shadow(8px -4px ${layer.rimLight2Size}px ${layer.rimLight2Color})`);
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

    if (!resolvedImageSrc || imgError) {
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
            fontSize: 24,
            fontWeight: 600,
            background: 'rgba(15,23,42,0.55)',
          }}
        >
          <span>{imgError ? `Immagine non disponibile (${layer.robloxUser || layer.robloxGameId || layer.name})` : 'Trascina PNG o imposta Avatar Roblox'}</span>
          {imgError && (
            <span style={{ fontSize: 16, opacity: 0.7 }}>
              Verifica Bridge locale o username Roblox
            </span>
          )}
        </div>
      );
    }

    const transformParts = [];
    if (layer.flipX) transformParts.push('scaleX(-1)');
    if (layer.flipY) transformParts.push('scaleY(-1)');

    const bottomFade = Math.max(0, Math.min(0.6, Number(layer.bottomFade || 0)));
    const fadeMask =
      bottomFade > 0.01
        ? `linear-gradient(180deg, #000 0%, #000 ${Math.round((1 - bottomFade) * 100)}%, transparent 100%)`
        : undefined;

    return (
      <img
        src={resolvedImageSrc}
        alt={layer.name}
        crossOrigin="anonymous"
        draggable={false}
        onError={() => setImgError(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: layer.objectFit || 'contain',
          borderRadius: layer.borderRadius ? `${layer.borderRadius}px` : undefined,
          display: 'block',
          transform: transformParts.length ? transformParts.join(' ') : undefined,
          filter: filters.length ? filters.join(' ') : undefined,
          WebkitMaskImage: fadeMask,
          maskImage: fadeMask,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />
    );
  }

  if (layer.type === 'text') {
    const content = layer.uppercase ? (layer.text || '').toUpperCase() : layer.text || '';
    const fontFamily = `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;
    const typoTransforms = [];
    if (layer.perspectiveTilt) typoTransforms.push(`perspective(900px) rotateY(${layer.perspectiveTilt}deg)`);
    if (layer.skewX) typoTransforms.push(`skewX(${layer.skewX}deg)`);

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
      transform: typoTransforms.length ? typoTransforms.join(' ') : undefined,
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

    const outerW = Math.max(0, Number(layer.outerStrokeWidth || 0));

    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}>
        {outerW > 0 && (
          <div
            aria-hidden="true"
            style={{
              ...baseTypo,
              position: 'absolute',
              inset: 0,
              color: layer.outerStrokeColor || '#ffffff',
              WebkitTextStroke: `${(layer.strokeWidth ?? 20) + outerW * 2}px ${
                layer.outerStrokeColor || '#ffffff'
              }`,
              paintOrder: 'stroke fill',
            }}
          >
            <span>{content}</span>
          </div>
        )}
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

        <div
          style={{
            ...baseTypo,
            position: 'relative',
            background: gradientFill,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 2px 0 rgba(255,255,255,0.28))',
          }}
        >
          <span>{content}</span>
        </div>

        {layer.glossy && (
          <div
            aria-hidden="true"
            style={{
              ...baseTypo,
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.18) 38%, rgba(255,255,255,0) 44%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              pointerEvents: 'none',
            }}
          >
            <span>{content}</span>
          </div>
        )}
      </div>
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
          borderRadius: isRibbon ? 8 : isSlanted ? 16 : isBurst ? 22 : 999,
          transform: isSlanted ? 'skewX(-10deg)' : isBurst ? 'rotate(-2deg)' : undefined,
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
