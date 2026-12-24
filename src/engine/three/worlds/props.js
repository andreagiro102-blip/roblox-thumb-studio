/** Roblox-style parts reused by several worlds. Every function draws at (x, y, z) with y on the ground. */
import { mix, mul, tint } from './kit.js';

/** Tree with a chunky trunk and a crown of rounded cubes. About 6 units tall at s = 1. */
export function blockTree(k, x, z, { y = 0, s = 1, leaf = '#3fae36', trunk = '#7a4a2a', ry = 0, tall = 1, detail = 0 } = {}) {
  const r = k.rng;
  k.at(x, y, z, { s, ry: ry + r.range(-0.25, 0.25) }, () => {
    const h = 2.5 * tall;
    k.box('matte', trunk, [0.95, h + 0.6, 0.95], [0, -0.2, 0], { bevel: 0.12, taper: 0.8, shade: 0.4 });
    k.box('matte', trunk, [0.42, 1.2, 0.42], [0.55, h - 0.85, 0.1], { rz: -0.75, bevel: 0.08 });
    for (const sx of [-1, 1]) k.box('matte', trunk, [0.5, 0.5, 0.6], [sx * 0.45, -0.1, 0.15 * sx], { bevel: 0.1 });
    const blobs = [
      [0, h - 0.4, 0, 3.6, 1.9, 3.3],
      [-0.9, h + 0.9, 0.3, 2.3, 1.8, 2.3],
      [0.95, h + 0.8, -0.2, 2.2, 1.7, 2.2],
      [0.05, h + 1.7, 0, 2.3, 1.9, 2.2],
      [0.3, h + 0.35, 1.25, 1.7, 1.35, 1.3],
    ];
    for (const [bx, by, bz, w, hh, d] of blobs) {
      const c = tint(leaf, r.range(-0.012, 0.018), 0, r.range(-0.035, 0.04));
      k.soft('matte', c, [w, hh, d], [bx, by, bz], { r: 0.34, ry: r.range(-0.2, 0.2), shade: 0.42 });
    }
    // Close-ups get extra clumps, or the crown would be one big flat face
    for (let i = 0; i < detail; i++) {
      const [bx, by, bz, w, hh, d] = blobs[i % blobs.length];
      const a = r.range(-1.5, 1.5);
      const size = r.range(0.7, 1.25);
      const c = tint(leaf, r.range(-0.012, 0.03), 0, r.range(-0.02, 0.07));
      k.soft('matte', c, [size, size * 0.8, size], [bx + Math.sin(a) * w * 0.47, by + hh * r.range(-0.05, 0.75), bz + Math.cos(a) * d * 0.46], { r: 0.2, ry: a, shade: 0.35 });
    }
  });
}

/** Stepped conifer; `snow` whitens the upper faces. */
export function pineTree(k, x, z, { y = 0, s = 1, leaf = '#2b7a4b', trunk = '#5b3a26', snow = null, tiers = 4 } = {}) {
  const r = k.rng;
  k.at(x, y, z, { s, ry: r.range(0, 1.5) }, () => {
    k.box('matte', trunk, [0.7, 1.4, 0.7], [0, -0.1, 0], { bevel: 0.1, shade: 0.4 });
    for (let t = 0; t < tiers; t++) {
      const w = 3.5 - t * (2.6 / tiers);
      const yy = 1.0 + t * 1.25;
      const c = tint(leaf, 0, 0, t * 0.018 + r.range(-0.015, 0.015));
      k.box('matte', c, [w, 1.6, w], [0, yy, 0], { taper: 0.5, bevel: 0.14, ry: t * 0.35, shade: 0.45 });
      if (snow) k.box('matte', snow, [w * 0.68, 0.42, w * 0.68], [0, yy + 1.28, 0], { taper: 0.72, bevel: 0.14, ry: t * 0.35, shade: 0.12 });
    }
    k.box('matte', snow || tint(leaf, 0, 0, 0.06), [0.7, 1, 0.7], [0, 1.0 + tiers * 1.25, 0], { taper: 0.2, bevel: 0.1 });
  });
}

