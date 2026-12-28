/** Built-up worlds: neon city, shopping street, tycoon factory. */
import { mix, mul, tint } from './kit.js';
import { blockTree, building, cloud, coin, crate } from './props.js';

const NEON = ['#22e6ff', '#ff3df0', '#8a5cff', '#ffd23c', '#3dffa2'];

export function car(k, x, z, ry, color, s = 1, { lights = true } = {}) {
  k.at(x, 0, z, { ry, s }, () => {
    k.box('gloss', color, [2.3, 0.75, 4.8], [0, 0.42, 0], { bevel: 0.2, shade: 0.3 });
    k.box('gloss', color, [2.25, 0.3, 1.5], [0, 1.05, 1.55], { bevel: 0.12, taper: [0.94, 0.8] });
    k.box('gloss', '#10131f', [2.02, 0.82, 2.5], [0, 1.08, -0.35], { taper: [0.8, 0.66], bevel: 0.14 });
    k.box('gloss', color, [1.6, 0.14, 1.55], [0, 1.84, -0.38], { bevel: 0.05 });
    k.box('gloss', color, [2.2, 0.12, 0.5], [0, 1.55, -2.25], { bevel: 0.04 });
    for (const sx of [-1, 1]) {
      k.box('matte', '#14161f', [0.14, 0.4, 0.2], [sx * 0.8, 1.15, -2.25], {});
      k.box(lights ? 'glow' : 'gloss', lights ? mul('#fff6d8', 1.3) : '#8f9a86', [0.56, 0.26, 0.14], [sx * 0.76, 0.74, 2.38], { bevel: 0.04 });
      k.box(lights ? 'glow' : 'gloss', lights ? mul('#ff2840', 1.2) : '#6b2a2a', [0.72, 0.2, 0.14], [sx * 0.68, 0.84, -2.4], { bevel: 0.03 });
      if (lights) k.halo('#fff2c8', 1.7, [sx * 0.76, 0.87, 2.6], 0.5);
      for (const wz of [1.5, -1.5]) {
        k.at(sx * 1.08, 0.46, wz, { rz: Math.PI / 2 }, () => {
          k.cyl('matte', '#0d0f16', [0.47, 0.47, 0.4], [0, -0.2, 0], { seg: 16, shade: 0 });
          k.cyl('metal', '#cfd6e4', [0.27, 0.27, 0.46], [0, -0.23, 0], { seg: 8, shade: 0 });
        });
      }
    }
  });
}

