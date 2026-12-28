/**
 * From "what is the game about" to a finished cover: scenery, posed hero, companions, title, badge, effects.
 *
 * Every choice can be given by the caller; whatever is missing is picked from the words of the concept, so a
 * small model that only passes a title and one sentence still gets a coherent picture to refine.
 */
import { cleanLayerProps, closestOption } from './layerInput.js';
import { insertLayer, moveBelow } from './layerOrder.js';
import { setColorGrade } from './sceneOps.js';
import {
  COLOR_GRADE_PRESETS,
  CREATURE_TYPES,
  FONTS,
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
import { estimateLayerVisualBounds } from './visualBoundsEstimator.js';
import { rankByKeywords, settledWorld } from './worldCatalog.js';

const SKIN = { fair: '#f7cba6', tan: '#dd9c6b', brown: '#a9683f', dark: '#7a4628' };

/** How the hero looks in each world. Clothes contrast with the scenery, or the character sinks into it. */
const HERO_LOOKS = {
  volcano: { pose: 'running', expression: 'nervous', outfit: 'hoodie', hair: 'spiky', hairColor: '#ffd23f', eyeColor: '#1f9be0', skinColor: SKIN.fair, shirtColor: '#0f9bff', shirtAccent: '#ffffff', pantsColor: '#24346e', rimLightColor: '#ff8a2a' },
  meadow: { pose: 'wave', expression: 'excited', outfit: 'hoodie', hair: 'messy', hairColor: '#7a3d1d', hat: 'cap', hatColor: '#ff3d5e', eyeColor: '#38a838', skinColor: SKIN.fair, shirtColor: '#ff3d5e', shirtAccent: '#ffffff', pantsColor: '#2a57d8', rimLightColor: '#fff0b0' },
  candy: { pose: 'reach', expression: 'excited', outfit: 'hoodie', hair: 'ponytail', hairColor: '#ff7ac8', eyeColor: '#a04dff', skinColor: SKIN.fair, shirtColor: '#7a3dff', shirtAccent: '#ffe14d', pantsColor: '#3542a8', rimLightColor: '#ffffff' },
  'haunted-hall': { pose: 'running', expression: 'shocked', outfit: 'hoodie', hair: 'messy', hairColor: '#8a4a20', eyeColor: '#4aa3ff', rightProp: 'flashlight', skinColor: SKIN.fair, shirtColor: '#ff8a1f', shirtAccent: '#ffffff', pantsColor: '#2d5bd1', rimLightColor: '#7dffcf' },
  'city-night': { pose: 'reach', expression: 'cool', outfit: 'jacket', hair: 'spiky', hairColor: '#f4f6ff', eyewear: 'none', eyeColor: '#ff2f8e', skinColor: SKIN.fair, shirtColor: '#ff2f8e', shirtAccent: '#22e6ff', pantsColor: '#2b3270', rimLightColor: '#22e6ff' },
  jungle: { pose: 'hero-idle', expression: 'cool', outfit: 'jacket', hair: 'messy', hairColor: '#3b2218', eyeColor: '#59b33a', hat: 'cap', hatColor: '#e0982c', rightProp: 'pickaxe', skinColor: SKIN.brown, shirtColor: '#f0872a', shirtAccent: '#7a3f16', pantsColor: '#3466b8', rimLightColor: '#fff0a0' },
  island: { pose: 'wave', expression: 'excited', outfit: 'jacket', hair: 'messy', hairColor: '#ffd76a', eyeColor: '#1fa36a', skinColor: SKIN.tan, shirtColor: '#ff4b2b', shirtAccent: '#ffe14d', pantsColor: '#2b4fae', rimLightColor: '#fff2b0' },
  space: { pose: 'reach', expression: 'excited', outfit: 'armor', hair: 'spiky', hairColor: '#ff8a2b', eyeColor: '#37d5ff', skinColor: SKIN.fair, shirtColor: '#f2f6ff', shirtAccent: '#ff8a2b', pantsColor: '#5a66a8', rimLightColor: '#7df9ff' },
  vault: { pose: 'flex-rich', expression: 'smug', outfit: 'suit', hair: 'messy', hairColor: '#e8b64a', eyeColor: '#2f8fe0', hat: 'none', rightProp: 'cash-stack', skinColor: SKIN.fair, shirtColor: '#2453d6', shirtAccent: '#ff3347', pantsColor: '#2348b8', rimLightColor: '#ffe27a' },
  dojo: { pose: 'power-up', expression: 'angry', outfit: 'jacket', hair: 'spiky', hairColor: '#ffe14d', eyeColor: '#1fb6a8', skinColor: SKIN.fair, shirtColor: '#1f7bff', shirtAccent: '#ffffff', pantsColor: '#26407f', rimLightColor: '#ffd9a0' },
  arena: { pose: 'hero-slash', expression: 'angry', outfit: 'armor', hair: 'spiky', hairColor: '#e8321f', eyeColor: '#ffb020', rightProp: 'sword', skinColor: SKIN.tan, shirtColor: '#3556d9', shirtAccent: '#ffd23c', pantsColor: '#2b3f94', rimLightColor: '#ffe27a' },
  factory: { pose: 'flex-rich', expression: 'excited', outfit: 'engineer', hair: 'messy', hairColor: '#5a3018', eyeColor: '#2f8fe0', hat: 'hard-hat', hatColor: '#ffc928', rightProp: 'cash-stack', skinColor: SKIN.brown, shirtColor: '#ff7a1f', shirtAccent: '#fff06a', pantsColor: '#2b4fae', rimLightColor: '#fff2b0' },
  'shop-street': { pose: 'wave', expression: 'excited', outfit: 'jacket', hair: 'messy', hairColor: '#5a2d16', eyeColor: '#3f9a3f', skinColor: SKIN.tan, shirtColor: '#7a3dff', shirtAccent: '#ffe14d', pantsColor: '#2f4aa8', rimLightColor: '#fff2b0' },
  snow: { pose: 'wave', expression: 'happy', outfit: 'hoodie', hair: 'long', hairColor: '#e2542a', eyeColor: '#1fa3c9', hat: 'headphones', skinColor: SKIN.fair, shirtColor: '#ff5a2b', shirtAccent: '#ffffff', pantsColor: '#2a4aa8', rimLightColor: '#ffffff' },
  'sky-obby': { pose: 'victory-jump', expression: 'excited', outfit: 'hoodie', hair: 'messy', hairColor: '#ffcf4a', eyeColor: '#2f8fe0', skinColor: SKIN.brown, shirtColor: '#ff3d8b', shirtAccent: '#fff06a', pantsColor: '#3b46c8', rimLightColor: '#fff7c0' },
  racetrack: { pose: 'reach', expression: 'cool', outfit: 'racer', hair: 'spiky', hairColor: '#ffd23f', eyeColor: '#1f9be0', skinColor: SKIN.fair, shirtColor: '#2453ff', shirtAccent: '#ffffff', pantsColor: '#2453d6', rimLightColor: '#fff2c0' },
  stadium: { pose: 'victory-jump', expression: 'excited', outfit: 'jersey', hair: 'spiky', hairColor: '#3b2218', eyeColor: '#2f8fe0', skinColor: SKIN.tan, shirtColor: '#e8222f', shirtAccent: '#ffffff', pantsColor: '#ffffff', shoeColor: '#1a1d2b', rimLightColor: '#fff2c0' },
  runway: { pose: 'glam', expression: 'smug', outfit: 'dress', hair: 'long', hairColor: '#ffd76a', eyeColor: '#a04dff', hat: 'crown', hatColor: '#ffcf3a', skinColor: SKIN.fair, shirtColor: '#19b8ff', shirtAccent: '#ffe27a', pantsColor: '#f7cba6', rimLightColor: '#ffd0f4' },
  farm: { pose: 'flex-rich', expression: 'excited', outfit: 'overalls', hair: 'messy', hairColor: '#b5561f', eyeColor: '#38a838', hat: 'straw-hat', hatColor: '#f2c14e', rightProp: 'carrot', skinColor: SKIN.fair, shirtColor: '#e8322b', shirtAccent: '#2f62d8', pantsColor: '#2f62d8', rimLightColor: '#fff0b0' },
  prison: { pose: 'running', expression: 'nervous', outfit: 'prisoner', hair: 'messy', hairColor: '#5a2d16', eyeColor: '#3f9a3f', skinColor: SKIN.fair, shirtColor: '#ff7a14', shirtAccent: '#ffffff', pantsColor: '#ff7a14', rimLightColor: '#ffe0a0' },
  wasteland: { pose: 'aim', expression: 'angry', outfit: 'tactical', hair: 'messy', hairColor: '#4a2c1c', eyeColor: '#2f8fe0', hat: 'none', rightProp: 'blaster', skinColor: SKIN.fair, shirtColor: '#e8452b', shirtAccent: '#2b3142', pantsColor: '#34508f', rimLightColor: '#f0ff9a' },
  arcane: { pose: 'hero-idle', expression: 'cool', outfit: 'hoodie', hair: 'long', hairColor: '#e8e4ff', eyeColor: '#1fb6d8', hat: 'witch-hat', hatColor: '#d8324a', rightProp: 'staff', propColor: '#5ff0ff', skinColor: SKIN.fair, shirtColor: '#d8324a', shirtAccent: '#ffcf3a', pantsColor: '#3a2a80', rimLightColor: '#d9c4ff' },
};

/** Lettering that belongs to the place. */
const FONT_BY_WORLD = { racetrack: 'Russo One', stadium: 'Bangers', runway: 'Titan One', prison: 'Russo One', 'haunted-hall': 'Creepster', 'city-night': 'Russo One', space: 'Russo One', dojo: 'Bangers', arena: 'Bangers', candy: 'Titan One', meadow: 'Titan One' };

/** Verbs win over the place: "escape the vault" is a chase, not a man showing off money. The first that matches decides. */
const ACTIONS = [
  { words: ['gun', 'guns', 'shoot', 'shooter', 'shooting', 'fps', 'sniper', 'blaster', 'weapon', 'weapons', 'pistola', 'pistole', 'armi', 'spara', 'spari', 'sparatutto'], look: { pose: 'aim', expression: 'angry', rightProp: 'blaster' } },
  { words: ['heist', 'steal', 'rob', 'robber', 'robbery', 'thief', 'ruba', 'rubi', 'rapina', 'ladro'], look: { pose: 'running', expression: 'smug', rightProp: 'cash-stack' } },
  { words: ['escape', 'survive', 'survival', 'chase', 'chased', 'hide', 'scappa', 'scappi', 'scappare', 'fuggi', 'fuga', 'sopravvivi', 'inseguito', 'evadi', 'nascondino', 'nasconditi', 'nascondi', 'sopravvivere'], look: { pose: 'running', expression: 'nervous' } },
  { words: ['dance', 'dancing', 'dancer', 'dancers', 'balla', 'ballo', 'ballare', 'danza', 'ballerina'], look: { pose: 'glam', expression: 'excited' } },
  { words: ['basketball', 'volleyball', 'pallacanestro', 'canestro', 'pallavolo'], look: { pose: 'victory-jump', expression: 'excited' } },
  { words: ['soccer', 'football', 'striker', 'calcio', 'pallone'], inStadium: ['goal', 'goals', 'gol', 'kick', 'segna', 'segni'], look: { pose: 'power-kick', expression: 'excited', rightProp: 'football' } },
  { words: ['snowball', 'snowballs', 'slap', 'slaps', 'punch', 'punches', 'boxing', 'boxe', 'pugni', 'pugno', 'schiaffi', 'schiaffo', 'palle di neve'], look: { pose: 'power-up', expression: 'angry', rightProp: 'none' } },
  { words: ['fight', 'fights', 'fighting', 'battles', 'battle', 'battlegrounds', 'war', 'combat', 'boss', 'raid', 'slash', 'pvp', 'defense', 'defend', 'enemies', 'combatti', 'combattimento', 'battaglia', 'lotta', 'guerra', 'difendi', 'difesa', 'nemici'], look: { pose: 'hero-slash', expression: 'angry' } },
  { words: ['run', 'runner', 'running', 'faster', 'speed', 'corri', 'correre', 'veloce', 'velocita'], look: { pose: 'running', expression: 'excited' } },
  { words: ['rich', 'money', 'tycoon', 'billionaire', 'ricco', 'soldi', 'miliardario'], look: { pose: 'flex-rich', expression: 'smug' } },
];
/** What the hero is decides the clothes, whatever the place. The first that matches decides. */
const COSTUMES = [
  { words: ['pirate', 'pirates', 'pirata', 'pirati'], look: { outfit: 'jacket', hair: 'long', hairColor: '#6b2f16', hat: 'pirate-hat', hatColor: '#23233a', rightProp: 'sword', shirtColor: '#e0323c', shirtAccent: '#ffcf3a', pantsColor: '#2c3a78', pose: 'hero-slash', expression: 'smug' } },
  { words: ['ninja', 'ninjas', 'samurai', 'shinobi'], look: { outfit: 'armor', hat: 'ninja-mask', hatColor: '#26294a', eyeColor: '#ff3b3b', rightProp: 'katana', skinColor: SKIN.tan, shirtColor: '#30397a', shirtAccent: '#ff3b3b', pantsColor: '#2a3268', pose: 'hero-slash', expression: 'angry' } },
  { words: ['superhero', 'superheroes', 'hero', 'heroes', 'superpowers', 'supereroe', 'supereroi', 'eroe', 'eroi', 'superpoteri'], unless: ['anime', 'manga'], look: { outfit: 'superhero', hair: 'messy', hairColor: '#2b1a14', hat: 'none', skinColor: SKIN.fair, shirtColor: '#1f6bff', shirtAccent: '#ff2f3f', pantsColor: '#1f6bff', shoeColor: '#d8222f', pose: 'reach', expression: 'cool' } },
  { words: ['prison', 'prisoner', 'prisoners', 'jail', 'jailbreak', 'inmate', 'prigione', 'carcere', 'detenuto', 'detenuti'], look: { outfit: 'prisoner', hat: 'none', shirtColor: '#ff7a14', shirtAccent: '#ffffff', pantsColor: '#ff7a14' } },
  { words: ['police', 'cop', 'cops', 'policeman', 'polizia', 'poliziotto'], look: { outfit: 'tactical', hat: 'police-cap', hair: 'messy', shirtColor: '#3f7be0', shirtAccent: '#1c2547', pantsColor: '#26346e', pose: 'point-left', expression: 'cool' } },
  { words: ['football', 'soccer', 'striker', 'goalkeeper', 'basketball', 'volleyball', 'pallacanestro', 'canestro', 'pallavolo', 'calcio', 'calciatore', 'pallone'], look: { outfit: 'jersey', hair: 'spiky', hat: 'none', shirtColor: '#e8222f', shirtAccent: '#ffffff', pantsColor: '#ffffff', shoeColor: '#1a1d2b' } },
  { words: ['race', 'racing', 'racer', 'racers', 'kart', 'karts', 'supercar', 'supercars', 'driver', 'drift', 'corse', 'pilota'], worlds: ['racetrack', 'city-night'], look: { outfit: 'racer', shirtColor: '#2453ff', shirtAccent: '#ffffff', pantsColor: '#2453d6' } },
  { words: ['zombie', 'zombies', 'soldier', 'soldiers', 'army', 'military', 'soldato', 'soldati', 'esercito'], look: { outfit: 'tactical', shirtColor: '#e8452b', shirtAccent: '#2b3142', pantsColor: '#34508f' } },
  { words: ['fishing', 'fisherman', 'pesca', 'pescatore', 'pescare'], look: { outfit: 'overalls', hat: 'straw-hat', hatColor: '#f2c14e', hair: 'messy', hairColor: '#6b2f16', rightProp: 'fish', shirtColor: '#ff5a2b', shirtAccent: '#1f8f9a', pantsColor: '#1f8f9a', pose: 'flex-rich', expression: 'excited' } },
  { words: ['farm', 'farmer', 'farming', 'harvest', 'crops', 'fattoria', 'contadino', 'raccolto', 'orto'], look: { outfit: 'overalls', hat: 'straw-hat', hatColor: '#f2c14e', hair: 'messy', hairColor: '#b5561f', rightProp: 'carrot', shirtColor: '#e8322b', shirtAccent: '#2f62d8', pantsColor: '#2f62d8', pose: 'flex-rich', expression: 'excited' } },
  { words: ['fashion', 'dress', 'princess', 'queen', 'runway', 'catwalk', 'makeup', 'moda', 'sfilata', 'principessa', 'regina', 'vestito', 'vestiti'], look: { outfit: 'dress', hair: 'long', hairColor: '#ffd76a', hat: 'crown', hatColor: '#ffcf3a', shirtColor: '#19b8ff', shirtAccent: '#ffe27a', pantsColor: '#f7cba6', skinColor: SKIN.fair, pose: 'glam', expression: 'smug' } },
  { words: ['wizard', 'wizards', 'witch', 'magic', 'mage', 'spell', 'spells', 'mago', 'maghi', 'strega', 'magia', 'incantesimi'], look: { outfit: 'hoodie', hat: 'witch-hat', hatColor: '#d8324a', hair: 'long', hairColor: '#e8e4ff', rightProp: 'staff', propColor: '#5ff0ff', skinColor: SKIN.fair, shirtColor: '#d8324a', shirtAccent: '#ffcf3a', pantsColor: '#3a2a80', pose: 'hero-idle', expression: 'cool' } },
  { words: ['singer', 'music', 'concert', 'idol', 'karaoke', 'cantante', 'musica', 'concerto'], look: { outfit: 'jacket', rightProp: 'microphone', propColor: '#ff2f8e', pose: 'wave', expression: 'excited' } },
  { words: ['pizza', 'pizzeria'], look: { outfit: 'apron', hat: 'chef-hat', hatColor: '#ffffff', rightProp: 'pizza', shirtColor: '#e8322b', shirtAccent: '#ffffff', pose: 'flex-rich', expression: 'excited' } },
  { words: ['chef', 'restaurant', 'ristorante', 'cook', 'cooking', 'bakery', 'burger', 'cucina', 'cucini', 'cuoco'], look: { outfit: 'apron', hat: 'chef-hat', hatColor: '#ffffff', shirtColor: '#e8322b', shirtAccent: '#ffffff', pose: 'flex-rich', expression: 'excited' } },
  { words: ['knight', 'knights', 'warrior', 'gladiator', 'cavaliere', 'cavalieri', 'guerriero', 'gladiatore'], look: { outfit: 'armor', hat: 'none', rightProp: 'sword', pose: 'hero-slash', expression: 'angry' } },
  { words: ['astronaut', 'astronauta', 'astronauti'], look: { outfit: 'racer', hat: 'helmet', hatColor: '#f2f6ff', shirtColor: '#f2f6ff', shirtAccent: '#ff8a2b' } },
  { words: ['mine', 'mining', 'miner', 'miners', 'miniera', 'minatore', 'minatori'], look: { outfit: 'engineer', hat: 'hard-hat', hatColor: '#ffc928', rightProp: 'pickaxe', shirtColor: '#ff7a1f', shirtAccent: '#fff06a', pantsColor: '#2b4fae', pose: 'flex-rich', expression: 'excited' } },
  { words: ['doctor', 'doctors', 'nurse', 'hospital', 'dottore', 'dottori', 'medico', 'infermiera', 'ospedale'], notIn: ['haunted-hall'], look: { outfit: 'jacket', hat: 'none', shirtColor: '#f4f8ff', shirtAccent: '#ff3347', pantsColor: '#2f9fd8', pose: 'wave', expression: 'happy' } },
  { words: ['firefighter', 'firefighters', 'fireman', 'pompiere', 'pompieri'], look: { outfit: 'engineer', hat: 'hard-hat', hatColor: '#ffc928', shirtColor: '#e8322b', shirtAccent: '#fff06a', pantsColor: '#2b3270', pose: 'reach', expression: 'cool' } },
  { words: ['king', 'kingdom', 're', 'regno'], look: { hat: 'crown', hatColor: '#ffcf3a' } },
];
/** Other seeds change the pose too, when nothing in the brief asks for one. */
const LIVELY = ['victory-jump', 'reach', 'wave', 'running'];

/** People for the worlds that ask for no costume: two games in the same place should not share their hero. */
const CAST = [
  { hair: 'spiky', hairColor: '#ffd23f', eyeColor: '#1f9be0', skinColor: SKIN.fair, shirtColor: '#0f9bff', shirtAccent: '#ffffff', pantsColor: '#24346e' },
  { hair: 'ponytail', hairColor: '#ff7ac8', eyeColor: '#a04dff', skinColor: SKIN.fair, shirtColor: '#7a3dff', shirtAccent: '#ffe14d', pantsColor: '#3542a8' },
  { hair: 'messy', hairColor: '#3b2218', eyeColor: '#7a4a1f', skinColor: SKIN.brown, shirtColor: '#ffb81f', shirtAccent: '#ffffff', pantsColor: '#2b4fae' },
  { hair: 'long', hairColor: '#e2542a', eyeColor: '#1fa36a', skinColor: SKIN.fair, shirtColor: '#12b886', shirtAccent: '#ffffff', pantsColor: '#2b3270' },
  { hair: 'bob', hairColor: '#352a55', eyeColor: '#ff2f8e', skinColor: SKIN.tan, shirtColor: '#ff2f8e', shirtAccent: '#22e6ff', pantsColor: '#3b46c8' },
  { hair: 'messy', hairColor: '#f4f6ff', eyeColor: '#2f8fe0', skinColor: SKIN.tan, shirtColor: '#ff4b2b', shirtAccent: '#ffe14d', pantsColor: '#26407f' },
];
const CAST_WORLDS = new Set(['volcano', 'meadow', 'candy', 'haunted-hall', 'city-night', 'snow', 'sky-obby', 'shop-street', 'dojo']);

/** [hue 0..360, how much of a colour it is 0..1] */
function hueOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return [0, 0];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d];
}

