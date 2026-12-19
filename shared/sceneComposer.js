/**
 * BloxThumb Studio — Declarative Layout Composer & Semantic Slot Engine
 *
 * Allows AI agents (and quick-compose UI) to generate mathematically balanced,
 * safe-zone-compliant, front-page Roblox thumbnails in a single structured call
 * without manually guessing raw pixel coordinates.
 */

import {
  COLOR_GRADE_PRESETS,
  PRESETS,
  TEXT_STYLE_PRESETS,
  createDefaultLayer,
  normalizeScene,
} from './sceneCore.js';

export const WORLD_DEFAULT_PALETTES = {
  'cyber-arena': {
    accent: '#00d8ff',
    secondary: '#ff2a85',
    sky: '#0c1535',
    textStyle: 'cyber-ice',
    vfx: ['speedlines', 'embers'],
    grade: 'vibrant-roblox',
  },
  'floating-island': {
    accent: '#38bdf8',
    secondary: '#facc15',
    sky: '#2563eb',
    textStyle: 'gold-mythic',
    vfx: ['sunburst', 'bokeh'],
    grade: 'vibrant-roblox',
  },
  'volcano-boss': {
    accent: '#ff5500',
    secondary: '#facc15',
    sky: '#2a0804',
    textStyle: 'lava-boss',
    vfx: ['embers', 'vignette'],
    grade: 'anime-pop',
  },
  'neon-obby': {
    accent: '#22d3ee',
    secondary: '#f472b6',
    sky: '#1e1b4b',
    textStyle: 'gold-mythic',
    vfx: ['sunburst', 'confetti'],
    grade: 'vibrant-roblox',
  },
  'treasure-vault': {
    accent: '#fbbf24',
    secondary: '#22c55e',
    sky: '#1c1406',
    textStyle: 'emerald-cash',
    vfx: ['sunburst', 'bokeh'],
    grade: 'golden-hour',
  },
  'haunted-mansion': {
    accent: '#ef4444',
    secondary: '#a855f7',
    sky: '#090612',
    textStyle: 'horror-blood',
    vfx: ['snow-mist', 'vignette'],
    grade: 'horror-cold',
  },
  'space-station': {
    accent: '#38bdf8',
    secondary: '#c084fc',
    sky: '#050818',
    textStyle: 'cyber-ice',
    vfx: ['lens-flare', 'bokeh'],
    grade: 'cinematic-teal',
  },
  'anime-dojo': {
    accent: '#e879f9',
    secondary: '#facc15',
    sky: '#160c2e',
    textStyle: 'royal-anime',
    vfx: ['anime-impact', 'embers'],
    grade: 'anime-pop',
  },
  'city-heist': {
    accent: '#00f5d4',
    secondary: '#f43f5e',
    sky: '#0b1126',
    textStyle: 'cyber-ice',
    vfx: ['lens-flare', 'embers'],
    grade: 'cinematic-teal',
  },
  'tropical-beach': {
    accent: '#06b6d4',
    secondary: '#fb923c',
    sky: '#0284c7',
    textStyle: 'gold-mythic',
    vfx: ['sunburst', 'bokeh'],
    grade: 'golden-hour',
  },
  'ice-fortress': {
    accent: '#67e8f9',
    secondary: '#818cf8',
    sky: '#0a1930',
    textStyle: 'cyber-ice',
    vfx: ['snow-mist', 'lens-flare'],
    grade: 'cinematic-teal',
  },
  'stadium-arena': {
    accent: '#22c55e',
    secondary: '#38bdf8',
    sky: '#071526',
    textStyle: 'emerald-cash',
    vfx: ['lens-flare', 'speedlines'],
    grade: 'vibrant-roblox',
  },
};

/**
 * Resolves a semantic slot name to exact pixel bounds { x, y, width, height, align }
 * for any canvas resolution (1920x1080, 512x512, 1280x720, 1080x1920, custom).
 */
