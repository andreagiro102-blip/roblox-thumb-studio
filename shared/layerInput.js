/**
 * Cleans the layer properties an agent sends, and tells it what was changed.
 *
 * Unknown names used to be ignored in silence: a model wrote `bgColor` or `yaw: -22` (degrees), got "ok"
 * back and never learned why the cover looked wrong. Here common synonyms are translated, angles in degrees
 * are converted, values outside their range are clamped, and every correction comes back as a note.
 */
import {
  DEFAULT_RIG_JOINTS,
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HAIR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  CREATURE_TYPES,
  FONTS,
  FRAME_TYPES,
  LAYER_FIELD_GUIDE,
  SHAPE_TYPES,
  TEXT_PATTERN_PRESETS,
  TEXT_STYLE_PRESETS,
  TEXT_WARP_PRESETS,
  VFX_TYPES,
  WORLD_TIMES,
  WORLD_TYPES,
  createDefaultLayer,
} from './sceneCore.js';

const ids = (list) => list.map((item) => item.id);

const ENUMS = {
  rig3d: {
    pose: ids(CHARACTER_POSE_PRESETS),
    expression: ids(CHARACTER_EXPRESSIONS),
    outfit: ids(CHARACTER_OUTFITS),
    hat: ids(CHARACTER_HATS),
    hair: ids(CHARACTER_HAIR),
    eyewear: ids(CHARACTER_EYEWEAR),
    rightProp: ids(CHARACTER_PROPS),
    leftProp: ids(CHARACTER_PROPS),
  },
  world3d: { world: ids(WORLD_TYPES), time: WORLD_TIMES, focus: ['left', 'right', 'center'] },
  creature3d: { creature: ids(CREATURE_TYPES), expression: ['happy', 'angry', 'shocked'] },
  text: { fontFamily: FONTS, warpType: ids(TEXT_WARP_PRESETS), fillPattern: ids(TEXT_PATTERN_PRESETS), align: ['left', 'center', 'right'] },
  badge: { fontFamily: FONTS, badgeStyle: ['slanted', 'pill', 'ribbon', 'burst'] },
  shape: { shapeType: ids(SHAPE_TYPES) },
  frame: { frameType: ids(FRAME_TYPES) },
  vfx: { fxType: ids(VFX_TYPES) },
  image: { robloxType: ['full', 'bust', 'headshot'], objectFit: ['contain', 'cover'] },
};

const COMMON_ALIASES = { w: 'width', h: 'height', left: 'x', top: 'y', angle: 'rotation', rotate: 'rotation', alpha: 'opacity' };
const ALIASES = {
  text: {
    font: 'fontFamily', size: 'fontSize', label: 'text', title: 'text', content: 'text',
    gradientStart: 'fillStart', gradientTop: 'fillStart', colorStart: 'fillStart', gradientMid: 'fillMid',
    gradientEnd: 'fillEnd', gradientBottom: 'fillEnd', colorEnd: 'fillEnd', color2: 'fillEnd',
    outlineColor: 'strokeColor', outlineWidth: 'strokeWidth', depth: 'extrudeDepth', extrusion: 'extrudeDepth',
    extrusionDepth: 'extrudeDepth', extrusionColor: 'extrudeColor', depthColor: 'extrudeColor', highlightColor: 'accentColor',
    pattern: 'fillPattern', warp: 'warpType', textAlign: 'align',
  },
  badge: {
    label: 'text', style: 'badgeStyle', color: 'textColor', fontColor: 'textColor', strokeColor: 'borderColor',
    strokeWidth: 'borderWidth', gradientStart: 'bgStart', gradientEnd: 'bgEnd', bgColorEnd: 'bgEnd', font: 'fontFamily', size: 'fontSize',
  },
  shape: { text: 'label', color: 'fillColor', fill: 'fillColor', bgColor: 'fillColor', borderColor: 'strokeColor', borderWidth: 'strokeWidth', shape: 'shapeType', kind: 'shapeType' },
  vfx: { effect: 'fxType', vfxType: 'fxType', fx: 'fxType', color2: 'secondaryColor', density: 'count' },
  frame: { frame: 'frameType', kind: 'frameType', strength: 'intensity' },
  image: { url: 'src', image: 'src', user: 'robloxUser', username: 'robloxUser', fit: 'objectFit', outlineColor: 'strokeColor', outlineWidth: 'strokeWidth' },
  model3d: { url: 'modelUrl', src: 'modelUrl', format: 'modelFormat', scale: 'zoom' },
  rig3d: {
    prop: 'rightProp', rightHand: 'rightProp', leftHand: 'leftProp', user: 'robloxUser', username: 'robloxUser', face: 'expression',
    glasses: 'eyewear', accessory: 'hat', outlineColor: 'strokeColor', outlineWidth: 'strokeWidth', scale: 'zoom', shirt: 'shirtColor', pants: 'pantsColor', hairStyle: 'hair', hairstyle: 'hair', eyes: 'eyeColor',
  },
  creature3d: { kind: 'creature', species: 'creature', color: 'bodyColor', primaryColor: 'bodyColor', secondaryColor: 'accentColor', scale: 'zoom', outlineColor: 'strokeColor', outlineWidth: 'strokeWidth' },
  world3d: { biome: 'world', theme: 'world', scene: 'world', timeOfDay: 'time', colors: 'palette', side: 'focus' },
  code: { svg: 'html', content: 'html', code: 'html', style: 'css' },
};

