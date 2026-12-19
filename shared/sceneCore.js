export const PRESETS = [
  { id: 'thumb-16-9', label: 'Thumbnail 16:9', shortLabel: '1920×1080', width: 1920, height: 1080 },
  { id: 'icon-1-1', label: 'Game Icon 1:1', shortLabel: '512×512', width: 512, height: 512 },
  { id: 'banner-hd', label: 'Promo HD 16:9', shortLabel: '1280×720', width: 1280, height: 720 },
  { id: 'vertical-9-16', label: 'Vertical 9:16', shortLabel: '1080×1920', width: 1080, height: 1920 },
];

export const FONTS = [
  'Lilita One',
  'Titan One',
  'Fredoka',
  'Bangers',
  'Luckiest Guy',
  'Bungee',
  'Montserrat',
  'Rubik',
  'Oswald',
];

export const THREE_SCENE_PRESETS = [
  { id: 'cyber-arena', label: 'Cyber Arena (PvP / Anime)', genre: 'PvP' },
  { id: 'floating-island', label: 'Sky Island (Simulator / Pets)', genre: 'Simulator' },
  { id: 'volcano-boss', label: 'Volcano Crater (Boss / Lava)', genre: 'Boss' },
  { id: 'neon-obby', label: 'Tower Obby (Parkour / Neon)', genre: 'Obby' },
  { id: 'treasure-vault', label: 'Gold Vault (Tycoon / Cash)', genre: 'Tycoon' },
  { id: 'haunted-mansion', label: 'Haunted Corridor (Horror / Doors)', genre: 'Horror' },
  { id: 'space-station', label: 'Orbital Station (Sci-Fi / Mech)', genre: 'Sci-Fi' },
  { id: 'anime-dojo', label: 'Moonlit Dojo (Anime / Katana)', genre: 'Anime' },
  { id: 'city-heist', label: 'Neon City Rooftop (Heist / RP)', genre: 'City' },
  { id: 'tropical-beach', label: 'Tropical Beach (Summer / Island)', genre: 'Summer' },
  { id: 'ice-fortress', label: 'Frost Citadel (Winter / Ice Boss)', genre: 'Winter' },
  { id: 'stadium-arena', label: 'Floodlit Stadium (Sports / Ball)', genre: 'Sports' },
];

export const COLOR_GRADE_PRESETS = [
  { id: 'none', label: 'Naturale', contrast: 1, saturate: 1, brightness: 1, warmth: 0, vignette: 0 },
  { id: 'vibrant-roblox', label: 'Roblox Front-Page', contrast: 1.09, saturate: 1.22, brightness: 1.03, warmth: 4, vignette: 0.18 },
  { id: 'anime-pop', label: 'Anime Impact', contrast: 1.14, saturate: 1.32, brightness: 1.04, warmth: -2, vignette: 0.22 },
  { id: 'cinematic-teal', label: 'Cinematic Action', contrast: 1.12, saturate: 1.12, brightness: 0.99, warmth: -6, vignette: 0.3 },
  { id: 'golden-hour', label: 'Golden Glow', contrast: 1.06, saturate: 1.2, brightness: 1.04, warmth: 16, vignette: 0.16 },
  { id: 'horror-cold', label: 'Horror Cold', contrast: 1.2, saturate: 0.78, brightness: 0.92, warmth: -18, vignette: 0.48 },
];

export const LAYOUT_ARCHETYPES = [
  { id: 'hero-right', label: 'Hero Right + Title Left (16:9 Classic)', bestFor: '16:9 action, simulator, tycoon, boss raid' },
  { id: 'hero-left', label: 'Hero Left + Title Right (16:9 Reverse)', bestFor: '16:9 reveal, escape, clickbait pointer' },
  { id: 'versus-split', label: 'VS Split Battle (2 Avatars)', bestFor: '16:9 PvP, anime duel, battlegrounds' },
  { id: 'center-icon', label: 'Centered Hero Icon (1:1 Game Icon)', bestFor: '512x512 Roblox game icons & badges' },
  { id: 'top-headline', label: 'Top Headline + Bottom Showcase', bestFor: '16:9 obby, map showcase, event updates' },
  { id: 'vertical-poster', label: 'Vertical Poster (9:16 Shorts/TikTok)', bestFor: '1080x1920 vertical promos' },
];

