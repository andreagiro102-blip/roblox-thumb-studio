/**
 * Hair made of thick locks: each one is a flattened tube that bends along a curve and ends in a point.
 *
 * Units are those of the head: a cylinder of radius 0.58, from y -0.57 to 0.57, facing +z.
 */
import * as THREE from 'three';

const SIDES = 10;
const STEPS = 9;

/** Lock along `points`. `width` across, `thick` along `out`, the direction away from the head. */
function lockGeometry(points, width, thick, out, taper = 2.3) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const position = [];
  const index = [];
  const n = new THREE.Vector3(...out).normalize();
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const p = curve.getPoint(t);
    const dir = curve.getTangent(t);
    const side = new THREE.Vector3().crossVectors(dir, n).normalize();
    const up = new THREE.Vector3().crossVectors(side, dir).normalize();
    // Full almost to the end, then a quick point
    const k = Math.pow(Math.max(0, 1 - Math.pow(t, taper)), 0.8) * (0.72 + 0.28 * Math.min(1, t * 4)) + 0.002;
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const q = p.clone().addScaledVector(side, (Math.cos(a) * width * k) / 2).addScaledVector(up, (Math.sin(a) * thick * k) / 2);
      position.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i < STEPS; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = i * SIDES + j;
      const b = i * SIDES + ((j + 1) % SIDES);
      index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Same irregular numbers every time. */
const noise = (i) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

export const HAIR_STYLES = ['messy', 'spiky', 'long', 'ponytail', 'bob'];