/** Properties the engine reads that neither the defaults nor the field guide list. */
const EXTRA_PROPS = ['type', 'id', 'name', 'shadow', 'joints', 'blendMode', 'thickness', 'metalness', 'roughness', 'objectPosition', 'cutoutTolerance', 'glowColor', 'glowBlur', 'fontFamily', 'fontSize'];

const RANGES = Object.fromEntries(
  Object.entries(LAYER_FIELD_GUIDE).map(([type, { keyProps }]) => [
    type,
    Object.fromEntries(
      keyProps
        .map((line) => line.match(/^(\w+) \((-?[\d.]+)\.\.(-?[\d.]+)/))
        .filter(Boolean)
        .map(([, key, min, max]) => [key, [Number(min), Number(max)]])
    ),
  ])
);

const knownCache = new Map();
export function knownProps(type) {
  if (!knownCache.has(type)) {
    const guide = (LAYER_FIELD_GUIDE[type]?.keyProps || []).map((line) => line.match(/^\w+/)[0]);
    knownCache.set(type, new Set([...Object.keys(createDefaultLayer(type)), ...guide, ...EXTRA_PROPS]));
  }
  return knownCache.get(type);
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

const plain = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

/** The allowed value the caller most likely meant, or '' when nothing is close. */
export function closestOption(value, options) {
  const wanted = plain(value);
  if (!wanted) return '';
  const exact = options.find((o) => plain(o) === wanted);
  if (exact) return exact;
  // "Fredoka One, Impact" → Fredoka, "slash" → hero-slash
  const inside = options.filter((o) => plain(o) !== 'none' && (wanted.includes(plain(o)) || (wanted.length > 3 && plain(o).includes(wanted))));
  if (inside.length) return inside.sort((a, b) => plain(b).length - plain(a).length)[0];
  const [best] = options.map((o) => [distance(wanted, plain(o)), o]).sort((a, b) => a[0] - b[0]);
  return best[0] <= Math.max(1, Math.floor(wanted.length / 4)) ? best[1] : '';
}

function mix(hexA, hexB, t) {
  const read = (hex) => {
    const clean = String(hex).replace('#', '');
    const full = clean.length === 3 ? [...clean].map((c) => c + c).join('') : clean.slice(0, 6);
    return /^[0-9a-f]{6}$/i.test(full) ? [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) : null;
  };
  const a = read(hexA);
  const b = read(hexB);
  if (!a || !b) return hexA;
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** One colour for something the engine paints with a gradient: derive the other stops from it. */
function expandSingleColors(type, props, notes) {
  if (type === 'text') {
    const single = props.color ?? props.fill ?? props.textColor ?? props.fillColor;
    for (const key of ['color', 'fill', 'textColor', 'fillColor']) delete props[key];
    const start = props.fillStart;
    const end = props.fillEnd;
    if (single && (start || props.fillMid || end)) notes.push(`"color" ${single} is ignored because fillStart/fillMid/fillEnd are given.`);
    if (single && !start && !props.fillMid && !end) {
      Object.assign(props, { fillStart: mix(single, '#ffffff', 0.6), fillMid: single, fillEnd: mix(single, '#000000', 0.3) });
      notes.push(`text has no single "color": used ${single} for fillStart/fillMid/fillEnd.`);
    } else if (start && end && !props.fillMid) {
      // Otherwise the default gold stays in the middle of a pink or white title
      props.fillMid = single || mix(start, end, 0.45);
    }
  }
  if (type === 'badge') {
    const single = props.bgColor ?? props.backgroundColor ?? props.background ?? props.fillColor;
    for (const key of ['bgColor', 'backgroundColor', 'background', 'fillColor']) delete props[key];
    if (single && !props.bgStart) {
      props.bgStart = single;
      props.bgEnd = props.bgEnd || mix(single, '#000000', 0.35);
      notes.push(`badge background is bgStart/bgEnd: used ${single}.`);
    }
  }
}

function cleanJoints(joints, notes) {
  const names = Object.keys(DEFAULT_RIG_JOINTS);
  const out = {};
  for (const [key, given] of Object.entries(joints)) {
    const value = Number(given);
    if (!names.includes(key) || !Number.isFinite(value)) {
      const near = names.filter((n) => n.toLowerCase().startsWith(key.toLowerCase()));
      notes.push(`joint "${key}" ${names.includes(key) ? 'must be a number' : 'does not exist'}: ignored. Valid: ${(near.length ? near : names).join(', ')}.`);
      continue;
    }
    out[key] = Math.max(-180, Math.min(180, value));
    if (out[key] !== value) notes.push(`joint ${key} ${value} is outside -180..180 degrees: used ${out[key]}.`);
  }
  return out;
}

/**
 * @param type layer type
 * @param input properties sent by the caller (never modified)
 * @returns {{ props: object, notes: string[] }}
 */
export function cleanLayerProps(type, input = {}) {
  const notes = [];
  if (!LAYER_FIELD_GUIDE[type]) return { props: { ...input }, notes };
  const props = { ...input };

  const styleId = type === 'text' && (props.textStyle ?? props.stylePreset ?? props.preset ?? props.style);
  if (styleId) for (const key of ['textStyle', 'stylePreset', 'preset', 'style']) delete props[key];

  const aliases = { ...COMMON_ALIASES, ...ALIASES[type] };
  const known = knownProps(type);
  for (const [alias, real] of Object.entries(aliases)) {
    if (!(alias in props) || known.has(alias)) continue;
    if (!(real in props)) {
      props[real] = props[alias];
      notes.push(`"${alias}" is called "${real}" on ${type} layers: applied.`);
    }
    delete props[alias];
  }
  expandSingleColors(type, props, notes);

  // After the caller's own colors: a style fills the gaps, it does not repaint
  if (styleId) {
    const style = TEXT_STYLE_PRESETS.find((s) => s.id === closestOption(styleId, ids(TEXT_STYLE_PRESETS)));
    if (style) {
      const { id: _id, name: _name, ...look } = style;
      for (const [key, value] of Object.entries(look)) props[key] ??= value;
    } else notes.push(`Unknown text style "${styleId}". Valid: ${ids(TEXT_STYLE_PRESETS).join(', ')}.`);
  }
  if (type === 'world3d' && props.palette !== undefined && !(Array.isArray(props.palette) && props.palette.every((c) => /^#[0-9a-f]{3,8}$/i.test(c)))) {
    delete props.palette;
    notes.push('palette must be a list of hex colors [sky, horizon, ground, blocks, light]: ignored.');
  }
  // Until version 8 hair was one of the hats
  if (type === 'rig3d' && /^(hair|capelli)/i.test(String(props.hat || ''))) {
    props.hair ??= closestOption(String(props.hat).replace(/^\w+[- ]?/, ''), ids(CHARACTER_HAIR)) || 'messy';
    props.hat = 'none';
    if (props.hatColor) props.hairColor ??= props.hatColor;
    notes.push(`hair is not a hat: used hair "${props.hair}".`);
  }
  if (type === 'rig3d' && props.joints) props.joints = cleanJoints(props.joints, notes);

  for (const [key, options] of Object.entries(ENUMS[type] || {})) {
    const value = props[key];
    if (value === undefined || options.includes(value)) continue;
    const match = value === null || value === '' ? '' : closestOption(value, options);
    if (match) {
      props[key] = match;
      notes.push(`${key} "${value}" does not exist: used "${match}".`);
    } else {
      delete props[key];
      notes.push(`${key} "${value}" does not exist and was ignored. Valid: ${options.join(', ')}.`);
    }
  }

  if (['rig3d', 'model3d', 'creature3d'].includes(type)) {
    for (const [key, limit] of [['yaw', Math.PI + 0.02], ['pitch', 1.3], ['roll', 1.3]]) {
      const value = Number(props[key]);
      if (!Number.isFinite(value) || Math.abs(value) <= limit) continue;
      const turn = ((((value + 180) % 360) + 360) % 360) - 180;
      props[key] = Number(((turn * Math.PI) / 180).toFixed(3));
      notes.push(`${key} is in radians: ${value} was read as degrees (${props[key]} rad). 0 faces the viewer.`);
    }
  }

  for (const [key, [min, max]] of Object.entries(RANGES[type] || {})) {
    if (!(key in props) || props[key] === null || props[key] === '') continue;
    const value = Number(props[key]);
    if (!Number.isFinite(value)) {
      delete props[key];
      notes.push(`${key} must be a number: ignored.`);
    } else if (value < min || value > max) {
      props[key] = Math.min(max, Math.max(min, value));
      notes.push(`${key} ${value} is outside ${min}..${max}: used ${props[key]}.`);
    }
  }

  for (const key of Object.keys(props)) {
    // Names starting with _ are private notes of the editor, like the picture before the cutout
    if (known.has(key) || key.startsWith('_')) continue;
    const near = closestOption(key, [...known]);
    delete props[key];
    notes.push(`${type} layers have no "${key}"${near ? ` (did you mean "${near}"?)` : ''}: ignored.`);
  }
  return { props, notes };
}
