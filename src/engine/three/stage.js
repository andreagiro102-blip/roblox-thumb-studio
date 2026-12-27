/**
 * Puts the subjects back into the world they stand in.
 *
 * Characters and creatures are drawn on their own layer, so they can be moved and reordered. Here invisible copies
 * of them stand in the scenery, where the camera sees them at the same place and size: they leave a real shadow
 * and darken the ground at their feet.
 */
import * as THREE from 'three';
import { buildCreature } from './creatureBuilder.js';
import { buildRobloxCharacterRig } from './RobloxRigBuilder.js';
import { subjectCamera } from './subjectCamera.js';

const SUBJECTS = {
  rig3d: { build: buildRobloxCharacterRig, zoom: 1.05, yaw: -0.34 },
  creature3d: { build: buildCreature, zoom: 1, yaw: -0.4 },
};

/** The backdrop world of a scene, or null: whatever lights the subjects. */
export function sceneWorld(scene) {
  const { width: W = 1920, height: H = 1080 } = scene || {};
  return (scene?.layers || []).find((l) => l.type === 'world3d' && l.visible !== false && l.width >= W * 0.8 && l.height >= H * 0.8) || null;
}

/** Layers that leave a shadow on `world`. */
export function shadowCasters(scene, world) {
  if (!world || sceneWorld(scene)?.id !== world.id) return [];
  return scene.layers.filter((l) => SUBJECTS[l.type] && l.visible !== false && (l.opacity ?? 1) > 0.5 && !l.rotation && l.grounded !== false);
}

/** Changes only when the shadow of some subject changes. */
export function castKey(cast) {
  return JSON.stringify(cast.map((l) => [l.type, l.x, l.y, l.width, l.height, l.zoom, l.yaw, l.pitch, l.roll, l.lens, l.flipX, l.pose, l.joints, l.hat, l.rightProp, l.leftProp, l.outfit, l.creature]));
}

const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
ghost.userData.cached = true;

export function addShadowCasters(scene, camera, world, cast) {
  const tanV = Math.tan((camera.fov * Math.PI) / 360);
  for (const layer of cast) {
    const kind = SUBJECTS[layer.type];
    const rig = kind.build(layer);
    rig.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material !== ghost) for (const m of [o.material].flat()) if (!m.userData?.cached) { m.map?.dispose(); m.dispose(); }
      o.castShadow = o !== rig.userData.face && !o.material.transparent;
      o.receiveShadow = false;
      o.material = ghost;
    });
    const root = new THREE.Group();
    root.rotation.order = 'YXZ';
    root.rotation.set(Number(layer.pitch ?? 0.06), Number(layer.yaw ?? kind.yaw), Number(layer.roll ?? 0));
    root.add(rig);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);

    // Where the origin of the subject falls on the picture, and how large one of its units is there
    const view = subjectCamera(layer, kind.zoom);
    view.updateMatrixWorld();
    const origin = new THREE.Vector3().project(view);
    const flip = layer.flipX ? -1 : 1;
    const ndcX = ((layer.x - world.x + layer.width * (0.5 + (origin.x * flip) / 2)) / world.width) * 2 - 1;
    const ndcY = 1 - ((layer.y - world.y + layer.height * (0.5 - origin.y / 2)) / world.height) * 2;
    const unit = layer.height / (2 * Math.tan((view.fov * Math.PI) / 360) * view.position.length()) / world.height;

    // The point of the ray where the feet touch the ground: both the drop and the scale grow with the distance
    const jump = Math.max(0, Number(rig.userData.airborne || 0));
    const up = Math.sin(camera.rotation.x) + Math.cos(camera.rotation.x) * ndcY * tanV;
    const perMetre = unit * 2 * tanV;
    const fall = up + perMetre * (box.min.y - jump);
    if (fall > -0.03) continue;
    const distance = Math.min(40, camera.position.y / -fall);
    root.scale.set(flip * perMetre * distance, perMetre * distance, perMetre * distance);
    root.position.set(camera.position.x + ndcX * tanV * camera.aspect * distance, camera.position.y + up * distance, camera.position.z - distance);
    if (flip < 0) root.rotation.y *= -1;
    scene.add(root);
  }
}