/** Leaning palm with folded blocky leaves. */
export function palmTree(k, x, z, { y = 0, s = 1, lean = 0.5, leaf = '#37b34a', trunk = '#a8743f' } = {}) {
  const r = k.rng;
  k.at(x, y, z, { s, ry: r.range(-0.4, 0.4) }, () => {
    let px = 0;
    let py = -0.3;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = lean * Math.pow(i / n, 1.2);
      k.cyl('matte', tint(trunk, 0, 0, i % 2 ? 0.035 : -0.02), [0.4 - i * 0.017, 0.47 - i * 0.017, 0.86], [px, py, 0], { rz: -a, seg: 8, bevel: 0.07, shade: 0.3 });
      px += Math.sin(a) * 0.76;
      py += Math.cos(a) * 0.76;
    }
    for (let i = 0; i < 3; i++) k.ball('matte', '#7a4a26', 0.3, [px + Math.cos(i * 2.1) * 0.36, py - 0.12, Math.sin(i * 2.1) * 0.36], { seg: 10 });
    const leaves = 8;
    for (let i = 0; i < leaves; i++) {
      const ang = (i / leaves) * Math.PI * 2 + r.range(-0.15, 0.15);
      const c = tint(leaf, r.range(-0.015, 0.02), 0, r.range(-0.05, 0.05));
      k.at(px, py + 0.15, 0, { ry: ang }, () => {
        let lx = 0;
        let ly = 0;
        const bend = r.range(0.24, 0.36);
        for (let j = 0; j < 5; j++) {
          const a = 0.5 - j * bend;
          const w = [0.62, 1.0, 1.05, 0.82, 0.42][j];
          // Two halves folded along the rib: the crease catches the light
          for (const side of [-1, 1]) {
            k.cbox('matte', side > 0 ? c : tint(c, 0, 0, -0.05), [0.98, 0.1, w * 0.52], [lx + Math.cos(a) * 0.45, ly + Math.sin(a) * 0.45 - 0.05, side * w * 0.22], { rz: a, rx: side * 0.42, bevel: 0.03, shade: 0.12 });
          }
          lx += Math.cos(a) * 0.84;
          ly += Math.sin(a) * 0.84;
        }
      });
    }
  });
}

/** Irregular boulder: a couple of bevelled blocks with moved corners. */
export function rock(k, x, z, { y = 0, s = 1, color = '#8b8f98', top = null } = {}) {
  const r = k.rng;
  k.at(x, y, z, { s, ry: r.range(0, 3) }, () => {
    k.box('matte', color, [1.7, 1.25, 1.4], [0, -0.15, 0], { jitter: true, taper: 0.74, bevel: 0.14, top, shade: 0.4 });
    k.box('matte', tint(color, 0, 0, 0.03), [1, 0.75, 0.95], [0.85, -0.12, 0.35], { jitter: true, taper: 0.76, bevel: 0.1, ry: 0.5, top, shade: 0.4 });
  });
}

/** Cloud of big rounded cubes. */
export function cloud(k, x, y, z, { s = 1, color = '#ffffff', bright = 1.7 } = {}) {
  const r = k.rng;
  // Brighter than white paint: clouds are lit through, their shaded side is never grey
  const c = mul(color, bright);
  const parts = [[0, 0, 0, 3.4, 1.7, 2], [-2, -0.15, 0.2, 2.2, 1.15, 1.7], [2.05, -0.12, 0.1, 2.3, 1.25, 1.7], [-0.75, 0.75, -0.1, 1.9, 1.5, 1.6], [0.95, 0.6, 0.1, 1.7, 1.3, 1.5]];
  k.at(x, y, z, { s, ry: r.range(-0.2, 0.2) }, () => {
    for (const [px, py, pz, w, h, d] of parts) {
      k.soft('plastic', c, [w * r.range(0.88, 1.12), h * r.range(0.9, 1.1), d], [px, py, pz], { r: 0.55, seg: 3, shade: 0.1 });
    }
  });
}