export function resolveSlotBox(slot, width = 1920, height = 1080) {
  const W = Number(width) || 1920;
  const H = Number(height) || 1080;
  const isSquare = Math.abs(W / H - 1) < 0.2;
  const isVertical = H > W * 1.15;

  const map = {
    'full-bleed': { x: 0, y: 0, width: W, height: H },
    'title-left': isVertical
      ? { x: Math.round(W * 0.06), y: Math.round(H * 0.14), width: Math.round(W * 0.88), height: Math.round(H * 0.18), align: 'center' }
      : { x: Math.round(W * 0.045), y: Math.round(H * 0.24), width: Math.round(W * 0.48), height: Math.round(H * 0.34), align: 'left' },
    'subtitle-left': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.32), width: Math.round(W * 0.84), height: Math.round(H * 0.12), align: 'center' }
      : { x: Math.round(W * 0.045), y: Math.round(H * 0.56), width: Math.round(W * 0.46), height: Math.round(H * 0.2), align: 'left' },
    'title-right': isVertical
      ? { x: Math.round(W * 0.06), y: Math.round(H * 0.14), width: Math.round(W * 0.88), height: Math.round(H * 0.18), align: 'center' }
      : { x: Math.round(W * 0.48), y: Math.round(H * 0.24), width: Math.round(W * 0.47), height: Math.round(H * 0.34), align: 'right' },
    'subtitle-right': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.32), width: Math.round(W * 0.84), height: Math.round(H * 0.12), align: 'center' }
      : { x: Math.round(W * 0.49), y: Math.round(H * 0.56), width: Math.round(W * 0.46), height: Math.round(H * 0.2), align: 'right' },
    'title-top': {
      x: Math.round(W * 0.08),
      y: Math.round(H * (isVertical ? 0.12 : 0.07)),
      width: Math.round(W * 0.84),
      height: Math.round(H * (isVertical ? 0.18 : 0.25)),
      align: 'center',
    },
    'title-bottom': {
      x: Math.round(W * 0.06),
      y: Math.round(H * (isSquare ? 0.64 : 0.62)),
      width: Math.round(W * 0.88),
      height: Math.round(H * (isSquare ? 0.26 : 0.22)),
      align: 'center',
    },
    'title-center': {
      x: Math.round(W * 0.1),
      y: Math.round(H * 0.34),
      width: Math.round(W * 0.8),
      height: Math.round(H * 0.3),
      align: 'center',
    },
    'hero-right': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.44), width: Math.round(W * 0.84), height: Math.round(H * 0.52) }
      : isSquare
      ? { x: Math.round(W * 0.14), y: Math.round(H * 0.12), width: Math.round(W * 0.72), height: Math.round(H * 0.76) }
      : { x: Math.round(W * 0.53), y: Math.round(H * 0.05), width: Math.round(W * 0.44), height: Math.round(H * 0.92) },
    'hero-left': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.44), width: Math.round(W * 0.84), height: Math.round(H * 0.52) }
      : { x: Math.round(W * 0.03), y: Math.round(H * 0.05), width: Math.round(W * 0.44), height: Math.round(H * 0.92) },
    'hero-center': isSquare
      ? { x: Math.round(W * 0.12), y: Math.round(H * 0.1), width: Math.round(W * 0.76), height: Math.round(H * 0.78) }
      : isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.44), width: Math.round(W * 0.84), height: Math.round(H * 0.52) }
      : { x: Math.round(W * 0.28), y: Math.round(H * 0.14), width: Math.round(W * 0.44), height: Math.round(H * 0.84) },
    'rival-left': {
      x: Math.round(W * 0.02),
      y: Math.round(H * 0.08),
      width: Math.round(W * 0.4),
      height: Math.round(H * 0.88),
    },
    'rival-right': {
      x: Math.round(W * 0.58),
      y: Math.round(H * 0.08),
      width: Math.round(W * 0.4),
      height: Math.round(H * 0.88),
    },
    'badge-top-left': {
      x: Math.round(W * 0.045),
      y: Math.round(H * 0.07),
      width: Math.round(W * (isSquare ? 0.52 : 0.25)),
      height: Math.round(H * (isSquare ? 0.11 : 0.095)),
    },
    'badge-top-right': {
      x: Math.round(W * (isSquare ? 0.43 : 0.7)),
      y: Math.round(H * 0.07),
      width: Math.round(W * (isSquare ? 0.52 : 0.25)),
      height: Math.round(H * (isSquare ? 0.11 : 0.095)),
    },
    'badge-top-center': {
      x: Math.round(W * (isSquare ? 0.22 : 0.36)),
      y: Math.round(H * 0.055),
      width: Math.round(W * (isSquare ? 0.56 : 0.28)),
      height: Math.round(H * (isSquare ? 0.11 : 0.09)),
    },
    'callout-center': {
      x: Math.round(W * 0.42),
      y: Math.round(H * 0.34),
      width: Math.round(W * 0.16),
      height: Math.round(H * 0.28),
    },
    'callout-arrow': {
      x: Math.round(W * 0.41),
      y: Math.round(H * 0.32),
      width: Math.round(W * 0.16),
      height: Math.round(H * 0.2),
    },
    'prop-left': {
      x: Math.round(W * 0.08),
      y: Math.round(H * 0.36),
      width: Math.round(Math.min(W, H) * 0.48),
      height: Math.round(Math.min(W, H) * 0.48),
    },
    'prop-right': {
      x: Math.round(W * 0.56),
      y: Math.round(H * 0.22),
      width: Math.round(Math.min(W, H) * 0.56),
      height: Math.round(Math.min(W, H) * 0.56),
    },
    'prop-center': {
      x: Math.round(W * 0.34),
      y: Math.round(H * 0.2),
      width: Math.round(Math.min(W, H) * 0.58),
      height: Math.round(Math.min(W, H) * 0.58),
    },
    'prop-corner': {
      x: Math.round(W * 0.44),
      y: Math.round(H * 0.42),
      width: Math.round(Math.min(W, H) * 0.42),
      height: Math.round(Math.min(W, H) * 0.42),
    },
  };

  return map[slot] || null;
}

