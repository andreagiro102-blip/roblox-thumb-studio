/**
 * One-piece bendable limb for the character rig.
 *
 * Two rigid blocks around a hinge leave a wedge-shaped gap at every elbow and knee, which reads as
 * a broken joint. Here a single rounded box is swept along a curve that turns inside a short zone,
 * so the limb stays closed at any angle while the straight parts keep the flat Roblox look.
 */
import * as THREE from 'three';

const smooth = (t) => t * t * (3 - 2 * t);

/** Centreline sampler. s = distance from the top; angle is the rotation around X at that point. */
export function createLimbCurve({ length, bendAt, bend, zone }) {
  const from = bendAt - zone * 0.5;
  const angleAt = (s) => bend * smooth(Math.max(0, Math.min(1, (s - from) / zone)));
  const slopeAt = (s) => {
    const t = (s - from) / zone;
    return t <= 0 || t >= 1 ? 0 : (bend * 6 * t * (1 - t)) / zone;
  };
  const N = 240;
  const ds = length / N;
  const table = [[0, 0]];
  for (let i = 0; i < N; i++) {
    const a = angleAt((i + 0.5) * ds);
    const [y, z] = table[i];
    table.push([y - Math.cos(a) * ds, z - Math.sin(a) * ds]);
  }
  const pointAt = (s) => {
    const f = Math.max(0, Math.min(N, s / ds));
    const i = Math.min(N - 1, Math.floor(f));
    const k = f - i;
    return { y: table[i][0] + (table[i + 1][0] - table[i][0]) * k, z: table[i][1] + (table[i + 1][1] - table[i][1]) * k };
  };
  return { length, angleAt, slopeAt, pointAt };
}

function roundedRectSection(width, depth, radius, segs = 4) {
  const hw = width * 0.5 - radius;
  const hd = depth * 0.5 - radius;
  const pts = [];
  const corners = [
    [hw, hd, 0],
    [-hw, hd, Math.PI / 2],
    [-hw, -hd, Math.PI],
    [hw, -hd, Math.PI * 1.5],
  ];
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = start + (i / segs) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
    }
  }
  return pts;
}

export function createBendableLimbGeometry(curve, { width, depth, radius = 0.09 }) {
  const { length } = curve;
  const section = roundedRectSection(width, depth, radius);
  const n = section.length;

  // Ring stations: rounded ends, denser where the limb turns
  const rings = [];
  const capSteps = 4;
  for (let i = capSteps; i >= 0; i--) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ s: radius * (1 - Math.sin(a)), inset: radius * (1 - Math.cos(a)) });
  }
  const body = 30;
  for (let i = 1; i < body; i++) rings.push({ s: radius + ((length - radius * 2) * i) / body, inset: 0 });
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ s: length - radius + radius * Math.sin(a), inset: radius * (1 - Math.cos(a)) });
  }

  const positions = [];
  const place = (x, zLocal, s) => {
    const angle = curve.angleAt(s);
    const slope = curve.slopeAt(s);
    // On the inside of the bend keep vertices from crossing over each other
    let z = zLocal;
    if (slope !== 0 && z * -slope > 0.94) z = 0.94 / -slope;
    const c = curve.pointAt(s);
    positions.push(x, c.y - Math.sin(angle) * z, c.z + Math.cos(angle) * z);
  };
  for (const ring of rings) {
    const kx = (width * 0.5 - ring.inset) / (width * 0.5);
    const kz = (depth * 0.5 - ring.inset) / (depth * 0.5);
    for (const [x, z] of section) place(x * kx, z * kz, ring.s);
  }
  const index = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const a = r * n + i;
      const b = r * n + ((i + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  }
  const topCentre = positions.length / 3;
  place(0, 0, 0);
  const bottomCentre = positions.length / 3;
  place(0, 0, length);
  const last = (rings.length - 1) * n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(topCentre, j, i);
    index.push(bottomCentre, last + i, last + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