export function crystal(k, x, y, z, { s = 1, color = '#7df9ff', glow = 0.9, rz = 0, ry = 0 } = {}) {
  const c = mul(color, 1);
  k.cyl('gloss', c, [0.42 * s, 0.56 * s, 1.7 * s], [x, y, z], { seg: 6, flat: true, rz, ry, bevel: 0.01, shade: 0.35 });
  const dx = -Math.sin(rz) * 1.7 * s;
  const dy = Math.cos(rz) * 1.7 * s;
  k.add('gloss', { ...cone6 }, mix(c, '#ffffff', 0.25), [x + dx, y + dy, z], { scale: [0.56 * s, 0.8 * s, 0.56 * s], rz, ry, shade: 0.1, flat: true });
  if (glow > 0) k.halo(color, 2.4 * s, [x + dx * 0.5, y + dy * 0.6, z + 0.6 * s], glow * 0.35);
}
const cone6 = (() => {
  const p = [];
  const i = [];
  for (let a = 0; a < 6; a++) {
    // Same orientation as a 6-sided kit cylinder
    const t = (a / 6) * Math.PI * 2 + Math.PI / 6;
    p.push(Math.sin(t), 0, Math.cos(t));
    i.push(a, (a + 1) % 6, 6);
  }
  p.push(0, 1, 0);
  return { p, n: p.map(() => 0), i, y0: 0, y1: 1 };
})();

