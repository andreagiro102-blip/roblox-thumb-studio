import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultLayer, createEmptyScene, reflowSceneToSize } from '../shared/sceneCore.js';
import { composeRobloxScene } from '../shared/sceneComposer.js';
import { insertLayer } from '../shared/layerOrder.js';

const inside = (l, W, H, slack = 2) => l.x >= -slack && l.y >= -slack && l.x + l.width <= W + slack && l.y + l.height <= H + slack;

function cover() {
  return {
    ...createEmptyScene(),
    layers: [
      createDefaultLayer('image', { id: 'bg', x: 0, y: 0, width: 1920, height: 1080, objectFit: 'cover', src: 'data:image/png;base64,AA' }),
      createDefaultLayer('rig3d', { id: 'hero', x: 1030, y: 40, width: 840, height: 1000 }),
      createDefaultLayer('badge', { id: 'badge', x: 90, y: 100, width: 480, height: 130 }),
      createDefaultLayer('text', { id: 'title', x: 90, y: 250, width: 960, height: 420, fontSize: 190 }),
      createDefaultLayer('shape', { id: 'hp', shapeType: 'boss-hp-bar', x: 100, y: 720, width: 680, height: 110 }),
    ],
  };
}

test('a wide cover becomes an icon with a big subject and a stacked title', () => {
  const icon = reflowSceneToSize(cover(), 512, 512);
  const by = Object.fromEntries(icon.layers.map((l) => [l.id, l]));
  assert.ok(by.hero.height >= 512 * 0.9, 'subject fills the icon');
  assert.ok(by.title.width >= 512 * 0.75, 'title spans the icon');
  assert.ok(by.badge.y + by.badge.height < by.title.y, 'badge stays above the title');
  assert.ok(by.title.y + by.title.height <= by.hp.y, 'HP bar stays below the title');
  for (const id of ['title', 'badge', 'hp']) assert.ok(inside(by[id], 512, 512), `${id} inside the icon`);
  assert.deepEqual(icon.layers.map((l) => l.id), cover().layers.map((l) => l.id), 'layer order is kept');
});

test('scenes that are not "one subject + title" keep the proportional reflow', () => {
  const scene = cover();
  scene.layers.push(createDefaultLayer('rig3d', { id: 'rival', x: 100, y: 40, width: 840, height: 1000 }));
  const icon = reflowSceneToSize(scene, 512, 512);
  assert.ok(icon.layers.find((l) => l.id === 'hero').height < 512 * 0.7);
});

test('particles are inserted behind subject and text, everything else on top', () => {
  const { layers } = cover();
  const embers = createDefaultLayer('vfx', { id: 'fx', fxType: 'embers', x: 0, y: 0, width: 1920, height: 1080 });
  assert.deepEqual(insertLayer(layers, embers, 1920, 1080).map((l) => l.id), ['bg', 'fx', 'hero', 'badge', 'title', 'hp']);
  const flare = createDefaultLayer('vfx', { id: 'fx', fxType: 'lens-flare', x: 0, y: 0, width: 1920, height: 1080 });
  assert.equal(insertLayer(layers, flare, 1920, 1080).at(-1).id, 'fx');
});

test('money and embers have natural colours, explicit ones win', () => {
  assert.equal(createDefaultLayer('vfx', { fxType: 'money-rain' }).color, '#22c55e');
  assert.equal(createDefaultLayer('vfx', { fxType: 'money-rain', color: '#ff0000' }).color, '#ff0000');
  assert.equal(createDefaultLayer('vfx', { fxType: 'sunburst' }).color, '#38e8ff');
});

test('the composer keeps particles behind the title', () => {
  const scene = composeRobloxScene({ title: 'BOSS RAID', vfx: ['glow-orb', 'embers'] });
  const types = scene.layers.map((l) => (l.fxType ? l.fxType : l.type));
  assert.ok(types.includes('embers'));
  assert.ok(types.indexOf('embers') < types.indexOf('text'));
});

test('a big subject is inserted under the lettering but never under the backdrop', () => {
  const layers = cover().layers.filter((x) => x.id !== 'hero');
  const hero = createDefaultLayer('rig3d', { id: 'hero', x: 1030, y: 40, width: 840, height: 1000 });
  assert.deepEqual(insertLayer(layers, hero, 1920, 1080).map((x) => x.id), ['bg', 'hero', 'badge', 'title', 'hp']);
  const upsideDown = [layers[1], layers[0]]; // a badge below the backdrop
  assert.deepEqual(insertLayer(upsideDown, hero, 1920, 1080).map((x) => x.id), ['badge', 'bg', 'hero']);
});

test('the icon puts the subject behind the title even if it was in front in the cover', () => {
  const scene = cover();
  scene.layers.push(...scene.layers.splice(1, 1));
  assert.equal(scene.layers.at(-1).id, 'hero');
  assert.deepEqual(reflowSceneToSize(scene, 512, 512).layers.map((x) => x.id), ['bg', 'hero', 'badge', 'title', 'hp']);
});

test('the icon badge stays away from the hand holding an object', () => {
  const badgeCx = (props) => {
    const scene = cover();
    Object.assign(scene.layers[1], { rightProp: 'none', leftProp: 'none', flipX: false }, props);
    const b = reflowSceneToSize(scene, 512, 512).layers.find((x) => x.id === 'badge');
    return b.x + b.width / 2;
  };
  assert.ok(badgeCx({}) < 256);
  assert.ok(badgeCx({ rightProp: 'sword' }) > 256);
  assert.ok(badgeCx({ rightProp: 'sword', flipX: true }) < 256);
  assert.ok(badgeCx({ leftProp: 'sword' }) < 256);
});

test('both glows of a cutout shrink with the icon', () => {
  const scene = cover();
  scene.layers[1] = createDefaultLayer('image', { id: 'hero', x: 1030, y: 40, width: 840, height: 1000, objectFit: 'contain', src: 'data:image/png;base64,AA', rimLightSize: 40, rimLight2Size: 40 });
  const hero = reflowSceneToSize(scene, 512, 512).layers.find((x) => x.id === 'hero');
  assert.ok(hero.rimLightSize < 25);
  assert.equal(hero.rimLight2Size, hero.rimLightSize);
});