export const PROP_3D_PRESETS = [
  { id: 'mythic-sword', label: 'Mythic Energy Katana', genre: 'Action / Anime' },
  { id: 'pet-egg', label: 'Simulator Mythic Egg', genre: 'Pet Simulator' },
  { id: 'pet-dragon', label: 'Blocky Dragon Pet', genre: 'Pet Simulator' },
  { id: 'pet-cat', label: 'Blocky Cat Pet', genre: 'Pet Simulator' },
  { id: 'treasure-chest', label: 'Legendary Gold Chest', genre: 'Tycoon / Loot' },
  { id: 'dominus-crown', label: 'Royal Dominus Crown', genre: 'Boss / VIP' },
  { id: 'gem-cluster', label: 'Radiant Gem Cluster', genre: 'Gems / Robux' },
  { id: 'mystery-crate', label: 'Neon Mystery Crate', genre: 'Unboxing / Sci-Fi' },
  { id: 'trophy-cup', label: 'Gold Championship Trophy', genre: 'Leaderboard / PvP' },
  { id: 'custom-model', label: 'Custom 3D Model (.GLB/.OBJ)', genre: 'Roblox Studio / Blender' },
];

export const ICONIC_ROBLOX_ASSETS = [
  { id: '21070012', slug: 'dominus', label: 'Dominus Empyreus' },
  { id: '138932314', slug: 'dominus-gold', label: 'Dominus Aureus' },
  { id: '1365767', slug: 'valkyrie', label: 'Valkyrie Helm' },
  { id: '16895215', slug: 'darkheart', label: 'Darkheart Sword' },
  { id: '16641274', slug: 'illumina', label: 'Illumina Sword' },
  { id: '1031429', slug: 'domino-crown', label: 'Domino Crown' },
  { id: '10468797', slug: 'ban-hammer', label: 'Ban Hammer' },
  { id: '10472779', slug: 'bloxy-cola', label: 'Bloxy Cola' },
];

export const SEMANTIC_SLOTS = [
  'full-bleed',
  'title-left',
  'title-right',
  'title-top',
  'title-bottom',
  'title-center',
  'subtitle-left',
  'subtitle-right',
  'hero-right',
  'hero-left',
  'hero-center',
  'rival-left',
  'rival-right',
  'badge-top-left',
  'badge-top-right',
  'badge-top-center',
  'callout-center',
  'callout-arrow',
  'prop-left',
  'prop-right',
  'prop-center',
  'prop-corner',
];

