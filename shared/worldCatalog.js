/**
 * Generated 3D scenery (`world3d`) and creatures (`creature3d`): ids, palettes and the words that suggest them.
 * Plain data, shared by the browser engine, the server and the agents' tools.
 *
 * `palette` is [sky top, sky bottom, ground, main blocks, accent light].
 * `keywords` are matched against the game concept, in English and Italian.
 */
export const WORLD_TYPES = [
  { id: 'volcano', label: 'Vulcano e lava', palette: ['#2a0a12', '#ff6a1f', '#2b1a1c', '#4a2c2a', '#ff7a18'], textStyle: 'lava-boss', grade: 'lava-inferno', vfx: 'embers', keywords: ['volcano', 'lava', 'magma', 'inferno', 'fire', 'hell', 'vulcano', 'fuoco'] },
  { id: 'meadow', label: 'Prato soleggiato', palette: ['#2f9bff', '#c9f1ff', '#58c93b', '#8a5a33', '#ffe14d'], textStyle: 'comic-yellow', grade: 'pet-candy', vfx: 'star-sparkles', keywords: ['pet', 'pets', 'animal', 'animals', 'egg', 'eggs', 'hatch', 'bee', 'bees', 'meadow', 'zoo', 'simulator', 'animali', 'uova', 'prato', 'simulatore'] },
  { id: 'candy', label: 'Mondo di caramelle', palette: ['#ff8fd0', '#ffe3f4', '#ff9fd8', '#8ee7ff', '#fff36b'], textStyle: 'bubblegum-pet', grade: 'pet-candy', vfx: 'confetti', keywords: ['candy', 'sweet', 'cake', 'dessert', 'cute', 'ice cream', 'caramelle', 'dolci', 'torta', 'gelato'] },
  { id: 'haunted-hall', label: 'Corridoio infestato', palette: ['#05070f', '#16233a', '#1b1f2a', '#2c3546', '#7dffb0'], textStyle: 'horror-blood', grade: 'horror-cold', vfx: 'ground-fog', keywords: ['horror', 'haunted', 'scary', 'ghost', 'ghosts', 'hospital', 'asylum', 'nightmare', 'monster', 'backrooms', 'paura', 'fantasma', 'fantasmi', 'infestata', 'infestato', 'maledetta', 'ospedale', 'mostro', 'mostri', 'incubo'] },
  { id: 'city-night', label: 'Città al neon', palette: ['#0a0726', '#6a1fb0', '#15152b', '#27264d', '#22e6ff'], textStyle: 'neon-vapor', grade: 'cyber-neon', vfx: 'bokeh', keywords: ['city', 'heist', 'cyber', 'neon', 'street', 'drift', 'gang', 'police', 'hero', 'superhero', 'superheroes', 'heroes', 'criminal', 'mafia', 'citta', 'supereroe', 'supereroi', 'polizia'] },
  { id: 'jungle', label: 'Giungla con rovine', palette: ['#0f5a4a', '#c8f27a', '#2f7d32', '#6d7a5a', '#ffd84a'], textStyle: 'emerald-cash', grade: 'vibrant-roblox', vfx: 'god-rays', keywords: ['jungle', 'forest', 'survival', 'dinosaur', 'dinosaurs', 'dino', 'dinosauro', 'dinosauri', 'jurassic', 'temple', 'adventure', 'explore', 'giungla', 'foresta', 'sopravvivenza', 'tempio', 'avventura'] },
  { id: 'island', label: 'Isola tropicale', palette: ['#1583ff', '#a6f0ff', '#f6d78b', '#9b6a3c', '#fff07a'], textStyle: 'pirate-sunset', grade: 'golden-hour', vfx: 'lens-flare', keywords: ['island', 'tropical', 'beach', 'ocean', 'sea', 'pirate', 'fish', 'fishing', 'shark', 'boat', 'raft', 'fruit', 'treasure', 'isola', 'spiaggia', 'mare', 'pirata', 'pirati', 'pesca', 'pesci', 'squalo', 'barca', 'frutto', 'tesoro'] },
  { id: 'space', label: 'Pianeta alieno', palette: ['#050217', '#35106e', '#4b3a78', '#6f5bb0', '#7df9ff'], textStyle: 'cyber-ice', grade: 'cyber-neon', vfx: 'star-sparkles', keywords: ['space', 'galaxy', 'alien', 'planet', 'rocket', 'star', 'moon', 'spazio', 'galassia', 'alieno', 'pianeta', 'razzo', 'luna'] },
  { id: 'vault', label: 'Caveau pieno d’oro', palette: ['#0d1020', '#2b3350', '#1f2536', '#4b5873', '#ffcf3a'], textStyle: 'gold-mythic', grade: 'golden-hour', vfx: 'money-rain', keywords: ['vault', 'bank', 'money', 'rich', 'gold', 'rob', 'heist', 'caveau', 'rapina', 'banca', 'soldi', 'ricco', 'oro'] },
  { id: 'dojo', label: 'Dojo al tramonto', palette: ['#5a1033', '#ffb26b', '#7a4a35', '#a3262e', '#ffd9a0'], textStyle: 'blood-moon', grade: 'anime-pop', vfx: 'speedlines', keywords: ['ninja', 'samurai', 'dojo', 'anime', 'manga', 'katana', 'shinobi', 'kung', 'martial', 'legend', 'legends', 'naruto', 'spada', 'leggenda'] },
  { id: 'arena', label: 'Arena da battaglia', palette: ['#141c4a', '#ff9a4d', '#c79a63', '#8f6f52', '#ff4d3a'], textStyle: 'royal-anime', grade: 'anime-pop', vfx: 'energy-slash', keywords: ['arena', 'battle', 'fight', 'war', 'boss', 'raid', 'sword', 'pvp', 'knight', 'castle', 'rpg', 'dungeon', 'kingdom', 'tower defense', 'defense', 'defend', 'enemies', 'warrior', 'gladiator', 'difesa', 'difendi', 'nemici', 'battaglia', 'lotta', 'guerra', 'cavaliere', 'castello', 'regno'] },
  { id: 'factory', label: 'Fabbrica tycoon', palette: ['#123a63', '#8fd6ff', '#5b6573', '#e08a2e', '#ffd23c'], textStyle: 'gold-mythic', grade: 'vibrant-roblox', vfx: 'money-rain', keywords: ['tycoon', 'factory', 'mine', 'mining', 'build', 'robot', 'server', 'data center', 'machine', 'idle', 'clicker', 'fabbrica', 'miniera', 'costruisci', 'macchina'] },
  { id: 'shop-street', label: 'Via dei negozi', palette: ['#37b0ff', '#ffeccb', '#b9b4ad', '#e24b3b', '#ffe071'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['pizza', 'restaurant', 'food', 'burger', 'cafe', 'coffee', 'shop', 'store', 'supermarket', 'mall', 'town', 'village', 'school', 'high school', 'family', 'house', 'life', 'roleplay', 'cook', 'bakery', 'pizzeria', 'ristorante', 'cibo', 'negozio', 'supermercato', 'paese', 'villaggio', 'scuola', 'famiglia', 'casa', 'vita', 'cucina', 'bar'] },
  { id: 'snow', label: 'Montagne di ghiaccio', palette: ['#1b5fa8', '#e6f7ff', '#eef8ff', '#7fb4d8', '#8df1ff'], textStyle: 'diamond-frost', grade: 'frost-crystal', vfx: 'snow-mist', keywords: ['snow', 'ice', 'winter', 'christmas', 'frozen', 'ski', 'sled', 'neve', 'ghiaccio', 'inverno', 'natale'] },
  { id: 'sky-obby', label: 'Obby tra le nuvole', palette: ['#2a7bff', '#d6f3ff', '#ffffff', '#ff5da2', '#ffe14d'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['obby', 'parkour', 'tower', 'jump', 'climb', 'rainbow', 'sky', 'cloud', 'salto', 'torre', 'arcobaleno', 'cielo', 'nuvole'] },
  { id: 'racetrack', label: 'Pista da corsa', palette: ['#1f86ff', '#cfeeff', '#4a4f5c', '#58c044', '#ffd23c'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['race', 'racing', 'racer', 'racers', 'racetrack', 'track', 'kart', 'karts', 'speedway', 'supercar', 'supercars', 'car', 'cars', 'driving', 'drive', 'vehicle', 'vehicles', 'speed', 'fast', 'gara', 'gare', 'corsa', 'corse', 'pista', 'auto', 'macchine', 'guida', 'velocita', 'veloce'] },
  { id: 'stadium', label: 'Stadio', palette: ['#1f86ff', '#d2efff', '#45b83c', '#3d4c6b', '#fff3b0'], textStyle: 'royal-anime', grade: 'vibrant-roblox', vfx: 'none', keywords: ['stadium', 'football', 'soccer', 'goal', 'goals', 'sport', 'sports', 'basketball', 'volleyball', 'blade ball', 'league', 'cup', 'striker', 'blue lock', 'stadio', 'calcio', 'pallone', 'partita', 'campionato', 'squadra'] },
  { id: 'runway', label: 'Sfilata di moda', palette: ['#2a0f4a', '#a03ac0', '#4a2470', '#b0307f', '#ff6fd8'], textStyle: 'bubblegum-pet', grade: 'pet-candy', vfx: 'star-sparkles', keywords: ['fashion', 'dress', 'outfit', 'outfits', 'runway', 'catwalk', 'model', 'style', 'stylist', 'makeup', 'beauty', 'salon', 'princess', 'dance', 'dancing', 'concert', 'music', 'idol', 'party', 'talent', 'stage', 'moda', 'sfilata', 'vestiti', 'vestito', 'stile', 'trucco', 'principessa', 'danza', 'ballo', 'balla', 'concerto', 'musica', 'festa', 'palco'] },
  { id: 'farm', label: 'Fattoria', palette: ['#2f9bff', '#d2f1ff', '#62c93b', '#7a4a2a', '#ffe14d'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['farm', 'farms', 'farming', 'farmer', 'harvest', 'crop', 'crops', 'seed', 'seeds', 'plant', 'plants', 'grow', 'vegetable', 'vegetables', 'garden', 'fattoria', 'contadino', 'raccolto', 'semi', 'pianta', 'piante', 'coltiva', 'coltivi', 'orto', 'giardino'] },
  { id: 'prison', label: 'Prigione', palette: ['#0a1130', '#33509a', '#4a5470', '#66718c', '#ffc65a'], textStyle: 'tactical-steel', grade: 'vibrant-roblox', vfx: 'none', keywords: ['prison', 'jail', 'jailbreak', 'prisoner', 'prisoners', 'inmate', 'cops', 'cop', 'escape room', 'prigione', 'carcere', 'detenuto', 'detenuti', 'evadi', 'evasione', 'guardie'] },
  { id: 'wasteland', label: 'Città degli zombie', palette: ['#39452c', '#c8d86a', '#565a50', '#7a7764', '#c6ff4a'], textStyle: 'toxic-slime', grade: 'vibrant-roblox', vfx: 'embers', keywords: ['zombie', 'zombies', 'undead', 'apocalypse', 'outbreak', 'infection', 'infected', 'wasteland', 'virus', 'last day', 'apocalisse', 'infetti', 'epidemia', 'morti viventi'] },
  { id: 'arcane', label: 'Scuola di magia', palette: ['#12093a', '#6a3fd0', '#3d2f78', '#7668a8', '#5ff0ff'], textStyle: 'gold-mythic', grade: 'vibrant-roblox', vfx: 'star-sparkles', keywords: ['magic', 'wizard', 'wizards', 'witch', 'witches', 'mage', 'spell', 'spells', 'potion', 'potions', 'fantasy', 'arcane', 'enchanted', 'academy', 'magia', 'mago', 'maghi', 'strega', 'streghe', 'incantesimi', 'pozioni', 'incantato', 'accademia'] },
];

/** `body` is the main colour, `accent` the second one; `scary` creatures belong to horror covers, `big` ones
 * loom behind the hero, a `vehicle` stands in front. */
export const CREATURE_TYPES = [
  { id: 'cat', label: 'Gatto', body: '#ffa63d', accent: '#fff3df', keywords: ['cat', 'kitty', 'gatto', 'pet', 'pets', 'animal', 'animals', 'animali'] },
  { id: 'dog', label: 'Cane', body: '#c98a4b', accent: '#fff3df', keywords: ['dog', 'puppy', 'cane'] },
  { id: 'bunny', label: 'Coniglio', body: '#ffffff', accent: '#ff9fc6', keywords: ['bunny', 'rabbit', 'coniglio', 'easter'] },
  { id: 'dragon', label: 'Drago', body: '#8b3dff', accent: '#ffcf3a', keywords: ['dragon', 'drago', 'dragons', 'draghi'] },
  { id: 'unicorn', label: 'Unicorno', body: '#ffffff', accent: '#ff7ad9', keywords: ['unicorn', 'unicorno', 'horse', 'cavallo'] },
  { id: 'slime', label: 'Slime', body: '#5be04a', accent: '#d9ffd0', keywords: ['slime', 'slimes', 'blob', 'brainrot', 'brainrots'] },
  { id: 'monster', label: 'Mostro d’ombra', body: '#14141c', accent: '#ff2b2b', scary: true, keywords: ['monster', 'horror', 'scary', 'haunted', 'nightmare', 'mostro', 'mostri', 'incubo'] },
  { id: 'ghost', label: 'Fantasma', body: '#e9f6ff', accent: '#7df9ff', scary: true, keywords: ['ghost', 'fantasma', 'spirit'] },
  { id: 'robot', label: 'Robot', body: '#8fa3b8', accent: '#22e6ff', keywords: ['robot', 'mech', 'android'] },
  { id: 'golem', label: 'Golem di roccia', body: '#4b3a36', accent: '#ff7a18', big: true, keywords: ['golem', 'tower defense', 'boss', 'bosses', 'raid', 'titan', 'giant', 'gigante'] },
  { id: 'zombie', label: 'Zombie', body: '#86b84e', accent: '#ff4a2b', scary: true, keywords: ['zombie', 'zombies', 'undead', 'infected', 'outbreak', 'infetti', 'morti viventi'] },
  { id: 'dino', label: 'Dinosauro', body: '#46b04a', accent: '#ffd24a', big: true, keywords: ['dino', 'dinos', 'dinosaur', 'dinosaurs', 'trex', 't rex', 'jurassic', 'dinosauro', 'dinosauri'] },
  { id: 'shark', label: 'Squalo', body: '#4f8fd0', accent: '#eef6ff', big: true, keywords: ['shark', 'sharks', 'megalodon', 'squalo', 'squali'] },
  { id: 'car', label: 'Auto sportiva', body: '#ff2f3f', accent: '#ffffff', vehicle: true, keywords: ['supercar', 'supercars', 'racer', 'racers', 'racing', 'race', 'kart', 'drift', 'cars', 'car', 'driving', 'drive', 'corse', 'macchine', 'auto', 'guida'] },
];

export const WORLD_TIMES = ['auto', 'day', 'sunset', 'night'];

function wordsOf(text) {
  return ` ${String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
}

/** They name a kind of game, not a place: a "pizza tycoon" happens in the pizzeria. */
const GENRE_WORDS = new Set([
  'tycoon', 'simulator', 'simulatore', 'build', 'costruisci', 'idle', 'clicker', 'adventure', 'avventura', 'survival', 'sopravvivenza', 'roleplay', 'explore',
  'money', 'soldi', 'rich', 'ricco', 'battle', 'battaglia', 'fight', 'lotta', 'hero', 'legend', 'legends', 'cute', 'jump', 'climb', 'salto', 'race', 'racing', 'gara', 'corsa',
  'police', 'polizia', 'giant', 'gigante', 'speed', 'fast', 'velocita', 'veloce', 'drive', 'drift', 'grow', 'plant', 'seed', 'seeds', 'party', 'festa', 'style', 'model', 'enemies', 'nemici', 'defend', 'difendi', 'cup', 'league', 'egg', 'eggs',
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
