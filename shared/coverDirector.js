/**
 * From "what is the game about" to a finished cover: scenery, posed hero, companions, title, badge, effects.
 *
 * Every choice can be given by the caller; whatever is missing is picked from the words of the concept, so a
 * small model that only passes a title and one sentence still gets a coherent picture to refine.
 */
import { cleanLayerProps, closestOption } from './layerInput.js';
import { insertLayer } from './layerOrder.js';
import { setColorGrade } from './sceneOps.js';
import {
  CREATURE_TYPES,
  PRESETS,
  TEXT_STYLE_PRESETS,
  VFX_NATURAL_COLORS,
  VFX_TYPES,
  WORLD_TYPES,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
} from './sceneCore.js';
import { rankByKeywords } from './worldCatalog.js';

/** How the hero looks in each world. Clothes contrast with the scenery, or the character sinks into it. */
const HERO_LOOKS = {
  volcano: { pose: 'running', expression: 'nervous', outfit: 'hoodie', hat: 'hair-spiky', hatColor: '#3b2218', shirtColor: '#12a5ff', shirtAccent: '#ffffff', pantsColor: '#1f2f63', rimLightColor: '#ffd23c' },
  meadow: { pose: 'victory-jump', expression: 'excited', outfit: 'hoodie', hat: 'cap', hatColor: '#ff3d6e', shirtColor: '#ff3d6e', shirtAccent: '#ffffff', pantsColor: '#2456d6', rimLightColor: '#fff3a3' },
  candy: { pose: 'victory-jump', expression: 'excited', outfit: 'jacket', hat: 'headphones', shirtColor: '#7a3dff', shirtAccent: '#ffe14d', pantsColor: '#2b2f77', rimLightColor: '#ffffff' },
  'haunted-hall': { pose: 'running', expression: 'shocked', outfit: 'hoodie', hat: 'cap', hatColor: '#2d5bd1', rightProp: 'flashlight', shirtColor: '#ff7a1a', shirtAccent: '#ffffff', pantsColor: '#2d5bd1', rimLightColor: '#8dffd0' },
  'city-night': { pose: 'hero-idle', expression: 'cool', outfit: 'jacket', hat: 'headphones', eyewear: 'cyber-glasses', shirtColor: '#ff2f8e', shirtAccent: '#22e6ff', pantsColor: '#232a5c', rimLightColor: '#22e6ff' },
  jungle: { pose: 'hero-idle', expression: 'cool', outfit: 'engineer', hat: 'cap', hatColor: '#c96f1e', rightProp: 'pickaxe', shirtColor: '#e8842a', shirtAccent: '#ffe071', pantsColor: '#4a3526', rimLightColor: '#fff0a0' },
  island: { pose: 'flex-rich', expression: 'smug', outfit: 'jacket', hat: 'pirate-hat', hatColor: '#1c1c2b', rightProp: 'sword', shirtColor: '#d92f3a', shirtAccent: '#ffd23c', pantsColor: '#26305e', rimLightColor: '#fff2b0' },
  space: { pose: 'hero-idle', expression: 'cool', outfit: 'armor', hat: 'visor', shirtColor: '#f2f6ff', shirtAccent: '#ff8a2b', pantsColor: '#46508a', rimLightColor: '#7df9ff' },
  vault: { pose: 'flex-rich', expression: 'smug', outfit: 'suit', hat: 'crown', eyewear: 'shades', rightProp: 'cash-stack', shirtColor: '#2453d6', shirtAccent: '#ffffff', pantsColor: '#1b2f75', rimLightColor: '#ffe27a' },
  dojo: { pose: 'hero-slash', expression: 'angry', outfit: 'armor', hat: 'ninja-mask', hatColor: '#1d1f33', rightProp: 'katana', shirtColor: '#28305e', shirtAccent: '#ff3b3b', pantsColor: '#1d2347', rimLightColor: '#ffd9a0' },
  arena: { pose: 'hero-slash', expression: 'angry', outfit: 'armor', hat: 'hair-spiky', hatColor: '#e33b1f', rightProp: 'sword', shirtColor: '#3556d9', shirtAccent: '#ffd23c', pantsColor: '#22306e', rimLightColor: '#ffe27a' },
  factory: { pose: 'flex-rich', expression: 'excited', outfit: 'engineer', hat: 'hard-hat', rightProp: 'cash-stack', shirtColor: '#ff8a1f', shirtAccent: '#fff06a', pantsColor: '#2b4fae', rimLightColor: '#fff2b0' },
  'shop-street': { pose: 'flex-rich', expression: 'excited', outfit: 'classic', hat: 'chef-hat', hatColor: '#ffffff', rightProp: 'pizza', shirtColor: '#e8322b', shirtAccent: '#ffffff', pantsColor: '#2f3f8f', rimLightColor: '#fff2b0' },
  snow: { pose: 'wave', expression: 'happy', outfit: 'hoodie', hat: 'headphones', shirtColor: '#ff5a2b', shirtAccent: '#ffffff', pantsColor: '#27418f', rimLightColor: '#ffffff' },
  'sky-obby': { pose: 'victory-jump', expression: 'excited', outfit: 'hoodie', hat: 'cap', hatColor: '#12a5ff', shirtColor: '#12a5ff', shirtAccent: '#fff06a', pantsColor: '#3b2fa8', rimLightColor: '#fff7c0' },
};

