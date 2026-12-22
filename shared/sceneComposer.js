/**
 * BloxThumb Studio v7 — Agent-First Scene Composer, Auto-Polish & Variation Generator
 *
 * ZERO pre-made 3D procedural worlds, props, or rigged avatars!
 * Composes clean, mathematically balanced Roblox thumbnail scaffolds combining:
 * - User / Agent backdrop image (or clean studio gradient)
 * - Optional official Roblox 3D Avatar, Catalog UGC Item, custom PNG, or .GLB/.OBJ model
 * - Readability gradient frame behind typography
 * - Pro 3D Extruded Roblox Typography ("le scritte") + Impact Badge + HUD Callouts
 * - Studio 2D VFX overlays & LUT Color Grading
 */

import { defaultInsertIndex } from './layerOrder.js';
import {
  COLOR_GRADE_PRESETS,
  PRESETS,
  TEXT_STYLE_PRESETS,
  createDefaultLayer,
  VFX_NATURAL_COLORS,
  normalizeScene,
  uid,
} from './sceneCore.js';

export function resolveSlotBox(slot, width = 1920, height = 1080) {
  const W = Number(width) || 1920;
  const H = Number(height) || 1080;
  const isSquare = Math.abs(W / H - 1) < 0.2;
  const isVertical = H > W * 1.15;

  const map = {
    'full-bleed': { x: 0, y: 0, width: W, height: H },
    'title-left': isVertical
      ? { x: Math.round(W * 0.05), y: Math.round(H * 0.13), width: Math.round(W * 0.9), height: Math.round(H * 0.19), align: 'center' }
      : { x: Math.round(W * 0.045), y: Math.round(H * 0.22), width: Math.round(W * 0.47), height: Math.round(H * 0.34), align: 'left' },
    'subtitle-left': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.32), width: Math.round(W * 0.84), height: Math.round(H * 0.11), align: 'center' }
      : { x: Math.round(W * 0.048), y: Math.round(H * 0.56), width: Math.round(W * 0.44), height: Math.round(H * 0.16), align: 'left' },
    'title-right': isVertical
      ? { x: Math.round(W * 0.05), y: Math.round(H * 0.13), width: Math.round(W * 0.9), height: Math.round(H * 0.19), align: 'center' }
      : { x: Math.round(W * 0.485), y: Math.round(H * 0.22), width: Math.round(W * 0.47), height: Math.round(H * 0.34), align: 'right' },
    'subtitle-right': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.32), width: Math.round(W * 0.84), height: Math.round(H * 0.11), align: 'center' }
      : { x: Math.round(W * 0.51), y: Math.round(H * 0.56), width: Math.round(W * 0.44), height: Math.round(H * 0.16), align: 'right' },
    'title-top': {
      x: Math.round(W * 0.07),
      y: Math.round(H * (isVertical ? 0.12 : 0.06)),
      width: Math.round(W * 0.86),
      height: Math.round(H * (isVertical ? 0.18 : 0.25)),
      align: 'center',
    },
    'title-bottom': {
      x: Math.round(W * 0.06),
      y: Math.round(H * (isSquare ? 0.62 : 0.63)),
      width: Math.round(W * 0.88),
      height: Math.round(H * (isSquare ? 0.28 : 0.22)),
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
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.42), width: Math.round(W * 0.84), height: Math.round(H * 0.54) }
      : isSquare
      ? { x: Math.round(W * 0.14), y: Math.round(H * 0.1), width: Math.round(W * 0.72), height: Math.round(H * 0.78) }
      : { x: Math.round(W * 0.53), y: Math.round(H * 0.04), width: Math.round(W * 0.44), height: Math.round(H * 0.93) },
    'hero-left': isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.42), width: Math.round(W * 0.84), height: Math.round(H * 0.54) }
      : { x: Math.round(W * 0.03), y: Math.round(H * 0.04), width: Math.round(W * 0.44), height: Math.round(H * 0.93) },
    'hero-center': isSquare
      ? { x: Math.round(W * 0.12), y: Math.round(H * 0.08), width: Math.round(W * 0.76), height: Math.round(H * 0.8) }
      : isVertical
      ? { x: Math.round(W * 0.08), y: Math.round(H * 0.42), width: Math.round(W * 0.84), height: Math.round(H * 0.54) }
      : { x: Math.round(W * 0.28), y: Math.round(H * 0.12), width: Math.round(W * 0.44), height: Math.round(H * 0.86) },
    'rival-left': {
      x: Math.round(W * 0.02),
      y: Math.round(H * 0.08),
      width: Math.round(W * 0.41),
      height: Math.round(H * 0.88),
    },
    'rival-right': {
      x: Math.round(W * 0.57),
      y: Math.round(H * 0.08),
      width: Math.round(W * 0.41),
      height: Math.round(H * 0.88),
    },
    'badge-top-left': {
      x: Math.round(W * 0.048),
      y: Math.round(H * 0.07),
      width: Math.round(W * (isSquare ? 0.52 : 0.24)),
      height: Math.round(H * (isSquare ? 0.11 : 0.095)),
    },
    'badge-top-right': {
      x: Math.round(W * (isSquare ? 0.43 : 0.71)),
      y: Math.round(H * 0.07),
      width: Math.round(W * (isSquare ? 0.52 : 0.24)),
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
      x: Math.round(W * 0.4),
      y: Math.round(H * 0.38),
      width: Math.round(W * 0.18),
      height: Math.round(H * 0.2),
    },
    'prop-left': {
      x: Math.round(W * 0.05),
      y: Math.round(H * 0.22),
      width: Math.round(W * 0.36),
      height: Math.round(H * 0.62),
    },
    'prop-right': {
      x: Math.round(W * 0.58),
      y: Math.round(H * 0.2),
      width: Math.round(W * 0.36),
      height: Math.round(H * 0.62),
    },
    'prop-center': {
      x: Math.round(W * 0.31),
      y: Math.round(H * 0.18),
      width: Math.round(W * 0.38),
      height: Math.round(H * 0.64),
    },
    'prop-corner': {
      x: Math.round(W * 0.68),
      y: Math.round(H * 0.52),
      width: Math.round(W * 0.26),
      height: Math.round(H * 0.42),
    },
    'hud-bottom-left': {
      x: Math.round(W * 0.048),
      y: Math.round(H * 0.72),
      width: Math.round(W * 0.32),
      height: Math.round(H * 0.095),
    },
    'hud-top-right': {
      x: Math.round(W * 0.62),
      y: Math.round(H * 0.07),
      width: Math.round(W * 0.32),
      height: Math.round(H * 0.095),
    },
  };

  return map[slot] || map['title-center'];
}