/** `under`: only what comes out below a hat. */
export function buildHair(style, color, { under = false } = {}) {
  const group = new THREE.Group();
  const tone = new THREE.Color(color || '#4a2c1c');
  const material = (k) => new THREE.MeshPhysicalMaterial({ color: tone.clone().multiplyScalar(k), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35, side: THREE.DoubleSide });
  // Neighbouring locks in slightly different tones: that is what separates them at a small size
  const tones = [material(1), material(1.28), material(0.78)];
  let serial = 0;
  const lock = (points, width, thick, out, taper) => {
    const mesh = new THREE.Mesh(lockGeometry(points, width, thick, out, taper), tones[serial++ % 3]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const add = (geometry, y, z = 0) => {
    const mesh = new THREE.Mesh(geometry, tones[2]);
    mesh.position.set(0, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const longHair = style === 'long';
  const bob = style === 'bob';
  const backEnd = longHair ? -1.5 : bob ? -0.62 : -0.42;

  // Closed shell under the locks, open on the face
  add(new THREE.CylinderGeometry(0.625, 0.6, 0.62, 28, 1, true, Math.PI * 0.36, Math.PI * 1.28), 0.12, -0.01);
  if (!under) add(new THREE.SphereGeometry(0.635, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.62, 1), 0.38, -0.01);

  // Ring from one temple to the other around the back. a = 0 is the face, +-PI the nape
  const ring = longHair ? 17 : 15;
  for (let i = 0; i < ring; i++) {
    const a = -Math.PI + ((i + 0.5) / ring) * Math.PI * 2;
    const front = Math.cos(a);
    if (front > 0.62) continue;
    const [sx, cz] = [Math.sin(a), Math.cos(a)];
    const end = front > 0.2 ? Math.max(backEnd, longHair ? -0.95 : bob ? -0.5 : -0.12) : backEnd;
    const flare = longHair ? 0.1 : bob ? -0.02 : 0.12;
    const r = 0.63;
    const j = noise(i + 3) * 0.06;
    lock([[sx * r * 0.92, 0.5, cz * r * 0.92], [sx * (r + 0.07), 0.16, cz * (r + 0.07)], [sx * (r + 0.05) + j, (end - 0.1) / 2, cz * (r + 0.05)], [sx * (r + flare) + j, end + noise(i) * 0.07, cz * (r + flare)]], 0.36, 0.17, [sx, 0.1, cz]);
  }
  if (under) return group;

  if (style === 'spiky') {
    // [root x, root z, tip x, tip y, tip z, width]: from the front row to the nape, each row leaning further back
    const spikes = [
      [-0.3, 0.3, -0.5, 1.0, 0.66, 0.5], [0.04, 0.34, 0.16, 1.14, 0.74, 0.56], [0.34, 0.28, 0.66, 0.98, 0.56, 0.5],
      [-0.44, 0.06, -1.0, 1.1, 0.2, 0.6], [-0.16, 0.08, -0.34, 1.42, 0.2, 0.66], [0.18, 0.08, 0.4, 1.4, 0.14, 0.66], [0.46, 0.04, 1.04, 1.04, 0.12, 0.6],
      [-0.5, -0.16, -1.14, 0.7, -0.24, 0.56], [0, -0.14, 0.06, 1.5, -0.36, 0.7], [0.5, -0.18, 1.16, 0.64, -0.28, 0.56],
      [-0.32, -0.34, -0.74, 1.12, -0.82, 0.62], [0.32, -0.34, 0.76, 1.1, -0.84, 0.62], [0, -0.44, 0, 0.92, -1.16, 0.62], [-0.4, -0.4, -0.84, 0.36, -0.92, 0.54], [0.4, -0.4, 0.86, 0.34, -0.92, 0.54],
    ];
    for (const [x, z, tx, ty, tz, width] of spikes) {
      const base = 0.46;
      // Bulging outwards first, then up: a flame, not a petal
      lock([[x * 0.7, base, z * 0.7], [x + (tx - x) * 0.42, base + (ty - base) * 0.3, z + (tz - z) * 0.42], [x + (tx - x) * 0.72, base + (ty - base) * 0.64, z + (tz - z) * 0.74], [tx, ty, tz]], width, 0.46, [x * 0.4, 0.25, z >= 0 ? 1 : -1], 1.25);
    }
  } else {
    // Crown: locks that start from one whorl at the back of the head and fall over each other
    const crown = 13;
    for (let i = 0; i < crown; i++) {
      const a = (i / crown) * Math.PI * 2 + 0.2;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const lift = style === 'messy' ? 0.13 + noise(i) * 0.09 : 0.05;
      lock([[sx * 0.05, 0.74, -0.16], [sx * 0.34, 0.8 + lift, cz * 0.34 - 0.08], [sx * 0.62, 0.58 + lift, cz * 0.6], [sx * (0.72 + lift * 0.6), 0.3 + noise(i + 9) * 0.05, cz * 0.7]], 0.44, 0.2, [sx, 1.2, cz]);
    }
    if (style === 'messy') {
      for (const [x, tx, ty, tz] of [[-0.1, -0.34, 1.16, 0.08], [0.14, 0.42, 1.12, -0.02], [0.02, 0.1, 1.2, -0.3]]) lock([[x, 0.68, -0.05], [(x + tx) / 2, 0.95, tz * 0.4], [tx, ty, tz]], 0.3, 0.2, [x, 0.2, 1]);
    }
  }

  // Fringe: swept to one side, tips above the eyes
  const fringe = longHair || bob ? [[-0.46, -0.6, 0.02], [-0.3, -0.42, 0.13], [-0.12, -0.22, 0.17], [0.06, -0.02, 0.18], [0.24, 0.2, 0.17], [0.4, 0.42, 0.12], [0.5, 0.6, 0.0]] : [[-0.48, -0.66, 0.04], [-0.3, -0.5, 0.17], [-0.1, -0.3, 0.2], [0.12, -0.04, 0.22], [0.3, 0.26, 0.22], [0.46, 0.56, 0.12]];
  fringe.forEach(([x, tx, ty], i) => {
    const z = (px) => Math.sqrt(Math.max(0.02, 0.44 - px * px));
    const tip = Math.max(-0.7, Math.min(0.7, tx));
    lock([[x * 0.55, 0.72, 0.2], [x * 0.95, 0.62, z(x) * 0.96], [(x + tip) / 2, (0.56 + ty) / 2 + 0.02, z((x + tip) / 2) + 0.09], [tip, ty + noise(i + 5) * 0.025, z(tip) + 0.05]], 0.33, 0.16, [x, 0.2, 1]);
  });
  // A lock in front of each ear
  for (const s of [-1, 1]) lock([[s * 0.52, 0.5, 0.26], [s * 0.65, 0.2, 0.3], [s * 0.63, longHair ? -0.3 : -0.06, 0.3], [s * 0.6, longHair ? -0.9 : bob ? -0.45 : -0.22, 0.34]], 0.26, 0.15, [s, 0, 0.4]);

  if (style === 'ponytail') {
    for (let i = 0; i < 5; i++) {
      const s = (i - 2) * 0.13;
      lock([[s * 0.4, 0.62, -0.5], [s, 0.86, -0.92], [s * 1.7 + 0.12, 0.3, -1.22], [s * 1.5 + 0.3, -0.62 + Math.abs(s) * 0.6, -1.02]], 0.36, 0.3, [s, 0.5, -1]);
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.06, 10, 18), new THREE.MeshPhysicalMaterial({ color: '#ff4d6d', roughness: 0.4 }));
    band.position.set(0, 0.7, -0.6);
    band.rotation.x = 0.9;
    group.add(band);
  }
  return group;
}