/** The world's own hero or one of the cast whose shirt stands out from that scenery; the title decides which. */
function castFor(world, title) {
  const scenery = world.palette.slice(1, 4).map(hueOf).filter(([, strength]) => strength > 0.35);
  const standsOut = CAST.filter((c) => scenery.every(([h]) => Math.abs(((hueOf(c.shirtColor)[0] - h + 540) % 360) - 180) > 38));
  let hash = 7;
  for (const ch of String(title || '').toLowerCase().replace(/[^a-z0-9]/g, '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = hash % (standsOut.length + 1);
  return pick ? standsOut[pick - 1] : {};
}

const FIGHT = ACTIONS.find((a) => a.words.includes('fight'));
const SHOOT = ACTIONS[0];
const ARMED = new Set(['sword', 'katana', 'hammer']);
/** Not blades, but good to swing: a wizard fights with the staff. */
const SWUNG = new Set([...ARMED, 'staff', 'pickaxe']);
/** They make sense only with the feet in the picture. */
const WHOLE_BODY = new Set(['running', 'victory-jump', 'flying-kick', 'power-kick']);

/**
 * Top of the hair and sole of the lowest foot in each pose, as fractions of the layer box. Measured with
 * `measureHero` of tests/browser/cover.html, tousled hair and the lens below; hats and other hair add CROWN.
 */
const FRAME = {
  'hero-idle': [-0.037, 0.957], 'point-left': [-0.061, 0.96], 'point-right': [-0.073, 0.96], 'shocked-omg': [0.011, 0.956], 'victory-jump': [-0.036, 0.895],
  running: [-0.109, 0.887], 'flex-rich': [-0.002, 0.956], 'hero-slash': [-0.088, 0.988], shrug: [-0.008, 0.954], 'holding-two-hands': [-0.065, 0.965],
  thinking: [-0.07, 0.953], wave: [-0.004, 0.954], reach: [-0.112, 0.959], 'power-up': [-0.053, 0.982], 'flying-kick': [-0.003, 0.785], 'power-kick': [-0.002, 0.945],
  aim: [-0.074, 0.964], glam: [-0.023, 0.951],
};
const CROWN = { 'pirate-hat': -0.11, 'chef-hat': -0.165, 'witch-hat': -0.165, 'straw-hat': -0.01, cap: 0.03, crown: -0.055, helmet: 0.01, 'police-cap': -0.045, 'ninja-mask': 0, 'hard-hat': -0.02 };
/** The long tip of a wizard hat goes where the head leans: up when it bends forward, sideways when it tilts. */
const WITCH_TIP = {
  'point-left': -0.205, 'point-right': -0.14, 'shocked-omg': -0.065, 'victory-jump': -0.105, running: -0.235, 'flex-rich': -0.11, 'hero-slash': -0.237, shrug: -0.145,
  'holding-two-hands': -0.2, thinking: -0.157, wave: -0.136, reach: -0.17, 'power-up': -0.2, 'flying-kick': -0.115, 'power-kick': -0.13, aim: -0.145, glam: -0.138,
};

/** Box height and y (fractions of the canvas) that put the top of the head at `head`; a whole figure ends at `feet`. */
export function frameHero(look, { height, head = 0.035, feet = null }) {
  const [top, sole] = FRAME[look.pose] || FRAME['hero-idle'];
  const crown = top + ((look.hat === 'witch-hat' ? WITCH_TIP[look.pose] : undefined) ?? CROWN[look.hat] ?? (look.hair === 'spiky' ? -0.072 : !look.hair || look.hair === 'none' ? 0.04 : 0));
  const h = feet === null ? height : Math.min(height, (feet - head) / (sole - crown));
  return { y: head - crown * h, height: h };
}

const PET_WORDS = ['pet', 'pets', 'animal', 'animals', 'animali', 'animale', 'cuccioli'];

const hasWord = (text, words) => rankByKeywords([{ id: 'x', keywords: words }], text).length > 0;

/** Every way to break a title into two or three lines. */
function titleSplits(title) {
  const words = String(title || '').trim().replace(/\[([^\]\n]+)\]/g, (_, group) => group.trim().split(/\s+/).map((w) => `[${w}]`).join(' ')).split(/\s+/);
  if (words.length < 2 || words.length > 8 || String(title).trim().includes('\n')) return [];
  const join = (...groups) => groups.map((g) => g.join(' ')).join('\n');
  return words.slice(1).flatMap((_, i) => [
    join(words.slice(0, i + 1), words.slice(i + 1)),
    ...words.slice(i + 2).map((__, j) => join(words.slice(0, i + 1), words.slice(i + 1, i + 2 + j), words.slice(i + 2 + j))),
  ]);
}

/** Two lines of similar length, or three when two would be too long to read. Accents and line breaks from the caller win. */
export function splitTitle(title) {
  // An accent on several words becomes one accent per word, so that a line can end between them
  const text = String(title || '')
    .trim()
    .replace(/\[([^\]\n]+)\]/g, (_, words) => words.trim().split(/\s+/).map((w) => `[${w}]`).join(' '));
  if (!text || text.includes('\n')) return text;
  const words = text.split(/\s+/);
  if (words.length === 1 || words.length > 40) return text;
  const splits = [];
  const add = (...groups) => {
    const lines = groups.map((group) => group.join(' '));
    splits.push({ lines, longest: Math.max(...lines.map((l) => l.replace(/[[\]]/g, '').length)) });
  };
  for (let a = 1; a < words.length; a++) {
    add(words.slice(0, a), words.slice(a));
    for (let b = a + 1; b < words.length; b++) add(words.slice(0, a), words.slice(a, b), words.slice(b));
  }
  const best = (count) => splits.filter((s) => s.lines.length === count).sort((x, y) => x.longest - y.longest)[0];
  const [two, three] = [best(2), best(3)];
  return (three && two.longest > 12 && three.longest < two.longest * 0.8 ? three : two).lines.join('\n');
}