function resolveColorGrade(presetId) {
  const found = COLOR_GRADE_PRESETS.find((g) => g.id === presetId) || COLOR_GRADE_PRESETS[1];
  return {
    preset: found.id,
    contrast: found.contrast,
    saturate: found.saturate,
    vibrance: found.vibrance ?? 0,
    brightness: found.brightness,
    warmth: found.warmth,
    vignette: found.vignette,
    bloom: found.bloom ?? 0,
    chromatic: found.chromatic ?? 0,
    grain: found.grain ?? 0,
    shadowTint: found.shadowTint || '',
    highlightTint: found.highlightTint || '',
  };
}

function resolveTextStyle(styleId) {
  return TEXT_STYLE_PRESETS.find((t) => t.id === styleId) || TEXT_STYLE_PRESETS[0];
}

export function composeRobloxScene(spec = {}) {
  const preset = PRESETS.find((p) => p.id === spec.format) || PRESETS[0];
  const W = Number(spec.width) || preset.width;
  const H = Number(spec.height) || preset.height;
  const isSquare = Math.abs(W / H - 1) < 0.2;
  const isVertical = H > W * 1.15;

  const layout =
    spec.layout ||
    (isSquare ? 'center-icon' : isVertical ? 'vertical-poster' : 'hero-right');

  const accent = spec.accentColor || '#00d8ff';
  const secondary = spec.secondaryColor || '#ff2a85';
  const bgColor = spec.backgroundColor || '#090d1a';
  const textStyle = resolveTextStyle(spec.textStyle || 'gold-mythic');
  const fontFamily = spec.fontFamily || 'Lilita One';
  const colorGrade = resolveColorGrade(spec.colorGrade || 'vibrant-roblox');

  const layers = [];
  const uScale = Math.min(W / 1920, H / 1080);

  // 1. Optional backdrop image (user screenshot or AI-generated background)
  if (spec.backgroundImage) {
    layers.push(
      createDefaultLayer('image', {
        id: 'backdrop-img',
        name: 'Backdrop Image',
        x: 0,
        y: 0,
        width: W,
        height: H,
        src: spec.backgroundImage,
        objectFit: 'cover',
        locked: true,
        shadow: { enabled: false, color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 0, offsetY: 0 },
      })
    );
  }

  // 2. Optional ambient back VFX
  const vfxList = Array.isArray(spec.vfx) ? spec.vfx : ['glow-orb'];
  if (vfxList[0] && vfxList[0] !== 'none') {
    const isOrb = vfxList[0] === 'glow-orb';
    layers.push(
      createDefaultLayer('vfx', {
        id: 'vfx-back',
        name: `VFX · ${vfxList[0]}`,
        x: isOrb ? Math.round(W * (layout === 'hero-left' ? 0.04 : 0.45)) : 0,
        y: isOrb ? Math.round(H * 0.1) : 0,
        width: isOrb ? Math.round(Math.min(W, H) * 0.82) : W,
        height: isOrb ? Math.round(Math.min(W, H) * 0.82) : H,
        fxType: vfxList[0],
        color: accent,
        secondaryColor: secondary,
        intensity: 0.72,
        blendMode: 'screen',
      })
    );
  }

  // 3. Optional Hero Subject (official Roblox avatar, catalog asset, custom image, or .GLB/.OBJ model)
  const heroSlot =
    layout === 'hero-left'
      ? 'hero-left'
      : layout === 'center-icon' || layout === 'top-headline' || layout === 'vertical-poster'
      ? 'hero-center'
      : 'hero-right';

  if (layout === 'versus-split') {
    if (spec.heroUser && spec.heroUser !== 'none') {
      const boxL = resolveSlotBox('rival-left', W, H);
      layers.push(
        createDefaultLayer('image', {
          id: 'hero-left',
          name: `Avatar · ${spec.heroUser}`,
          ...boxL,
          robloxUser: spec.heroUser,
          robloxType: spec.heroType || 'full',
          rimLightColor: accent,
          rimLightSize: Math.round(28 * uScale),
          contactShadow: true,
        })
      );
    }
    if (spec.rivalUser && spec.rivalUser !== 'none') {
      const boxR = resolveSlotBox('rival-right', W, H);
      layers.push(
        createDefaultLayer('image', {
          id: 'hero-right',
          name: `Rival · ${spec.rivalUser}`,
          ...boxR,
          robloxUser: spec.rivalUser,
          robloxType: spec.heroType || 'full',
          flipX: true,
          rimLightColor: secondary,
          rimLightSize: Math.round(28 * uScale),
          contactShadow: true,
        })
      );
    }
  } else if (spec.heroModelUrl) {
    const box = resolveSlotBox(heroSlot, W, H);
    layers.push(
      createDefaultLayer('model3d', {
        id: 'hero-model3d',
        name: '3D Model Hero',
        ...box,
        modelUrl: spec.heroModelUrl,
        modelFormat: spec.heroModelUrl.toLowerCase().endsWith('.obj') ? 'obj' : 'glb',
        rimLightColor: accent,
        rimLightSize: Math.round(26 * uScale),
      })
    );
  } else if (spec.heroImage || (spec.heroUser && spec.heroUser !== 'none') || spec.robloxAssetId) {
    const box = resolveSlotBox(heroSlot, W, H);
    layers.push(
      createDefaultLayer('image', {
        id: 'hero-subject',
        name: spec.heroUser ? `Avatar · ${spec.heroUser}` : spec.robloxAssetId ? `Roblox Asset #${spec.robloxAssetId}` : 'Hero Render',
        ...box,
        src: spec.heroImage || '',
        robloxUser: spec.heroUser && spec.heroUser !== 'none' ? spec.heroUser : '',
        robloxType: spec.heroType || 'full',
        robloxAssetId: spec.robloxAssetId ? String(spec.robloxAssetId) : '',
        rimLightColor: accent,
        rimLightSize: Math.round(30 * uScale),
        contactShadow: true,
      })
    );
  }

  // 4. Readability Fade Frame (ALWAYS behind text!)
  const fadeType =
    layout === 'hero-left'
      ? 'side-fade-right'
      : layout === 'center-icon' || layout === 'top-headline' || layout === 'vertical-poster'
      ? 'bottom-fade'
      : 'side-fade-left';

  layers.push(
    createDefaultLayer('frame', {
      id: 'readability-fade',
      name: 'Readability Fade',
      x: 0,
      y: 0,
      width: W,
      height: H,
      frameType: fadeType,
      color: '#050814',
      accentColor: accent,
      intensity: 0.68,
      locked: true,
    })
  );

  // 5. Optional Badge
  if (spec.badge) {
    const badgeSlot =
      layout === 'hero-left'
        ? 'badge-top-right'
        : layout === 'center-icon' || layout === 'top-headline' || layout === 'vertical-poster'
        ? 'badge-top-center'
        : 'badge-top-left';
    const bBox = resolveSlotBox(badgeSlot, W, H);
    layers.push(
      createDefaultLayer('badge', {
        id: 'impact-badge',
        name: 'Impact Badge',
        ...bBox,
        text: spec.badge,
        bgStart: spec.badgeColor || secondary,
        bgEnd: '#991b1b',
        fontSize: Math.max(22, Math.round(44 * uScale)),
      })
    );
  }

  // 6. Pro 3D Title ("le scritte")
  if (spec.title) {
    const titleSlot =
      layout === 'hero-left'
        ? 'title-right'
        : layout === 'center-icon'
        ? 'title-bottom'
        : layout === 'top-headline' || layout === 'vertical-poster'
        ? 'title-top'
        : 'title-left';
    const tBox = resolveSlotBox(titleSlot, W, H);
    layers.push(
      createDefaultLayer('text', {
        id: 'title-main',
        name: '3D Title',
        ...tBox,
        text: spec.title,
        fontFamily,
        fontSize: Math.max(58, Math.round((isSquare ? 104 : isVertical ? 148 : 196) * uScale)),
        fillStart: textStyle.fillStart,
        fillMid: textStyle.fillMid,
        fillEnd: textStyle.fillEnd,
        fillPattern: textStyle.fillPattern,
        strokeColor: textStyle.strokeColor,
        strokeWidth: Math.max(10, Math.round(20 * uScale)),
        outerStrokeWidth: Math.max(2, Math.round(5 * uScale)),
        outerStrokeColor: textStyle.outerStrokeColor,
        extrudeDepth: Math.max(8, Math.round(16 * uScale)),
        extrudeColor: textStyle.extrudeColor,
        glowColor: textStyle.glowColor,
        accentColor: textStyle.accentColor,
      })
    );
  }

  // 7. Optional Subtitle
  if (spec.subtitle) {
    const subSlot = layout === 'hero-left' ? 'subtitle-right' : 'subtitle-left';
    const sBox = resolveSlotBox(subSlot, W, H);
    layers.push(
      createDefaultLayer('text', {
        id: 'subtitle-main',
        name: 'Subtitle',
        ...sBox,
        text: spec.subtitle,
        fontFamily,
        fontSize: Math.max(42, Math.round(108 * uScale)),
        fillStart: '#ffffff',
        fillMid: '#e2e8f0',
        fillEnd: '#94a3b8',
        fillPattern: 'gradient',
        strokeWidth: Math.max(8, Math.round(14 * uScale)),
        extrudeDepth: Math.max(6, Math.round(10 * uScale)),
        warpType: 'none',
        sparkles: false,
      })
    );
  }

  // 8. Optional 2nd VFX: particles slide behind the subject, light effects stay in front
  if (vfxList[1] && vfxList[1] !== 'none') {
    const front = createDefaultLayer('vfx', {
        id: 'vfx-front',
        name: `VFX · ${vfxList[1]}`,
        x: 0,
        y: 0,
        width: W,
        height: H,
        fxType: vfxList[1],
        ...(VFX_NATURAL_COLORS[vfxList[1]] ? {} : { color: accent, secondaryColor: secondary }),
        intensity: 0.65,
        blendMode: 'screen',
      });
    layers.splice(defaultInsertIndex(layers, front, W, H), 0, front);
  }

  return normalizeScene({
    version: 2,
    name: spec.name || spec.title || 'Roblox Thumbnail',
    width: W,
    height: H,
    background: {
      type: 'gradient',
      color: bgColor,
      gradient: `radial-gradient(circle at 65% 45%, ${accent}33 0%, ${bgColor} 78%)`,
    },
    colorGrade,
    layers,
  });
}