export const city = {
  nativeTime: 'night',
  // The light comes low and from the front: under a cap or a hood the face must still show
  mood: { glow: '#ff6fe0', key: '#f0dcff', keyPower: 1.35, keyFrom: [0.72, 0.72, 1.15], sky: '#b4a8ff', ground: '#805068', exposure: 1.18, ambient: 0.95, fog: [34, 190, 0.62], sun: [0.4, 0.16], disc: 0, discSize: 0.001, glowPower: 0.5, stars: 0.7, bloom: 0.45, saturation: 1.08, skyHeight: 0.36, rimPower: 0.12, vignette: 0.3, tilt: 0.06 },
  build({ k, rng, pal, focus, title, aim, tanH, centered }) {
    const road = pal[2];
    const wall = pal[3];
    const accent = pal[4];
    const neon = [accent, ...NEON.slice(1)];
    const lights = [];
    const ry = aim(focus * 0.5);
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : focus * tanH * 5.4;
      const W = 7.6;
      k.box('gloss', tint(road, 0, 0, -0.01), [W * 2, 1, 150], [cx, -1, -66], { shade: 0 });
      // Lane marks and glowing kerbs; reflections are soft streaks on the wet asphalt
      for (let i = 0; i < 22; i++) k.box('glow', mul('#ffe9a8', 0.75), [0.28, 0.05, 2], [cx, -0.02, -2 - i * 4.6], { bevel: 0.01 });
      for (const sx of [-1, 1]) {
        k.box('glow', mul(sx === title ? '#8a5cff' : accent, 0.95), [0.14, 0.1, 140], [cx + sx * (W - 0.1), 0, -62], { bevel: 0.02 });
        k.box('matte', tint(road, 0, 0, 0.07), [6, 0.45, 150], [cx + sx * (W + 3), -0.2, -66], { bevel: 0.08, shade: 0 });
      }
      for (let i = 0; i < 16; i++) {
        const c = rng.pick(neon);
        const px = cx + rng.range(-W, W) * 0.92;
        const z = -4 - rng.range(0, 44);
        const w = rng.range(0.25, 0.8);
        // Four patches that share one bright point: the streak fades on every side
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.quad('beam', c, [[px, 0.03, z], [px + sx * w, 0.03, z], [px + sx * w, 0.03, z + sz * 6], [px, 0.03, z + sz * 6]], [0.42, 0, 0, 0]);
      }

      for (const sx of [-1, 1]) {
        const calm = sx === title;
        let z = 3;
        let i = 0;
        while (z > -86) {
          const w = rng.range(8, 12);
          const h = rng.range(13, 25) + (z < -40 ? 12 : 0);
          const d = 10;
          const c = tint(wall, rng.range(-0.04, 0.05), 0, rng.range(-0.02, 0.05));
          const bx = cx + sx * (W + 5.6 + d / 2);
          const bz = z - w / 2;
          const front = cx + sx * (W + 5.6);
          building(k, bx, bz, { w, h, d, ry: -sx * (Math.PI / 2), color: c, lit: ['#ffe2a0', '#9fe8ff', '#ffb0ee'], litChance: calm ? 0.3 : 0.5, glow: calm ? 0.75 : 1.1, dark: '#0d0d1e' });
          // Neon edges and a shop front at street level
          const n = neon[(i + (sx > 0 ? 2 : 0)) % neon.length];
          for (const q of [-1, 1]) k.box('glow', mul(n, calm ? 0.8 : 1.1), [0.14, h, 0.14], [front - sx * 0.08, 0, bz + q * (w / 2 - 0.15)], { bevel: 0.02 });
          k.box('glow', mul(n, calm ? 0.8 : 1.1), [0.16, 0.16, w - 0.3], [front - sx * 0.1, 4.3, bz], { bevel: 0.02 });
          k.box('glow', mul(mix(n, '#ffffff', 0.35), calm ? 0.55 : 0.85), [0.2, 2.4, w * 0.62], [front - sx * 0.05, 0.9, bz], { bevel: 0.05, fade: (t) => 0.45 + t * 0.55 });
          for (let g = -1; g <= 1; g++) k.box('matte', '#10101f', [0.28, 2.5, 0.16], [front - sx * 0.08, 0.85, bz + g * w * 0.2], {});
          // Hanging sign: a glowing panel with a simple symbol, no words
          if (rng.chance(0.85)) {
            const sy = rng.range(6, 9.5);
            const s = neon[(i + 1) % neon.length];
            const sz = bz + rng.range(-1, 1) * w * 0.25;
            k.box('gloss', '#12122a', [2.5, 3.6, 0.42], [front - sx * 1.5, sy, sz], { bevel: 0.1 });
            for (const q of [0, 1]) {
              k.box('glow', mul(s, 1.15), [2.4, 0.13, 0.5], [front - sx * 1.5, sy + 0.08 + q * 3.3, sz], { bevel: 0.02 });
              k.box('glow', mul(s, 1.15), [0.13, 3.4, 0.5], [front - sx * 1.5 + (q ? 1.13 : -1.13), sy + 0.08, sz], { bevel: 0.02 });
            }
            const kind = rng.int(0, 2);
            const mx = front - sx * 1.5;
            if (kind === 0) k.ring('glow', mul(s, 1.15), [0.62, 0.13], [mx, sy + 1.8, sz + 0.24], {});
            else if (kind === 1) k.poly('glow', mul(s, 1.1), [[-0.15, 1.1], [0.55, 0.1], [0.12, 0.1], [0.3, -1], [-0.55, -0.1], [-0.08, -0.1]], 0.12, [mx, sy + 1.8, sz + 0.28]);
            else for (let q = 0; q < 3; q++) k.cbox('glow', mul(s, 1.1), [0.95, 0.16, 0.1], [mx, sy + 1.2 + q * 0.55, sz + 0.26], { rz: 0.4, bevel: 0.02 });
          }
          z -= w + rng.range(0.2, 1);
          i++;
        }
        // Street lamps
        for (let j = 0; j < 6; j++) {
          const lz = -4.5 - j * 11 - (sx > 0 ? 4 : 0);
          const lx = cx + sx * (W + 1);
          k.cyl('metal', '#3a3d5c', [0.15, 0.11, 6.6], [lx, 0.1, lz], { seg: 8 });
          k.box('metal', '#3a3d5c', [2.2, 0.16, 0.2], [lx - sx * 1, 6.6, lz], { bevel: 0.04 });
          k.box('glow', mul('#fff1cf', 1.4), [1, 0.14, 0.34], [lx - sx * 1.7, 6.46, lz], { bevel: 0.03 });
          k.halo('#ffd9a0', 2, [lx - sx * 1.7, 6.4, lz + 0.3], 0.5);
          k.quad('beam', '#ffd9a0', [[lx - sx * 1.7 - 0.4, 6.4, lz], [lx - sx * 1.7 + 0.4, 6.4, lz], [lx - sx * 1.7 + 2.4, 0.1, lz], [lx - sx * 1.7 - 2.4, 0.1, lz]], [0.13, 0.13, 0, 0]);
        }
      }
      // Traffic on both lanes, parked cars at the sides
      car(k, cx + title * 3.4, -13, rng.range(-0.12, 0.12) + title * 0.1, '#ff2e63');
      car(k, cx + title * 3.7, -29, 0, '#ffc93a');
      car(k, cx - title * 3.8, -38, Math.PI, '#22b8ff');
      lights.push([accent, 26, cx - title * 6, 6, -9, 26], ['#ff3df0', 22, cx + title * 6, 6, -13, 26]);
    });
    // Skyline at the end of the street
    k.at(0, 0, 10, { ry }, () => {
      for (let i = 0; i < 26; i++) {
        const sx = -78 + i * 6.3 + rng.range(-2, 2);
        const h = rng.range(18, 36) + Math.max(0, 26 - Math.abs(sx) * 0.6);
        const w = rng.range(5, 9);
        const tz = -112 + rng.range(-7, 7);
        k.box('matte', tint(wall, 0, 0, 0.03), [w, h, 6], [sx, -1, tz], { bevel: 0.2 });
        // Windows sit on a grid of their own tower, or they would float in the sky like confetti
        const front = tz + 3.05;
        const lit = rng.pick(['#ffd9a0', accent, '#ff7ae8']);
        for (let gx = -1; gx <= 1; gx++) for (let gy = 3; gy < h - 3; gy += 2.4) if (rng.chance(0.4)) k.box('glow', mul(lit, 0.7), [w * 0.16, 1, 0.2], [sx + gx * w * 0.28, gy, front], { bevel: 0.02 });
        k.box('glow', mul(lit, 0.9), [w * 0.96, 0.3, 0.2], [sx, h - 1.6, front], { bevel: 0.02 });
      }
    });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    return lights.map(([col, p, lx, ly, lz, reach]) => [col, p, lx * c + lz * s, ly, 10 - lx * s + lz * c, reach]);
  },
};

