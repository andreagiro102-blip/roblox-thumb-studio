import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLayerProps } from '../shared/layerInput.js';
import { addLayer, applyOp, reorderLayer, setColorGrade, updateLayer } from '../shared/sceneOps.js';
import { createEmptyScene, resolveCharacterPoseJoints } from '../shared/sceneCore.js';

// Every case here is a call a small model really made
test('angles given in degrees become radians, and the caller is told', () => {
  const { props, notes } = cleanLayerProps('rig3d', { yaw: -22 });
  assert.ok(Math.abs(props.yaw + 0.384) < 0.01);
  assert.match(notes.join(), /radians/);
  assert.equal(cleanLayerProps('rig3d', { yaw: -0.35 }).props.yaw, -0.35);
});

test('invented names are mapped or reported, never swallowed', () => {
  const text = cleanLayerProps('text', { text: 'HI', color: '#ff0000', fontFamily: 'Fredoka One', sparkle_power: 9 });
  assert.equal(text.props.fillMid, '#ff0000');
  assert.equal(text.props.fontFamily, 'Fredoka');
  assert.equal('sparkle_power' in text.props, false);
  assert.match(text.notes.join(), /sparkle_power/);
});

test('correct input passes through without notes', () => {
  const given = { text: 'HI', x: 10, y: 20, width: 300, height: 100, fontSize: 90, fontFamily: 'Lilita One' };
  const { props, notes } = cleanLayerProps('text', given);
  assert.deepEqual(props, given);
  assert.deepEqual(notes, []);
});

test('a new pose moves the joints, in a batch as well', () => {
  const scene = createEmptyScene();
  const { id } = addLayer(scene, { type: 'rig3d', props: { pose: 'hero-idle' } });
  applyOp(scene, { op: 'update', id, patch: { pose: 'running' } });
  assert.deepEqual(scene.layers[0].joints, resolveCharacterPoseJoints('running'));
  updateLayer(scene, id, { joints: { headYaw: 12 } });
  assert.equal(scene.layers[0].joints.headYaw, 12);
  assert.equal(scene.layers[0].joints.leftLegPitch, resolveCharacterPoseJoints('running').leftLegPitch);
});

test('a color grade keeps all its values', () => {
  const scene = createEmptyScene();
  setColorGrade(scene, { preset: 'cyber-neon' });
  const expected = structuredClone(scene.colorGrade);
  applyOp(scene, { op: 'colorGrade', patch: { vignette: 0.1 } });
  assert.deepEqual(scene.colorGrade, { ...expected, vignette: 0.1 });
});

test('a new background is visible: over the old one, under the rest', () => {
  const scene = createEmptyScene();
  addLayer(scene, { type: 'world3d', props: { id: 'old' } });
  addLayer(scene, { type: 'text', props: { id: 'title', text: 'HI' } });
  const { notes } = addLayer(scene, { type: 'image', slot: 'full-bleed', props: { id: 'shot', objectFit: 'cover' } });
  assert.deepEqual(scene.layers.map((l) => l.id), ['old', 'shot', 'title']);
  assert.match(notes.join(), /old/);
});

test('wrong ids and types name the valid ones', () => {
  const scene = createEmptyScene();
  addLayer(scene, { type: 'text', props: { id: 'title', text: 'HI' } });
  assert.throws(() => updateLayer(scene, 'hero', {}), /title \(text\)/);
  assert.throws(() => addLayer(scene, { type: 'hologram' }), /Valid:.*world3d/);
  assert.equal(reorderLayer(scene, 'title', { position: 'up' }).index, 0);
});

test('label on a badge, colors with a style, private notes and joints', () => {
  assert.equal(cleanLayerProps('badge', { label: 'NEW' }).props.text, 'NEW');
  assert.equal(cleanLayerProps('text', { textStyle: 'gold-mythic', color: '#ff0000' }).props.fillMid, '#ff0000');
  assert.equal(cleanLayerProps('image', { _originalSrc: 'x.png' }).props._originalSrc, 'x.png');
  const rig = cleanLayerProps('rig3d', { joints: { rightArm: -150, headYaw: 900 } });
  assert.deepEqual(rig.props.joints, { headYaw: 180 });
  assert.equal(rig.notes.length, 2);
});

test('a palette that is not a list of colors never reaches the page', () => {
  for (const palette of ['#ff0000', { sky: '#ff0000' }, ['red']]) {
    const { props, notes } = cleanLayerProps('world3d', { palette });
    assert.equal(props.palette, undefined);
    assert.match(notes.join(), /palette/);
  }
});

test('a badge finds its corner: short slot names, away from the hero, as wide as its words', () => {
  const scene = (heroX) => ({ width: 1920, height: 1080, layers: [{ id: 'hero', type: 'rig3d', x: heroX, width: 700 }] });
  const badge = (heroX, slot, text = 'NEW') => addLayer(scene(heroX), { type: 'badge', slot, props: { text } }).layer;
  assert.ok(badge(1100).x < 960, 'hero on the right: badge on the left');
  assert.ok(badge(100).x > 960, 'hero on the left: badge on the right');
  assert.equal(badge(1100, 'top-right').x, badge(1100, 'badge-top-right').x);
  assert.ok(badge(1100, 'top-right').x + badge(1100, 'top-right').width < 1920);
  assert.ok(badge(1100, null, 'AGGIORNAMENTO').width > badge(1100).width * 1.8);
  assert.throws(() => badge(1100, 'moon'), /Unknown slot "moon"/);
});

test('a color grade given to the background reaches the scene', () => {
  const scene = createEmptyScene();
  const { id } = addLayer(scene, { type: 'world3d', props: { world: 'wasteland' } });
  const { notes } = updateLayer(scene, id, { grade: 'horror-cold', time: 'night' });
  assert.equal(scene.colorGrade.preset, 'horror-cold');
  assert.equal(scene.layers.find((l) => l.id === id).time, 'night');
  assert.match(notes.join(' '), /whole scene/);
  const wrong = updateLayer(scene, id, { colorGrade: 'zzz', time: 'day' });
  assert.equal(scene.layers.find((l) => l.id === id).time, 'day', 'a wrong grade does not lose the rest');
  assert.match(wrong.notes.join(' '), /Unknown color grade/);
  updateLayer(scene, id, { colorGrade: { contrast: 1.2 } });
  assert.equal(scene.colorGrade.contrast, 1.2);
});