function pickTextStyle(idOrObj) {
  if (idOrObj && typeof idOrObj === 'object') return idOrObj;
  return TEXT_STYLE_PRESETS.find((t) => t.id === idOrObj) || TEXT_STYLE_PRESETS[0];
}

function pickColorGrade(id) {
  const found = COLOR_GRADE_PRESETS.find((g) => g.id === id);
  if (!found) return { preset: 'vibrant-roblox', contrast: 1.09, saturate: 1.22, brightness: 1.03, warmth: 4, vignette: 0.18 };
  return {
    preset: found.id,
    contrast: found.contrast,
    saturate: found.saturate,
    brightness: found.brightness,
    warmth: found.warmth,
    vignette: found.vignette,
  };
}

function autoFontSize(text, boxW, boxH, baseMax) {
  const lines = String(text || 'TITLE').split(/\r?\n/).filter(Boolean);
  const maxChars = Math.max(4, ...lines.map((l) => l.length));
  const byWidth = (boxW * 0.92) / (maxChars * 0.56);
  const byHeight = (boxH * 0.88) / Math.max(1, lines.length * 0.94);
  return Math.max(36, Math.min(baseMax, Math.round(Math.min(byWidth, byHeight))));
}

/**
 * Composes a complete, high-CTR, safe-zone-compliant Roblox Scene v2 from a high-level spec.
 */