// ---------------------------------------------------------------- shops

const SIGNS = {
  burger(k) {
    k.soft('plastic', '#d98a3a', [3, 0.62, 3], [0, 0, 0], { r: 0.24, seg: 3 });
    k.soft('plastic', '#58c03a', [3.3, 0.24, 3.3], [0, 0.6, 0], { r: 0.1 });
    k.soft('plastic', '#6b3418', [3.05, 0.5, 3.05], [0, 0.8, 0], { r: 0.18 });
    k.box('plastic', '#ffc62e', [3.1, 0.14, 3.1], [0, 1.3, 0], { ry: 0.78, bevel: 0.04 });
    k.soft('plastic', '#e8402f', [2.9, 0.24, 2.9], [0, 1.42, 0], { r: 0.1 });
    k.soft('plastic', '#e39a45', [3.1, 1.25, 3.1], [0, 1.64, 0], { r: 0.6, seg: 4 });
    for (const [x, y, z] of [[-0.7, 2.62, 1.12], [0.3, 2.78, 0.95], [0.95, 2.5, 1.2], [-0.15, 2.45, 1.38], [0.5, 2.9, 0.2], [-0.6, 2.9, 0.1]]) k.soft('plastic', '#fff0c8', [0.24, 0.14, 0.16], [x, y, z], { r: 0.05, seg: 1 });
  },
  pizza(k) {
    k.at(0, 3.4, 0, { rz: Math.PI, rx: -0.05 }, () => {
      k.poly('plastic', '#ffc845', [[-1.7, 0], [1.7, 0], [0, 3.5]], 0.5, [0, 0, 0], { bevel: 0.1 });
      k.soft('plastic', '#d58a3a', [3.9, 0.7, 0.85], [0, -0.45, 0], { r: 0.3, seg: 3 });
      for (const [x, y, r] of [[-0.6, 0.65, 0.42], [0.6, 0.9, 0.4], [0, 1.9, 0.36]]) k.at(x, y, 0.27, { rx: Math.PI / 2 }, () => k.cyl('plastic', '#d3342b', [r, r, 0.16], [0, 0, 0], { seg: 14 }));
      for (const [x, y] of [[0.05, 0.4], [-0.25, 1.35], [0.4, 1.5]]) k.cbox('plastic', '#3f9a3a', [0.3, 0.16, 0.12], [x, y, 0.32], { rz: x * 3, bevel: 0.04 });
    });
  },
  icecream(k) {
    k.at(0, 2, 0, { rx: Math.PI }, () => k.cyl('matte', '#d9984a', [1, 0.08, 2.3], [0, 0, 0], { seg: 10, flat: true, bevel: 0.02 }));
    k.ball('plastic', '#ff8fc0', 1.1, [0, 2.3, 0], { seg: 18, shade: 0.2 });
    k.ball('plastic', '#fff2dc', 0.92, [0, 3.55, 0], { seg: 18, shade: 0.2 });
    k.ball('gloss', '#e8203a', 0.34, [0, 4.6, 0], { seg: 12 });
  },
  donut(k) {
    k.ring('matte', '#dca05a', [1.25, 0.62], [0, 1.9, 0], { shade: 0.2 });
    k.ring('gloss', '#ff74b4', [1.25, 0.61], [0, 1.9, 0.13], { shade: 0.05 });
    for (let i = 0; i < 14; i++) k.cbox('plastic', ['#ffffff', '#5fd4ff', '#ffe14d'][i % 3], [0.28, 0.11, 0.1], [Math.cos(i * 0.45) * (1.25 + ((i % 3) - 1) * 0.26), 1.9 + Math.sin(i * 0.45) * (1.25 + ((i % 3) - 1) * 0.26), 0.73], { rz: i, bevel: 0.03 });
  },
  cup(k) {
    k.cyl('plastic', '#fffaf0', [0.9, 1.2, 2.5], [0, 0, 0], { seg: 18 });
    k.cyl('plastic', '#a8632e', [1.06, 1.14, 0.95], [0, 0.75, 0], { seg: 18, shade: 0 });
    k.cyl('plastic', '#4a2a1a', [1.3, 1.24, 0.36], [0, 2.5, 0], { seg: 18, shade: 0 });
    k.cyl('plastic', '#e23b3b', [0.12, 0.12, 1.5], [0.3, 2.6, 0], { seg: 8, rz: -0.2 });
  },
};