export function crate(k, x, y, z, { s = 1, color = '#b9823f', ry = 0 } = {}) {
  k.at(x, y, z, { s, ry }, () => {
    k.box('matte', tint(color, 0, 0, -0.07), [1.34, 1.34, 1.34], [0, 0.03, 0], { bevel: 0.03 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('matte', color, [0.24, 1.42, 0.24], [sx * 0.6, 0, sz * 0.6], { bevel: 0.04 });
    for (const yy of [0, 1.18]) {
      for (const q of [-1, 1]) {
        k.box('matte', color, [1.44, 0.24, 0.2], [0, yy, q * 0.62], { bevel: 0.04 });
        k.box('matte', color, [0.2, 0.24, 1.44], [q * 0.62, yy, 0], { bevel: 0.04 });
      }
    }
    k.cbox('matte', color, [1.55, 0.2, 0.1], [0, 0.71, 0.66], { rz: 0.78, bevel: 0.03 });
    k.cbox('matte', color, [0.1, 0.2, 1.55], [0.66, 0.71, 0], { rx: 0.78, bevel: 0.03 });
  });
}

export function barrel(k, x, y, z, { s = 1, color = '#9a5a2c', band = '#55606e' } = {}) {
  k.at(x, y, z, { s }, () => {
    k.cyl('matte', color, [0.52, 0.64, 0.8], [0, 0, 0], { seg: 14, bevel: 0.03 });
    k.cyl('matte', color, [0.64, 0.52, 0.8], [0, 0.8, 0], { seg: 14, bevel: 0.03, shade: 0 });
    for (const yy of [0.22, 1.22]) k.cyl('metal', band, [0.63, 0.63, 0.14], [0, yy, 0], { seg: 14, shade: 0 });
  });
}

/** Stylised blocky flame: stacked diamonds, hotter inside. */
export function flame(k, x, y, z, s = 1, colors = ['#ff5a12', '#ffb02a', '#fff0a0']) {
  const r = k.rng;
  const [outer, mid, core] = colors;
  k.at(x, y, z, { s, ry: r.range(0, 1) }, () => {
    k.box('glow', mul(outer, 1.3), [0.62, 0.95, 0.62], [0, 0, 0], { taper: 0.15, bevel: 0.02 });
    k.box('glow', mul(outer, 1.3), [0.36, 0.62, 0.36], [0.24, 0.05, 0.1], { taper: 0.12, bevel: 0.02, rz: -0.2 });
    k.box('glow', mul(mid, 1.7), [0.42, 0.62, 0.42], [0, 0.02, 0.17], { taper: 0.15, bevel: 0.02 });
    k.box('glow', mul(core, 2), [0.24, 0.36, 0.24], [0, 0.04, 0.32], { taper: 0.2, bevel: 0.02 });
  });
  k.halo(outer, 3.2 * s, [x, y + 0.4 * s, z + 0.5 * s], 0.55);
}

export function torch(k, x, y, z, { s = 1, wood = '#6b4326' } = {}) {
  k.box('matte', wood, [0.26 * s, 1.5 * s, 0.26 * s], [x, y, z], { bevel: 0.04 });
  k.box('metal', '#4a4038', [0.5 * s, 0.26 * s, 0.5 * s], [x, y + 1.38 * s, z], { bevel: 0.05 });
  flame(k, x, y + 1.6 * s, z, s);
}

export function coin(k, x, y, z, { s = 1, rx = Math.PI / 2, ry = 0, rz = 0, color = '#ffc42e' } = {}) {
  k.at(x, y, z, { s, rx, ry, rz }, () => {
    k.cyl('metal', color, [0.5, 0.5, 0.14], [0, -0.07, 0], { seg: 18, shade: 0 });
    k.cyl('metal', tint(color, 0, 0, 0.08), [0.34, 0.34, 0.18], [0, -0.09, 0], { seg: 18, shade: 0 });
  });
}

export function chest(k, x, y, z, { s = 1, ry = 0, wood = '#9a5526', trim = '#ffc93a', open = true } = {}) {
  const r = k.rng;
  k.at(x, y, z, { s, ry }, () => {
    k.box('matte', wood, [2.2, 1.05, 1.4], [0, 0, 0], { bevel: 0.06 });
    for (const sx of [-1, 0, 1]) k.box('metal', trim, [0.24, 1.1, 1.48], [sx * 0.95, 0, 0], { bevel: 0.04 });
    k.box('metal', trim, [2.3, 0.18, 1.5], [0, 0.95, 0], { bevel: 0.04 });
    k.at(0, 1.1, -0.7, { rx: open ? -1.05 : 0 }, () => {
      k.box('matte', wood, [2.2, 0.62, 1.4], [0, 0, 0.7], { taper: [1, 0.62], bevel: 0.08 });
      for (const sx of [-1, 0, 1]) k.box('metal', trim, [0.24, 0.68, 1.48], [sx * 0.95, 0, 0.7], { taper: [1, 0.62], bevel: 0.05 });
    });
    k.box('metal', trim, [0.42, 0.5, 0.16], [0, 0.62, 0.72], { bevel: 0.05 });
    if (open) {
      for (let i = 0; i < 16; i++) coin(k, r.range(-0.85, 0.85), 1.1 + r.range(0, 0.3), r.range(-0.45, 0.45), { s: 0.62, rx: r.range(-0.6, 0.6), rz: r.range(-0.6, 0.6) });
      k.halo('#ffc93a', 2.6, [0, 1.5, 0.4], 0.5);
    }
  });
}

/** Far ridge made of tapered blocks: a silhouette, coloured by the fog. */
export function ridge(k, { from, to, z, depth = 8, height = [6, 14], width = [5, 9], color, top = null, finish = 'matte', gap = null, taper = [0.35, 0.6] }) {
  const r = k.rng;
  for (let x = from; x < to; ) {
    const w = r.range(...width);
    const cx = x + w / 2;
    if (!gap || Math.abs(cx - gap[0]) > gap[1]) {
      const h = r.range(...height);
      const c = tint(color, 0, 0, r.range(-0.02, 0.02));
      k.box(finish, c, [w * 1.5, h, depth], [cx, -0.5, z + r.range(-3, 3)], { taper: r.range(...taper), bevel: 0.5, top, ry: r.range(-0.3, 0.3), shade: 0.2 });
      k.box(finish, c, [w * 0.8, h * 1.28, depth * 0.7], [cx + w * 0.12, -0.5, z - 2], { taper: r.range(...taper) * 0.8, bevel: 0.4, top, ry: r.range(-0.4, 0.4), shade: 0.2 });
    }
    x += w * 0.85;
  }
}

/** Slanted light from a window, lamp or gap: a transparent additive prism. */
export function lightShaft(k, color, from, to, width, strength = 0.35) {
  const [ax, ay, az] = from;
  const [bx, by, bz] = to;
  for (const [o, p] of [[-0.35, 0.6], [0, 1], [0.35, 0.6]]) {
    k.quad('beam', color, [[ax - width / 2, ay, az + o], [ax + width / 2, ay, az + o], [bx + width, by, bz + o], [bx - width, by, bz + o]], [strength * p, strength * p, 0, 0]);
  }
}

/** Grass tuft: a few tapered blades. */
export function tuft(k, x, z, { y = 0, s = 1, color = '#4cbf3a' } = {}) {
  const r = k.rng;
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.24 + r.range(-0.08, 0.08);
    k.box('matte', tint(color, 0, 0, r.range(-0.03, 0.06)), [0.16 * s, r.range(0.5, 0.85) * s, 0.12 * s], [x + (i - 2) * 0.12 * s, y - 0.04, z + r.range(-0.12, 0.12) * s], { taper: 0.15, bevel: 0.02, rz: -a, rx: r.range(-0.2, 0.25), shade: 0.45 });
  }
}

export function flower(k, x, z, { y = 0, s = 1, color = '#ff5f8f', centre = '#ffe14d' } = {}) {
  const r = k.rng;
  const h = r.range(0.55, 0.85) * s;
  k.box('matte', '#3f9a34', [0.09 * s, h, 0.09 * s], [x, y, z], { bevel: 0.01 });
  k.at(x, y + h, z, { rx: 0.75, ry: r.range(-0.5, 0.5), s }, () => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      k.soft('plastic', color, [0.26, 0.09, 0.26], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], { r: 0.04, seg: 1, ry: -a, shade: 0.1 });
    }
    k.soft('plastic', centre, [0.2, 0.15, 0.2], [0, 0, 0], { r: 0.06, seg: 1, shade: 0 });
  });
}

