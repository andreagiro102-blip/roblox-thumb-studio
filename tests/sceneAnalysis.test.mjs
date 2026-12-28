import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSceneLayout, autoFixSceneIssues, contrastRatio } from '../shared/sceneAnalysis.js';
import { createDefaultLayer, createEmptyScene } from '../shared/sceneCore.js';

const codes = (audit) => audit.issues.map((i) => i.code);

/** Live measurement as the browser reports it: an ink rect inside the layer box. */
function measured(layer, ink, extra = {}) {
  return {
    ...ink,
    right: ink.x + ink.width,
    bottom: ink.y + ink.height,
    source: 'pixel',
    box: { x: layer.x, y: layer.y, width: layer.width, height: layer.height, rotation: layer.rotation || 0 },
    ...extra,
  };
}

function goodScene() {
  const backdrop = createDefaultLayer('image', { id: 'bg', x: 0, y: 0, width: 1920, height: 1080, objectFit: 'cover', src: 'data:image/png;base64,AA' });
  const hero = createDefaultLayer('rig3d', { id: 'hero', x: 1020, y: 60, width: 820, height: 980 });
  const title = createDefaultLayer('text', { id: 'title', text: 'BOSS RAID', x: 80, y: 300, width: 860, height: 320, fontSize: 170 });
  const scene = { ...createEmptyScene(), layers: [backdrop, hero, title] };
  const live = {
    hero: measured(hero, { x: 1100, y: 90, width: 640, height: 900 }, { faceVisible: 1, cutSides: [] }),
    title: measured(title, { x: 110, y: 360, width: 780, height: 190 }, { cutSides: [] }),
  };
  return { scene, live, hero, title };
}

test('a clean scene keeps a full score', () => {
  const { scene, live } = goodScene();
  const audit = analyzeSceneLayout(scene, live);
  assert.deepEqual(codes(audit), []);
  assert.equal(audit.score, 100);
  assert.equal(audit.readyForExport, true);
});

test('a character sliced by its own box is an error that blocks export', () => {
  const { scene, live, hero } = goodScene();
  live.hero = measured(hero, { x: 1020, y: 60, width: 700, height: 930 }, { cutSides: ['left', 'top'], faceVisible: 1 });
  const audit = analyzeSceneLayout(scene, live);
  assert.ok(codes(audit).includes('LAYER_CONTENT_CUT'));
  assert.equal(audit.readyForExport, false);
});

test('a character leaving the canvas is reported, a half-length one is not', () => {
  const { scene, live, hero } = goodScene();
  live.hero = measured(hero, { x: 1100, y: -120, width: 640, height: 900 }, { faceVisible: 1 });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('SUBJECT_CLIPPED'));
  live.hero = measured(hero, { x: 1100, y: 300, width: 640, height: 1100 }, { faceVisible: 1 });
  assert.ok(!codes(analyzeSceneLayout(scene, live)).includes('SUBJECT_CLIPPED'));
});

test('a hidden face is reported', () => {
  const { scene, live, hero } = goodScene();
  live.hero = measured(hero, { x: 1100, y: 90, width: 640, height: 900 }, { faceVisible: 0.2 });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('FACE_HIDDEN'));
});

test('particles over the title are reported and moved behind it by auto-fix', () => {
  const { scene, live } = goodScene();
  scene.layers.push(createDefaultLayer('vfx', { id: 'fx', fxType: 'embers', x: 0, y: 0, width: 1920, height: 1080, intensity: 0.8 }));
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('VFX_OVER_TEXT'));
  const { scene: fixed } = autoFixSceneIssues(scene, live);
  assert.deepEqual(fixed.layers.map((l) => l.id), ['bg', 'fx', 'hero', 'title']);
  assert.ok(!codes(analyzeSceneLayout(fixed, live)).includes('VFX_OVER_TEXT'));
});

test('auto-fix brings a sliced subject back into the frame', () => {
  const { scene, live, hero } = goodScene();
  live.hero = measured(hero, { x: 1100, y: -80, width: 640, height: 900 }, { faceVisible: 1 });
  const { scene: fixed } = autoFixSceneIssues(scene, live);
  assert.equal(fixed.layers.find((l) => l.id === 'hero').y, hero.y + 80);
  assert.ok(!codes(analyzeSceneLayout(fixed, live)).includes('SUBJECT_CLIPPED'));
});

test('text readability: contrast, word count and auto-shrunk size', () => {
  assert.ok(contrastRatio('#ffffff', '#000000') > 20);
  const { scene, live, title } = goodScene();
  Object.assign(title, { fillStart: '#222222', fillMid: '#1b1b1b', fillEnd: '#111111', strokeColor: '#000000' });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('LOW_TEXT_CONTRAST'));
  title.text = 'ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT';
  live.title = measured(title, { x: 110, y: 360, width: 780, height: 40 });
  const found = codes(analyzeSceneLayout(scene, live));
  assert.ok(found.includes('TOO_MANY_WORDS'));
  assert.ok(found.includes('TEXT_TOO_SMALL'));
});