/** Gives the last line the accent colour unless the caller already marked a word. */
function withAccent(text) {
  if (text.includes('[')) return text;
  const lines = text.split('\n');
  if (lines.length < 2) return text;
  lines[lines.length - 1] = lines[lines.length - 1].split(' ').map((w) => `[${w}]`).join(' ');
  return lines.join('\n');
}

/** `inStadium` words count only there; `unless`, `worlds` and `notIn` say where a rule does not hold. */
const holds = (rule, text, world) =>
  (hasWord(text, rule.words) || (world === 'stadium' && Boolean(rule.inStadium) && hasWord(text, rule.inStadium))) &&
  !(rule.unless && hasWord(text, rule.unless)) && (!rule.worlds || rule.worlds.includes(world)) && !rule.notIn?.includes(world);

const FLEES = ['escape', 'hide', 'chased', 'survive', 'steal', 'rob', 'robber', 'heist', 'scappa', 'scappi', 'scappare', 'fuggi', 'fuga', 'evadi', 'inseguito', 'nasconditi', 'nascondi', 'ruba', 'rubi', 'rapina'];
const CATCHES = ['chase', 'catch', 'arrest', 'insegui', 'cattura', 'catturi', 'arresta', 'arresti'];

const kindOf = (id) => CREATURE_TYPES.find((c) => c.id === id);
/** Monsters and giants stand behind the hero; everybody else is a friend. */
const looms = (id) => Boolean(kindOf(id).big || kindOf(id).scary);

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
  const named = rankByKeywords(CREATURE_TYPES, brief).filter((id) => id !== 'car' || world === 'racetrack' || world === 'city-night');
  if (hasWord(brief, PET_WORDS)) return [...new Set([...named.filter((id) => !looms(id)), 'dragon', 'cat', 'bunny'])].slice(0, 3);
  if (named.length) return named.slice(0, 1);
  // A mystery has a culprit, not a beast
  if (hasWord(brief, ['murder', 'killer', 'detective', 'mystery', 'omicidio', 'assassino', 'mistero']) && !hasWord(brief, ['horror', 'scary', 'haunted', 'infestata', 'infestato', 'paura'])) return [];
  return { 'haunted-hall': ['monster'], wasteland: ['zombie'] }[world] || [];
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