export const shopStreet = {
  mood: { sky: '#dcefff', ground: '#c9ab86', ambient: 1.05, keyPower: 2.6, fog: [40, 170, 0.75], sun: [0.6, 0.3], disc: 2.1, discSize: 0.04, rays: 0.3, glowPower: 0.6, bloom: 0.22, saturation: 1.08, tilt: 0.05, exposure: 1.04 },
  build({ k, rng, pal, focus, title, aim, tanH, centered, x }) {
    const pave = pal[2];
    const brand = pal[3];
    const walls = ['#ffe2b0', '#9fd8e8', '#ffb7a8', '#c8e6a0', '#d9c2f0', '#fff0dc'];
    const awnings = [brand, '#2f9fe0', '#3fae5a', '#ff9a2e', '#a05cd8'];
    const kinds = Object.keys(SIGNS);
    const offset = rng.int(0, kinds.length - 1);
    const ry = aim(focus * 0.45);
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : focus * tanH * 4.8;
      const W = 7.4;
      k.box('matte', '#8f9098', [170, 1, 170], [cx, -1.12, -70], { shade: 0 });
      // Cobbled street in a herringbone of slabs
      for (let j = 0; j < 30; j++) {
        for (let i = 0; i < 6; i++) k.box('matte', tint((i + j) % 2 ? pave : tint(pave, 0, 0, 0.055), 0, 0, rng.range(-0.02, 0.02)), [(W * 2) / 6 - 0.06, 0.3, 2.44], [cx - W + ((i + 0.5) * W) / 3, -0.3, 4 - j * 2.5], { bevel: 0.05, shade: 0 });
      }
      for (const sx of [-1, 1]) {
        k.box('matte', '#efe4d2', [6, 0.5, 120], [cx + sx * (W + 3), -0.25, -50], { bevel: 0.1, shade: 0 });
        let z = 4.5;
        for (let i = 0; i < 8; i++) {
          const w = 9.4;
          const bz = z - w / 2;
          const wall = walls[(i + (sx > 0 ? 3 : 0)) % walls.length];
          const aw = awnings[(i * 2 + (sx > 0 ? 1 : 0)) % awnings.length];
          const h = rng.range(9, 13);
          k.at(cx + sx * (W + 3.6), 0.2, bz, { ry: -sx * (Math.PI / 2) }, () => {
            k.box('matte', wall, [w - 0.2, h, 8], [0, 0, -4], { bevel: 0.14, shade: 0.2 });
            k.box('matte', tint(wall, 0, 0, 0.08), [w + 0.3, 0.6, 8.5], [0, h - 0.3, -4], { bevel: 0.14 });
            k.box('matte', tint(brand, 0, -0.2, -0.1), [w - 0.1, 0.9, 0.3], [0, 0, 0.02], { bevel: 0.06 });
            // Window, door, goods
            k.box('matte', '#fffaf0', [5.4, 3.2, 0.24], [-1.4, 0.9, 0.03], { bevel: 0.06 });
            k.box('gloss', '#5aa7c8', [5, 2.8, 0.26], [-1.4, 1.1, 0.06], { bevel: 0.03, shade: -0.3 });
            for (let g = 0; g < 4; g++) k.soft('plastic', rng.pick(['#ffcf5a', '#ff7a6a', '#fff0d8', '#8fd86a']), [0.8, rng.range(0.5, 1), 0.3], [-3.1 + g * 1.15, 1.14, 0.12], { r: 0.12 });
            k.box('matte', aw, [1.9, 3.7, 0.24], [2.9, 0, 0.05], { bevel: 0.06 });
            k.box('gloss', '#8fd0e8', [1.3, 1.9, 0.28], [2.9, 1.4, 0.07], { bevel: 0.03 });
            // Striped awning with a scalloped hem
            for (let s = 0; s < 9; s++) {
              const c = s % 2 ? '#fffaf2' : aw;
              const px = (s - 4) * ((w - 0.6) / 9);
              k.cbox('plastic', c, [(w - 0.6) / 9, 0.2, 2.5], [px, 4.95, 1.05], { rx: 0.46, bevel: 0.03, shade: 0 });
              k.soft('plastic', c, [(w - 0.6) / 9, 0.6, 0.16], [px, 4.0, 2.16], { r: 0.07, shade: 0.1 });
            }
            // Upper windows with shutters
            for (const q of [-1, 0, 1]) if (h > 10 || q) {
              k.box('matte', '#fffaf0', [1.6, 1.9, 0.2], [q * 2.9, 6.4, 0.02], { bevel: 0.05 });
              k.box('gloss', '#6cb4d4', [1.25, 1.5, 0.22], [q * 2.9, 6.6, 0.05], { bevel: 0.03 });
              for (const e of [-1, 1]) k.box('matte', aw, [0.42, 1.8, 0.16], [q * 2.9 + e * 1.05, 6.45, 0.06], { bevel: 0.04 });
            }
          });
          // Giant food on brackets above the awning: this is what says "shops"
          const near = i < 4;
          if (near) k.at(cx + sx * (W + 1.6), 6.1, bz, { ry: -sx * 0.7, s: sx === title ? 1.0 : 1.12 }, () => {
            k.box('metal', '#5a5f6e', [0.24, 0.24, 2.2], [0, -0.3, -0.6], { ry: sx * 0.9 });
            SIGNS[kinds[(i * 2 + offset + (sx > 0 ? 1 : 0)) % kinds.length]](k);
          });
          z -= w;
        }
        for (let j = 0; j < 5; j++) {
          const lz = -5.6 - j * 9.4;
          const lx = cx + sx * (W + 0.6);
          if (j % 2 === (sx > 0 ? 0 : 1)) {
            k.box('matte', '#b86a3c', [1.5, 0.9, 1.5], [lx, 0.2, lz], { bevel: 0.12, taper: 1.14 });
            k.soft('matte', '#46b03e', [1.8, 1.7, 1.8], [lx, 1, lz], { r: 0.45 });
          } else {
            k.cyl('metal', '#2f3a4a', [0.16, 0.12, 4.6], [lx, 0.2, lz], { seg: 8 });
            k.box('glow', mul('#ffe9b0', 1.05), [0.7, 0.8, 0.7], [lx, 4.8, lz], { taper: 1.25, bevel: 0.06 });
            k.box('metal', '#2f3a4a', [1.05, 0.24, 1.05], [lx, 5.6, lz], { taper: 0.6, bevel: 0.05 });
          }
        }
      }
      // Bunting across the street
      for (let r = 0; r < 4; r++) {
        const z = -8 - r * 10;
        for (let i = 0; i <= 22; i++) {
          const t = i / 22;
          const px = cx - W - 2.6 + t * (W * 2 + 5.2);
          const y = 10.2 - Math.sin(t * Math.PI) * 1.7;
          k.cbox('matte', '#fffaf0', [0.75, 0.06, 0.06], [px, y, z], { rz: -Math.cos(t * Math.PI) * 0.32 });
          k.poly('plastic', awnings[i % awnings.length], [[-0.3, 0], [0.3, 0], [0, -0.75]], 0.06, [px, y, z]);
        }
      }
      // Café table and a food cart on the title side
      k.at(cx + title * 4.6, 0, -9.5, { ry: 0.3 }, () => {
        k.cyl('plastic', '#fffaf0', [1.05, 1.05, 0.16], [0, 1.35, 0], { seg: 18 });
        k.cyl('metal', '#8a93a3', [0.1, 0.1, 4.4], [0, 0, 0], { seg: 8 });
        for (let i = 0; i < 8; i++) k.at(0, 4.4, 0, { ry: (i / 8) * Math.PI * 2 }, () => k.cbox('plastic', i % 2 ? '#fffaf2' : brand, [1.5, 0.12, 2], [0, -0.38, 1], { rx: 0.42, taper: 1, bevel: 0.03, shade: 0 }));
        for (const sx of [-1, 1]) {
          k.box('plastic', '#2f9fe0', [0.9, 0.14, 0.9], [sx * 1.8, 0.8, 0], { bevel: 0.05 });
          k.box('plastic', '#2f9fe0', [0.14, 1, 0.9], [sx * 2.2, 0.9, 0], { bevel: 0.05 });
          for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', '#8a93a3', [0.08, 0.8, 0.08], [sx * 1.8 + a * 0.36, 0, b * 0.36], {});
        }
      });
      // Clock tower closes the street
      k.at(cx, 0, -76, () => {
        k.box('matte', '#fff0d8', [9, 26, 9], [0, 0, 0], { bevel: 0.3 });
        k.box('matte', brand, [10.4, 7, 10.4], [0, 26, 0], { taper: 0.1, bevel: 0.2 });
        k.box('matte', '#e8d2ac', [10, 1.2, 10], [0, 25, 0], { bevel: 0.2 });
        k.at(0, 20, 4.6, { rx: Math.PI / 2 }, () => k.cyl('plastic', '#ffffff', [3, 3, 0.4], [0, 0, 0], { seg: 28 }));
        k.cbox('matte', '#22242e', [0.4, 2.3, 0.2], [0, 21, 5.1], {});
        k.cbox('matte', '#22242e', [1.7, 0.4, 0.2], [0.8, 20, 5.1], {});
      });
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) blockTree(k, cx + sx * (10 + i * 7), -74 + rng.range(-4, 4), { s: 2 });
    });
    for (let i = 0; i < 6; i++) cloud(k, x(rng.range(-1, 1), -90), rng.range(26, 44), -90, { s: rng.range(2.4, 4) });
    return [];
  },
};