export function mushroom(k, x, z, { y = 0, s = 1, cap = '#e8402f', dots = '#fff4e2' } = {}) {
  k.at(x, y, z, { s, ry: k.rng.range(-0.4, 0.4) }, () => {
    k.cyl('matte', '#f3e3c8', [0.42, 0.3, 1], [0, 0, 0], { seg: 10 });
    k.soft('plastic', cap, [1.7, 0.75, 1.7], [0, 0.85, 0], { r: 0.34, seg: 3, shade: 0.35 });
    for (const [dx, dy, dz] of [[-0.45, 1.2, 0.8], [0.3, 1.36, 0.8], [0.6, 1.1, 0.83], [0, 1.56, 0.2], [-0.5, 1.55, 0.1]]) k.soft('plastic', dots, [0.3, 0.16, 0.16], [dx, dy, dz - 0.04], { r: 0.06, seg: 1, shade: 0 });
  });
}

/** Building with lit windows, visible sides and a cornice. Facade looks along +z (rotate with ry). */
export function building(k, x, z, { w = 7, h = 16, d = 7, ry = 0, y = 0, color = '#27264d', lit = ['#ffe7a0'], dark = '#10101f', litChance = 0.5, glow = 1.4, pitch = 1.7, finish = 'matte', roof = true } = {}) {
  const r = k.rng;
  k.at(x, y, z, { ry }, () => {
    k.box(finish, color, [w, h, d], [0, 0, 0], { bevel: 0.12, shade: 0.35 });
    if (roof) k.box(finish, tint(color, 0, 0, 0.05), [w + 0.5, 0.5, d + 0.5], [0, h - 0.25, 0], { bevel: 0.1 });
    const rows = Math.floor((h - 2.4) / pitch);
    const face = (len, place) => {
      const cols = Math.max(1, Math.floor((len - 0.7) / 1.35));
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const on = r.chance(litChance);
          const u = (i - (cols - 1) / 2) * 1.35;
          const v = 1.7 + j * pitch;
          const c = on ? mul(r.pick(lit), glow * r.range(0.55, 1)) : dark;
          place(u, v, on ? 'glow' : 'gloss', c);
        }
      }
    };
    face(w, (u, v, f, c) => k.box(f, c, [0.86, pitch * 0.62, 0.12], [u, v, d / 2 + 0.01], { bevel: 0.03, shade: 0.15 }));
    face(d, (u, v, f, c) => k.box(f, c, [0.12, pitch * 0.62, 0.86], [w / 2 + 0.01, v, u], { bevel: 0.03, shade: 0.15 }));
    face(d, (u, v, f, c) => k.box(f, c, [0.12, pitch * 0.62, 0.86], [-w / 2 - 0.01, v, u], { bevel: 0.03, shade: 0.15 }));
  });
}