export const LAYER_FIELD_GUIDE = {
  three3d: {
    purpose: 'Real Three.js WebGL PBR 3D Roblox Studio backdrop with RoomEnvironment reflections & volumetric atmosphere. Place at z-index 0 (bottom), full canvas size.',
    keyProps: ['scenePreset (12 worlds)', 'accentColor', 'secondaryColor', 'skyColor', 'cameraAngle (-1.4..1.4)', 'cameraHeight (1.2..9)', 'cameraDistance (7..22)', 'cameraTargetX (-4..4)', 'cameraTargetY (0..6)', 'fov (30..75)', 'exposure (0.6..2.0)', 'seed'],
  },
  prop3d: {
    purpose: 'Transparent-background Three.js PBR 3D Hero Prop (Mythic Sword, Simulator Pet Egg, Blocky Dragon/Cat Pet, Gold Chest, Crown, Gem Cluster, Mystery Crate, Trophy, or custom .GLB/.OBJ exported from Roblox Studio/Blender). Draggable, resizable, and orbitable anywhere on canvas!',
    keyProps: ['propType (10 presets)', 'primaryColor', 'accentColor', 'secondaryColor', 'yaw (-3.14..3.14)', 'pitch (-1.2..1.2)', 'roll (-1.2..1.2)', 'zoom (0.5..2.2)', 'metalness (0..1)', 'exposure (0.6..2.2)', 'rimLightColor', 'rimLightSize', 'modelUrl (for custom-model .glb/.obj)', 'modelFormat (glb|obj)'],
  },
  image: {
    purpose: 'Real 720x720 Roblox 3D Avatar, official Roblox Catalog/UGC Item (Asset ID), official Roblox Game Icon, or uploaded PNG render (supports 1-click Magic Background Cutout).',
    keyProps: ['robloxUser (username or UserId)', 'robloxType (full|bust|headshot)', 'robloxAssetId (Catalog/UGC Asset ID)', 'robloxGameId (Universe/Place ID)', 'src (data URL or image URL)', 'rimLightColor', 'rimLightSize (0..60)', 'rimLight2Color', 'rimLight2Size (0..60)', 'bottomFade (0..0.6)', 'strokeWidth (0..14)', 'strokeColor', 'brightness', 'contrast', 'saturate', 'hueRotate', 'flipX', 'borderRadius'],
  },
  text: {
    purpose: 'Pro 3D-extruded Roblox GFX headline with 3-stop gradient, thick stroke, optional outer highlight stroke, glossy sheen, and 3D depth.',
    keyProps: ['text', 'fontFamily (9 bold fonts)', 'fontSize', 'align (left|center|right)', 'uppercase', 'glossy (boolean)', 'fillStart', 'fillMid', 'fillEnd', 'strokeColor', 'strokeWidth', 'outerStrokeWidth (0..10)', 'outerStrokeColor', 'extrudeDepth (0..28)', 'extrudeColor', 'skewX (-20..20)', 'perspectiveTilt (-18..18)', 'glowColor', 'glowBlur'],
  },
  badge: {
    purpose: 'High-CTR pill/slanted/ribbon/burst callout tag ("UPDATE 15", "10X LUCK", "NEW BOSS").',
    keyProps: ['text', 'badgeStyle (slanted|pill|ribbon|burst)', 'bgStart', 'bgEnd', 'textColor', 'borderColor', 'borderWidth', 'fontSize', 'fontFamily'],
  },
  shape: {
    purpose: 'Vector GFX callouts & Roblox HUD elements: curved/straight clickbait arrows, starbursts, VS lightning split, stat cards, target rings, speech bubbles, boss-hp-bar, rarity-pill, robux-tag.',
    keyProps: ['shapeType (10 shapes)', 'fillColor', 'fillEnd', 'strokeColor', 'strokeWidth', 'label', 'textColor', 'glowColor', 'glowBlur', 'flipX'],
  },
  frame: {
    purpose: 'Readability gradient fades (place BEHIND text, ABOVE 3D world) & cinematic borders.',
    keyProps: ['frameType (bottom-fade|side-fade-left|cinema-bars|neon-border|spotlight)', 'color', 'accentColor', 'intensity (0.1..1)', 'thickness'],
  },
  vfx: {
    purpose: 'Atmospheric particles, speedlines, lightning arcs, volumetric glows, bokeh, lens flare, vignette.',
    keyProps: ['fxType (12 effects)', 'color', 'secondaryColor', 'intensity (0.05..1)', 'count (4..160)', 'seed', 'blendMode (screen|normal|overlay)'],
  },
  code: {
    purpose: 'Custom self-contained HTML/CSS/SVG layer for bespoke HUD bars, counters, or custom illustrations.',
    keyProps: ['html', 'css'],
  },
};

export const VFX_TYPES = [
  { id: 'glow-orb', label: 'Volumetric Glow Orb' },
  { id: 'sunburst', label: 'Radial God-Rays / Sunburst' },
  { id: 'speedlines', label: 'Action Speedlines' },
  { id: 'embers', label: 'Cinematic Embers / Sparks' },
  { id: 'lightning', label: 'Electric Lightning Arcs' },
  { id: 'bokeh', label: 'Depth Bokeh Particles' },
  { id: 'lens-flare', label: 'Anamorphic Lens Flare' },
  { id: 'vignette', label: 'Cinematic Vignette' },
  { id: 'anime-impact', label: 'Anime Impact Burst' },
  { id: 'confetti', label: 'Celebration Confetti' },
  { id: 'snow-mist', label: 'Frost / Atmospheric Mist' },
  { id: 'halftone', label: 'Comic Halftone Dots' },
];

