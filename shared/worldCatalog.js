/**
 * Generated 3D scenery (`world3d`) and creatures (`creature3d`): ids, palettes and the words that suggest them.
 * Plain data, shared by the browser engine, the server and the agents' tools.
 *
 * `palette` is [sky top, sky bottom, ground, main blocks, accent light].
 * `keywords` are matched against the game concept, in English and Italian.
 */
export const WORLD_TYPES = [
  { id: 'volcano', label: 'Vulcano e lava', palette: ['#2a0a12', '#ff6a1f', '#2b1a1c', '#4a2c2a', '#ff7a18'], textStyle: 'lava-boss', grade: 'lava-inferno', vfx: 'embers', keywords: ['volcano', 'lava', 'magma', 'inferno', 'fire', 'hell', 'vulcano', 'fuoco'] },
  { id: 'meadow', label: 'Prato soleggiato', palette: ['#2f9bff', '#c9f1ff', '#58c93b', '#8a5a33', '#ffe14d'], textStyle: 'comic-yellow', grade: 'pet-candy', vfx: 'star-sparkles', keywords: ['pet', 'pets', 'animal', 'farm', 'garden', 'meadow', 'zoo', 'simulator', 'animali', 'fattoria', 'giardino', 'prato', 'simulatore'] },
  { id: 'candy', label: 'Mondo di caramelle', palette: ['#ff8fd0', '#ffe3f4', '#ff9fd8', '#8ee7ff', '#fff36b'], textStyle: 'bubblegum-pet', grade: 'pet-candy', vfx: 'confetti', keywords: ['candy', 'sweet', 'cake', 'dessert', 'cute', 'ice cream', 'caramelle', 'dolci', 'torta', 'gelato'] },
  { id: 'haunted-hall', label: 'Corridoio infestato', palette: ['#05070f', '#16233a', '#1b1f2a', '#2c3546', '#7dffb0'], textStyle: 'horror-blood', grade: 'horror-cold', vfx: 'ground-fog', keywords: ['horror', 'haunted', 'scary', 'ghost', 'school', 'hospital', 'asylum', 'nightmare', 'monster', 'backrooms', 'paura', 'fantasma', 'fantasmi', 'scuola', 'ospedale', 'mostro', 'mostri', 'incubo'] },
  { id: 'city-night', label: 'Città al neon', palette: ['#0a0726', '#6a1fb0', '#15152b', '#27264d', '#22e6ff'], textStyle: 'neon-vapor', grade: 'cyber-neon', vfx: 'bokeh', keywords: ['city', 'heist', 'cyber', 'neon', 'street', 'car', 'race', 'racing', 'drift', 'gang', 'police', 'hero', 'roleplay', 'citta', 'auto', 'gara', 'corsa', 'polizia'] },
  { id: 'jungle', label: 'Giungla con rovine', palette: ['#0f5a4a', '#c8f27a', '#2f7d32', '#6d7a5a', '#ffd84a'], textStyle: 'emerald-cash', grade: 'vibrant-roblox', vfx: 'god-rays', keywords: ['jungle', 'forest', 'survival', 'dinosaur', 'dino', 'temple', 'adventure', 'explore', 'giungla', 'foresta', 'sopravvivenza', 'tempio', 'avventura'] },
  { id: 'island', label: 'Isola tropicale', palette: ['#1583ff', '#a6f0ff', '#f6d78b', '#9b6a3c', '#fff07a'], textStyle: 'pirate-sunset', grade: 'golden-hour', vfx: 'lens-flare', keywords: ['island', 'tropical', 'beach', 'ocean', 'sea', 'pirate', 'fish', 'fishing', 'boat', 'fruit', 'treasure', 'isola', 'spiaggia', 'mare', 'pirata', 'pirati', 'pesca', 'barca', 'frutto', 'tesoro'] },
  { id: 'space', label: 'Pianeta alieno', palette: ['#050217', '#35106e', '#4b3a78', '#6f5bb0', '#7df9ff'], textStyle: 'cyber-ice', grade: 'cyber-neon', vfx: 'star-sparkles', keywords: ['space', 'galaxy', 'alien', 'planet', 'rocket', 'star', 'moon', 'spazio', 'galassia', 'alieno', 'pianeta', 'razzo', 'luna'] },
  { id: 'vault', label: 'Caveau pieno d’oro', palette: ['#0d1020', '#2b3350', '#1f2536', '#4b5873', '#ffcf3a'], textStyle: 'gold-mythic', grade: 'golden-hour', vfx: 'money-rain', keywords: ['vault', 'bank', 'money', 'rich', 'gold', 'rob', 'prison', 'jail', 'escape room', 'caveau', 'rapina', 'banca', 'soldi', 'ricco', 'oro', 'prigione'] },
  { id: 'dojo', label: 'Dojo al tramonto', palette: ['#5a1033', '#ffb26b', '#7a4a35', '#a3262e', '#ffd9a0'], textStyle: 'blood-moon', grade: 'anime-pop', vfx: 'speedlines', keywords: ['ninja', 'samurai', 'dojo', 'anime', 'katana', 'kung', 'martial', 'legend', 'legends', 'naruto', 'spada', 'leggenda'] },
  { id: 'arena', label: 'Arena da battaglia', palette: ['#141c4a', '#ff9a4d', '#c79a63', '#8f6f52', '#ff4d3a'], textStyle: 'royal-anime', grade: 'anime-pop', vfx: 'energy-slash', keywords: ['arena', 'battle', 'fight', 'war', 'boss', 'raid', 'sword', 'pvp', 'knight', 'castle', 'rpg', 'dungeon', 'kingdom', 'battaglia', 'lotta', 'guerra', 'cavaliere', 'castello', 'regno'] },
  { id: 'factory', label: 'Fabbrica tycoon', palette: ['#123a63', '#8fd6ff', '#5b6573', '#e08a2e', '#ffd23c'], textStyle: 'gold-mythic', grade: 'vibrant-roblox', vfx: 'money-rain', keywords: ['tycoon', 'factory', 'mine', 'mining', 'build', 'robot', 'server', 'data center', 'machine', 'idle', 'clicker', 'fabbrica', 'miniera', 'costruisci', 'macchina'] },
  { id: 'shop-street', label: 'Via dei negozi', palette: ['#37b0ff', '#ffeccb', '#b9b4ad', '#e24b3b', '#ffe071'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['pizza', 'restaurant', 'food', 'burger', 'cafe', 'coffee', 'shop', 'store', 'mall', 'cook', 'bakery', 'pizzeria', 'ristorante', 'cibo', 'negozio', 'cucina', 'bar'] },
  { id: 'snow', label: 'Montagne di ghiaccio', palette: ['#1b5fa8', '#e6f7ff', '#eef8ff', '#7fb4d8', '#8df1ff'], textStyle: 'diamond-frost', grade: 'frost-crystal', vfx: 'snow-mist', keywords: ['snow', 'ice', 'winter', 'christmas', 'frozen', 'ski', 'sled', 'neve', 'ghiaccio', 'inverno', 'natale'] },
  { id: 'sky-obby', label: 'Obby tra le nuvole', palette: ['#2a7bff', '#d6f3ff', '#ffffff', '#ff5da2', '#ffe14d'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['obby', 'parkour', 'tower', 'jump', 'climb', 'rainbow', 'sky', 'cloud', 'salto', 'torre', 'arcobaleno', 'cielo', 'nuvole'] },
];

/** `body` is the main colour, `accent` the second one; `scary` creatures belong to horror covers. */
export const CREATURE_TYPES = [
  { id: 'cat', label: 'Gatto', body: '#ffa63d', accent: '#fff3df', keywords: ['cat', 'kitty', 'gatto', 'pet', 'pets', 'animal', 'animals', 'animali'] },
  { id: 'dog', label: 'Cane', body: '#c98a4b', accent: '#fff3df', keywords: ['dog', 'puppy', 'cane'] },
  { id: 'bunny', label: 'Coniglio', body: '#ffffff', accent: '#ff9fc6', keywords: ['bunny', 'rabbit', 'coniglio', 'easter'] },
  { id: 'dragon', label: 'Drago', body: '#8b3dff', accent: '#ffcf3a', keywords: ['dragon', 'drago', 'rare', 'legendary', 'rari', 'raro'] },
  { id: 'unicorn', label: 'Unicorno', body: '#ffffff', accent: '#ff7ad9', keywords: ['unicorn', 'unicorno', 'horse', 'cavallo'] },
  { id: 'slime', label: 'Slime', body: '#5be04a', accent: '#d9ffd0', keywords: ['slime', 'blob'] },
  { id: 'monster', label: 'Mostro d’ombra', body: '#14141c', accent: '#ff2b2b', scary: true, keywords: ['monster', 'horror', 'scary', 'haunted', 'nightmare', 'mostro', 'mostri', 'incubo'] },
  { id: 'ghost', label: 'Fantasma', body: '#e9f6ff', accent: '#7df9ff', scary: true, keywords: ['ghost', 'fantasma', 'spirit'] },
  { id: 'robot', label: 'Robot', body: '#8fa3b8', accent: '#22e6ff', keywords: ['robot', 'mech', 'android'] },
  { id: 'golem', label: 'Golem di roccia', body: '#4b3a36', accent: '#ff7a18', keywords: ['golem', 'boss', 'raid', 'titan', 'giant', 'gigante'] },
];

export const WORLD_TIMES = ['auto', 'day', 'sunset', 'night'];

function wordsOf(text) {
  return ` ${String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
}

/** They name a kind of game, not a place: a "pizza tycoon" happens in the pizzeria. */
const GENRE_WORDS = new Set([
  'tycoon', 'simulator', 'simulatore', 'build', 'costruisci', 'idle', 'clicker', 'adventure', 'avventura', 'survival', 'sopravvivenza', 'roleplay', 'explore',
  'money', 'soldi', 'rich', 'ricco', 'battle', 'battaglia', 'fight', 'lotta', 'hero', 'legend', 'legends', 'cute', 'jump', 'climb', 'salto', 'race', 'racing', 'gara', 'corsa',
]);

/** Ids whose keywords appear in the text, best match first. */
export function rankByKeywords(list, text) {
  const words = wordsOf(text);
  return list
    .map((item, order) => ({ id: item.id, order, hits: item.keywords.filter((k) => words.includes(` ${k} `)).reduce((sum, k) => sum + (GENRE_WORDS.has(k) ? 0.2 : 1), 0) }))
    .filter((m) => m.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.order - b.order)
    .map((m) => m.id);
}
