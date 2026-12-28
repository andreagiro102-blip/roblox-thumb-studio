/**
 * Registry and assembly of the generated worlds.
 *
 * Coordinates: the camera stands at (0, eye, 10) and looks along -z. The hero stands around z = 0, i.e. 10 units
 * away, and is about 5.5 units tall. Horizontal positions are given in screen terms (-1 left edge, 1 right edge)
 * so the same composition works in 16:9, 1:1 and 9:16.
 */
import * as THREE from 'three';
import { WORLD_TYPES } from '../../../../shared/worldCatalog.js';
import { applyMood, createSky, resolveMood, worldMaterials } from './atmosphere.js';
import { createRng, WorldKit } from './kit.js';
import { haunted } from './halls.js';
import { meadow } from './nature.js';
import { volcano } from './fantasy.js';
import { candy, skyObby, space } from './dreams.js';
import { arcane } from './arcane.js';
import { arena, dojo } from './battle.js';
import { farm, prison, racetrack, runway, stadium, wasteland } from './play.js';
import { city, factory, shopStreet } from './urban.js';
import { vault } from './vault.js';
import { island, jungle, snow } from './wild.js';

const BUILDERS = {
  volcano,
  meadow,
  'haunted-hall': haunted,
  candy,
  space,
  'sky-obby': skyObby,
  jungle,
  island,
  snow,
  'city-night': city,
  'shop-street': shopStreet,
  factory,
  vault,
  dojo,
  arena,
  racetrack,
  stadium,
  runway,
  farm,
  prison,
  wasteland,
  arcane,
};

export const CAMERA_Z = 10;

/** Colours and lights of a world, without building it. */
export function worldMood({ world = 'meadow', palette = null, time = 'auto' } = {}) {
  const entry = WORLD_TYPES.find((w) => w.id === world) || WORLD_TYPES.find((w) => w.id === 'meadow');
  const pal = entry.palette.map((c, i) => (/^#[0-9a-f]{6}$/i.test(palette?.[i] || '') ? palette[i] : c));
  return { entry, definition: BUILDERS[entry.id], pal, mood: resolveMood(BUILDERS[entry.id], pal, time) };
}

export function buildWorld({ world = 'meadow', seed = 7, focus = 'right', palette = null, time = 'auto', aspect = 16 / 9 } = {}) {
  const { definition, pal, mood } = worldMood({ world, palette, time });

  // Narrow boxes open the lens a little, or the scenery would become a slit
  const fov = aspect >= 1.4 ? 38 : aspect >= 0.8 ? 38 + ((1.4 - aspect) / 0.6) * 8 : 46 + ((0.8 - aspect) / 0.24) * 12;
  const camera = new THREE.PerspectiveCamera(Math.min(62, fov), aspect, 0.5, 260);
  const eye = mood.eye ?? 2.9;
  camera.position.set(0, eye, CAMERA_Z);
  camera.rotation.x = mood.tilt ?? 0.02;
  camera.updateMatrixWorld();

  const side = focus === 'left' ? -1 : focus === 'center' ? 0 : 1;
  const tanV = Math.tan((camera.fov * Math.PI) / 360);
  const tanH = tanV * aspect;
  const focusNdc = side * (aspect >= 1.4 ? 0.48 : 0.34);
  const rng = createRng(seed);
  const kit = new WorldKit(rng);

  const context = {
    k: kit,
    rng,
    pal,
    mood,
    aspect,
    eye,
    tanH,
    tanV,
    focus: focusNdc,
    /** -1 or 1: the half where the title goes (for a centred hero, a seeded choice). */
    title: side === 0 ? rng.sign() : -side,
    centered: side === 0,
    /** World x that appears at screen position `ndc` for an object at depth z. */
    x: (ndc, z) => ndc * tanH * (CAMERA_Z - z),
    /** Half the visible width at depth z. */
    half: (z) => tanH * (CAMERA_Z - z),
    /** Rotation that sends a street or corridor towards screen position `ndc`. */
    aim: (ndc) => -Math.atan(ndc * tanH),
    /** Screen position of a point: used to keep the hero's zone clear. */
    ndc: (x, z) => x / (tanH * Math.max(0.5, CAMERA_Z - z)),
    /** `count` seeded spots between two depths that stay out of the hero's zone. */
    scatter(count, { z: [near, far], clear = 0.3, spread = 1.15, power = 1 }, draw) {
      for (let i = 0, tries = 0; i < count && tries < count * 8; tries++) {
        const z = near + (far - near) * Math.pow(rng.next(), power);
        const ndc = rng.range(-spread, spread);
        if (Math.abs(ndc - focusNdc) < clear) continue;
        draw(ndc * tanH * (CAMERA_Z - z), z, i, ndc);
        i++;
      }
    },
  };

  const scene = new THREE.Scene();
  scene.add(createSky());
  const movers = applyMood(scene, mood, { focusNdc, tanH, seed: Number(seed) || 0 });
  const lights = definition.build(context) || [];
  for (const [color, power, x, y, z, reach] of lights) {
    const lamp = new THREE.PointLight(new THREE.Color(color), power, reach ?? 30, 1.6);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  scene.add(kit.toMeshes(worldMaterials()));
  return { scene, camera, mood, movers, focusNdc };
}