export const SHAPE_TYPES = [
  { id: 'arrow-curve', label: 'Clickbait Arrow (Curved)' },
  { id: 'arrow-straight', label: 'Pointer Arrow (Straight)' },
  { id: 'starburst', label: 'Explosion Starburst' },
  { id: 'vs-divider', label: 'VS Lightning Split' },
  { id: 'stat-card', label: 'Glass Stat Panel' },
  { id: 'circle-ring', label: 'Glowing Target Ring' },
  { id: 'speech-bubble', label: 'Comic Speech Bubble' },
  { id: 'boss-hp-bar', label: 'Boss Health Bar HUD' },
  { id: 'rarity-pill', label: 'Mythic Rarity Pill (0.01%)' },
  { id: 'robux-tag', label: 'Reward / Robux Tag' },
];

export const FRAME_TYPES = [
  { id: 'bottom-fade', label: 'Bottom Readability Fade' },
  { id: 'side-fade-left', label: 'Left Text Readability Fade' },
  { id: 'cinema-bars', label: 'Widescreen Cinema Bars' },
  { id: 'neon-border', label: 'Neon Edge Frame' },
  { id: 'spotlight', label: 'Center Dramatic Spotlight' },
];

export const TEXT_STYLE_PRESETS = [
  {
    id: 'gold-mythic',
    name: 'Gold Mythic',
    fillStart: '#fff9c4',
    fillMid: '#ffcb2b',
    fillEnd: '#ff6b00',
    strokeColor: '#090b14',
    extrudeColor: '#2d1202',
    glowColor: 'rgba(255, 174, 0, 0.55)',
  },
  {
    id: 'cyber-ice',
    name: 'Cyber Ice',
    fillStart: '#ffffff',
    fillMid: '#67e8f9',
    fillEnd: '#0284c7',
    strokeColor: '#050814',
    extrudeColor: '#061a3a',
    glowColor: 'rgba(0, 216, 255, 0.55)',
  },
  {
    id: 'lava-boss',
    name: 'Inferno Fire',
    fillStart: '#fffbeb',
    fillMid: '#fb923c',
    fillEnd: '#dc2626',
    strokeColor: '#0c0305',
    extrudeColor: '#360606',
    glowColor: 'rgba(255, 72, 0, 0.6)',
  },
  {
    id: 'emerald-cash',
    name: 'Emerald Cash',
    fillStart: '#ecfdf5',
    fillMid: '#4ade80',
    fillEnd: '#15803d',
    strokeColor: '#05120a',
    extrudeColor: '#062c16',
    glowColor: 'rgba(34, 197, 94, 0.55)',
  },
  {
    id: 'royal-anime',
    name: 'Royal Violet',
    fillStart: '#fdf4ff',
    fillMid: '#e879f9',
    fillEnd: '#7e22ce',
    strokeColor: '#0c0618',
    extrudeColor: '#2b094d',
    glowColor: 'rgba(192, 38, 211, 0.55)',
  },
  {
    id: 'horror-blood',
    name: 'Horror Crimson',
    fillStart: '#fecaca',
    fillMid: '#ef4444',
    fillEnd: '#7f1d1d',
    strokeColor: '#050203',
    extrudeColor: '#1f0306',
    glowColor: 'rgba(220, 38, 38, 0.6)',
  },
  {
    id: 'clean-white',
    name: 'Clean Titanium',
    fillStart: '#ffffff',
    fillMid: '#e4e4e7',
    fillEnd: '#94a3b8',
    strokeColor: '#09090b',
    extrudeColor: '#1e293b',
    glowColor: 'rgba(255, 255, 255, 0.35)',
  },
];

export const POPULAR_AVATARS = [
  { user: 'TanqR', label: 'TanqR' },
  { user: 'KreekCraft', label: 'KreekCraft' },
  { user: 'Builderman', label: 'Builderman' },
  { user: 'Shedletsky', label: 'Shedletsky' },
  { user: 'Roblox', label: 'Roblox' },
  { user: 'mrflimflam', label: 'Flamingo' },
];