/**
 * 1-click "Make it Pop!" studio harmonizer (non-destructive, zero pre-made models).
 */
export function autoPolishScene(scene) {
  if (!scene || !Array.isArray(scene.layers)) return { scene, changes: [] };
  const next = structuredClone(scene);
  const changes = [];

  if (!next.colorGrade || next.colorGrade.preset === 'none') {
    next.colorGrade = resolveColorGrade('vibrant-roblox');
    changes.push('Applied Roblox Front-Page color grade');
  }

  for (const l of next.layers) {
    if (l.visible === false) continue;
    if (l.type === 'text') {
      if (!l.glossy) {
        l.glossy = true;
        changes.push(`Enabled glossy sheen on "${l.name}"`);
      }
      if ((l.extrudeDepth || 0) < 10) {
        l.extrudeDepth = 14;
        changes.push(`Boosted 3D extrusion on "${l.name}"`);
      }
    } else if (l.type === 'rig3d' || (l.type === 'image' && (l.robloxUser || l.robloxAssetId || l.objectFit !== 'cover'))) {
      if (!l.rimLightSize) {
        l.rimLightColor = l.rimLightColor || '#38e8ff';
        l.rimLightSize = 26;
        changes.push(`Added rim-light to "${l.name}"`);
      }
    }
  }

  return { scene: next, changes };
}