test('a HUD bar over the title counts as a collision', () => {
  const { scene, live } = goodScene();
  const bar = createDefaultLayer('shape', { id: 'hp', shapeType: 'boss-hp-bar', x: 110, y: 380, width: 600, height: 100 });
  scene.layers.push(bar);
  live.hp = measured(bar, { x: 110, y: 380, width: 600, height: 100 });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('TEXT_COLLISION'));
});

test('without live measurements the audit still works', () => {
  const { scene } = goodScene();
  const audit = analyzeSceneLayout(scene);
  assert.equal(audit.boundsMode, 'estimated-ink');
  assert.ok(audit.score > 0);
});

test('auto-fix leaves a clean scene alone and never lowers the score', () => {
  const { scene, live, title } = goodScene();
  assert.deepEqual(autoFixSceneIssues(scene, live).fixes, []);
  // Bottom-left bar right under the title: moving it up would put it on the letters
  const bar = createDefaultLayer('shape', { id: 'hp', shapeType: 'boss-hp-bar', x: 40, y: 900, width: 700, height: 130 });
  scene.layers.push(bar);
  Object.assign(title, { y: 640 });
  live.title = measured(title, { x: 110, y: 660, width: 780, height: 220 }, { cutSides: [] });
  live.hp = measured(bar, { x: 40, y: 900, width: 700, height: 130 });
  const before = analyzeSceneLayout(scene, live).score;
  const { scene: fixed } = autoFixSceneIssues(scene, live);
  assert.ok(analyzeSceneLayout(fixed, live).score >= before);
});

test('letters may cover the legs of a 3D character but not its face', () => {
  const { scene, live, hero, title } = goodScene();
  live.hero = measured(hero, { x: 1100, y: 90, width: 640, height: 900 }, { faceVisible: 1, face: { x: 1320, y: 200, width: 200, height: 160 } });
  live.title = measured(title, { x: 1000, y: 560, width: 780, height: 190 });
  assert.ok(!codes(analyzeSceneLayout(scene, live)).includes('TEXT_OVERLAPS_SUBJECT'));
  live.title = measured(title, { x: 1000, y: 220, width: 780, height: 190 });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('TEXT_OVERLAPS_SUBJECT'));
});

test('a label sitting on the sword is reported, one beside it is not', () => {
  const { scene, live, hero } = goodScene();
  const badge = createDefaultLayer('badge', { id: 'badge', text: 'BOSS', x: 1100, y: 100, width: 300, height: 90, rotation: 0 });
  scene.layers.push(badge);
  const ink = { x: 1100, y: 90, width: 640, height: 900 };
  live.hero = measured(hero, ink, { faceVisible: 1, props: [[{ x: 1130, y: 120 }, { x: 1380, y: 200 }]] });
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('PROP_COVERED'));
  live.hero = measured(hero, ink, { faceVisible: 1, props: [[{ x: 1130, y: 420 }, { x: 1380, y: 500 }]] });
  assert.ok(!codes(analyzeSceneLayout(scene, live)).includes('PROP_COVERED'));
});

test('a character standing in front of the title is reported and moved behind it', () => {
  const { scene, live, hero, title } = goodScene();
  live.hero = measured(hero, { x: 1100, y: 90, width: 640, height: 900 }, { faceVisible: 1, face: { x: 1320, y: 200, width: 200, height: 160 } });
  live.title = measured(title, { x: 1000, y: 560, width: 780, height: 190 });
  scene.layers = [scene.layers[0], scene.layers[2], scene.layers[1]];
  assert.ok(codes(analyzeSceneLayout(scene, live)).includes('TEXT_COVERED'));
  const fixed = autoFixSceneIssues(scene, live);
  assert.deepEqual(fixed.scene.layers.map((l) => l.id), ['bg', 'hero', 'title']);
  assert.ok(!codes(analyzeSceneLayout(fixed.scene, live)).includes('TEXT_COVERED'));
});

test('a title on the bonnet of a car is not a defect, one that hides the car is', () => {
  const scene = createEmptyScene(512, 512);
  scene.layers = [
    createDefaultLayer('creature3d', { id: 'car', creature: 'car', x: 40, y: 200, width: 400, height: 260 }),
    createDefaultLayer('text', { id: 'title', text: 'GO', x: 60, y: 330, width: 380, height: 120 }),
  ];
  const [car, title] = scene.layers;
  const live = (y, height) => ({ car: measured(car, { x: 40, y: 200, width: 400, height: 260 }), title: measured(title, { x: 60, y, width: 380, height }) });
  assert.ok(!codes(analyzeSceneLayout(scene, live(330, 120))).includes('TEXT_OVERLAPS_SUBJECT'));
  assert.ok(codes(analyzeSceneLayout(scene, live(200, 250))).includes('TEXT_OVERLAPS_SUBJECT'));
});
