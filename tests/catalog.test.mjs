/** Names, words and shapes agree: what the catalogs list can be asked for, is chosen from a brief and gets drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { directorTables } from './helpers/rig3d.mjs';
import { directCover } from '../shared/coverDirector.js';
import { cleanLayerProps } from '../shared/layerInput.js';
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HAIR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  CREATURE_TYPES,
  FONTS,
  WORLD_TYPES,
  createDefaultLayer,
} from '../shared/sceneCore.js';
import { buildRobloxCharacterRig } from '../src/engine/three/RobloxRigBuilder.js';
import { buildCreature } from '../src/engine/three/creatureBuilder.js';
import { clearHeadFromProps, measureProjectedRect } from '../src/engine/three/projectedRect.js';
import { subjectCamera } from '../src/engine/three/subjectCamera.js';
import { buildWorld, worldMood } from '../src/engine/three/worlds/index.js';

const ids = (list) => list.map((item) => item.id);
const heroOf = ({ scene }) => scene.layers.find((l) => l.id === 'hero');

// [title, concept, what the cover must show]. English and Italian, as people write them
const BRIEFS = [
  ['Mad City Racers', 'race supercars through the track', { world: 'racetrack', creature: 'car', outfit: 'racer' }],
  ['Gran Premio', 'gara di macchine da corsa sulla pista', { world: 'racetrack', creature: 'car', outfit: 'racer' }],
  ['Blue Goal', 'score goals in the football stadium', { world: 'stadium', outfit: 'jersey', rightProp: 'football', pose: 'power-kick' }],
  ['Super Calcio', 'segna gol nello stadio con la tua squadra', { world: 'stadium', outfit: 'jersey', rightProp: 'football' }],
  ['Dress Up Star', 'walk the runway in the best fashion outfit', { world: 'runway', outfit: 'dress' }],
  ['Sfilata Reale', 'sfilata di moda: scegli i vestiti', { world: 'runway', outfit: 'dress' }],
  ['Grow A Garden', 'plant seeds and harvest vegetables on your farm', { world: 'farm', outfit: 'overalls', hat: 'straw-hat' }],
  ['La Mia Fattoria', 'coltiva l’orto e vendi il raccolto', { world: 'farm', outfit: 'overalls', hat: 'straw-hat' }],
  ['Prison Break', 'escape from jail before the cops catch you', { world: 'prison', outfit: 'prisoner', pose: 'running' }],
  ['Evasione', 'evadi dal carcere senza farti vedere dalle guardie', { world: 'prison', outfit: 'prisoner', pose: 'running' }],
  ['Zombie Outbreak', 'shoot zombies and survive the apocalypse', { world: 'wasteland', creature: 'zombie', outfit: 'tactical', rightProp: 'blaster' }],
  ['Apocalisse Zombie', 'spara agli zombie e sopravvivi', { world: 'wasteland', creature: 'zombie', outfit: 'tactical', rightProp: 'blaster' }],
  ['Wizard Academy', 'learn spells and brew potions', { world: 'arcane', hat: 'witch-hat', rightProp: 'staff' }],
  ['Scuola di Magia', 'sei un mago e impari incantesimi', { world: 'arcane', hat: 'witch-hat', rightProp: 'staff' }],
  ['Jurassic Run', 'escape the dinosaurs in the jungle', { world: 'jungle', creature: 'dino', pose: 'running' }],
  ['Parco Dinosauri', 'scappa dal dinosauro nella giungla', { world: 'jungle', creature: 'dino', pose: 'running' }],
  ['Shark Attack', 'survive the giant shark in the ocean', { world: 'island', creature: 'shark' }],
  ['Squalo Gigante', 'scappa dallo squalo in mare', { world: 'island', creature: 'shark' }],
  ['Pirate Treasure', 'pirates looking for gold on a tropical island', { world: 'island', hat: 'pirate-hat' }],
  ['Ninja Legends', 'become the strongest ninja in the dojo', { world: 'dojo', hat: 'ninja-mask', rightProp: 'katana' }],
  ['Pizzeria di Mario', 'cucina pizze nel tuo ristorante', { world: 'shop-street', outfit: 'apron', hat: 'chef-hat' }],
  ['Hero City', 'superheroes save the city at night', { world: 'city-night', outfit: 'superhero' }],
  ['Supereroi', 'un supereroe vola sulla città di notte', { world: 'city-night', outfit: 'superhero' }],
  ['Pesca Pazza', 'pesca pesci rari dalla barca', { world: 'island', rightProp: 'fish', hat: 'straw-hat' }],
  ['Casa Infestata', 'un fantasma ti insegue nella casa infestata', { world: 'haunted-hall', creature: 'ghost' }],
  ['Haunted School', 'a ghost chases you in a haunted school', { world: 'haunted-hall', creature: 'ghost' }],
  ['Grow a Farm', 'farming game where you grow giant vegetables and sell them', { world: 'farm', creature: null, pose: 'flex-rich', rightProp: 'carrot' }],
  ['Zombie City', 'survive the zombie apocalypse in a city; scary but still pretty', { world: 'wasteland', creature: 'zombie' }],
  ['Scary Shark', 'horror: escape the giant shark in the sea', { creature: 'shark' }],
  ['Giant Boss', 'fight the giant boss', { creature: 'golem' }],
  ['Scary Night', 'horror game', { world: 'haunted-hall', creature: 'monster' }],
  ['Ultimi Vivi', 'sopravvivi agli zombie nella città infetta', { world: 'wasteland', creature: 'zombie' }],
  ['Gold Mine', 'dig gold in the mine', { world: 'factory', rightProp: 'pickaxe' }],
  ['Miniera d’Oro', 'scava l’oro nella miniera', { world: 'factory', rightProp: 'pickaxe' }],
  ['Magic School', 'students learn magic at school', { world: 'arcane', hat: 'witch-hat' }],
  ['Basket Stars', 'play basketball in the arena', { world: 'stadium', outfit: 'jersey', rightProp: 'none' }],
  ['Dance Battle', 'dance on the stage', { world: 'runway', pose: 'glam', rightProp: 'none' }],
  ['Pizza Tycoon', 'cook pizza and run your restaurant', { world: 'shop-street', pose: 'flex-rich', rightProp: 'pizza' }],
  ['Hospital Life', 'work as a doctor', { creature: null }],
  ['Wizard Escape', 'escape the wizard tower', { world: 'arcane', hat: 'witch-hat', pose: 'running' }],
  ['Wizard Duel', 'fight other wizards with magic', { world: 'arcane', pose: 'hero-idle', rightProp: 'staff' }],
  ['Neon Heist', 'rob the bank in the neon city', { world: 'city-night' }],
  ['Missione Luna', 'un astronauta esplora la luna', { world: 'space', hat: 'helmet' }],
];

for (const [title, concept, wanted] of BRIEFS) {
  test(`brief: ${title} - ${concept}`, () => {
    const { choices, notes } = directCover({ title, concept });
    const { creature, world, ...look } = wanted;
    if (world) assert.equal(choices.world, world);
    if (creature !== undefined) assert.equal(choices.creatures[0] ?? null, creature);
    for (const [key, value] of Object.entries(look)) assert.equal(choices.hero[key], value, key);
    assert.deepEqual(notes, []);
  });
}

test('unknown names are reported with the valid ones, and the cover is made anyway', () => {
  const { scene, notes } = directCover({ title: 'Sky Run', textStyle: 'qqqqqqqq', fontFamily: 'wwwwwwww', vfx: 'zzzzzzzz', colorGrade: 'kkkkkkkk' });
  assert.equal(notes.length, 4);
  for (const [i, name] of [/textStyle.*gold-mythic/, /vfx.*embers/, /fontFamily.*Lilita One/, /colorGrade.*vibrant-roblox/].entries()) assert.match(notes[i], name);
  assert.ok(scene.layers.some((l) => l.id === 'title'));
});

test('every world has its own scenery and its own hero', async () => {
  const { HERO_LOOKS } = await directorTables(['HERO_LOOKS']);
  assert.deepEqual(Object.keys(HERO_LOOKS).sort(), ids(WORLD_TYPES).sort());
  const scenes = new Set();
  for (const { id } of WORLD_TYPES) {
    const { definition } = worldMood({ world: id });
    assert.equal(typeof definition?.build, 'function', `${id}: no scene registered`);
    scenes.add(definition);
    const { scene } = buildWorld({ world: id });
    const box = new THREE.Box3().setFromObject(scene);
    assert.ok(Number.isFinite(box.min.x) && box.getSize(new THREE.Vector3()).length() > 10, `${id}: nothing built`);
    // A world without a look would throw here, or leave the plain default hero
    const { hero } = directCover({ title: 'A B', concept: 'q', world: id, creatures: ['cat'] }).choices;
    assert.ok(hero.pose && hero.outfit && hero.expression, id);
  }
  assert.equal(scenes.size, WORLD_TYPES.length, 'two worlds share a scene');
});

test('the director only uses names that exist', async () => {
  const { HERO_LOOKS, ACTIONS, COSTUMES, CAST, CAST_WORLDS, LIVELY, WHOLE_BODY, ARMED, LENS, FRAME, CROWN, FONT_BY_WORLD } = await directorTables([
    'HERO_LOOKS', 'ACTIONS', 'COSTUMES', 'CAST', 'CAST_WORLDS', 'LIVELY', 'WHOLE_BODY', 'ARMED', 'LENS', 'FRAME', 'CROWN', 'FONT_BY_WORLD',
  ]);
  const looks = [...Object.entries(HERO_LOOKS), ...[...ACTIONS, ...COSTUMES].map((r) => [r.words[0], r.look]), ...CAST.map((c, i) => [`cast ${i}`, c])];
  for (const [name, look] of looks) assert.deepEqual(cleanLayerProps('rig3d', look), { props: look, notes: [] }, name);
  const all = (names, list, what) => assert.deepEqual([...names].filter((n) => !list.includes(n)), [], what);
  all([...LIVELY, ...WHOLE_BODY, ...Object.keys(LENS), ...Object.keys(FRAME)], ids(CHARACTER_POSE_PRESETS), 'poses');
  all(ARMED, ids(CHARACTER_PROPS), 'props');
  all(Object.keys(CROWN), ids(CHARACTER_HATS), 'hats');
  all([...CAST_WORLDS, ...Object.keys(FONT_BY_WORLD)], ids(WORLD_TYPES), 'worlds');
  all(Object.values(FONT_BY_WORLD), FONTS, 'fonts');
  // A pose without its measures would be framed like another one
  all(ids(CHARACTER_POSE_PRESETS), Object.keys(FRAME), 'poses without measures');
  // Creatures and worlds come from the catalog words: each can be reached by naming it
  for (const { id } of CREATURE_TYPES) assert.deepEqual(directCover({ title: 'A', creatures: [id] }).choices.creatures, [id]);
});

/** Every piece with its place, size and colour: two things that give the same list are the same drawing. */
const shapes = (object) => {
  const pieces = [];
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh) return;
    const size = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).getSize(new THREE.Vector3());
    pieces.push([...o.matrixWorld.elements, ...size.toArray()].map((v) => Math.round(v * 100)).join() + (o.material.color?.getHexString() || ''));
  });
  return pieces.sort().join('|');
};

