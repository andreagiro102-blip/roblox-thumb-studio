/**
 * The edits an agent can make to a scene, in one place: single-layer endpoints and batches used to have their
 * own copies, and only some of them moved the joints with the pose or kept the full colour grade.
 *
 * Functions change `scene` in place and return { id, notes }. They throw on a wrong id or type.
 */
import { insertLayer, isBackdropLayer } from './layerOrder.js';
import { cleanLayerProps, closestOption } from './layerInput.js';
import {
  CHARACTER_POSE_PRESETS,
  COLOR_GRADE_PRESETS,
  LAYER_FIELD_GUIDE,
  SEMANTIC_SLOTS,
  createDefaultLayer,
  resolveCharacterPoseJoints,
} from './sceneCore.js';
import { computeRelativeAlignment } from './sceneAnalysis.js';
import { resolveSlotBox } from './sceneComposer.js';
import { resolveLayerVisualBounds } from './visualBoundsEstimator.js';

const RELATIONS = ['below', 'above', 'left-of', 'right-of', 'align-left', 'align-right', 'align-center-x', 'align-top', 'align-bottom', 'align-center-y'];
const ALIGNMENTS = ['center', 'center-x', 'center-y', 'left', 'right', 'top', 'bottom', 'full-bleed'];
const FULL_CANVAS_TYPES = ['frame', 'vfx', 'world3d'];

function findLayer(scene, id) {
  const index = scene.layers.findIndex((l) => l.id === id);
  if (index === -1) {
    const available = scene.layers.map((l) => `${l.id} (${l.type})`).join(', ') || 'none, the canvas is empty';
    throw Object.assign(new Error(`Layer "${id}" not found. Layers: ${available}`), { status: 404 });
  }
  return index;
}

const SLOT_FAMILY = { badge: ['badge', 'hud'], text: ['title', 'subtitle'], shape: ['callout', 'hud'], rig3d: ['hero', 'rival'], creature3d: ['prop'], model3d: ['prop'], image: ['hero', 'prop'] };

/** The real slot for a short name: "top-right" on a badge is "badge-top-right". */
function slotName(slot, type) {
  if (!slot || SEMANTIC_SLOTS.includes(slot)) return slot;
  const asked = String(slot).trim().toLowerCase().replace(/[\s_]+/g, '-');
  const near = [asked, ...(SLOT_FAMILY[type] || []).map((family) => `${family}-${asked}`)].find((name) => SEMANTIC_SLOTS.includes(name));
  if (!near) throw new Error(`Unknown slot "${slot}". Valid: ${SEMANTIC_SLOTS.join(', ')}`);
  return near;
}

function slotBox(slot, scene, type) {
  const name = slotName(slot, type);
  return name ? resolveSlotBox(name, scene.width, scene.height) : null;
}

/** A badge as wide as its words, in the corner that was asked or else in the top corner away from the hero. */
function badgeBox(text, slot, scene) {
  const { width: W, height: H } = scene;
  const hero = scene.layers.find((l) => l.type === 'rig3d' && l.visible !== false);
  const heroOnLeft = hero && hero.x + hero.width / 2 < W / 2;
  const name = slotName(slot, 'badge') || (heroOnLeft ? 'badge-top-right' : 'badge-top-left');
  const box = resolveSlotBox(name, W, H);
  if (!name.startsWith('badge-')) return box;
  const width = Math.min(Math.round(box.width * 1.3), Math.round(box.height * (0.9 + Math.max(3, String(text || '').length) * 0.4)));
  const shift = { 'badge-top-right': box.width - width, 'badge-top-center': (box.width - width) / 2 }[name] || 0;
  return { ...box, x: Math.round(box.x + shift), width };
}

export function addLayer(scene, { type, slot, props = {}, index }) {
  if (['three3d', 'avatar3d'].includes(type)) {
    throw new Error(`"${type}" layers were removed in v7. Use "world3d" for scenery, "rig3d" for a character, "creature3d" for a creature.`);
  }
  const realType = type === 'prop3d' ? 'model3d' : type;
  if (!LAYER_FIELD_GUIDE[realType]) throw new Error(`Unknown layer type "${type}". Valid: ${Object.keys(LAYER_FIELD_GUIDE).join(', ')}`);
  const { props: clean, notes } = cleanLayerProps(realType, props);
  if (clean.id && scene.layers.some((l) => l.id === clean.id)) {
    delete clean.id;
    notes.push(`id "${props.id}" is already used: the new layer got another one.`);
  }
  const created = createDefaultLayer(realType, {
    ...(FULL_CANVAS_TYPES.includes(realType) ? { x: 0, y: 0, width: scene.width, height: scene.height } : {}),
    ...((realType === 'badge' ? badgeBox(clean.text, slot, scene) : slotBox(slot, scene, realType)) || {}),
    ...clean,
  });
  if (Number.isFinite(index)) {
    scene.layers.splice(Math.max(0, Math.min(scene.layers.length, Math.round(index))), 0, created);
  } else if (realType === 'world3d' || (slot === 'full-bleed' && ['image', 'code'].includes(realType))) {
    // Over an older backdrop, or it would not be seen, and under everything else
    const covered = scene.layers.findIndex((l) => !isBackdropLayer(l, scene.width, scene.height));
    const at = covered === -1 ? scene.layers.length : covered;
    if (at > 0) notes.push(`It covers the older background "${scene.layers[at - 1].id}": remove that one if it is not needed.`);
    scene.layers.splice(at, 0, created);
  } else {
    scene.layers = insertLayer(scene.layers, created, scene.width, scene.height);
  }
  return { id: created.id, layer: created, notes };
}