/** Same fractions as FRAME, across: hand or prop on the left, middle of the head, hand on the right. */
const SPAN = {
  'hero-idle': [0.1, 0.485, 0.84], 'point-left': [0.06, 0.55, 0.79], 'point-right': [0.21, 0.465, 0.94], 'shocked-omg': [0.23, 0.56, 0.83], 'victory-jump': [0.13, 0.48, 0.83],
  running: [0.21, 0.44, 0.76], 'flex-rich': [0.11, 0.515, 0.8], 'hero-slash': [0.08, 0.445, 0.89], shrug: [0.08, 0.455, 0.87], 'holding-two-hands': [0.18, 0.465, 0.77],
  thinking: [0.22, 0.52, 0.79], wave: [0.11, 0.47, 0.85], reach: [0.09, 0.55, 0.84], 'power-up': [0.06, 0.48, 0.9], 'flying-kick': [0.06, 0.415, 0.87], 'power-kick': [0.09, 0.44, 0.95],
  aim: [0.1, 0.515, 0.86], glam: [0.2, 0.525, 0.86],
};
const REACH = { staff: 0.01, pickaxe: -0.035, football: -0.2, blaster: -0.18, carrot: 0.05, fish: -0.03, sword: 0, katana: -0.05, hammer: 0.045, microphone: 0.03 };