export function uid(prefix = 'layer') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyScene(width = 1920, height = 1080, name = 'Nuova Thumbnail') {
  const w = Math.max(256, Math.min(3840, Math.round(Number(width) || 1920)));
  const h = Math.max(256, Math.min(3840, Math.round(Number(height) || 1080)));
  return {
    version: 2,
    name,
    width: w,
    height: h,
    background: {
      type: 'solid',
      color: '#0c0e14',
      gradient: 'radial-gradient(circle at 50% 45%, #161925 0%, #090b10 100%)',
    },
    colorGrade: {
      preset: 'none',
      contrast: 1,
      saturate: 1,
      brightness: 1,
      warmth: 0,
      vignette: 0,
    },
    layers: [],
  };
}

export function createDefaultLayer(type, overrides = {}) {
  const base = {
    id: uid(type),
    name: type,
    type,
    x: 200,
    y: 200,
    width: 600,
    height: 220,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    blendMode: 'normal',
    shadow: {
      enabled: false,
      color: 'rgba(0,0,0,0.75)',
      blur: 28,
      offsetX: 0,
      offsetY: 16,
    },
  };

  if (type === 'three3d') {
    return {
      ...base,
      name: '3D Studio World',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      scenePreset: 'cyber-arena',
      accentColor: '#00d8ff',
      secondaryColor: '#ff2a85',
      skyColor: '#090d1c',
      cameraAngle: 0.35,
      cameraHeight: 4.2,
      cameraDistance: 13.5,
      cameraTargetX: 0,
      cameraTargetY: 2.2,
      fov: 46,
      exposure: 1.25,
      fogDensity: 0.022,
      seed: 42,
      ...overrides,
    };
  }

  if (type === 'prop3d') {
    return {
      ...base,
      name: '3D Roblox Prop',
      x: 1080,
      y: 220,
      width: 560,
      height: 560,
      propType: 'pet-dragon',
      primaryColor: '#38bdf8',
      accentColor: '#facc15',
      secondaryColor: '#a855f7',
      yaw: 0.48,
      pitch: 0.22,
      roll: 0,
      zoom: 1.05,
      metalness: 0.35,
      exposure: 1.32,
      rimLightColor: '#38e8ff',
      rimLightSize: 22,
      modelUrl: '',
      modelFormat: 'glb',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.68)',
        blur: 30,
        offsetX: 0,
        offsetY: 20,
      },
      ...overrides,
    };
  }

  if (type === 'image') {
    return {
      ...base,
      name: 'Roblox Avatar',
      x: 1040,
      y: 90,
      width: 820,
      height: 920,
      src: '',
      robloxUser: 'KreekCraft',
      robloxType: 'full',
      robloxGameId: '',
      robloxAssetId: '',
      objectFit: 'contain',
      borderRadius: 0,
      brightness: 1.06,
      contrast: 1.12,
      saturate: 1.18,
      hueRotate: 0,
      rimLightColor: '#38e8ff',
      rimLightSize: 28,
      rimLight2Color: '',
      rimLight2Size: 0,
      bottomFade: 0,
      strokeWidth: 0,
      strokeColor: '#ffffff',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.72)',
        blur: 36,
        offsetX: 0,
        offsetY: 22,
      },
      ...overrides,
    };
  }

  if (type === 'text') {
    return {
      ...base,
      name: '3D Title',
      x: 90,
      y: 190,
      width: 980,
      height: 260,
      rotation: -4,
      text: 'NEW UPDATE',
      fontFamily: 'Lilita One',
      fontSize: 168,
      fontWeight: 900,
      letterSpacing: 2,
      lineHeight: 0.92,
      align: 'left',
      uppercase: true,
      fillStart: '#fff8c5',
      fillMid: '#ffcb2b',
      fillEnd: '#ff6b00',
      strokeColor: '#0a0c14',
      strokeWidth: 18,
      outerStrokeWidth: 0,
      outerStrokeColor: '#ffffff',
      extrudeDepth: 12,
      extrudeColor: '#0a0c14',
      skewX: -6,
      perspectiveTilt: 0,
      glossy: true,
      glowColor: 'rgba(255, 165, 0, 0.45)',
      glowBlur: 26,
      ...overrides,
    };
  }

  if (type === 'badge') {
    return {
      ...base,
      name: 'Update Badge',
      x: 105,
      y: 95,
      width: 440,
      height: 92,
      rotation: -5,
      text: 'UPDATE 14',
      badgeStyle: 'slanted', // 'pill' | 'slanted' | 'ribbon' | 'burst'
      bgStart: '#ff4b5c',
      bgEnd: '#b91c1c',
      textColor: '#ffffff',
      borderColor: '#0a0c14',
      borderWidth: 6,
      fontSize: 44,
      fontFamily: 'Lilita One',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.65)',
        blur: 20,
        offsetX: 0,
        offsetY: 12,
      },
      ...overrides,
    };
  }

  if (type === 'shape') {
    return {
      ...base,
      name: 'GFX Callout',
      x: 740,
      y: 340,
      width: 340,
      height: 220,
      rotation: -12,
      shapeType: 'arrow-curve',
      fillColor: '#ef4444',
      fillEnd: '#b91c1c',
      strokeColor: '#090b14',
      strokeWidth: 10,
      label: '',
      textColor: '#ffffff',
      glowColor: 'rgba(239, 68, 68, 0.55)',
      glowBlur: 20,
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.65)',
        blur: 18,
        offsetX: 0,
        offsetY: 10,
      },
      ...overrides,
    };
  }

  if (type === 'frame') {
    return {
      ...base,
      name: 'Cinematic Frame',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      frameType: 'side-fade-left',
      color: '#050814',
      accentColor: '#00d8ff',
      intensity: 0.72,
      thickness: 14,
      locked: false,
      ...overrides,
    };
  }

  if (type === 'vfx') {
    return {
      ...base,
      name: 'Cinematic VFX',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      fxType: 'embers',
      color: '#38e8ff',
      secondaryColor: '#ff3b8d',
      intensity: 0.78,
      count: 64,
      seed: 101,
      blendMode: 'screen',
      ...overrides,
    };
  }

  if (type === 'code') {
    return {
      ...base,
      name: 'Custom Code Layer',
      x: 240,
      y: 240,
      width: 520,
      height: 220,
      html: `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1e293b,#0f172a);border:3px solid #38bdf8;border-radius:20px;color:#fff;font-family:'Montserrat',sans-serif;font-weight:900;font-size:42px;letter-spacing:2px;box-shadow:0 16px 40px rgba(0,0,0,.6);">CUSTOM LAYER</div>`,
      css: '',
      ...overrides,
    };
  }

  return { ...base, ...overrides };
}