/** Verbs win over the place: "escape the vault" is a chase, not a man showing off money. */
const ACTIONS = [
  { words: ['escape', 'run', 'runner', 'survive', 'survival', 'chase', 'scappa', 'scappi', 'fuggi', 'fuga', 'corri', 'sopravvivi', 'inseguito'], look: { pose: 'running', expression: 'nervous' } },
  { words: ['fight', 'battle', 'war', 'combat', 'boss', 'raid', 'slash', 'pvp', 'combatti', 'combattimento', 'battaglia', 'lotta', 'guerra'], look: { pose: 'hero-slash', expression: 'angry' } },
  { words: ['rich', 'money', 'tycoon', 'billionaire', 'ricco', 'soldi', 'miliardario'], look: { pose: 'flex-rich', expression: 'smug' } },
];
const ARMED = new Set(['sword', 'katana', 'hammer']);
const PET_WORDS = ['pet', 'pets', 'animal', 'animals', 'animali', 'animale', 'cuccioli'];

const hasWord = (text, words) => rankByKeywords([{ id: 'x', keywords: words }], text).length > 0;

/** 2-4 word titles read best on two lines of similar length. Accents and line breaks from the caller win. */
export function splitTitle(title) {
  // An accent on several words becomes one accent per word, so that a line can end between them
  const text = String(title || '')
    .trim()
    .replace(/\[([^\]\n]+)\]/g, (_, words) => words.trim().split(/\s+/).map((w) => `[${w}]`).join(' '));
  if (!text || text.includes('\n')) return text;
  const words = text.split(/\s+/);
  if (words.length === 1) return text;
  let best = null;
  for (let cut = 1; cut < words.length; cut++) {
    const lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    const longest = Math.max(...lines.map((l) => l.replace(/[[\]]/g, '').length));
    if (!best || longest < best.longest) best = { longest, lines };
  }
  return best.lines.join('\n');
}

/** Gives the last line the accent colour unless the caller already marked a word. */
function withAccent(text) {
  if (text.includes('[')) return text;
  const lines = text.split('\n');
  if (lines.length < 2) return text;
  lines[lines.length - 1] = lines[lines.length - 1].split(' ').map((w) => `[${w}]`).join(' ');
  return lines.join('\n');
}

function pickCreatures(spec, brief, world, notes) {
  const options = CREATURE_TYPES.map((c) => c.id);
  if (spec.creatures !== undefined || spec.creature !== undefined) {
    const wanted = [spec.creatures ?? spec.creature].flat().filter((c) => c && c !== 'none');
    return wanted.slice(0, 3).flatMap((name) => {
      const match = closestOption(name, options);
      if (!match) notes.push(`creature "${name}" does not exist. Valid: ${options.join(', ')}.`);
      return match ? [match] : [];
    });
  }
  const named = rankByKeywords(CREATURE_TYPES, brief);
  if (hasWord(brief, PET_WORDS)) return [...new Set([...named.filter((id) => !CREATURE_TYPES.find((c) => c.id === id).scary), 'dragon', 'cat', 'bunny'])].slice(0, 3);
  if (named.length) return named.slice(0, 1);
  return world === 'haunted-hall' ? ['monster'] : [];
}

