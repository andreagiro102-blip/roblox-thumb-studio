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
  { id: 'cyber-arena', label: 'Cyber Arena (PvP / Anime)' },
  { id: 'floating-island', label: 'Sky Island (Simulator / Adventure)' },
  { id: 'volcano-boss', label: 'Volcano Crater (Boss / Lava)' },
  { id: 'neon-obby', label: 'Tower Obby (Parkour / Neon)' },
  { id: 'treasure-vault', label: 'Gold Vault (Tycoon / Cash)' },
];

export const VFX_TYPES = [
  { id: 'glow-orb', label: 'Volumetric Glow Orb' },
  { id: 'sunburst', label: 'Radial God-Rays / Sunburst' },
  { id: 'speedlines', label: 'Action Speedlines' },
  { id: 'embers', label: 'Cinematic Embers / Sparks' },
  { id: 'lightning', label: 'Electric Lightning Arcs' },
  { id: 'bokeh', label: 'Depth Bokeh Particles' },
  { id: 'lens-flare', label: 'Anamorphic Lens Flare' },
  { id: 'vignette', label: 'Cinematic Vignette' },
];

export function uid(prefix = 'layer') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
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
      fov: 46,
      exposure: 1.25,
      fogDensity: 0.022,
      seed: 42,
      ...overrides,
    };
  }

  if (type === 'image') {
    return {
      ...base,
      name: 'Roblox Avatar',
      x: 1080,
      y: 120,
      width: 780,
      height: 860,
      src: '',
      robloxUser: 'KreekCraft',
      robloxType: 'full',
      objectFit: 'contain',
      brightness: 1.06,
      contrast: 1.12,
      saturate: 1.18,
      rimLightColor: '#38e8ff',
      rimLightSize: 28,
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
      height: 280,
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
      extrudeDepth: 12,
      extrudeColor: '#0a0c14',
      skewX: -6,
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
      badgeStyle: 'slanted', // 'pill' | 'slanted' | 'ribbon'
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
  const width = Number(raw.width) || fallbackWidth;
  const height = Number(raw.height) || fallbackHeight;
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
    layers,
  };
}