export function normalizeScene(raw, fallbackWidth = 1920, fallbackHeight = 1080) {
  if (!raw || typeof raw !== 'object') return null;
  const width = Math.max(256, Math.min(3840, Math.round(Number(raw.width) || fallbackWidth)));
  const height = Math.max(256, Math.min(3840, Math.round(Number(raw.height) || fallbackHeight)));
  const layers = Array.isArray(raw.layers)
    ? raw.layers.map((l, idx) => {
        const type = l?.type || 'text';
        const defaults = createDefaultLayer(type);
        return {
          ...defaults,
          ...l,
          id: l?.id || uid(type || `l${idx}`),
          shadow: { ...defaults.shadow, ...(l?.shadow || {}) },
        };
      })
    : [];

  return {
    version: 2,
    name: raw.name || 'Untitled Thumbnail',
    width,
    height,
    background: {
      type: raw.background?.type || 'gradient',
      color: raw.background?.color || '#090b12',
      gradient:
        raw.background?.gradient ||
        'radial-gradient(circle at 60% 45%, #1d2642 0%, #090b12 100%)',
    },
    colorGrade: {
      preset: raw.colorGrade?.preset || 'none',
      contrast: Number(raw.colorGrade?.contrast ?? 1),
      saturate: Number(raw.colorGrade?.saturate ?? 1),
      brightness: Number(raw.colorGrade?.brightness ?? 1),
      warmth: Number(raw.colorGrade?.warmth ?? 0),
      vignette: Number(raw.colorGrade?.vignette ?? 0),
    },
    layers,
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function scaleStyleProps(layer, scale) {
  const next = { ...layer };
  if (typeof next.fontSize === 'number') {
    next.fontSize = Math.max(14, Math.round(next.fontSize * scale));
  }
  if (typeof next.strokeWidth === 'number' && next.strokeWidth > 0) {
    next.strokeWidth = Math.max(2, Math.round(next.strokeWidth * scale));
  }
  if (typeof next.extrudeDepth === 'number' && next.extrudeDepth > 0) {
    next.extrudeDepth = Math.max(2, Math.round(next.extrudeDepth * scale));
  }
  if (typeof next.borderWidth === 'number' && next.borderWidth > 0) {
    next.borderWidth = Math.max(2, Math.round(next.borderWidth * scale));
  }
  if (typeof next.rimLightSize === 'number' && next.rimLightSize > 0) {
    next.rimLightSize = Math.max(4, Math.round(next.rimLightSize * scale));
  }
  if (typeof next.glowBlur === 'number' && next.glowBlur > 0) {
    next.glowBlur = Math.max(4, Math.round(next.glowBlur * scale));
  }
  if (next.shadow && next.shadow.enabled) {
    next.shadow = {
      ...next.shadow,
      blur: Math.max(4, Math.round((next.shadow.blur || 24) * scale)),
      offsetX: Math.round((next.shadow.offsetX || 0) * scale),
      offsetY: Math.round((next.shadow.offsetY || 14) * scale),
    };
  }
  return next;
}

/**
 * Smart aspect-ratio reflow so switching between 16:9, 1:1 Game Icon, 1280x720, and 9:16 Vertical
 * preserves composition balance and NEVER pushes elements off-canvas or breaks typography.
 */
export function reflowSceneToSize(scene, nextWidth, nextHeight) {
  if (!scene) return scene;
  const oldW = Math.max(1, Number(scene.width) || 1920);
  const oldH = Math.max(1, Number(scene.height) || 1080);
  const newW = Math.max(256, Math.min(3840, Math.round(Number(nextWidth) || oldW)));
  const newH = Math.max(256, Math.min(3840, Math.round(Number(nextHeight) || oldH)));

  if (oldW === newW && oldH === newH) return scene;

  const scaleX = newW / oldW;
  const scaleY = newH / oldH;
  const oldRatio = oldW / oldH;
  const newRatio = newW / newH;
  const sameOrientation = Math.abs(oldRatio - newRatio) < 0.22;

  const layers = (scene.layers || []).map((layer) => {
    const lw = Math.max(1, Number(layer.width) || 100);
    const lh = Math.max(1, Number(layer.height) || 100);
    const lx = Number(layer.x) || 0;
    const ly = Number(layer.y) || 0;

    const isOverscanVfx =
      layer.type === 'vfx' &&
      (layer.fxType === 'speedlines' || layer.fxType === 'sunburst') &&
      (lw >= oldW * 0.9 || lh >= oldH * 0.9);

    const isFullBleed =
      layer.type === 'three3d' ||
      layer.type === 'frame' ||
      (layer.type === 'vfx' && lw >= oldW * 0.72 && lh >= oldH * 0.72);

    if (isOverscanVfx) {
      const padX = Math.round(newW * 0.14);
      const padY = Math.round(newH * 0.14);
      return {
        ...layer,
        x: -padX,
        y: -padY,
        width: newW + padX * 2,
        height: newH + padY * 2,
      };
    }

    if (isFullBleed) {
      return {
        ...layer,
        x: 0,
        y: 0,
        width: newW,
        height: newH,
      };
    }

    // Same aspect ratio (e.g. 1920x1080 <-> 1280x720): pure crisp proportional scale
    if (sameOrientation) {
      const u = Math.min(scaleX, scaleY);
      const styled = scaleStyleProps(layer, u);
      return {
        ...styled,
        x: Math.round(lx * scaleX),
        y: Math.round(ly * scaleY),
        width: Math.max(28, Math.round(lw * scaleX)),
        height: Math.max(24, Math.round(lh * scaleY)),
      };
    }

    const cxNorm = (lx + lw / 2) / oldW;
    const cyNorm = (ly + lh / 2) / oldH;
    const isWideToVertical = oldRatio > 1.2 && newRatio < 0.75;
    const isVerticalToWide = oldRatio < 0.75 && newRatio > 1.2;
    const isWideToSquare = oldRatio > 1.2 && newRatio >= 0.75 && newRatio <= 1.25;

    let sizeScale = Math.min(scaleX, scaleY);
    if (isWideToSquare) {
      sizeScale = Math.min(scaleX, scaleY) * 1.15;
    } else if (isWideToVertical) {
      sizeScale = (newW / oldW) * 1.38;
    } else if (isVerticalToWide) {
      sizeScale = (newH / oldH) * 0.92;
    }

    let w = Math.max(36, Math.round(lw * sizeScale));
    let h = Math.max(26, Math.round(lh * sizeScale));

    // Cap dimensions cleanly inside new canvas
    const maxW = Math.round(newW * 0.92);
    const maxH = Math.round(newH * 0.9);
    let extraShrink = 1;
    if (w > maxW) {
      extraShrink = Math.min(extraShrink, maxW / w);
    }
    if (h > maxH) {
      extraShrink = Math.min(extraShrink, maxH / h);
    }
    if (extraShrink < 1) {
      w = Math.max(36, Math.round(w * extraShrink));
      h = Math.max(26, Math.round(h * extraShrink));
      sizeScale *= extraShrink;
    }

    let nextCx = cxNorm * newW;
    let nextCy = cyNorm * newH;
    let alignOverride = undefined;

    if (isWideToVertical) {
      // Split-screen horizontal -> stacked vertical composition (Title top, Hero Avatar bottom)
      if (cxNorm < 0.52) {
        nextCx = newW * 0.5;
        nextCy = clamp(cyNorm * 0.52, 0.08, 0.48) * newH;
        if (layer.type === 'text') alignOverride = 'center';
      } else {
        nextCx = newW * 0.5;
        nextCy = clamp(0.5 + cyNorm * 0.44, 0.52, 0.9) * newH;
      }
    } else if (isVerticalToWide) {
      // Stacked vertical -> split horizontal composition
      if (cyNorm < 0.48) {
        nextCx = newW * 0.28;
        nextCy = clamp(cyNorm * 1.65, 0.14, 0.82) * newH;
        if (layer.type === 'text') alignOverride = 'left';
      } else {
        nextCx = newW * 0.75;
        nextCy = newH * 0.52;
      }
    } else if (isWideToSquare) {
      // Wide 16:9 -> Square 1:1 icon: pull elements gently toward center so nothing clips
      if (layer.type === 'image') {
        nextCx = clamp(cxNorm, 0.28, 0.72) * newW;
        nextCy = clamp(cyNorm, 0.26, 0.72) * newH;
      } else {
        nextCx = clamp(cxNorm * 1.12, 0.24, 0.74) * newW;
        nextCy = clamp(cyNorm, 0.14, 0.86) * newH;
      }
    }

    let x = Math.round(nextCx - w / 2);
    let y = Math.round(nextCy - h / 2);

    // Keep layer safely visible within canvas (allow slight bleed on large images/glows)
    const allowBleedX = layer.type === 'image' || layer.type === 'vfx' ? Math.round(w * 0.18) : Math.round(newW * 0.02);
    const allowBleedY = layer.type === 'image' || layer.type === 'vfx' ? Math.round(h * 0.18) : Math.round(newH * 0.02);
    x = clamp(x, -allowBleedX, Math.max(-allowBleedX, newW - w + allowBleedX));
    y = clamp(y, -allowBleedY, Math.max(-allowBleedY, newH - h + allowBleedY));

    const styled = scaleStyleProps(layer, sizeScale);
    if (alignOverride) styled.align = alignOverride;

    return {
      ...styled,
      x,
      y,
      width: w,
      height: h,
    };
  });

  return {
    ...scene,
    width: newW,
    height: newH,
    layers,
  };
}