/** `flipped` when the picture is mirrored and the pose is not: pointing keeps its direction. */
function spanOf(hero, flipped = false) {
  const [far, head, right] = SPAN[hero?.pose] || SPAN['hero-idle'];
  const left = Math.min(far, hero?.pose === 'power-kick' && hero.rightProp === 'football' ? -0.11 : REACH[hero?.rightProp] ?? far);
  return flipped ? { left: 1 - right, head: 1 - head, right: 1 - left } : { left, head, right };
}
const keepsSide = (pose) => /^point-/.test(pose || '');

/** Left and right end of each creature from the middle of its box, in box heights. */
const CREATURE_SPAN = {
  cat: [-0.35, 0.35], dog: [-0.37, 0.37], bunny: [-0.33, 0.33], dragon: [-0.49, 0.51], unicorn: [-0.33, 0.33], slime: [-0.51, 0.49], monster: [-0.5, 0.47],
  ghost: [-0.55, 0.6], robot: [-0.39, 0.41], golem: [-0.51, 0.49], zombie: [-0.43, 0.38], dino: [-0.42, 0.49], shark: [-0.58, 0.55], car: [-0.68, 0.41],
};

/** Centre of the box, in fractions of the width, that keeps both hands in the picture; `size` is its height in the same unit. */
function keepInside(centre, span, size) {
  const air = 0.02 * (span.right - span.left) * size;
  const [low, high] = [-air - (span.left - 0.5) * size, 1 + air - (span.right - 0.5) * size];
  return low > high ? (low + high) / 2 : Math.min(high, Math.max(low, centre));
}

/** The widest box around `centre` that stays in the picture: the audit, without a browser, takes the box for the figure. */
const boxAround = (centre, widest = 0.9) => {
  const width = Math.min(widest, Math.max(0.2, 2 * Math.min(centre, 1 - centre)));
  return [centre - width / 2, width];
};

/** An icon is read at 150 px: the hero fills it and the title takes the whole width at the bottom. */
function composeIcon(scene, { chased, mirror, freeText }) {
  const { set, setCreature, setTitle } = arranger(scene, mirror);
  const hero = scene.layers.find((l) => l.id === 'hero');
  const creature = scene.layers.find((l) => l.id === 'creature-1');
  const vehicle = creature?.creature === 'car';
  const pets = !chased && creature;
  const title = setTitle({ bottom: 0.965, tallest: vehicle ? 0.31 : pets ? 0.33 : 0.4, freeText });
  const span = spanOf(hero, mirror && keepsSide(hero?.pose));
  /** Head at `at`, moved or made smaller until hands and prop are inside too: what the hand holds tells the game. */
  const stand = (at, { height, head }) => {
    const frame = frameHero(hero || {}, { height: Math.min(height, 1.04 / (span.right - span.left)), head });
    const centre = keepInside(at - (span.head - 0.5) * frame.height, span, frame.height);
    const [x, width] = boxAround(centre);
    set('hero', [x, frame.y, width, frame.height]);
  };
  if (vehicle) {
    stand(0.56, { height: 0.98, head: 0.03 });
    setCreature(1, 0.4, (title?.top ?? 0.9) - 0.5, 0.72);
    setCreature(2, 0.86, (title?.top ?? 0.9) - 0.26, 0.32);
    scene.layers = scene.layers.filter((l) => l.id !== 'creature-3');
  } else if (pets) {
    // The friends look out from behind the title, one on each side
    const floor = (title?.top ?? 0.86) + 0.12;
    stand(0.5, { height: 0.94, head: 0.03 });
    setCreature(1, 0.2, floor - 0.47, 0.48);
    setCreature(2, 0.8, floor - 0.46, 0.47);
    scene.layers = scene.layers.filter((l) => l.id !== 'creature-3');
  } else if (chased) {
    stand(0.69, { height: 0.94, head: 0.07 });
    const [left, right] = CREATURE_SPAN[creature?.creature] || [-0.5, 0.5];
    const height = Math.min(0.84, 0.8 / (right - left));
    setCreature(1, 0.2, (CREATURE_TOP[creature?.creature] || 0) * height, height);
    scene.layers = scene.layers.filter((l) => !/^creature-[23]$/.test(l.id));
  } else {
    const height = ARMED.has(hero?.rightProp) ? 1.04 : 1.18;
    stand(0.5, { height, head: 0.035 });
  }
  const fade = scene.layers.find((l) => l.id === 'fade');
  if (fade) fade.frameType = 'bottom-fade';
  scene.layers = scene.layers.filter((l) => l.id !== 'tagline');
}