// ---------------------------------------------------------------- factory

function conveyor(k, x, z, ry, length, cargo) {
  k.at(x, 0, z, { ry }, () => {
    k.box('matte', '#232833', [2.5, 0.34, length], [0, 1.1, 0], { bevel: 0.08, shade: 0 });
    for (let i = 0; i < length / 0.75; i++) k.box('matte', i % 2 ? '#39414f' : '#2c333f', [2.2, 0.08, 0.68], [0, 1.42, -length / 2 + 0.4 + i * 0.75], { bevel: 0.02, shade: 0 });
    for (const sx of [-1, 1]) {
      k.box('plastic', '#ffc52e', [0.26, 0.55, length + 0.2], [sx * 1.32, 1.1, 0], { bevel: 0.07 });
      for (let i = 0; i < length / 1.2; i++) k.cbox('plastic', '#22242c', [0.03, 0.62, 0.32], [sx * 1.455, 1.37, -length / 2 + 0.8 + i * 1.2], { rx: 0.6, bevel: 0.005, shade: 0 });
      for (let i = 0; i <= length / 3.4; i++) k.box('metal', '#7b8798', [0.28, 1.2, 0.28], [sx * 1.1, 0, -length / 2 + 0.5 + i * 3.3], { bevel: 0.05 });
    }
    for (let z0 = -length / 2 + 1.4, i = 0; z0 < length / 2 - 0.8; z0 += 2.5, i++) k.at(0, 1.48, z0, () => cargo(i));
  });
}

