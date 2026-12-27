/**
 * One-piece bendable limb for the character rig.
 *
 * Two rigid blocks around a hinge leave a wedge-shaped gap at every elbow and knee, which reads as a broken
 * joint; a tube that curves reads as rubber. Here one rounded box is folded twice, half of the angle each time:
 * the limb stays closed at any angle, every side stays flat and the elbow shows one crisp chamfer.
 */
import * as THREE from 'three';

/** Centreline with two folds, `zone` apart around `bendAt`. s = distance from the top; angle = rotation around X. */
export function createLimbCurve({ length, bendAt, bend, zone }) {
  const folds = [bendAt - zone / 2, bendAt + zone / 2];
  const pointAt = (s) => {
    const d = Math.max(0, Math.min(length, s));
    let y = 0;
    let z = 0;
    [0, ...folds].forEach((from, i, starts) => {
      const run = Math.max(0, Math.min(d, starts[i + 1] ?? length) - from);
      y -= Math.cos((bend * i) / 2) * run;
      z -= Math.sin((bend * i) / 2) * run;
    });
    return { y, z };
  };
  return { length, bend, folds, pointAt };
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

/** Distance of the rings that hold each fold tight: the light catches an edge this wide. */
const EDGE = 0.03;

export function createBendableLimbGeometry(curve, { width, depth, radius = 0.09 }) {
  const { length, bend, folds } = curve;
  const section = roundedRectSection(width, depth, radius);
  const n = section.length;

  // Ring stations: rounded ends, and three parallel rings on the mitre plane of each fold
  const rings = [];
  const capSteps = 4;
  for (let i = capSteps; i >= 0; i--) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ s: radius * (1 - Math.sin(a)), inset: radius * (1 - Math.cos(a)), angle: 0, stretch: 1 });
  }
  folds.forEach((s, i) => {
    const plane = { inset: 0, angle: (bend * (i + 0.5)) / 2, stretch: 1 / Math.cos(bend / 4) };
    for (const step of [-EDGE, 0, EDGE]) rings.push({ s: s + step, ...plane });
  });
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ s: length - radius + radius * Math.sin(a), inset: radius * (1 - Math.cos(a)), angle: bend, stretch: 1 });
  }

  // Inside a tight bend the two halves run into each other: from there on both stop on the plane that halves
  // the angle, so they share one crease instead of overlapping
  const half = Math.abs(bend) / 2;
  const corner = curve.pointAt(folds[0]);
  corner.y -= (folds[1] - folds[0]) / 2 / Math.cos(half / 2);
  const meetsAt = half > 0.01 ? ((folds[1] - folds[0]) / 2 - EDGE) / Math.tan(half / 2) : Infinity;
  const reach = Math.min(folds[0], length - folds[1]) - radius - EDGE * 2;
  const deepest = half > 0.01 ? reach / Math.tan(half) : Infinity;

  const positions = [];
  const place = (x, z, { s, angle, stretch }) => {
    const inside = -z * Math.sign(bend);
    if (stretch !== 1 && inside > meetsAt) {
      const d = (Math.min(inside, Math.max(deepest, meetsAt)) * -Math.sign(bend)) / Math.cos(half);
      positions.push(x, corner.y - Math.sin(bend / 2) * d, corner.z + Math.cos(bend / 2) * d);
      return;
    }
    const c = curve.pointAt(s);
    positions.push(x, c.y - Math.sin(angle) * z * stretch, c.z + Math.cos(angle) * z * stretch);
  };
  for (const ring of rings) {
    const kx = (width * 0.5 - ring.inset) / (width * 0.5);
    const kz = (depth * 0.5 - ring.inset) / (depth * 0.5);
    for (const [x, z] of section) place(x * kx, z * kz, ring);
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
  place(0, 0, rings[0]);
  const bottomCentre = positions.length / 3;
  place(0, 0, rings[rings.length - 1]);
  const last = (rings.length - 1) * n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(topCentre, j, i);
    index.push(bottomCentre, last + i, last + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Unrolled like a sleeve: around the section, along the limb
  const uv = [];
  for (const ring of rings) section.forEach((_, i) => uv.push((i / n) * 3, ring.s));
  uv.push(0, 0, 0, length);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