/** Part of the way from "no grade" to the preset. */
function softened(grade, amount) {
  const neutral = { contrast: 1, saturate: 1, brightness: 1 };
  return Object.fromEntries(Object.entries(grade).map(([key, v]) => [key, typeof v === 'number' ? Math.round(((neutral[key] || 0) + (v - (neutral[key] || 0)) * amount) * 1000) / 1000 : v]));
}

/** `boxes` are fractions of a 16:9 canvas with the hero on the right; `mirror` flips them. */
function place(box, W, H, mirror) {
  const [x, y, w, h] = box;
  return { x: Math.round((mirror ? 1 - x - w : x) * W), y: Math.round(y * H), width: Math.round(w * W), height: Math.round(h * H) };
}

/** An icon is read at 150 px: the hero fills it and the title takes the whole width at the bottom. */
function composeIcon(scene, { chased }) {
  const S = scene.width;
  const set = (id, [x, y, w, h], extra = {}) => {
    const layer = scene.layers.find((l) => l.id === id);
    if (layer) Object.assign(layer, { x: Math.round(x * S), y: Math.round(y * S), width: Math.round(w * S), height: Math.round(h * S) }, extra);
  };
  set('hero', chased ? [0.36, 0.08, 0.64, 0.86] : [0.12, 0.03, 0.76, 0.98]);
  if (chased) set('creature-1', [0, 0.03, 0.58, 0.72]);
  const title = scene.layers.find((l) => l.id === 'title');
  if (title) {
    const lines = title.text.split('\n').map((l) => l.replace(/[[\]]/g, '').length);
    const height = lines.length * 0.2 + 0.04;
    set('title', [0.04, 0.97 - height, 0.92, height], {
      align: 'center',
      fontSize: Math.round(Math.min((S * 0.92) / (Math.max(...lines) * 0.47), (S * height) / (lines.length * 0.95))),
    });
  }
  const fade = scene.layers.find((l) => l.id === 'fade');
  if (fade) fade.frameType = 'bottom-fade';
  scene.layers = scene.layers.filter((l) => l.id !== 'tagline');
}