function goldBar(k, x, y, z, s = 1, ry = 0) {
  k.box('metal', '#ffc22e', [1.5 * s, 0.5 * s, 0.75 * s], [x, y, z], { ry, taper: [0.84, 0.7], bevel: 0.07 * s, shade: 0.1 });
}

export const factory = {
  mood: { sky: '#dcedff', ground: '#8d8678', ambient: 1.05, keyPower: 2.6, fog: [42, 200, 0.65], sun: [0.7, 0.3], disc: 1.8, discSize: 0.036, rays: 0.3, glowPower: 0.5, bloom: 0.26, saturation: 1.12, tilt: 0.04, skyHeight: 0.95, exposure: 1.12 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const floor = pal[2];
    const main = pal[3];
    const accent = pal[4];
    // Baseplate: big plates, studs only on the ones around the frame
    for (let i = -7; i <= 7; i++) {
      for (let j = 0; j < 13; j++) {
        const px = i * 4;
        const z = 6 - j * 4;
        k.box('matte', tint(floor, 0, 0, ((i + j) % 2 ? 0.025 : -0.015) + rng.range(-0.01, 0.01)), [3.95, 0.5, 3.95], [px, -0.5, z], { bevel: 0.06, shade: 0 });
        if (z > -7 && Math.abs(px - x(focus, 0)) > 4.2 && Math.abs(px) < half(z) + 3) k.studs('matte', tint(floor, 0, 0, 0.04), [4, 4], [px, 0, z], { step: 1 });
      }
    }
    k.box('matte', tint(floor, 0, 0, -0.02), [200, 0.4, 120], [0, -0.62, -84], { shade: 0 });
    // Hazard-striped lane that leads to the hero
    const hx = x(focus, 0);
    for (const sx of [-1, 1]) for (let i = 0; i < 22; i++) k.box('plastic', i % 2 ? '#20232b' : accent, [0.55, 0.08, 1.02], [hx + sx * 3.4, 0.01, 6 - i * 1.02], { bevel: 0.01, shade: 0 });

    // Main plant: saw-tooth roof, big windows, chimneys
    const pz = -42;
    const px = x(focus * 0.18, pz);
    k.at(px, 0, pz, { ry: title * 0.12 }, () => {
      k.box('matte', main, [34, 12, 14], [0, 0, 0], { bevel: 0.3, shade: 0.3 });
      k.box('matte', tint(main, 0, 0, -0.12), [34.4, 1.8, 14.4], [0, 0, 0], { bevel: 0.2 });
      for (let i = 0; i < 4; i++) {
        k.poly('matte', tint(main, 0, 0, -0.06), [[-4.1, 0], [4.1, 0], [4.1, 4.4]], 14, [-12.6 + i * 8.4, 12, 0], { bevel: 0.12 });
        k.box('gloss', '#bfe6ff', [0.2, 2.7, 11], [-8.4 + i * 8.4, 12.8, 0], { bevel: 0.05 });
        k.box('metal', '#4a5668', [5.6, 4.6, 0.3], [-12.6 + i * 8.4, 4.6, 7.0], { bevel: 0.1 });
        for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) k.box('glow', mul('#ffe9a8', rng.range(0.75, 1.05)), [1.55, 1.85, 0.2], [-12.6 + i * 8.4 + (a - 1) * 1.75, 4.9 + b * 2.1, 7.1], { bevel: 0.04 });
      }
      for (const [cx, h, r] of [[-13, 25, 1.7], [-7.5, 21, 1.5], [12.5, 27, 1.9]]) {
        for (let i = 0; i < 5; i++) k.cyl('matte', i % 2 ? '#f6f1e6' : '#e2483d', [r * (1.1 - i * 0.05), r * (1.06 - i * 0.05), h / 5], [cx, (i * h) / 5, -3], { seg: 14, bevel: 0.08, shade: 0.1 });
        for (let i = 0; i < 5; i++) k.soft('matte', mul('#ffffff', 1.25), [3 + i * 1.5, 2.5 + i, 3 + i], [cx + title * i * i * 0.7, h + 0.4 + i * 2.5, -3], { r: 1, seg: 3, ry: rng.range(0, 1) });
      }
    });
    // Giant gears on the wall side
    const gear = (gx, gy, gz, r, c, turn) => k.at(gx, gy, gz, { rx: Math.PI / 2 }, () => {
      k.cyl('metal', c, [r, r, 0.8], [0, 0, 0], { seg: 24, shade: 0 });
      k.cyl('metal', tint(c, 0, 0, -0.16), [r * 0.5, r * 0.5, 1], [0, 0, 0], { seg: 18, shade: 0 });
      for (let i = 0; i < 10; i++) k.at(0, 0, 0, { ry: (i / 10) * Math.PI * 2 + turn }, () => k.box('metal', c, [r * 0.34, 0.8, r * 0.36], [0, 0, r * 1.08], { taper: 0.9, bevel: 0.08, shade: 0 }));
    });
    gear(x(title * 0.74, -26), 6.5, -26, 3.3, '#c9d2df', 0.1);
    gear(x(title * 0.74, -26) - title * 5.6, 4.0, -26, 2.1, '#ffb62e', 0.42);
    k.box('matte', '#46536a', [12, 11, 3], [x(title * 0.74, -26) - title * 1.5, 0, -28.5], { bevel: 0.3 });

    // Conveyors: gold on one side, crates on the other
    conveyor(k, x(title * 0.52, -9), -10, title * 0.62, 17, (i) => {
      goldBar(k, -0.42, 0, 0, 0.8);
      goldBar(k, 0.42, 0, 0.1, 0.8, 0.1);
      if (i % 2) goldBar(k, 0, 0.4, 0.05, 0.8, 0.3);
    });
    conveyor(k, x(-title * 0.98, -13), -14, -title * 0.4, 18, () => crate(k, 0, 0, 0, { s: 0.95 }));
    // Droppers above the belts
    for (const [dx, dz] of [[x(title * 0.86, -15), -15], [x(-title * 1.02, -18), -18]]) {
      k.box('plastic', main, [3.6, 3, 3], [dx, 5.4, dz], { bevel: 0.24 });
      k.box('plastic', tint(main, 0, 0, -0.1), [2.6, 1.3, 2.2], [dx, 4.2, dz], { taper: 1.35, bevel: 0.12 });
      k.box('glow', mul(accent, 1.1), [1.6, 0.6, 0.2], [dx, 6.9, dz + 1.5], { bevel: 0.05 });
      for (const sx of [-1, 1]) k.box('metal', '#5b6778', [0.45, 8.4, 0.45], [dx + sx * 2.1, 0, dz], { bevel: 0.07 });
      k.cyl('metal', '#9aa8ba', [0.7, 0.7, 4], [dx, 8.3, dz], { seg: 14 });
    }
    // Silos and pipes at the edges
    for (const sx of [-1, 1]) {
      const sz = sx === title ? -21 : -25;
      for (let i = 0; i < 2; i++) {
        const cx = x(sx * (1.02 + i * 0.2), sz);
        k.cyl('metal', '#c4ccd8', [2.3, 2.3, 10], [cx, 0, sz], { seg: 20 });
        k.cyl('metal', '#dfe5ee', [2.35, 0.7, 1.6], [cx, 10, sz], { seg: 20 });
        for (const y of [2.6, 5.4, 8.2]) k.cyl('plastic', i ? '#35a7e8' : '#e2483d', [2.36, 2.36, 0.5], [cx, y, sz], { seg: 20, shade: 0 });
      }
    }
    // Foreground: piles that say "money", crates in the opposite corner
    k.at(x(title * 0.86, 0.6), 0, 0.6, { ry: title * 0.3 }, () => {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) goldBar(k, (i - (3 - r) / 2) * 1.32, r * 0.42, 0, 0.84);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) goldBar(k, (i - (2 - r) / 2) * 1.32, r * 0.42, 0.85, 0.84);
    });
    crate(k, x(-title * 0.96, -1), 0, -1, { s: 1.25, ry: 0.3 });
    crate(k, x(-title * 0.96, -1) - title * 0.2, 1.78, -1, { s: 0.95, ry: -0.2 });
    crate(k, x(-title * 1.06, 1.6), 0, 1.6, { s: 1, ry: 0.7 });
    scatter(18, { z: [3.4, -5], clear: 0.28, spread: 0.95 }, (cx, z) => coin(k, cx, 0.24, z, { s: 0.85, rx: rng.range(-0.15, 0.15), ry: rng.range(0, 3) }));
    // City blocks far away, so the horizon is not empty
    for (let i = 0; i < 16; i++) k.box('matte', '#7f93ad', [rng.range(6, 12), rng.range(9, 26), 8], [x(-1.3 + i * 0.175, -100), -1, -100], { bevel: 0.3 });
    scatter(6, { z: [-80, -110], clear: 0.12, spread: 1 }, (cx, z) => cloud(k, cx, rng.range(30, 46), z, { s: rng.range(2.6, 4.4) }));
    return [];
  },
};