export function composeRobloxScene(spec = {}) {
  const presetObj = spec.format ? PRESETS.find((p) => p.id === spec.format) : null;
  const W = Math.max(256, Math.min(3840, Math.round(Number(spec.width) || presetObj?.width || 1920)));
  const H = Math.max(256, Math.min(3840, Math.round(Number(spec.height) || presetObj?.height || 1080)));
  const scale = Math.min(W / 1920, H / 1080);

  const isSquare = Math.abs(W / H - 1) < 0.2;
  const isVertical = H > W * 1.15;

  let layout = spec.layout;
  if (!layout) {
    layout = isSquare ? 'center-icon' : isVertical ? 'vertical-poster' : 'hero-right';
  }

  const worldId = spec.world === 'none' ? null : spec.world || 'cyber-arena';
  const pal = WORLD_DEFAULT_PALETTES[worldId] || WORLD_DEFAULT_PALETTES['cyber-arena'];
  const accent = spec.accentColor || pal.accent;
  const secondary = spec.secondaryColor || pal.secondary;
  const sky = spec.skyColor || pal.sky;
  const textStyle = pickTextStyle(spec.textStyle || pal.textStyle);
  const colorGrade = pickColorGrade(spec.colorGrade || pal.grade);

  const layers = [];

  // 1. Three.js 3D Studio World (always z:0)
  if (worldId) {
    layers.push(
      createDefaultLayer('three3d', {
        id: 'world-3d',
        name: `3D World (${worldId})`,
        x: 0,
        y: 0,
        width: W,
        height: H,
        locked: true,
        scenePreset: worldId,
        accentColor: accent,
        secondaryColor: secondary,
        skyColor: sky,
        cameraAngle: layout === 'hero-left' ? -0.34 : layout === 'versus-split' ? 0 : 0.34,
        cameraHeight: layout === 'center-icon' ? 3.8 : 4.2,
        cameraDistance: layout === 'center-icon' ? 11.5 : 13.0,
        fov: 46,
        exposure: 1.28,
        seed: Number(spec.seed) || 42,
      })
    );
  }

  // 2. Back glow orb behind focal subject
  const glowPos =
    layout === 'hero-left'
      ? { x: Math.round(-W * 0.04), y: Math.round(-H * 0.06) }
      : layout === 'center-icon' || layout === 'vertical-poster' || layout === 'top-headline'
      ? { x: Math.round(W * 0.14), y: Math.round(H * 0.12) }
      : { x: Math.round(W * 0.46), y: Math.round(-H * 0.06) };

  layers.push(
    createDefaultLayer('vfx', {
      id: 'vfx-rim-orb',
      name: 'Rim Glow Aura',
      x: glowPos.x,
      y: glowPos.y,
      width: Math.round(Math.max(W, H) * 0.62),
      height: Math.round(Math.max(W, H) * 0.62),
      fxType: 'glow-orb',
      color: accent,
      secondaryColor: secondary,
      intensity: 0.72,
      blendMode: 'screen',
      opacity: 0.82,
    })
  );

  // 3. Background atmospheric VFX (first item from vfx array)
  const vfxList = Array.isArray(spec.vfx)
    ? spec.vfx
    : typeof spec.vfx === 'string' && spec.vfx
    ? [spec.vfx]
    : pal.vfx;

  if (vfxList[0]) {
    const isOverscan = vfxList[0] === 'speedlines' || vfxList[0] === 'sunburst';
    const padX = isOverscan ? Math.round(W * 0.14) : 0;
    const padY = isOverscan ? Math.round(H * 0.14) : 0;
    layers.push(
      createDefaultLayer('vfx', {
        id: 'vfx-back',
        name: `VFX (${vfxList[0]})`,
        x: -padX,
        y: -padY,
        width: W + padX * 2,
        height: H + padY * 2,
        fxType: vfxList[0],
        color: accent,
        secondaryColor: secondary,
        intensity: 0.58,
        count: 54,
        seed: (Number(spec.seed) || 42) + 7,
        blendMode: vfxList[0] === 'vignette' || vfxList[0] === 'confetti' ? 'normal' : 'screen',
        opacity: 0.72,
      })
    );
  }

  // 4. Hero / Rival Avatar(s)
  if (layout === 'versus-split') {
    const leftBox = resolveSlotBox('rival-left', W, H);
    const rightBox = resolveSlotBox('rival-right', W, H);
    layers.push(
      createDefaultLayer('image', {
        id: 'avatar-left',
        name: `Avatar (${spec.heroUser || 'TanqR'})`,
        ...leftBox,
        rotation: 2,
        robloxUser: spec.heroUser || 'TanqR',
        robloxType: spec.heroType || 'full',
        rimLightColor: accent,
        rimLightSize: Math.max(12, Math.round(30 * scale)),
        bottomFade: 0.16,
        contrast: 1.14,
        saturate: 1.18,
      }),
      createDefaultLayer('image', {
        id: 'avatar-right',
        name: `Rival (${spec.rivalUser || 'Builderman'})`,
        ...rightBox,
        rotation: -2,
        flipX: true,
        robloxUser: spec.rivalUser || 'Builderman',
        robloxType: spec.heroType || 'full',
        rimLightColor: secondary,
        rimLightSize: Math.max(12, Math.round(30 * scale)),
        bottomFade: 0.16,
        contrast: 1.14,
        saturate: 1.18,
      }),
      createDefaultLayer('shape', {
        id: 'vs-bolt',
        name: 'VS Lightning Split',
        x: Math.round(W * 0.43),
        y: Math.round(H * 0.04),
        width: Math.round(W * 0.14),
        height: Math.round(H * 0.92),
        rotation: 0,
        shapeType: 'vs-divider',
        fillColor: '#fff066',
        fillEnd: '#f97316',
        strokeColor: '#090b14',
        strokeWidth: Math.max(4, Math.round(9 * scale)),
        label: 'VS',
        glowColor: 'rgba(250, 204, 21, 0.7)',
        glowBlur: Math.max(10, Math.round(24 * scale)),
      })
    );
  } else if (spec.heroUser !== null && spec.heroUser !== 'none') {
    const heroSlot =
      layout === 'hero-left'
        ? 'hero-left'
        : layout === 'center-icon' || layout === 'top-headline' || layout === 'vertical-poster'
        ? 'hero-center'
        : 'hero-right';
    const heroBox = resolveSlotBox(heroSlot, W, H);
    layers.push(
      createDefaultLayer('image', {
        id: 'avatar-hero',
        name: `Hero (${spec.heroUser || 'TanqR'})`,
        ...heroBox,
        rotation: layout === 'hero-left' ? 2 : layout === 'hero-right' ? -2 : 0,
        flipX: layout === 'hero-left',
        robloxUser: spec.heroUser || 'TanqR',
        robloxType: spec.heroType || (isSquare ? 'bust' : 'full'),
        rimLightColor: accent,
        rimLightSize: Math.max(12, Math.round(32 * scale)),
        rimLight2Color: secondary,
        rimLight2Size: Math.max(8, Math.round(16 * scale)),
        bottomFade: layout === 'center-icon' ? 0.22 : 0.14,
        contrast: 1.14,
        saturate: 1.2,
      })
    );
  }

  // 4b. Optional 3D PBR Roblox Prop (e.g. pet-dragon, pet-egg, mythic-sword, treasure-chest)
  if (spec.prop3d) {
    const pObj = typeof spec.prop3d === 'string' ? { propType: spec.prop3d } : spec.prop3d;
    const defaultSlot =
      spec.heroUser === null || spec.heroUser === 'none'
        ? layout === 'hero-left'
          ? 'prop-left'
          : layout === 'center-icon'
          ? 'prop-center'
          : 'prop-right'
        : 'prop-corner';
    const pBox = resolveSlotBox(pObj.slot || defaultSlot, W, H);
    layers.push(
      createDefaultLayer('prop3d', {
        id: 'prop-3d-main',
        name: `3D Prop (${pObj.propType || 'pet-dragon'})`,
        ...pBox,
        rotation: pObj.rotation ?? (layout === 'hero-left' ? 6 : -6),
        propType: pObj.propType || 'pet-dragon',
        primaryColor: pObj.primaryColor || accent,
        accentColor: pObj.accentColor || secondary,
        secondaryColor: pObj.secondaryColor || '#ffffff',
        yaw: pObj.yaw ?? (layout === 'hero-left' ? 0.55 : -0.45),
        pitch: pObj.pitch ?? 0.22,
        zoom: pObj.zoom ?? 1.08,
        rimLightColor: accent,
        rimLightSize: Math.max(10, Math.round(24 * scale)),
      })
    );
  }

  // 4c. Optional Official Roblox Catalog / UGC Asset (e.g. Dominus, Valkyrie, Darkheart)
  if (spec.robloxAssetId) {
    const aBox = resolveSlotBox(spec.assetSlot || 'prop-corner', W, H);
    layers.push(
      createDefaultLayer('image', {
        id: 'roblox-asset-main',
        name: `Roblox Item (${spec.robloxAssetId})`,
        ...aBox,
        robloxUser: '',
        robloxGameId: '',
        robloxAssetId: String(spec.robloxAssetId),
        rimLightColor: secondary,
        rimLightSize: Math.max(10, Math.round(22 * scale)),
      })
    );
  }

  // 5. Readability Fade Frame (ALWAYS placed behind text/badges so text pops!)
  const frameType =
    layout === 'hero-right'
      ? 'side-fade-left'
      : layout === 'center-icon' || layout === 'versus-split'
      ? 'bottom-fade'
      : 'spotlight';

  layers.push(
    createDefaultLayer('frame', {
      id: 'frame-readability',
      name: 'Readability Contrast Fade',
      x: 0,
      y: 0,
      width: W,
      height: H,
      frameType,
      color: '#040712',
      accentColor: accent,
      intensity: layout === 'hero-right' ? 0.72 : 0.64,
    })
  );

  // 6. Optional Callout Shape (e.g. clickbait arrow or starburst)
  if (spec.callout) {
    const calloutObj =
      typeof spec.callout === 'string' ? { type: spec.callout } : spec.callout;
    const cBox = resolveSlotBox(
      calloutObj.type?.startsWith('arrow') ? 'callout-arrow' : 'callout-center',
      W,
      H
    );
    layers.push(
      createDefaultLayer('shape', {
        id: 'callout-gfx',
        name: `Callout (${calloutObj.type || 'arrow-curve'})`,
        ...cBox,
        rotation: layout === 'hero-left' ? 12 : -10,
        flipX: layout === 'hero-left',
        shapeType: calloutObj.type || 'arrow-curve',
        fillColor: calloutObj.color || '#ef4444',
        fillEnd: '#991b1b',
        strokeColor: '#090b14',
        strokeWidth: Math.max(5, Math.round(10 * scale)),
        label: calloutObj.label || '',
        glowColor: 'rgba(239, 68, 68, 0.55)',
        glowBlur: Math.max(10, Math.round(20 * scale)),
      })
    );
  }

  // 7. Foreground particles VFX (second item from vfx array)
  if (vfxList[1]) {
    layers.push(
      createDefaultLayer('vfx', {
        id: 'vfx-front',
        name: `Foreground VFX (${vfxList[1]})`,
        x: 0,
        y: 0,
        width: W,
        height: H,
        fxType: vfxList[1],
        color: accent,
        secondaryColor: secondary,
        intensity: vfxList[1] === 'vignette' ? 0.62 : 0.76,
        count: 52,
        seed: (Number(spec.seed) || 42) + 33,
        blendMode: vfxList[1] === 'vignette' || vfxList[1] === 'confetti' ? 'normal' : 'screen',
      })
    );
  }

  // 8. Impact Badge (above headline, top safe zone)
  if (spec.badge) {
    const badgeSlot =
      layout === 'hero-right'
        ? 'badge-top-left'
        : layout === 'hero-left'
        ? 'badge-top-right'
        : 'badge-top-center';
    const bBox = resolveSlotBox(badgeSlot, W, H);
    layers.push(
      createDefaultLayer('badge', {
        id: 'badge-top',
        name: 'Update Badge',
        ...bBox,
        rotation: layout === 'hero-right' ? -4 : layout === 'hero-left' ? 4 : -2,
        text: String(spec.badge).toUpperCase(),
        badgeStyle: 'slanted',
        bgStart: spec.badgeColor || '#ff4b5c',
        bgEnd: '#991b1b',
        textColor: '#ffffff',
        borderColor: '#070912',
        borderWidth: Math.max(3, Math.round(6 * scale)),
        fontSize: Math.max(18, Math.round(42 * scale)),
        fontFamily: spec.fontFamily || 'Lilita One',
      })
    );
  }

  // 9. Main 3D Headline Title
  const titleSlot =
    layout === 'hero-right'
      ? 'title-left'
      : layout === 'hero-left'
      ? 'title-right'
      : layout === 'top-headline' || layout === 'vertical-poster'
      ? 'title-top'
      : 'title-bottom';
  const tBox = resolveSlotBox(titleSlot, W, H);
  const titleText = (spec.title || 'MEGA UPDATE').trim();
  const titleFontSize = autoFontSize(titleText, tBox.width, tBox.height, Math.round(230 * scale));

  layers.push(
    createDefaultLayer('text', {
      id: 'title-main',
      name: 'Main 3D Title',
      x: tBox.x,
      y: tBox.y,
      width: tBox.width,
      height: tBox.height,
      rotation: layout === 'hero-right' ? -4 : layout === 'hero-left' ? 4 : -2,
      text: titleText,
      fontFamily: spec.fontFamily || 'Lilita One',
      fontSize: titleFontSize,
      align: tBox.align || 'left',
      uppercase: true,
      fillStart: textStyle.fillStart,
      fillMid: textStyle.fillMid,
      fillEnd: textStyle.fillEnd,
      strokeColor: textStyle.strokeColor,
      strokeWidth: Math.max(8, Math.round(22 * scale)),
      outerStrokeWidth: Math.max(2, Math.round(4 * scale)),
      outerStrokeColor: 'rgba(255,255,255,0.22)',
      extrudeDepth: Math.max(6, Math.round(15 * scale)),
      extrudeColor: textStyle.extrudeColor,
      skewX: layout === 'hero-left' ? 5 : -6,
      glowColor: textStyle.glowColor,
      glowBlur: Math.max(12, Math.round(28 * scale)),
    })
  );

  // 10. Optional Subtitle Line
  if (spec.subtitle) {
    const subSlot =
      layout === 'hero-left'
        ? 'subtitle-right'
        : layout === 'hero-right'
        ? 'subtitle-left'
        : null;
    const subBox = subSlot
      ? resolveSlotBox(subSlot, W, H)
      : {
          x: tBox.x,
          y: Math.min(H - Math.round(H * 0.18), tBox.y + tBox.height + Math.round(H * 0.015)),
          width: tBox.width,
          height: Math.round(H * 0.14),
          align: tBox.align || 'center',
        };
    const subText = String(spec.subtitle).trim();
    const subFontSize = autoFontSize(subText, subBox.width, subBox.height, Math.round(118 * scale));
    layers.push(
      createDefaultLayer('text', {
        id: 'title-sub',
        name: 'Subtitle',
        x: subBox.x,
        y: subBox.y,
        width: subBox.width,
        height: subBox.height,
        rotation: layout === 'hero-right' ? -4 : layout === 'hero-left' ? 4 : -2,
        text: subText,
        fontFamily: spec.fontFamily || 'Lilita One',
        fontSize: subFontSize,
        align: subBox.align || 'left',
        uppercase: true,
        fillStart: '#ffffff',
        fillMid: '#e2e8f0',
        fillEnd: '#94a3b8',
        strokeColor: '#070912',
        strokeWidth: Math.max(6, Math.round(16 * scale)),
        extrudeDepth: Math.max(4, Math.round(10 * scale)),
        extrudeColor: '#070912',
        skewX: layout === 'hero-left' ? 5 : -6,
        glowColor: 'rgba(255,255,255,0.28)',
        glowBlur: Math.max(8, Math.round(16 * scale)),
      })
    );
  }

  return normalizeScene({
    version: 2,
    name: spec.name || titleText.replace(/\s+/g, ' ').slice(0, 42),
    width: W,
    height: H,
    background: {
      type: 'gradient',
      color: sky,
      gradient: `radial-gradient(circle at 60% 45%, ${sky} 0%, #05070e 100%)`,
    },
    colorGrade,
    layers,
  });
}