/**
 * Generates 4 color/typography variations of the current scene (zero pre-made models).
 */
export function generateSceneVariations(scene) {
  if (!scene) return [];
  const themes = [
    { label: 'Gold Mythic · Front-Page', textStyle: 'gold-mythic', grade: 'vibrant-roblox', rim: '#facc15' },
    { label: 'Cyber Ice · Neon Glow', textStyle: 'cyber-ice', grade: 'cyber-neon', rim: '#38e8ff' },
    { label: 'Inferno Fire · High Impact', textStyle: 'lava-boss', grade: 'lava-inferno', rim: '#ff5500' },
    { label: 'Royal Anime · HDR Pop', textStyle: 'royal-anime', grade: 'anime-pop', rim: '#e879f9' },
  ];

  return themes.map((t) => {
    const copy = structuredClone(scene);
    const style = resolveTextStyle(t.textStyle);
    copy.colorGrade = resolveColorGrade(t.grade);
    for (const l of copy.layers || []) {
      if (l.type === 'text') {
        l.fillStart = style.fillStart;
        l.fillMid = style.fillMid;
        l.fillEnd = style.fillEnd;
        l.fillPattern = style.fillPattern;
        l.strokeColor = style.strokeColor;
        l.outerStrokeColor = style.outerStrokeColor;
        l.extrudeColor = style.extrudeColor;
        l.glowColor = style.glowColor;
        l.accentColor = style.accentColor;
      } else if ((l.type === 'image' && l.objectFit !== 'cover') || l.type === 'model3d' || l.type === 'rig3d') {
        if (l.rimLightSize > 0) l.rimLightColor = t.rim;
      }
    }
    return { label: t.label, scene: copy };
  });
}