/** Phone shape: title across the top, below it the whole figure as large as the width allows. */
function composeVertical(scene, { chased, mirror, freeText }) {
  const { set, setCreature, setTitle } = arranger(scene, mirror);
  const ratio = scene.width / scene.height;
  const hero = scene.layers.find((l) => l.id === 'hero');
  const creature = scene.layers.find((l) => l.id === 'creature-1');
  const vehicle = creature?.creature === 'car';
  const pets = !chased && creature;
  const top = scene.layers.some((l) => l.id === 'badge') ? 0.13 : 0.06;
  let title = setTitle({ top, tallest: 0.25, freeText });
  const span = spanOf(hero, mirror && keepsSide(hero?.pose));
  const feet = pets ? 0.91 : 0.95;
  const from = (title?.bottom ?? 0.05) + 0.012;
  // A wide pose is shorter: what is left over goes above the title and between title and hair
  const widest = (1.04 * ratio) / (span.right - span.left);
  const full = frameHero(hero || {}, { height: Math.min(widest, chased ? 0.53 : 0.8), head: from, feet });
  const [, sole] = FRAME[hero?.pose] || FRAME['hero-idle'];
  const slack = Math.max(0, feet - (full.y + sole * full.height));
  if (!chased && title && slack > 0.03) title = setTitle({ top: top + slack * 0.35, tallest: 0.25, freeText });
  const size = full.height / ratio;
  const centre = keepInside(chased ? 2 : 0.5 - ((span.left + span.right) / 2 - 0.5) * size, span, size);
  const [x, width] = boxAround(centre);
  set('hero', [x, full.y + slack * (chased ? 1 : 0.75), width, full.height]);
  if (chased) setCreature(1, 0.25, from - 0.02 + (CREATURE_TOP[creature?.creature] || 0) * 0.5, 0.62, true);
  else if (vehicle) setCreature(1, 0.5, 0.5, 0.5);
  if (chased || vehicle) {
    setCreature(2, 0.2, 0.72, 0.24);
    setCreature(3, 0.82, 0.77, 0.19);
  }
  else {
    setCreature(1, 0.22, 0.665, 0.29);
    setCreature(2, 0.78, 0.675, 0.28);
    setCreature(3, 0.5, 0.79, 0.19);
  }
  set('badge', [0.28, 0.05, 0.44, 0.06]);
  // The title has the sky to itself: a shadow down one side would only dirty the picture
  scene.layers = scene.layers.filter((l) => l.id !== 'fade');
}

/** What sticks out above the box: long ears, horns, claws in the air. */
const CREATURE_TOP = { monster: 0.1, bunny: 0.19, unicorn: 0.2, cat: 0.06, dragon: 0.04, dino: 0.02 };

/** Moves layers in fractions of the canvas. */
function arranger(scene, mirror) {
  const { width: W, height: H } = scene;
  const set = (id, [x, y, w, h], extra = {}) => {
    const layer = scene.layers.find((l) => l.id === id);
    if (layer) Object.assign(layer, { x: Math.round((mirror ? 1 - x - w : x) * W), y: Math.round(y * H), width: Math.round(w * W), height: Math.round(h * H) }, extra);
  };
  /** Title across the picture, its ink at `top` or ending at `bottom` and never over `tallest`. Returns where the ink is. */
  const setTitle = ({ top, bottom, tallest, freeText }) => {
    const title = scene.layers.find((l) => l.id === 'title');
    if (!title) return null;
    const strokeWidth = Math.round(W * 0.024);
    const extrudeDepth = Math.round(W * 0.016);
    const width = Math.round(W * 0.93 - strokeWidth + 2 * Math.max(24, strokeWidth + extrudeDepth + 14));
    Object.assign(title, { align: 'center', strokeWidth, extrudeDepth, letterSpacing: Math.round(W * 0.003), width, x: Math.round((W - width) / 2), y: 0 });
    const tilt = Math.abs(Math.sin((title.rotation * Math.PI) / 180));
    /** The tallest box whose letters still fit: with one more pixel they would pass the limit. */
    const fit = (text) => {
      const longest = Math.max(1, ...text.split('\n').map((l) => l.replace(/[[\]]/g, '').length));
      const probe = { ...title, text, fontSize: Math.round((W * 0.93) / (longest * 0.47)) };
      let [low, high] = [48, Math.round(H * tallest * 2)];
      const ink = (height) => estimateLayerVisualBounds({ ...probe, height });
      const tall = (box) => box.height + box.width * tilt;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (tall(ink(mid)) <= H * tallest) low = mid;
        else high = mid;
      }
      const box = ink(low);
      return { text, fontSize: probe.fontSize, height: low, box, tall: tall(box), area: box.width * box.height };
    };
    // Another shape of picture may want other line breaks: the ones that give the largest letters win
    const first = fit(title.text);
    const best = freeText ? freeText.map(fit).reduce((a, b) => (b.area > a.area * 1.12 ? b : a), first) : first;
    const inkTop = top === undefined ? bottom * H - best.tall : top * H;
    Object.assign(title, { text: best.text, fontSize: best.fontSize, height: best.height, y: Math.round(inkTop + best.tall / 2 - (best.box.y + best.box.height / 2)) });
    return { top: inkTop / H, bottom: (inkTop + best.tall) / H };
  };
  /** Creature `i` around `at`, `y` and `h` as in `set`: smaller or moved when a wing or a wheel would leave the picture. */
  const setCreature = (i, at, y, h, looms = false) => {
    const layer = scene.layers.find((l) => l.id === `creature-${i}`);
    if (!layer) return;
    const [left, right] = CREATURE_SPAN[layer.creature] || [-0.5, 0.5];
    const height = Math.min(h, ((1.04 / (right - left)) * W) / H);
    const [x, width] = boxAround(keepInside(at, { left: left + 0.5, right: right + 0.5 }, (height * H) / W));
    set(layer.id, [x, looms ? y : y + (h - height) * 0.5, width, height]);
  };
  return { set, setCreature, setTitle };
}

/** How close the camera steps for each pose: what comes towards the viewer grows. */
const LENS = { reach: 0.85, 'flying-kick': 0.75, running: 0.55, 'hero-slash': 0.6, 'power-up': 0.5, 'power-kick': 0.7, aim: 0.7 };

const MAX_TITLE = 80;