export function updateLayer(scene, id, patch = {}) {
  const index = findLayer(scene, id);
  const current = scene.layers[index];
  const { type: _type, id: _id, ...wanted } = patch;
  // The grade belongs to the whole picture, but the background is where one looks for it
  const grade = current.type === 'world3d' ? wanted.colorGrade ?? wanted.grade : null;
  if (grade) {
    delete wanted.colorGrade;
    delete wanted.grade;
  }
  const { props, notes } = cleanLayerProps(current.type, wanted);
  if (grade) {
    try {
      notes.push(...setColorGrade(scene, typeof grade === 'object' ? { patch: grade } : { preset: grade }).notes, 'The color grade belongs to the whole scene: applied there.');
    } catch (err) {
      notes.push(`${err.message}. Ignored.`);
    }
  }
  const next = { ...current, ...props };
  if (props.shadow) next.shadow = { ...(current.shadow || {}), ...props.shadow };
  if (current.type === 'rig3d' && (props.pose || props.joints)) {
    const preset = props.pose && CHARACTER_POSE_PRESETS.find((p) => p.id === props.pose);
    next.joints = { ...resolveCharacterPoseJoints(next.pose, preset ? {} : current.joints), ...(props.joints || {}) };
    if (preset && props.yaw === undefined) next.yaw = preset.yaw;
    if (preset && props.pitch === undefined) next.pitch = preset.pitch;
  }
  scene.layers[index] = next;
  return { id, layer: next, notes };
}

export function alignLayer(scene, id, { slot, align, relativeTo, relation, gap = 16 } = {}, bounds = {}) {
  const layer = { ...scene.layers[findLayer(scene, id)] };
  if (!slot && !align && !relativeTo) throw new Error('Say where: slot, align, or relativeTo + relation.');
  if (relation && !RELATIONS.includes(relation)) throw new Error(`Unknown relation "${relation}". Valid: ${RELATIONS.join(', ')}`);
  if (align && !ALIGNMENTS.includes(align)) throw new Error(`Unknown align "${align}". Valid: ${ALIGNMENTS.join(', ')}`);
  if (Boolean(relativeTo) !== Boolean(relation)) throw new Error('relativeTo and relation go together.');

  Object.assign(layer, slotBox(slot, scene, layer.type) || {});
  if (relativeTo) {
    const target = scene.layers[findLayer(scene, relativeTo)];
    const { x, y } = computeRelativeAlignment(layer, target, relation, gap, bounds);
    Object.assign(layer, { x, y });
  }
  if (align === 'full-bleed') {
    Object.assign(layer, { x: 0, y: 0, width: scene.width, height: scene.height });
  } else if (align) {
    const vb = resolveLayerVisualBounds(layer, bounds);
    const { width: W, height: H } = scene;
    const dx = { center: W / 2 - vb.cx, 'center-x': W / 2 - vb.cx, left: W * 0.045 - vb.x, right: W * 0.955 - vb.right }[align] || 0;
    const dy = { center: H / 2 - vb.cy, 'center-y': H / 2 - vb.cy, top: H * 0.055 - vb.y, bottom: H * 0.84 - vb.bottom }[align] || 0;
    layer.x = Math.round(layer.x + dx);
    layer.y = Math.round(layer.y + dy);
  }
  scene.layers[findLayer(scene, id)] = layer;
  return { id, layer, notes: [] };
}

export function removeLayer(scene, id) {
  const [removed] = scene.layers.splice(findLayer(scene, id), 1);
  return { id, layer: removed, notes: [] };
}

export function reorderLayer(scene, id, { position, index } = {}) {
  const from = findLayer(scene, id);
  const [layer] = scene.layers.splice(from, 1);
  const last = scene.layers.length;
  const to = { top: last, bottom: 0, up: from + 1, down: from - 1 }[position] ?? (Number.isFinite(index) ? Math.round(index) : from);
  const clamped = Math.max(0, Math.min(last, to));
  scene.layers.splice(clamped, 0, layer);
  return { id, layer, index: clamped, notes: [] };
}

export function setColorGrade(scene, { preset, patch = {} } = {}) {
  const notes = [];
  let grade = scene.colorGrade || {};
  if (preset) {
    const options = COLOR_GRADE_PRESETS.map((g) => g.id);
    const match = closestOption(preset, options);
    if (!match) throw new Error(`Unknown color grade "${preset}". Valid: ${options.join(', ')}`);
    if (match !== preset) notes.push(`color grade "${preset}" does not exist: used "${match}".`);
    const { id, label: _label, ...values } = COLOR_GRADE_PRESETS.find((g) => g.id === match);
    grade = { ...values, preset: id };
  }
  scene.colorGrade = { ...grade, ...patch };
  return { colorGrade: scene.colorGrade, notes };
}

/** Runs one batch operation; the caller collects the errors. */
export function applyOp(scene, item, bounds) {
  switch (item?.op) {
    case 'add':
      return addLayer(scene, { ...item, type: item.type || item.layer?.type || 'text', props: item.props || item.layer || {} });
    case 'update':
      return updateLayer(scene, item.id, item.patch || item.props || {});
    case 'align':
      return alignLayer(scene, item.id, item, bounds);
    case 'remove':
      return removeLayer(scene, item.id);
    case 'reorder':
      return reorderLayer(scene, item.id, item);
    case 'colorGrade':
      return setColorGrade(scene, item);
    default:
      throw new Error(`Unknown op "${item?.op}". Valid: add, update, align, remove, reorder, colorGrade`);
  }
}