test('everything a character can wear or hold is drawn', () => {
  const rig = (props) => shapes(buildRobloxCharacterRig(createDefaultLayer('rig3d', { outfit: 'classic', hat: 'none', hair: 'none', eyewear: 'none', rightProp: 'none', leftProp: 'none', ...props })));
  const bare = rig({});
  for (const [key, list] of Object.entries({ outfit: CHARACTER_OUTFITS, hat: CHARACTER_HATS, hair: CHARACTER_HAIR, eyewear: CHARACTER_EYEWEAR, rightProp: CHARACTER_PROPS })) {
    const seen = new Map([[bare, 'nothing']]);
    for (const id of ids(list).filter((id) => id !== 'none' && id !== 'classic')) {
      const look = rig({ [key]: id });
      assert.equal(seen.get(look), undefined, `${key} ${id} looks like ${seen.get(look)}`);
      seen.set(look, id);
    }
  }
  for (const { id } of CHARACTER_EXPRESSIONS) assert.doesNotThrow(() => rig({ expression: id }), id);
});

test('every creature has its own body', () => {
  const seen = new Map();
  for (const { id } of CREATURE_TYPES) {
    const look = shapes(buildCreature(createDefaultLayer('creature3d', { creature: id })));
    assert.equal(seen.get(look), undefined, `${id} looks like ${seen.get(look)}`);
    seen.set(look, id);
  }
});