export function directCover(input = {}) {
  const notes = [];
  const spec = { ...input };
  // Brackets and spaces alone leave nothing to draw
  if (!String(spec.title ?? '').replace(/[[\]\s]/g, '')) spec.title = '';
  if (String(spec.title).length > MAX_TITLE) {
    spec.title = String(spec.title).slice(0, MAX_TITLE);
    notes.push(`The title was cut at ${MAX_TITLE} characters: nobody can read a longer one on a cover.`);
  }
  const formats = PRESETS.map((p) => p.id);
  const shape = { '16x9': 'thumb-16-9', '16-9': 'thumb-16-9', '1x1': 'icon-1-1', '1-1': 'icon-1-1', '9x16': 'vertical-9-16', '9-16': 'vertical-9-16' }[String(spec.format || '').replace(':', 'x')];
  const preset = PRESETS.find((p) => p.id === (shape || closestOption(spec.format || '', formats))) || PRESETS[0];
  if (spec.format && !shape && preset.id !== spec.format) notes.push(`format "${spec.format}" does not exist: used "${preset.id}". Valid: ${formats.join(', ')}.`);
  // Always composed as a 16:9 cover: icon and vertical come from the same reflow the studio uses
  const W = 1920;
  const H = 1080;
  const brief = [spec.title, spec.concept, spec.tagline, spec.badge].filter(Boolean).join(' ');

  const worldIds = WORLD_TYPES.map((w) => w.id);
  // "tropical" or "beach" are not names of worlds, but say well enough which one
  const askedWorld = spec.world ? closestOption(spec.world, worldIds) || rankByKeywords(WORLD_TYPES, String(spec.world).slice(0, 60))[0] : '';
  if (spec.world && !askedWorld) notes.push(`world "${spec.world}" does not exist. Valid: ${worldIds.join(', ')}.`);
  const worldId = askedWorld || rankByKeywords(WORLD_TYPES, brief)[0] || 'sky-obby';
  const settled = askedWorld && !spec.backgroundImage ? settledWorld(brief) : null;
  if (settled && settled !== askedWorld) {
    notes.push(`The words of the brief suggest the world "${settled}": unless the user asked for "${askedWorld}", create the cover again without "world".`);
  }
  const world = WORLD_TYPES.find((w) => w.id === worldId);

  /** The nearest valid name; an unknown one is reported with the names that exist. */
  const known = (field, value, options) => {
    const match = value ? closestOption(value, options) : '';
    if (value && !match) notes.push(`${field} "${String(value).slice(0, 40)}" does not exist. Valid: ${options.join(', ')}.`);
    return match;
  };
  const styleIds = TEXT_STYLE_PRESETS.map((t) => t.id);
  const styleId = known('textStyle', spec.textStyle, styleIds) || world.textStyle;
  const style = TEXT_STYLE_PRESETS.find((t) => t.id === styleId);
  const mirror = spec.heroSide === 'left';
  const seed = Number.isFinite(Number(spec.seed)) ? Math.round(Number(spec.seed)) : 7;

  // Two pursuers would stand in the same place, one inside the other
  const picked = pickCreatures(spec, brief, worldId, notes);
  // The one that decides the composition comes first: the pursuer, then the vehicle, then the friends
  const rank = (id) => (looms(id) ? 0 : kindOf(id).vehicle ? 1 : 2);
  const creatures = picked.filter((id, i) => !looms(id) || picked.findIndex(looms) === i).sort((a, b) => rank(a) - rank(b));
  if (creatures.length < picked.length) notes.push(`Only one big creature fits behind the hero: kept "${creatures.find(looms)}". Add others with add_layer.`);
  // An animal alone in a fight is the enemy, not a pet
  const vehicle = creatures.some((id) => CREATURE_TYPES.find((c) => c.id === id).vehicle);
  const hostile = creatures.length === 1 && !vehicle && !hasWord(brief, PET_WORDS) && hasWord(brief, [...FIGHT.words, ...SHOOT.words]);
  // A raised blade needs room between the two faces
  const fighting = hasWord(brief, [...FIGHT.words, ...SHOOT.words]);
  const chased = hostile || creatures.some(looms);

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
  add('frame', { id: 'fade', name: 'Ombra per il testo', x: 0, y: 0, width: W, height: H, frameType: mirror ? 'side-fade-right' : 'side-fade-left', color: '#060814', intensity: world.palette[1] > '#a' ? 0.16 : 0.34 });

  const fx = [spec.vfx ?? world.vfx].flat().filter((v) => v && v !== 'none').slice(0, 2);
  fx.forEach((name, i) => {
    const fxType = known('vfx', name, VFX_TYPES.map((v) => v.id));
    if (!fxType) return;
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
    const looming = hostile || looms(id);
    // Place among the friends, whoever leads the scene
    const friend = i - creatures.filter((c) => rank(c) < 2).length;
    const box = kind.vehicle ? [0.03, 0.27, 0.62, 0.86] : looming ? id === 'zombie' ? [fighting ? 0.25 : 0.31, 0.0, 0.5, 1.1] : [fighting ? 0.3 : 0.35, 0.085, 0.48, 0.93] : [[0.385, 0.52, 0.27, 0.5], [0.735, 0.53, 0.26, 0.49], [0.245, 0.7, 0.17, 0.31]][friend];
    add('creature3d', {
      id: `creature-${i + 1}`,
      name: `Creatura · ${kind.label}`,
      ...place(box, W, H, mirror),
      creature: id,
      ...(spec.creatureColor && id === picked[0] ? { bodyColor: spec.creatureColor } : {}),
      yaw: (kind.vehicle ? -0.55 : looming || friend === 1 ? -0.3 : 0.35) * (mirror ? -1 : 1),
      rimLightColor: looming ? kind.accent : HERO_LOOKS[worldId].rimLightColor,
      lens: looming || kind.vehicle ? 0.6 : 0.25,
      ...(hostile ? { expression: 'angry' } : {}),
    });
  });

  let handFull = false;
  let aiming = false;
  if (spec.hero !== false && spec.heroImage) {
    add('image', { id: 'hero', name: 'Protagonista', ...place([0.52, 0.04, 0.46, 0.95], W, H, mirror), src: spec.heroImage, rimLightColor: world.palette[4], rimLightSize: 14, strokeWidth: 0 });
  } else if (spec.hero !== false) {
    const look = { ...HERO_LOOKS[worldId], ...(CAST_WORLDS.has(worldId) ? castFor(world, spec.title) : {}) };
    // "Run your restaurant" is about managing it
    const deeds = brief.replace(/\brun(ning)?\s+(?=(your|my|our|an?)\b)/gi, 'manage ');
    const action = ACTIONS.find((a) => holds(a, deeds, worldId));
    // Who runs away or steals has the police behind, not its uniform on
    const flees = hasWord(brief, FLEES);
    const costume = COSTUMES.find((c) => holds(c, brief, worldId) && !(c.look.hat === 'police-cap' && flees));
    // Clothes of a trade replace what the place put in the hands
    if (costume) Object.assign(look, { rightProp: 'none' }, costume.look);
    if (action) {
      // A sword already in the hand is right for a fight, the pose of the trade is not for a chase
      const { rightProp, ...rest } = action.look;
      Object.assign(look, rest);
      if (rightProp && (rightProp === 'none' || rest.pose === 'aim' || !ARMED.has(look.rightProp))) look.rightProp = rightProp;
      // Among the stars nobody fights with a sword, unless the trade gave one
      if (action === FIGHT && worldId === 'space' && !ARMED.has(look.rightProp)) Object.assign(look, SHOOT.look);
    }
    else if (LIVELY.includes(look.pose) && seed !== 7) look.pose = LIVELY[Math.abs(seed) % LIVELY.length];
    if (costume?.look.hat === 'police-cap' && hasWord(brief, CATCHES)) Object.assign(look, { pose: 'running', expression: 'angry' });
    // First the caller's words, with their aliases, then the gaps: the other way round the defaults would win
    const asked = cleanLayerProps('rig3d', spec.hero || {});
    notes.push(...asked.notes);
    if (chased && !asked.props.pose) Object.assign(look, ['hero-slash', 'aim'].includes(look.pose) ? {} : { pose: 'running', expression: 'shocked' });
    // Swung, a staff leaves the picture: its owner casts standing
    if (look.pose === 'hero-slash' && look.rightProp === 'staff') look.pose = 'hero-idle';
    Object.assign(look, asked.props);
    if (look.pose === 'aim' && !asked.props.rightProp) look.rightProp = 'blaster';
    // Legs thrown wide would come out of the skirt
    if (look.outfit === 'dress' && WHOLE_BODY.has(look.pose) && !asked.props.pose) look.pose = chased || look.expression === 'nervous' ? 'shocked-omg' : 'glam';
    if (look.outfit === 'prisoner' && look.hat === 'police-cap' && !asked.props.hat) look.hat = 'none';
    // A raised weapon needs a pose that swings it, and a slash needs a weapon
    if (look.pose === 'hero-slash' && !SWUNG.has(look.rightProp) && !asked.props.rightProp) look.rightProp = 'sword';
    if (ARMED.has(look.rightProp)) look.propColor ??= '#e4efff';
    if (look.pose === 'running' && !asked.props.rightProp && !action?.look.rightProp && ['cash-stack', 'pizza', 'pickaxe', 'carrot', 'fish', 'microphone', 'blaster'].includes(look.rightProp)) look.rightProp = 'none';
    if (look.pose === 'aim' && look.rightProp === 'blaster') look.propColor ??= '#ffb81f';
    // Alone, the hero comes forward and leaves the picture at the knees: the face grows by a third.
    // With friends or a monster the whole figure stays in, standing on the same ground
    const whole = WHOLE_BODY.has(look.pose);
    const [x, width, height] = chased ? [0.61, 0.4, 0.86] : vehicle ? [0.55, 0.44, 0.98] : creatures.length ? [0.53, 0.42, 0.96] : whole ? [0.5, 0.5, 1.1] : [0.51, 0.47, look.pose === 'aim' ? 0.98 : 1.18];
    const frame = frameHero(look, chased ? { height, head: 0.09, feet: 0.99 } : creatures.length ? { height, feet: 0.985 } : { height, feet: whole ? 0.99 : null });
    const box = [x, frame.y, width, frame.height];
    // A full hand needs room beside the title
    if (look.rightProp !== 'none' && look.rightProp && !chased) box[0] += { aim: 0.06, 'power-kick': 0.03 }[look.pose] ?? (ARMED.has(look.rightProp) ? 0.015 : 0.035);
    // Stretched arms and legs stay in the picture, whatever pose was asked
    const span = spanOf(look, mirror && keepsSide(look.pose));
    const size = (box[3] * H) / W;
    [box[0], box[2]] = boxAround(keepInside(box[0] + width / 2, span, size), width);
    aiming = look.pose === 'aim';
    handFull = Boolean(look.rightProp && look.rightProp !== 'none');
    const hero = add('rig3d', { name: 'Protagonista', ...place(box, W, H, mirror), lens: LENS[look.pose] ?? 0.4, ...look, id: 'hero' });
    // Pets stand in front of the hero, a pursuer behind
    scene.layers = moveBelow(scene.layers, 'hero', creatures.map((_, i) => `creature-${i + 1}`).slice(chased ? 1 : 0));
    // The poses look towards a title on the left. Pointing is about a real direction: never mirrored
    if (mirror && asked.props.yaw === undefined && !keepsSide(look.pose)) hero.flipX = true;
  }

  if (spec.badge) {
    add('badge', {
      id: 'badge',
      name: 'Etichetta',
      ...place([0.045, 0.075, Math.min(0.36, 0.1 + String(spec.badge).length * 0.0155), 0.105], W, H, false),
      ...(mirror ? { x: Math.round(W * 0.72) } : {}),
      text: spec.badge,
      ...cleanLayerProps('badge', { bgColor: spec.badgeColor || '#ff3347', borderColor: '#ffffff' }).props,
    });
  }
  if (spec.title) {
    // A title asked in one color stays in that color; otherwise the last line gets the accent
    const text = spec.titleColor ? splitTitle(spec.title) : withAccent(splitTitle(spec.title));
    const paint = spec.titleColor ? { ...cleanLayerProps('text', { color: spec.titleColor }).props, accentColor: '#ffffff' } : {};
    const lines = text.split('\n');
    const longest = Math.max(1, ...lines.map((l) => l.replace(/[[\]]/g, '').length));
    const maxW = chased ? (fighting ? 0.37 : 0.42) : aiming ? 0.42 : handFull ? 0.48 : creatures.length ? 0.5 : 0.52;
    const top = spec.badge ? 0.19 : 0.09;
    const height = Math.min(0.68, lines.length * 0.28 + 0.08) - (spec.tagline ? 0.06 : 0);
    const { id: _id, name: _name, ...look } = style;
    add('text', {
      ...look,
      ...paint,
      id: 'title',
      name: 'Titolo',
      ...place([0.02, top, maxW, height], W, H, false),
      ...(mirror ? { x: Math.round(W * (1 - 0.02 - maxW)), align: 'right' } : {}),
      text,
      fontFamily: known('fontFamily', spec.fontFamily, FONTS) || FONT_BY_WORLD[worldId] || 'Lilita One',
      justify: true,
      rotation: mirror ? 3 : -3,
      fontSize: Math.round(Math.min((W * maxW) / (longest * 0.47), (H * height) / (lines.length * 0.95))),
      strokeWidth: 30,
      outerStrokeWidth: 0,
      extrudeDepth: 22,
      lineHeight: 0.94,
      letterSpacing: 5,
      glowBlur: 0,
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

  const askedGrade = known('colorGrade', spec.colorGrade, COLOR_GRADE_PRESETS.map((g) => g.id));
  setColorGrade(scene, { preset: askedGrade || world.grade });
  // The worlds are already lit for their mood: a full grade on top crushes the shadows and burns the sky
  if (!spec.backgroundImage && !askedGrade) scene.colorGrade = softened(scene.colorGrade, 0.4);
  const finished = normalizeScene(scene);
  const sized = preset.width === W && preset.height === H ? finished : reflowSceneToSize(finished, preset.width, preset.height);
  const freeText = titleSplits(spec.title).map((text) => (spec.titleColor ? text : withAccent(text)));
  if (preset.width === preset.height) composeIcon(sized, { chased, mirror, freeText });
  else if (preset.height > preset.width) composeVertical(sized, { chased, mirror, freeText });
  const left = creatures.filter((_, i) => !sized.layers.some((l) => l.id === `creature-${i + 1}`));
  if (left.length && (spec.creatures ?? spec.creature) !== undefined) notes.push(`An icon has no room for ${left.join(', ')}: add it with add_layer if it matters.`);
  const choices = {
    world: spec.backgroundImage ? 'your image' : worldId,
    textStyle: style.id,
    creatures,
    hero: (({ pose, expression, outfit, hat, rightProp } = {}) => ({ pose, expression, outfit, hat, rightProp }))(sized.layers.find((l) => l.id === 'hero')),
    seed,
  };
  return { scene: normalizeScene(sized), choices, notes };
}
