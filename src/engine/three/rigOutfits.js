/** Clothes that say what the game is about: each entry dresses the torso (2 wide, from y 0 to 1.8, front at z 0.51). */
import * as THREE from 'three';

const ext = (points, depth, bevel = 0.03) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 });

/** Digits made of bars: readable at any size, no font needed. */
function digit(put, mat, segments, x, y, z, s = 1) {
  const bars = { a: [0, 0.4, 0.34, 0.11], g: [0, 0, 0.34, 0.11], d: [0, -0.4, 0.34, 0.11], f: [-0.17, 0.2, 0.11, 0.5], b: [0.17, 0.2, 0.11, 0.5], e: [-0.17, -0.2, 0.11, 0.5], c: [0.17, -0.2, 0.11, 0.5] };
  for (const name of segments) {
    const [bx, by, w, h] = bars[name];
    put(new THREE.BoxGeometry(w * s, h * s, 0.05), mat, x + bx * s, y + by * s, z);
  }
}

/** `t`: { put, box, cloth, plastic, shirt, accent } where shirt is a lifted THREE.Color and accent a hex string. */
export const OUTFITS = {
  racer({ put, box, cloth, plastic, shirt, accent }) {
    const trim = cloth(accent);
    const deep = cloth(shirt.clone().multiplyScalar(0.55));
    const red = cloth('#ef2b3d');
    // Wide band down the chest, checkers across it, stand-up collar, belt
    put(box(0.62, 1.64, 0.08, 0.04, 0.03), trim, 0, 0.93, 0.5);
    put(box(0.16, 1.64, 0.1, 0.03, 0.02), red, 0.46, 0.93, 0.5);
    put(box(0.16, 1.64, 0.1, 0.03, 0.02), red, -0.46, 0.93, 0.5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) put(new THREE.BoxGeometry(0.15, 0.15, 0.04), (i + j) % 2 ? plastic('#14161f') : plastic('#ffffff'), (i - 1.5) * 0.15, 1.12 + j * 0.15, 0.56);
    put(box(2.02, 0.26, 1.08, 0.06, 0.04), deep, 0, 0.18, 0);
    put(box(0.36, 0.24, 0.1, 0.04, 0.03), plastic('#ffcf4a', { roughness: 0.25, metalness: 0.7 }), 0, 0.18, 0.56);
    put(new THREE.TorusGeometry(0.5, 0.14, 12, 28), trim, 0, 1.76, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      put(box(0.42, 0.3, 0.06, 0.03, 0.02), plastic(s > 0 ? '#ffd23c' : '#ffffff'), 0.76 * s, 1.36, 0.53);
      put(box(0.6, 0.12, 1.1, 0.03, 0.03), trim, 0.66 * s, 1.74, 0);
    }
  },

  jersey({ put, box, cloth, shirt, accent }) {
    const trim = cloth(accent);
    const deep = cloth(shirt.clone().multiplyScalar(0.62));
    for (const x of [-0.72, 0.72]) put(box(0.3, 1.66, 1.045, 0.03, 0.03), deep, x, 0.93, 0);
    // V collar and a big number
    for (const s of [-1, 1]) put(ext([[0, 0], [0.1 * s, 0], [0.5 * s, 0.42], [0.36 * s, 0.46]], 0.05), trim, 0, 1.32, 0.5);
    digit(put, trim, 'bc', -0.22, 0.84, 0.55, 0.98);
    digit(put, trim, 'abcdef', 0.2, 0.84, 0.55, 0.98);
    put(box(2.0, 0.14, 1.06, 0.04, 0.03), trim, 0, 0.14, 0);
  },

  overalls({ put, box, cloth, plastic, accent }) {
    const denim = cloth(accent);
    const seam = cloth(new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), 0.35));
    const gold = plastic('#ffcf4a', { roughness: 0.25, metalness: 0.7 });
    put(box(2.03, 0.78, 1.1, 0.08, 0.05), denim, 0, 0.4, 0);
    put(ext([[-0.66, 0], [0.66, 0], [0.56, 0.74], [-0.56, 0.74]], 0.08), denim, 0, 0.72, 0.5);
    put(ext([[-0.34, 0], [0.34, 0], [0.34, 0.36], [-0.34, 0.36]], 0.05, 0.02), seam, 0, 0.86, 0.58);
    put(box(1.18, 0.07, 0.06, 0.02, 0.015), seam, 0, 1.42, 0.62);
    for (const s of [-1, 1]) {
      put(box(0.26, 0.62, 0.09, 0.04, 0.03), denim, 0.52 * s, 1.58, 0.52, -0.06, 0, 0.06 * s);
      put(box(0.26, 0.12, 1.06, 0.04, 0.03), denim, 0.53 * s, 1.8, 0);
      put(box(0.24, 1.0, 0.09, 0.04, 0.03), denim, 0.45 * s, 1.3, -0.52, 0, 0, 0.12 * s);
      put(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 18).rotateX(Math.PI / 2), gold, 0.5 * s, 1.36, 0.63);
    }
  },

  prisoner({ put, box, cloth, plastic, shirt }) {
    const deep = cloth(shirt.clone().multiplyScalar(0.68));
    put(ext([[-0.3, 1.52], [0.3, 1.52], [0, 1.02]], 0.05), cloth('#f4f6fb'), 0, 0.12, 0.49);
    for (const s of [-1, 1]) put(ext([[0, 1.0], [0.12 * s, 0.94], [0.5 * s, 1.54], [0.3 * s, 1.54]], 0.06), deep, 0, 0.12, 0.5);
    put(box(0.08, 0.96, 0.05, 0.02, 0.015), deep, 0, 0.6, 0.53);
    for (const y of [0.4, 0.66, 0.92]) put(new THREE.SphereGeometry(0.05, 12, 8), plastic('#ffffff'), 0.11, y, 0.53);
    // Number on the chest
    put(box(0.72, 0.36, 0.06, 0.03, 0.02), plastic('#ffffff'), 0.54, 1.08, 0.53);
    const ink = plastic('#1b1d27');
    digit(put, ink, 'fgbc', 0.36, 1.08, 0.57, 0.24);
    digit(put, ink, 'abgcd', 0.54, 1.08, 0.57, 0.24);
    digit(put, ink, 'abc', 0.72, 1.08, 0.57, 0.24);
    put(box(2.0, 0.16, 1.06, 0.05, 0.03), deep, 0, 0.14, 0);
  },

  tactical({ put, box, cloth, plastic, accent }) {
    const vest = cloth(new THREE.Color(accent).lerp(new THREE.Color('#8a94a8'), 0.18));
    const pouch = cloth(new THREE.Color(accent).lerp(new THREE.Color('#aab4c8'), 0.34));
    const strap = cloth(new THREE.Color(accent).lerp(new THREE.Color('#d8b06a'), 0.55));
    put(ext([[-0.8, 0], [0.8, 0], [0.82, 0.78], [0.62, 1.28], [0.36, 1.28], [0.26, 1.04], [-0.26, 1.04], [-0.36, 1.28], [-0.62, 1.28], [-0.82, 0.78]], 0.14, 0.05), vest, 0, 0.34, 0.47);
    put(box(1.7, 1.3, 0.16, 0.08, 0.05), vest, 0, 0.98, -0.53);
    put(box(2.04, 0.4, 0.9, 0.06, 0.04), vest, 0, 0.62, 0);
    for (const x of [-0.5, 0, 0.5]) {
      put(box(0.4, 0.44, 0.18, 0.06, 0.04), pouch, x, 0.66, 0.7);
      put(box(0.42, 0.14, 0.21, 0.04, 0.03), strap, x, 0.84, 0.7);
    }
    put(box(0.34, 0.2, 0.08, 0.03, 0.02), plastic('#ffffff'), 0.42, 1.22, 0.67);
    for (const s of [-1, 1]) put(box(0.3, 0.1, 1.08, 0.04, 0.03), vest, 0.5 * s, 1.78, 0);
    put(box(2.06, 0.18, 1.1, 0.05, 0.03), strap, 0, 0.14, 0);
    put(box(0.34, 0.26, 0.1, 0.04, 0.03), plastic('#dfe6f0', { metalness: 0.6, roughness: 0.25 }), 0, 0.14, 0.58);
  },

  superhero({ put, box, cloth, plastic, shirt, accent }) {
    const trim = plastic(accent, { roughness: 0.3, clearcoat: 0.5 });
    const cape = cloth(accent);
    cape.side = THREE.DoubleSide;
    // Cape: a sheet that opens and blows to one side
    const geo = new THREE.BoxGeometry(1, 1, 0.07, 22, 22, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;
      const t = 0.5 - p.getY(i);
      const fold = Math.sin(u * 7 + t * 2.4) * 0.13 * t;
      p.setXYZ(i, u * (0.92 + t * 0.95) + t * t * 0.75, 1.74 - t * 3.15, -0.6 - t * 0.7 - Math.sin(t * 3) * 0.12 + fold + p.getZ(i));
    }
    geo.computeVertexNormals();
    put(geo, cape, 0, 0, 0);
    for (const s of [-1, 1]) put(box(0.6, 0.18, 1.14, 0.08, 0.06), cape, 0.66 * s, 1.74, 0);
    // Emblem: a bolt on a shield
    put(ext([[-0.52, 0.34], [0.52, 0.34], [0.58, 0.04], [0, -0.5], [-0.58, 0.04]], 0.07, 0.04), trim, 0, 1.12, 0.49);
    put(ext([[0.08, 0.3], [0.28, 0.3], [0.1, 0.06], [0.26, 0.06], [-0.12, -0.38], [-0.02, -0.08], [-0.2, -0.08]], 0.05, 0.015), cloth(shirt.clone().multiplyScalar(0.8)), 0, 1.12, 0.6);
    put(box(2.02, 0.26, 1.08, 0.06, 0.04), trim, 0, 0.16, 0);
    put(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20).rotateX(Math.PI / 2), plastic('#ffffff'), 0, 0.16, 0.58);
  },

  dress({ put, box, cloth, plastic, shirt, accent }) {
    const main = cloth(shirt);
    const light = cloth(shirt.clone().lerp(new THREE.Color('#ffffff'), 0.38));
    const trim = plastic(accent, { roughness: 0.22, metalness: 0.4, clearcoat: 0.7 });
    main.side = light.side = THREE.DoubleSide;
    // Skirt in two layers with deep folds, flat in front like the body it hangs from
    const skirt = (r0, r1, top, drop, material, folds, phase) => {
      const geo = new THREE.CylinderGeometry(r0, r1, drop, 72, 8, true);
      const q = geo.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const t = 0.5 - q.getY(i) / drop;
        const a = Math.atan2(q.getX(i), q.getZ(i));
        const k = 1 + Math.sin(a * folds + phase) * 0.07 * t;
        q.setXYZ(i, q.getX(i) * k, q.getY(i), q.getZ(i) * k * (0.62 + t * 0.2));
      }
      geo.computeVertexNormals();
      put(geo, material, 0, top - drop / 2, 0);
    };
    skirt(1.06, 1.95, 0.24, 1.5, light, 13, 0.6);
    skirt(1.08, 1.86, 0.3, 1.16, main, 11, 0);
    put(box(2.04, 0.24, 1.1, 0.08, 0.05), trim, 0, 0.3, 0);
    // Heart neckline, bow and pearls
    put(ext([[-0.86, 0], [0.86, 0], [0.9, 0.62], [0.5, 0.82], [0, 0.6], [-0.5, 0.82], [-0.9, 0.62]], 0.07, 0.04), light, 0, 0.62, 0.48);
    for (const s of [-1, 1]) {
      put(ext([[0, 0], [0.42 * s, 0.24], [0.42 * s, -0.24]], 0.1, 0.05), trim, 0, 0.42, 0.58);
      put(box(0.5, 0.42, 1.1, 0.16, 0.12), light, 0.92 * s, 1.62, 0);
    }
    put(new THREE.SphereGeometry(0.12, 16, 12), plastic('#ffffff', { roughness: 0.1, clearcoat: 1 }), 0, 0.42, 0.7);
    for (let i = -3; i <= 3; i++) put(new THREE.SphereGeometry(0.075, 12, 10), plastic('#ffffff', { roughness: 0.1, clearcoat: 1 }), i * 0.15, 1.52 + Math.abs(i) * 0.05, 0.55);
  },
};