/** Top and bottom of the head with its hat, and of the whole figure, in fractions of the canvas. */
function measureHero({ scene }) {
  const layer = heroOf({ scene });
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.rotation.set(layer.pitch ?? 0.06, layer.yaw ?? -0.34, layer.roll ?? 0);
  const rig = buildRobloxCharacterRig(layer);
  root.add(rig);
  const camera = subjectCamera(layer, 1.05);
  clearHeadFromProps(root, camera);
  const share = (object) => {
    const { top, bottom } = measureProjectedRect(object, camera, layer.width, layer.height);
    return [(layer.y + top) / scene.height, (layer.y + bottom) / scene.height];
  };
  return { head: share(rig.userData.bones.head), all: share(root) };
}

// The real 3D figure is measured, not the numbers frameHero starts from
test('the head stays in the picture in every pose, with every hat and hair, in thumbnail and icon', () => {
  const wearing = (hero, format) => measureHero(directCover({ title: 'A B', concept: 'q', world: 'meadow', format, hero }));
  const cases = [
    ...ids(CHARACTER_POSE_PRESETS).flatMap((pose) => [{ pose, hat: 'none', hair: 'messy' }, { pose, hat: 'witch-hat', hair: 'long' }]),
    ...ids(CHARACTER_HATS).map((hat) => ({ pose: 'hero-idle', hat, hair: 'messy' })),
    ...ids(CHARACTER_HAIR).map((hair) => ({ pose: 'hero-idle', hat: 'none', hair })),
  ];
  for (const hero of cases) {
    for (const format of ['thumb-16-9', 'icon-1-1']) {
      const { head } = wearing(hero, format);
      const what = `${format} ${Object.values(hero).join(' ')}: head ${head.map((v) => v.toFixed(3))}`;
      assert.ok(head[0] >= 0, `cut at the top, ${what}`);
      assert.ok(head[0] < 0.2, `too much air above, ${what}`);
      // Long hair counts as head and falls well below the chin
      assert.ok(head[1] < 1, `cut at the bottom, ${what}`);
    }
  }
});

test('a hero that runs, jumps or is chased keeps the feet in the picture', () => {
  for (const pose of ['running', 'victory-jump', 'flying-kick', 'power-kick']) {
    const { all } = measureHero(directCover({ title: 'A B', concept: 'q', world: 'meadow', hero: { pose } }));
    assert.ok(all[1] <= 1.01, `${pose}: feet at ${all[1].toFixed(3)}`);
  }
  const { all } = measureHero(directCover({ title: 'A B', concept: 'escape the dinosaur' }));
  assert.ok(all[0] >= 0 && all[1] <= 1.01, `chased: ${all.map((v) => v.toFixed(3))}`);
});