export function directCover(spec = {}) {
  const notes = [];
  const preset = PRESETS.find((p) => p.id === spec.format) || PRESETS[0];
  // Always composed as a 16:9 cover: icon and vertical come from the same reflow the studio uses
  const W = 1920;
  const H = 1080;
  const brief = [spec.title, spec.concept, spec.tagline, spec.badge].filter(Boolean).join(' ');

  const worldIds = WORLD_TYPES.map((w) => w.id);
  const askedWorld = spec.world ? closestOption(spec.world, worldIds) : '';
  if (spec.world && !askedWorld) notes.push(`world "${spec.world}" does not exist. Valid: ${worldIds.join(', ')}.`);
  const worldId = askedWorld || rankByKeywords(WORLD_TYPES, brief)[0] || 'sky-obby';
  const world = WORLD_TYPES.find((w) => w.id === worldId);

  const styleIds = TEXT_STYLE_PRESETS.map((t) => t.id);
  const style = TEXT_STYLE_PRESETS.find((t) => t.id === (closestOption(spec.textStyle || '', styleIds) || world.textStyle));
  const mirror = spec.heroSide === 'left';
  const seed = Number.isFinite(Number(spec.seed)) ? Math.round(Number(spec.seed)) : 7;

  const creatures = pickCreatures(spec, brief, worldId, notes);
  const chased = creatures.some((id) => CREATURE_TYPES.find((c) => c.id === id).scary || id === 'golem');

  const scene = createEmptyScene(W, H, spec.name || spec.title || 'Copertina Roblox');
  scene.background = { type: 'gradient', color: world.palette[0], gradient: `linear-gradient(180deg, ${world.palette[0]} 0%, ${world.palette[1]} 100%)` };
  const add = (type, props) => {
    const layer = createDefaultLayer(type, props);
    scene.layers = insertLayer(scene.layers, layer, W, H);
    return layer;
  };

  if (spec.backgroundImage) {
    add('image', { id: 'backdrop', name: 'Sfondo', x: 0, y: 0, width: W, height: H, src: spec.backgroundImage, objectFit: 'cover', shadow: { enabled: false } });
  } else {
    const { props, notes: worldNotes } = cleanLayerProps('world3d', { time: spec.time || 'auto', ...(spec.palette ? { palette: spec.palette } : {}) });
    notes.push(...worldNotes);
    add('world3d', { id: 'world', name: `Mondo · ${world.label}`, width: W, height: H, world: worldId, seed, focus: mirror ? 'left' : 'right', ...props });
  }

  // Keeps the letters readable without hiding the scenery that sits behind them
  add('frame', { id: 'fade', name: 'Ombra per il testo', x: 0, y: 0, width: W, height: H, frameType: mirror ? 'side-fade-right' : 'side-fade-left', color: '#060814', intensity: 0.42 });

  const fx = [spec.vfx ?? world.vfx].flat().filter((v) => v && v !== 'none').slice(0, 2);
  fx.forEach((name, i) => {
    const fxType = closestOption(name, VFX_TYPES.map((v) => v.id));
    if (!fxType) return notes.push(`vfx "${name}" does not exist.`);
    add('vfx', {
      id: `fx-${i + 1}`,
      name: `Effetto · ${fxType}`,
      x: 0,
      y: 0,
      width: W,
      height: H,
      fxType,
      ...(VFX_NATURAL_COLORS[fxType] ? {} : { color: world.palette[4], secondaryColor: '#ffffff' }),
      intensity: 0.55,
      seed,
    });
  });

  // Companions and pursuers. A pursuer looms behind the hero, pets stand in front of it
  creatures.forEach((id, i) => {
    const kind = CREATURE_TYPES.find((c) => c.id === id);
    const looming = kind.scary || id === 'golem';
    const box = looming ? [0.4, 0.07, 0.38, 0.84] : [[0.475, 0.5, 0.22, 0.45], [0.775, 0.54, 0.21, 0.42], [0.31, 0.72, 0.14, 0.27]][i];
    add('creature3d', {
      id: `creature-${i + 1}`,
      name: `Creatura · ${kind.label}`,
      ...place(box, W, H, mirror),
      creature: id,
      ...(spec.creatureColor && i === 0 ? { bodyColor: spec.creatureColor } : {}),
      yaw: (looming || i === 1 ? -0.3 : 0.35) * (mirror ? -1 : 1),
      rimLightColor: kind.accent,
      ...(looming ? { rimLightSize: 34, strokeWidth: 0 } : {}),
    });
  });

  if (spec.hero !== false && spec.heroImage) {
    add('image', { id: 'hero', name: 'Protagonista', ...place([0.52, 0.04, 0.46, 0.95], W, H, mirror), src: spec.heroImage, rimLightColor: world.palette[4], rimLightSize: 26, strokeWidth: 7 });
  } else if (spec.hero !== false) {
    const look = { ...HERO_LOOKS[worldId] };
    const action = ACTIONS.find((a) => hasWord(brief, a.words));
    if (action) Object.assign(look, action.look);
    // First the caller's words, with their aliases, then the gaps: the other way round the defaults would win
    const asked = cleanLayerProps('rig3d', spec.hero || {});
    notes.push(...asked.notes);
    if (chased && !asked.props.pose) Object.assign(look, look.pose === 'hero-slash' ? {} : { pose: 'running', expression: 'shocked' });
    Object.assign(look, asked.props);
    // A raised weapon needs a pose that swings it, and a slash needs a weapon
    if (look.pose === 'hero-slash' && !ARMED.has(look.rightProp) && !asked.props.rightProp) look.rightProp = 'sword';
    if (ARMED.has(look.rightProp)) look.propColor ??= '#e4efff';
    if (look.pose === 'running' && !asked.props.rightProp && ['cash-stack', 'pizza', 'pickaxe'].includes(look.rightProp)) look.rightProp = 'none';
    const box = chased ? [0.6, 0.12, 0.4, 0.9] : creatures.length ? [0.55, 0.05, 0.42, 0.93] : [0.52, 0.06, 0.46, 1];
    const hero = add('rig3d', { name: 'Protagonista', ...place(box, W, H, mirror), rimLightSize: 18, strokeWidth: 7, ...look, id: 'hero' });
    // The poses look towards a title on the left. Pointing is about a real direction: never mirrored
    if (mirror && asked.props.yaw === undefined && !/^point-/.test(look.pose)) hero.flipX = true;
  }

  if (spec.badge) {
    add('badge', {
      id: 'badge',
      name: 'Etichetta',
      ...place([0.045, 0.075, Math.min(0.36, 0.1 + String(spec.badge).length * 0.0155), 0.105], W, H, false),
      ...(mirror ? { x: Math.round(W * 0.6) } : {}),
      text: spec.badge,
      ...cleanLayerProps('badge', { bgColor: spec.badgeColor || '#ff3347', borderColor: '#ffffff' }).props,
    });
  }
  if (spec.title) {
    // A title asked in one color stays in that color; otherwise the last line gets the accent
    const text = spec.titleColor ? splitTitle(spec.title) : withAccent(splitTitle(spec.title));
    const paint = spec.titleColor ? { ...cleanLayerProps('text', { color: spec.titleColor }).props, accentColor: '#ffffff' } : {};
    const lines = text.split('\n');
    const longest = Math.max(...lines.map((l) => l.replace(/[[\]]/g, '').length));
    const maxW = chased ? 0.45 : 0.53;
    const top = spec.badge ? 0.215 : 0.14;
    const height = Math.min(0.62, lines.length * 0.25 + 0.08) - (spec.tagline ? 0.04 : 0);
    const { id: _id, name: _name, ...look } = style;
    add('text', {
      ...look,
      ...paint,
      id: 'title',
      name: 'Titolo',
      ...place([0.02, top, maxW, height], W, H, false),
      ...(mirror ? { x: Math.round(W * (1 - 0.02 - maxW)) } : {}),
      text,
      fontFamily: closestOption(spec.fontFamily || '', ['Lilita One', 'Titan One', 'Fredoka', 'Bangers', 'Luckiest Guy', 'Bungee', 'Montserrat', 'Rubik', 'Oswald']) || 'Lilita One',
      fontSize: Math.round(Math.min((W * maxW) / (longest * 0.47), (H * height) / (lines.length * 0.95))),
      strokeWidth: 24,
      outerStrokeWidth: 7,
      extrudeDepth: 20,
    });
    if (spec.tagline) {
      const line = String(spec.tagline);
      add('text', {
        id: 'tagline',
        name: 'Sottotitolo',
        ...place([0.04, top + height + 0.015, 0.42, 0.13], W, H, false),
        ...(mirror ? { x: Math.round(W * 0.54) } : {}),
        text: line,
        fontFamily: 'Lilita One',
        fontSize: Math.round(Math.min(100, (W * 0.42) / (line.length * 0.56))),
        fillStart: '#ffffff',
        fillMid: '#ffffff',
        fillEnd: '#dbe7ff',
        strokeColor: '#0a0c14',
        strokeWidth: 14,
        outerStrokeWidth: 0,
        extrudeDepth: 8,
        warpType: 'none',
        sparkles: false,
      });
    }
  }

  setColorGrade(scene, { preset: spec.colorGrade || world.grade });
  // The worlds are already lit for their mood: a full grade on top crushes the shadows and burns the sky
  if (!spec.backgroundImage && !spec.colorGrade) scene.colorGrade = softened(scene.colorGrade, 0.4);
  const finished = normalizeScene(scene);
  const sized = preset.width === W && preset.height === H ? finished : reflowSceneToSize(finished, preset.width, preset.height);
  if (preset.width === preset.height) composeIcon(sized, { chased });
  const choices = {
    world: spec.backgroundImage ? 'your image' : worldId,
    textStyle: style.id,
    creatures,
    hero: (({ pose, expression, outfit, hat, rightProp } = {}) => ({ pose, expression, outfit, hat, rightProp }))(sized.layers.find((l) => l.id === 'hero')),
    seed,
  };
  return { scene: normalizeScene(sized), choices, notes };
}
