/**
 * Generated 3D scenery (`world3d`) and creatures (`creature3d`): ids, palettes and the words that suggest them.
 * Plain data, shared by the browser engine, the server and the agents' tools.
 *
 * `palette` is [sky top, sky bottom, ground, main blocks, accent light].
 * `keywords` are matched against the game concept, in English and Italian.
 */
export const WORLD_TYPES = [
  { id: 'volcano', label: 'Vulcano e lava', palette: ['#2a0a12', '#ff6a1f', '#2b1a1c', '#4a2c2a', '#ff7a18'], textStyle: 'lava-boss', grade: 'lava-inferno', vfx: 'embers', keywords: ['volcano', 'lava', 'magma', 'inferno', 'fire', 'hell', 'vulcano', 'fuoco', 'eruption', 'vulcani', 'eruzione', 'disaster', 'tornado', 'earthquake', 'tsunami', 'disastro', 'disastri', 'terremoto', 'terremoti'] },
  { id: 'meadow', label: 'Prato soleggiato', palette: ['#2f9bff', '#c9f1ff', '#58c93b', '#8a5a33', '#ffe14d'], textStyle: 'comic-yellow', grade: 'pet-candy', vfx: 'star-sparkles', keywords: ['pet', 'pets', 'animal', 'animals', 'egg', 'eggs', 'hatch', 'bee', 'bees', 'meadow', 'zoo', 'simulator', 'animali', 'uova', 'prato', 'simulatore', 'horse', 'cavallo', 'cavalli', 'puppy', 'puppies', 'cucciolo', 'cuccioli', 'honey', 'pollen', 'api', 'miele', 'polline', 'brainrot', 'dog', 'cane', 'cani', 'cat', 'gatto', 'gatti', 'park', 'parco'] },
  { id: 'candy', label: 'Mondo di caramelle', palette: ['#ff8fd0', '#ffe3f4', '#ff9fd8', '#8ee7ff', '#fff36b'], textStyle: 'bubblegum-pet', grade: 'pet-candy', vfx: 'confetti', keywords: ['candy', 'sweet', 'cake', 'dessert', 'cute', 'ice cream', 'caramelle', 'dolci', 'torta', 'gelato', 'chocolate', 'donut', 'cupcake', 'theme park', 'amusement park', 'roller coaster', 'circus', 'cioccolato', 'ciambella', 'luna park', 'parco divertimenti', 'montagne russe', 'circo'] },
  { id: 'haunted-hall', label: 'Corridoio infestato', palette: ['#05070f', '#16233a', '#1b1f2a', '#2c3546', '#7dffb0'], textStyle: 'horror-blood', grade: 'horror-cold', vfx: 'ground-fog', keywords: ['horror', 'haunted', 'scary', 'ghost', 'ghosts', 'asylum', 'nightmare', 'monster', 'backrooms', 'paura', 'fantasma', 'fantasmi', 'infestata', 'infestato', 'maledetta', 'mostro', 'mostri', 'incubo', 'murder', 'murderer', 'killer', 'mystery', 'detective', 'creepy', 'cursed', 'infestati', 'omicidio', 'assassino', 'mistero', 'maledetto', 'spaventoso', 'terrore', 'vampire', 'vampiro', 'vampiri'] },
  { id: 'city-night', label: 'Città al neon', palette: ['#0a0726', '#6a1fb0', '#15152b', '#27264d', '#22e6ff'], textStyle: 'neon-vapor', grade: 'cyber-neon', vfx: 'bokeh', keywords: ['city', 'heist', 'cyber', 'neon', 'street', 'drift', 'gang', 'police', 'hero', 'superhero', 'superheroes', 'heroes', 'criminal', 'mafia', 'citta', 'supereroe', 'supereroi', 'polizia', 'firefighter', 'criminale', 'criminali', 'pompiere', 'pompieri', 'shooter', 'gun', 'weapon', 'sniper', 'fps', 'sparatutto', 'armi', 'pistola', 'pistole'] },
  { id: 'jungle', label: 'Giungla con rovine', palette: ['#0f5a4a', '#c8f27a', '#2f7d32', '#6d7a5a', '#ffd84a'], textStyle: 'emerald-cash', grade: 'vibrant-roblox', vfx: 'god-rays', keywords: ['jungle', 'forest', 'survival', 'dinosaur', 'dinosaurs', 'dino', 'dinosauro', 'dinosauri', 'jurassic', 'temple', 'adventure', 'explore', 'giungla', 'foresta', 'sopravvivenza', 'tempio', 'avventura', 'camping', 'campeggio', 'adventures', 'wood', 'bosco', 'boschi'] },
  { id: 'island', label: 'Isola tropicale', palette: ['#1583ff', '#a6f0ff', '#f6d78b', '#9b6a3c', '#fff07a'], textStyle: 'pirate-sunset', grade: 'golden-hour', vfx: 'lens-flare', keywords: ['island', 'tropical', 'beach', 'ocean', 'sea', 'pirate', 'fish', 'fishing', 'shark', 'boat', 'raft', 'fruit', 'treasure', 'isola', 'spiaggia', 'mare', 'pirata', 'pirati', 'pesca', 'pesci', 'squalo', 'barca', 'frutto', 'tesoro', 'lake', 'oceano', 'mari', 'lago', 'pesce', 'pescatore', 'squali', 'zattera', 'nave', 'navi', 'frutti', 'swim', 'swimming', 'diving', 'pool', 'water park', 'mermaid', 'nuota', 'nuoto', 'piscina', 'piscine', 'parco acquatico', 'sirena', 'sirene'] },
  { id: 'space', label: 'Pianeta alieno', palette: ['#050217', '#35106e', '#4b3a78', '#6f5bb0', '#7df9ff'], textStyle: 'cyber-ice', grade: 'cyber-neon', vfx: 'star-sparkles', keywords: ['space', 'galaxy', 'alien', 'planet', 'rocket', 'star', 'moon', 'spazio', 'galassia', 'alieno', 'pianeta', 'razzo', 'luna', 'mars', 'spaceship', 'astronaut', 'ufo', 'marte', 'astronave', 'astronauta', 'astronauti', 'alieni', 'pianeti', 'stella', 'stelle'] },
  { id: 'vault', label: 'Caveau pieno d’oro', palette: ['#0d1020', '#2b3350', '#1f2536', '#4b5873', '#ffcf3a'], textStyle: 'gold-mythic', grade: 'golden-hour', vfx: 'money-rain', keywords: ['vault', 'bank', 'money', 'rich', 'gold', 'rob', 'heist', 'caveau', 'rapina', 'banca', 'soldi', 'ricco', 'oro', 'museum', 'museo', 'jewel', 'gioielli', 'thief', 'ladro', 'ladri'] },
  { id: 'dojo', label: 'Dojo al tramonto', palette: ['#5a1033', '#ffb26b', '#7a4a35', '#a3262e', '#ffd9a0'], textStyle: 'blood-moon', grade: 'anime-pop', vfx: 'speedlines', keywords: ['ninja', 'samurai', 'dojo', 'anime', 'manga', 'katana', 'shinobi', 'kung', 'martial', 'legend', 'legends', 'naruto', 'leggenda', 'strongman', 'strongest', 'muscle', 'gym', 'weights', 'muscoli', 'palestra', 'pesi'] },
  { id: 'arena', label: 'Arena da battaglia', palette: ['#141c4a', '#ff9a4d', '#c79a63', '#8f6f52', '#ff4d3a'], textStyle: 'royal-anime', grade: 'anime-pop', vfx: 'energy-slash', keywords: ['arena', 'battle', 'fight', 'war', 'boss', 'raid', 'sword', 'pvp', 'knight', 'castle', 'rpg', 'dungeon', 'kingdom', 'tower defense', 'defense', 'defend', 'enemies', 'warrior', 'gladiator', 'difesa', 'difendi', 'nemici', 'battaglia', 'lotta', 'guerra', 'cavaliere', 'castello', 'regno', 'medieval', 'army', 'military', 'soldier', 'dungeons', 'medievale', 'cavalieri', 'guerriero', 'guerrieri', 'esercito', 'militare', 'soldato', 'soldati', 'spada', 'spade', 'duel', 'duello', 'duelli', 'sconfiggi'] },
  { id: 'factory', label: 'Fabbrica tycoon', palette: ['#123a63', '#8fd6ff', '#5b6573', '#e08a2e', '#ffd23c'], textStyle: 'gold-mythic', grade: 'vibrant-roblox', vfx: 'money-rain', keywords: ['tycoon', 'factory', 'mine', 'mining', 'build', 'robot', 'server', 'data center', 'machine', 'idle', 'clicker', 'fabbrica', 'miniera', 'costruisci', 'macchina', 'miner', 'gem', 'cave', 'underground', 'airport', 'minatore', 'minatori', 'gemme', 'diamanti', 'grotta', 'aeroporto', 'macchinari'] },
  { id: 'shop-street', label: 'Via dei negozi', palette: ['#37b0ff', '#ffeccb', '#b9b4ad', '#e24b3b', '#ffe071'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['pizza', 'restaurant', 'food', 'burger', 'cafe', 'coffee', 'shop', 'store', 'supermarket', 'mall', 'town', 'village', 'school', 'high school', 'family', 'house', 'life', 'roleplay', 'cook', 'bakery', 'pizzeria', 'ristorante', 'cibo', 'negozio', 'supermercato', 'paese', 'villaggio', 'scuola', 'famiglia', 'casa', 'vita', 'cucina', 'bar', 'hospital', 'doctor', 'mansion', 'home', 'job', 'customer', 'kitchen', 'trains', 'train station', 'railway', 'hotel', 'hide and seek', 'ospedale', 'dottore', 'pazienti', 'villa', 'case', 'lavoro', 'lavori', 'gioco di ruolo', 'clienti', 'treno', 'treni', 'stazione', 'panetteria', 'nascondino', 'amicizie'] },
  { id: 'snow', label: 'Montagne di ghiaccio', palette: ['#1b5fa8', '#e6f7ff', '#eef8ff', '#7fb4d8', '#8df1ff'], textStyle: 'diamond-frost', grade: 'frost-crystal', vfx: 'snow-mist', keywords: ['snow', 'ice', 'winter', 'christmas', 'frozen', 'ski', 'sled', 'neve', 'ghiaccio', 'inverno', 'natale', 'snowman', 'santa', 'skiing', 'pupazzo di neve', 'babbo natale', 'sci', 'ghiacciato', 'snowball', 'palle di neve'] },
  { id: 'sky-obby', label: 'Obby tra le nuvole', palette: ['#2a7bff', '#d6f3ff', '#ffffff', '#ff5da2', '#ffe14d'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['obby', 'parkour', 'tower', 'jump', 'climb', 'rainbow', 'sky', 'cloud', 'salto', 'torre', 'arcobaleno', 'cielo', 'nuvole', 'airplane', 'plane', 'flying', 'piattaforme', 'aereo', 'aerei'] },
  { id: 'racetrack', label: 'Pista da corsa', palette: ['#1f86ff', '#cfeeff', '#4a4f5c', '#58c044', '#ffd23c'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['race', 'racing', 'racer', 'racers', 'racetrack', 'track', 'kart', 'karts', 'speedway', 'supercar', 'supercars', 'car', 'cars', 'driving', 'drive', 'vehicle', 'vehicles', 'speed', 'fast', 'gara', 'gare', 'corsa', 'corse', 'pista', 'auto', 'macchine', 'guida', 'velocita', 'veloce', 'motorcycle', 'moto', 'pilota', 'run', 'faster', 'corri', 'truck', 'bus', 'taxi', 'camion'] },
  { id: 'stadium', label: 'Stadio', palette: ['#1f86ff', '#d2efff', '#45b83c', '#3d4c6b', '#fff3b0'], textStyle: 'royal-anime', grade: 'vibrant-roblox', vfx: 'none', keywords: ['stadium', 'football', 'soccer', 'goal', 'goals', 'sport', 'sports', 'basketball', 'volleyball', 'blade ball', 'league', 'cup', 'striker', 'blue lock', 'stadio', 'calcio', 'pallone', 'partita', 'campionato', 'squadra', 'dunk', 'basket', 'tennis', 'baseball', 'hockey', 'canestro', 'pallavolo', 'gol'] },
  { id: 'runway', label: 'Sfilata di moda', palette: ['#2a0f4a', '#a03ac0', '#4a2470', '#b0307f', '#ff6fd8'], textStyle: 'bubblegum-pet', grade: 'pet-candy', vfx: 'star-sparkles', keywords: ['fashion', 'dress', 'outfit', 'outfits', 'runway', 'catwalk', 'model', 'style', 'stylist', 'makeup', 'beauty', 'salon', 'princess', 'dance', 'dancing', 'concert', 'music', 'idol', 'party', 'talent', 'stage', 'moda', 'sfilata', 'vestiti', 'vestito', 'stile', 'trucco', 'principessa', 'danza', 'ballo', 'balla', 'concerto', 'musica', 'festa', 'palco'] },
  { id: 'farm', label: 'Fattoria', palette: ['#2f9bff', '#d2f1ff', '#62c93b', '#7a4a2a', '#ffe14d'], textStyle: 'comic-yellow', grade: 'vibrant-roblox', vfx: 'none', keywords: ['farm', 'farms', 'farming', 'farmer', 'harvest', 'crop', 'crops', 'seed', 'seeds', 'plant', 'plants', 'grow', 'vegetable', 'vegetables', 'garden', 'fattoria', 'contadino', 'raccolto', 'semi', 'pianta', 'piante', 'coltiva', 'coltivi', 'orto', 'giardino', 'verdura', 'verdure', 'ortaggi', 'tractor', 'trattore'] },
  { id: 'prison', label: 'Prigione', palette: ['#0a1130', '#33509a', '#4a5470', '#66718c', '#ffc65a'], textStyle: 'tactical-steel', grade: 'vibrant-roblox', vfx: 'none', keywords: ['prison', 'jail', 'jailbreak', 'prisoner', 'prisoners', 'inmate', 'cops', 'cop', 'escape room', 'prigione', 'carcere', 'detenuto', 'detenuti', 'evadi', 'evasione', 'guardie', 'guard'] },
  { id: 'wasteland', label: 'Città degli zombie', palette: ['#39452c', '#c8d86a', '#565a50', '#7a7764', '#c6ff4a'], textStyle: 'toxic-slime', grade: 'vibrant-roblox', vfx: 'embers', keywords: ['zombie', 'zombies', 'undead', 'apocalypse', 'outbreak', 'infection', 'infected', 'wasteland', 'virus', 'last day', 'apocalisse', 'infetti', 'epidemia', 'morti viventi', 'zombi', 'abandoned'] },
  { id: 'arcane', label: 'Scuola di magia', palette: ['#12093a', '#6a3fd0', '#3d2f78', '#7668a8', '#5ff0ff'], textStyle: 'gold-mythic', grade: 'vibrant-roblox', vfx: 'star-sparkles', keywords: ['magic', 'wizard', 'wizards', 'witch', 'witches', 'mage', 'spell', 'spells', 'potion', 'potions', 'fantasy', 'arcane', 'enchanted', 'academy', 'magia', 'mago', 'maghi', 'strega', 'streghe', 'incantesimi', 'pozioni', 'incantato', 'accademia', 'incantesimo', 'pozione', 'magico', 'magica'] },
];

/** `body` is the main colour, `accent` the second one; `scary` creatures belong to horror covers, `big` ones
 * loom behind the hero, a `vehicle` stands in front. `mood` words describe the game without naming anyone: any
 * creature the brief does name wins over them. Adjectives of size ("giant carrots") are not creatures. */
export const CREATURE_TYPES = [
  { id: 'cat', label: 'Gatto', body: '#ffa63d', accent: '#fff3df', keywords: ['cat', 'kitty', 'gatto', 'pet', 'pets', 'animal', 'animals', 'animali', 'kitten', 'gatti', 'gattino'] },
  { id: 'dog', label: 'Cane', body: '#c98a4b', accent: '#fff3df', keywords: ['dog', 'puppy', 'cane', 'puppies', 'cani', 'cagnolino', 'cucciolo'] },
  { id: 'bunny', label: 'Coniglio', body: '#ffffff', accent: '#ff9fc6', keywords: ['bunny', 'rabbit', 'coniglio', 'easter', 'conigli', 'pasqua'] },
  { id: 'dragon', label: 'Drago', body: '#8b3dff', accent: '#ffcf3a', keywords: ['dragon', 'drago', 'dragons', 'draghi'] },
  { id: 'unicorn', label: 'Unicorno', body: '#ffffff', accent: '#ff7ad9', keywords: ['unicorn', 'unicorno', 'horse', 'cavallo', 'unicorni', 'cavalli', 'pony'] },
  { id: 'slime', label: 'Slime', body: '#5be04a', accent: '#d9ffd0', keywords: ['slime', 'slimes', 'blob', 'brainrot', 'brainrots'] },
  { id: 'monster', label: 'Mostro d’ombra', body: '#14141c', accent: '#ff2b2b', scary: true, keywords: ['monster', 'monsters', 'mostro', 'mostri'], mood: ['horror', 'scary', 'haunted', 'nightmare', 'incubo', 'paura', 'spaventoso'] },
  { id: 'ghost', label: 'Fantasma', body: '#e9f6ff', accent: '#7df9ff', scary: true, keywords: ['ghost', 'fantasma', 'spirit', 'ghosts', 'fantasmi', 'spirito', 'spiriti'] },
  { id: 'robot', label: 'Robot', body: '#8fa3b8', accent: '#22e6ff', keywords: ['robot', 'mech', 'android', 'robots'] },
  { id: 'golem', label: 'Golem di roccia', body: '#4b3a36', accent: '#ff7a18', big: true, keywords: ['golem', 'golems', 'tower defense', 'tower defence', 'difesa della torre', 'difesa delle torri', 'boss', 'bosses', 'titan', 'titans', 'titano'], mood: ['raid'] },
  { id: 'zombie', label: 'Zombie', body: '#86b84e', accent: '#ff4a2b', scary: true, keywords: ['zombie', 'zombies', 'undead', 'infected', 'outbreak', 'infetti', 'morti viventi', 'zombi'] },
  { id: 'dino', label: 'Dinosauro', body: '#46b04a', accent: '#ffd24a', big: true, keywords: ['dino', 'dinos', 'dinosaur', 'dinosaurs', 'trex', 't rex', 'jurassic', 'dinosauro', 'dinosauri'] },
  { id: 'shark', label: 'Squalo', body: '#4f8fd0', accent: '#eef6ff', big: true, keywords: ['shark', 'sharks', 'megalodon', 'squalo', 'squali'] },
  { id: 'car', label: 'Auto sportiva', body: '#ff2f3f', accent: '#ffffff', vehicle: true, keywords: ['supercar', 'supercars', 'racer', 'racers', 'racing', 'race', 'kart', 'drift', 'cars', 'car', 'driving', 'drive', 'corse', 'macchine', 'auto', 'guida'] },
];

export const WORLD_TIMES = ['auto', 'day', 'sunset', 'night'];

/** English that reads as something else: Italian "auto", "semi", "cane", "sci", "case", "re", or a "goal" that is only an aim. */
const FALSE_FRIENDS = [
  / auto(matic)? farm(s|ing)?(?= )/g,
  / auto(?= (click|clicker|clickers|clicking|battler|battlers|battle|chess|attack|aim|collect|sell|hatch|rebirth|play|save|run|build|merge|roll|upgrade|equip|fight|fire|shoot|mine|fish)s? )/g,
  / semi(?= (truck|trailer|automatic|auto|final|pro|realistic|open)s? )/g,
  /(?<= (candy|sugar)) canes?(?= )/g,
  / sci fi(?= )/g,
  / in case(?= )/g,
  / cases?(?= (opening|opener|unboxing|simulator|clicker) )/g,
  /(?<= (open|opening|unbox|solve)) (the )?cases?(?= )/g,
  / goals?(?= (is|are|of|to) )/g,
  /(?<= (high|highest|best|top)) scores?(?= )/g,
  /(?<= of) mine(?= )/g,
  / boss(?= of (a|an|your) )/g,
];

function wordsOf(text) {
  const plain = String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    // "you're" is not the Italian "re"
    .replace(/(?<=[a-z])['’](re|s|ll|ve|t|d|m)(?![a-z])/g, '')
    .replace(/\bgoal\s*:/g, ' ');
  return FALSE_FRIENDS.reduce((words, phrase) => words.replace(phrase, ''), ` ${plain.replace(/[^a-z0-9]+/g, ' ')} `);
}

/** They name a kind of game, not a place: a "pizza tycoon" happens in the pizzeria. */
const GENRE_WORDS = new Set([
  'tycoon', 'build', 'costruisci', 'idle', 'clicker', 'adventure', 'avventura', 'survival', 'sopravvivenza', 'roleplay', 'explore', 'money', 'soldi',
  'rich', 'ricco', 'battle', 'battaglia', 'fight', 'lotta', 'hero', 'legend', 'legends', 'cute', 'jump', 'climb', 'salto', 'race', 'racing', 'gara',
  'corsa', 'police', 'polizia', 'giant', 'gigante', 'speed', 'fast', 'velocita', 'veloce', 'drive', 'drift', 'grow', 'plant', 'seed', 'seeds', 'party',
  'festa', 'style', 'model', 'enemies', 'nemici', 'defend', 'difendi', 'cup', 'league', 'egg', 'eggs', 'heroes', 'adventures', 'driving', 'guida',
  'rob', 'run', 'faster', 'corri', 'abandoned', 'job', 'lavoro', 'lavori', 'guard', 'guardie', 'cop', 'cops', 'home', 'fire', 'fuoco',
]);

/** Where many different games happen, or what many of them have: "zombies on the island" is about zombies. */
const BACKDROP_WORDS = new Set([
  'school', 'scuola', 'house', 'casa', 'case', 'life', 'vita', 'hotel', 'castle', 'castello', 'island', 'isola', 'sea', 'mare', 'mari', 'ocean',
  'oceano', 'forest', 'foresta', 'street', 'park', 'parco', 'dog', 'cane', 'cani', 'cat', 'gatto', 'gatti', 'star', 'stella', 'stelle', 'gold', 'oro', 'gem', 'gemme', 'diamanti', 'cave', 'grotta',
  'underground', 'monster', 'mostro', 'mostri', 'boss', 'fantasy', 'academy', 'accademia', 'customer', 'clienti', 'army', 'esercito', 'shooter', 'gun',
  'weapon', 'sniper', 'fps', 'sparatutto', 'armi', 'pistola', 'pistole', 'strongest', 'train station', 'city', 'citta',
]);

/** They settle what the game is about, whatever else the brief mentions: "basketball arena", "zombie city". */
const SUBJECT_WORDS = new Set([
  'zombie', 'zombi', 'horror', 'haunted', 'infestata', 'infestato', 'infestati', 'backrooms', 'murder', 'dinosaur', 'dinosauro', 'dinosauri', 'prison',
  'jail', 'jailbreak', 'prigione', 'carcere', 'basketball', 'basket', 'football', 'soccer', 'calcio', 'volleyball', 'pallavolo', 'wizard', 'witch',
  'mago', 'maghi', 'strega', 'streghe', 'anime', 'ninja', 'samurai', 'dungeon', 'disaster', 'disastri', 'fashion', 'moda',
  'sfilata', 'dance', 'ballo', 'danza',
]);

const stemOf = (word) => word.replace(/s$/, '');
const weights = new Map([[GENRE_WORDS, 0.2], [BACKDROP_WORDS, 0.5], [SUBJECT_WORDS, 2]].flatMap(([set, weight]) => [...set].map((word) => [stemOf(word), weight])));
// Every game can be a "simulator" where you get rich: they decide only when nothing else does
for (const word of ['simulator', 'simulatore', 'rich', 'ricco', 'money', 'soldi']) weights.set(word, 0.1);

/** Ids whose keywords appear in the text, best match first. An English plural counts as its singular, and once. */
export function rankByKeywords(list, text) {
  const words = wordsOf(text);
  const has = (k) => words.includes(` ${k} `) || words.includes(` ${k}s `);
  const score = (item) => {
    const found = new Set(item.keywords.filter(has).map(stemOf));
    return [...found].reduce((sum, stem) => sum + (weights.get(stem) ?? 1), 0) + (item.mood?.some(has) ? 0.01 : 0);
  };
  return list
    .map((item, order) => ({ id: item.id, order, hits: score(item) }))
    .filter((m) => m.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.order - b.order)
    .map((m) => m.id);
}

/** The world that goes with the brief when its words leave no doubt ("zombies", "prison"), or null. */
export function settledWorld(text) {
  const words = wordsOf(text);
  const [best] = rankByKeywords(WORLD_TYPES, text);
  const sure = WORLD_TYPES.find((w) => w.id === best)?.keywords.some((k) => (weights.get(stemOf(k)) ?? 1) > 1 && (words.includes(` ${k} `) || words.includes(` ${k}s `)));
  return sure ? best : null;
}
