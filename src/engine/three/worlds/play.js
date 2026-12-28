/** Places of the most played kinds of game: race track, stadium, fashion show, farm, prison, city after the end. */
import { mix, mul, tint } from './kit.js';
import { windmill } from './nature.js';
import { barrel, blockTree, building, cloud, crate, flame, ridge, rock, tuft } from './props.js';
import { car } from './urban.js';

const CROWD = ['#ff4d5e', '#ffd23c', '#2f9bff', '#ffffff', '#38c172', '#ff8a2b', '#a45cff'];
const SKINS = ['#f7cba6', '#dd9c6b', '#a9683f', '#7a4628'];

/** Stand full of blocky fans, facing +z. */
function grandstand(k, { width, rows = 6, color = '#3b4a63', roof = '#e8322b', fill = 0.9, fans = CROWD }) {
  const r = k.rng;
  for (let j = 0; j < rows; j++) {
    k.box('matte', tint(color, 0, 0, j % 2 ? 0.03 : 0), [width, 1.1 + j * 1.05, 1.5], [0, 0, -j * 1.5], { bevel: 0.06, shade: 0.15 });
    for (let px = -width / 2 + 0.7; px < width / 2 - 0.4; px += 1.05) {
      if (!r.chance(fill)) continue;
      const y = 1.1 + j * 1.05 + r.range(0, 0.25);
      const at = px + r.range(-0.12, 0.12);
      const shirt = r.pick(fans);
      k.box('plastic', shirt, [0.72, 0.85, 0.45], [at, y, -j * 1.5], { bevel: 0.08 });
      k.soft('plastic', r.pick(SKINS), [0.5, 0.5, 0.48], [at, y + 0.86, -j * 1.5], { r: 0.13, shade: 0.1 });
      if (r.chance(0.35)) for (const s of [-1, 1]) k.box('plastic', shirt, [0.2, 0.8, 0.22], [at + s * 0.42, y + 0.6, -j * 1.5], { rz: -s * 0.3, bevel: 0.05 });
    }
  }
  if (!roof) return;
  const [h, d] = [rows * 1.05 + 4.6, rows * 1.5 + 2];
  k.box('plastic', roof, [width + 1.4, 0.5, d], [0, h, -d / 2 + 1.6], { rx: 0.1, bevel: 0.12 });
  k.box('plastic', '#ffffff', [width + 1.5, 0.7, 0.4], [0, h - 0.55, 1.7], { bevel: 0.08 });
  for (let i = 0; i <= 4; i++) k.box('metal', '#aab4c4', [0.3, h, 0.3], [(i / 4 - 0.5) * width, 0, -rows * 1.5], { bevel: 0.05 });
}

/** Checkered panel facing +z, placed by its lower left corner. */
function checkers(k, [cols, lines], size, [x, y, z], finish = 'plastic') {
  for (let i = 0; i < cols; i++) for (let j = 0; j < lines; j++) k.box(finish, (i + j) % 2 ? '#14161f' : '#ffffff', [size, size, 0.18], [x + (i + 0.5) * size, y + j * size, z], { bevel: 0.01, shade: 0 });
}

function floodlight(k, x, z, h, ry, s = 1) {
  k.at(x, 0, z, { ry, s }, () => {
    k.cyl('metal', '#7c889c', [0.4, 0.24, h], [0, 0, 0], { seg: 10 });
    k.box('matte', '#2b3242', [6, 3.6, 0.5], [0, h - 0.4, 0], { bevel: 0.12 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) k.box('glow', mul('#fffbe8', 1.5), [1.1, 1.2, 0.2], [(i - 1.5) * 1.42, h + 0.05 + j * 1.6, 0.3], { bevel: 0.08 });
    k.halo('#fff4cf', 6.5, [0, h + 1.4, 0.8], 0.55);
  });
}

// ---------------------------------------------------------------- race track

export const racetrack = {
  mood: { sky: '#dcedff', ground: '#8f8a86', ambient: 1.05, keyPower: 2.8, fog: [50, 220, 0.6], sun: [0.6, 0.24], disc: 2, discSize: 0.04, rays: 0.3, glowPower: 0.6, bloom: 0.22, saturation: 1.12, tilt: 0.045, skyHeight: 0.7, exposure: 1.1 },
  build({ k, rng, pal, x, focus, title, aim, tanH, centered }) {
    const [, , road, grass, accent] = pal;
    k.box('grass', grass, [260, 2, 220], [0, -2.1, -84], { shade: 0 });
    const ry = aim(focus * 0.42);
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : focus * tanH * 4.6;
      const W = 8.2;
      for (let i = 0; i < 40; i++) k.box('matte', tint(road, 0, 0, rng.range(-0.012, 0.012)), [W * 2, 1, 4.02], [cx, -1, 2 - i * 4], { bevel: 0.01, shade: 0 });
      // Kerbs in red and white: with the crowd, what says "race" at any size
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 74; i++) k.box('plastic', i % 2 ? '#ffffff' : '#ef2b3d', [1.3, 0.26, 1.96], [cx + sx * (W + 0.3), -0.12, 3 - i * 2], { bevel: 0.05, shade: 0 });
        k.box('matte', '#ffffff', [0.22, 0.04, 150], [cx + sx * (W - 1), -0.01, -66], { shade: 0 });
      }
      for (let i = 0; i < 16; i++) k.box('matte', '#ffffff', [0.3, 0.04, 2.6], [cx, -0.01, -2 - i * 6.4], { shade: 0 });
      // Tyre marks
      for (const [dx, bend] of [[title * 3, 0.03], [title * 4.8, 0.03], [-title * 2.2, -0.02]]) for (let i = 0; i < 12; i++) k.box('matte', tint(road, 0, 0, -0.05), [0.5, 0.03, 2.7], [cx + dx + i * bend * 5, -0.01, 1 - i * 2.6], { ry: -bend * 4, shade: 0 });

      // Start gate over the track
      k.at(cx, 0, -31, () => {
        for (const sx of [-1, 1]) {
          k.box('plastic', '#20273a', [1.8, 11, 1.8], [sx * (W + 2.2), 0, 0], { bevel: 0.16 });
          for (let j = 0; j < 4; j++) k.box('plastic', accent, [1.95, 0.6, 1.95], [sx * (W + 2.2), 1.6 + j * 2.4, 0], { bevel: 0.08 });
        }
        k.box('plastic', '#ef2b3d', [W * 2 + 7.4, 3.8, 1.6], [0, 9.4, 0], { bevel: 0.2 });
        checkers(k, [18, 2], 1.1, [-9.9, 10.2, 0.95]);
        for (let i = 0; i < 5; i++) {
          k.box('matte', '#14161f', [1.2, 1.5, 0.6], [(i - 2) * 1.5, 7.9, 0.2], { bevel: 0.1 });
          k.ball('glow', mul('#4dff6a', 1.2), 0.42, [(i - 2) * 1.5, 8.7, 0.55], { seg: 12 });
        }
      });

      // Crowd on both sides, barriers of tyres in front
      for (const sx of [-1, 1]) {
        for (let q = 0; q < 3; q++) k.at(cx + sx * (W + 7.4), 0, -14 - q * 27, { ry: -sx * (Math.PI / 2) }, () => grandstand(k, { width: 23, rows: sx === title ? 6 : 7, roof: q % 2 ? '#2f7bff' : '#ef2b3d' }));
        for (let i = 0; i < 26; i++) {
          const z = 1 - i * 1.45;
          for (let j = 0; j < 2; j++) k.cyl('matte', (i >> 1) % 2 ? '#1c1f29' : '#e9edf4', [0.72, 0.72, 0.52], [cx + sx * (W + 2.7), j * 0.52, z], { seg: 12, shade: 0.2 });
        }
        for (let i = 0; i < 7; i++) {
          const fz = -6 - i * 9;
          k.cyl('metal', '#dfe6f0', [0.1, 0.08, 7], [cx + sx * (W + 3.9), 0, fz], { seg: 8 });
          k.cbox('plastic', rng.pick(['#ffd23c', '#ef2b3d', '#2f7bff']), [2.3, 1.5, 0.1], [cx + sx * (W + 3.9) - sx * 1.2, 6.1, fz], { ry: 0.3 * sx, rz: 0.08, bevel: 0.02 });
        }
      }
      car(k, cx + title * 3.9, -11.5, title * 0.14, '#ffc21f', 1.12, { lights: false });
      car(k, cx + title * 0.9, -22, 0.05, '#22b8ff', 1.12, { lights: false });
      car(k, cx - title * 4.4, -25, -0.05, '#ff5a1f', 1.12, { lights: false });
    });
    for (const [z, h] of [[-120, 14], [-90, 8]]) ridge(k, { from: x(-1.3, z), to: x(1.3, z), z, height: [h * 0.6, h], width: [16, 26], color: tint(grass, 0.03, -0.1, z < -100 ? 0.12 : 0.02), finish: 'grass', taper: [0.4, 0.7] });
    for (let i = 0; i < 7; i++) cloud(k, x(rng.range(-1.1, 1.1), -92), rng.range(24, 42), -92, { s: rng.range(2.2, 4) });
    return [];
  },
};

// ---------------------------------------------------------------- stadium

export const stadium = {
  mood: { sky: '#dff0ff', ground: '#6fae58', ambient: 1.05, keyPower: 2.7, fog: [60, 260, 0.5], sun: [0.5, 0.34], disc: 1.4, discSize: 0.04, rays: 0.45, glowPower: 0.7, bloom: 0.28, saturation: 1.1, tilt: 0.05, skyHeight: 0.7, exposure: 1.1 },
  build({ k, rng, pal, x, half, focus, title, centered }) {
    const grass = pal[2];
    const stand = pal[3];
    // Mown stripes, seen in perspective
    for (let i = 0; i < 15; i++) k.box('grass', tint(grass, 0, 0, i % 2 ? 0.035 : -0.025), [150, 2, 5], [0, -2, 9 - i * 5], { bevel: 0.01, shade: 0 });
    const line = (w, d, px, z, ry = 0) => k.box('matte', '#ffffff', [w, 0.05, d], [px, -0.01, z], { ry, shade: 0 });
    const gx = x((centered ? title * 0.55 : title * 0.36), -34);
    line(0.4, 26, gx - 14, -25);
    line(0.4, 26, gx + 14, -25);
    line(28, 0.45, gx, -14);
    line(120, 0.45, 0, -38);
    // Midfield circle around the hero
    const hx = x(focus, 0);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      k.box('matte', '#ffffff', [1.02, 0.05, 0.28], [hx + Math.sin(a) * 6.6, -0.01, -1.5 + Math.cos(a) * 6.6], { ry: a, shade: 0 });
    }
    // Goal with its net
    k.at(gx, 0, -37, () => {
      for (const sx of [-1, 1]) {
        k.cyl('gloss', '#ffffff', [0.34, 0.34, 7.6], [sx * 9, 0, 0], { seg: 12, shade: 0.05 });
        k.cbox('gloss', '#e6ecf5', [0.2, 0.2, 5.6], [sx * 9, 4.2, -2.4], { rx: -0.95 });
      }
      k.cbox('gloss', '#ffffff', [18.6, 0.66, 0.66], [0, 7.6, 0], { bevel: 0.2 });
      for (let i = -11; i <= 11; i++) k.cbox('matte', '#f4f8ff', [0.09, 8.6, 0.09], [i * 0.82, 3.7, -2.6], { rx: 0.45 });
      for (let j = 0; j < 9; j++) k.cbox('matte', '#f4f8ff', [18, 0.09, 0.09], [0, 0.3 + j * 0.85, -4.3 + j * 0.42], {});
    });
    // Three stands close the bowl; advertising boards at their feet
    const far = half(-52);
    k.at(0, 0, -50, () => grandstand(k, { width: far * 2.3, rows: 9, color: stand, roof: '#ffffff' }));
    for (const sx of [-1, 1]) k.at(sx * (half(-26) + 3), 0, -24, { ry: -sx * 1.12 }, () => grandstand(k, { width: 44, rows: 9, color: stand, roof: '#ffffff' }));
    for (let i = -9; i <= 9; i++) k.box('plastic', ['#ef2b3d', '#ffd23c', '#2f7bff', '#ffffff'][(i + 20) % 4], [7.4, 1.9, 0.4], [i * 7.6, 0, -47], { bevel: 0.08 });
    for (const sx of [-1, 1]) floodlight(k, sx * half(-62) * 0.9, -62, 25, -sx * 0.4, 1.5);
    floodlight(k, x(title * 0.12, -64), -64, 25, 0, 1.4);
    // Confetti over the pitch
    for (let i = 0; i < 90; i++) {
      const z = rng.range(2, -34);
      k.cbox('plastic', rng.pick(CROWD), [0.3, 0.05, 0.2], [rng.range(-1, 1) * half(z), rng.range(2, 14), z], { rx: rng.range(0, 3), ry: rng.range(0, 3), rz: rng.range(0, 3), bevel: 0.01, shade: 0 });
    }
    for (let i = 0; i < 5; i++) cloud(k, x(rng.range(-1, 1), -95), rng.range(32, 48), -95, { s: rng.range(2.4, 4) });
    return [];
  },
};

// ---------------------------------------------------------------- fashion show

export const runway = {
  nativeTime: 'night',
  indoor: true,
  mood: { glow: '#ff8fe0', key: '#ffe9f8', keyPower: 1.9, sky: '#d9a8ff', ground: '#5a2a78', ambient: 1.35, fog: [40, 170, 0.5], sun: [0.4, 0.2], disc: 0, discSize: 0.001, glowPower: 0.5, stars: 0, bloom: 0.42, saturation: 1.1, skyHeight: 0.4, rimPower: 0.2, vignette: 0.24, tilt: 0.05, exposure: 1.08 },
  build({ k, rng, pal, x, half, focus, title, aim, tanH, centered }) {
    const [, , floor, curtain, accent] = pal;
    k.box('gloss', tint(floor, 0, 0, -0.04), [170, 1, 130], [0, -2.4, -44], { shade: 0 });
    const ry = aim(focus * 0.35);
    const lights = [];
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : focus * tanH * 6.2;
      const W = 5.4;
      // Glossy catwalk with a row of bulbs on each edge
      for (let i = 0; i < 16; i++) k.box('gloss', tint('#ffffff', 0, 0, i % 2 ? -0.05 : -0.09), [W * 2, 1.4, 4], [cx, -1.4, 1 - i * 4], { bevel: 0.03, shade: 0.35 });
      for (const sx of [-1, 1]) {
        k.box('metal', '#ffd27a', [0.4, 0.34, 66], [cx + sx * W, -0.22, -30], { bevel: 0.08 });
        k.box('glow', mul(accent, 0.95), [0.16, 0.5, 66], [cx + sx * (W + 0.16), -0.95, -30], { bevel: 0.03 });
        for (let i = 0; i < 32; i++) {
          k.ball('glow', mul('#fff1cf', 1.4), 0.2, [cx + sx * (W - 0.1), 0.2, -1 - i * 2], { seg: 10 });
          if (i < 12) k.halo('#ffd9f4', 0.8, [cx + sx * (W - 0.1), 0.2, -0.75 - i * 2], 0.4);
        }
        // Public on its chairs, some with a camera flash
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 15; i++) {
            const px = cx + sx * (W + 2.6 + row * 2);
            const pz = -6 - i * 2.1 - (row % 2);
            const y = -1.4 + row * 0.7;
            const suit = tint(rng.pick(['#5b2a86', '#2c2f6b', '#8a2a6b', '#3a3f7a']), 0, 0, rng.range(-0.03, 0.05));
            k.box('matte', suit, [0.9, 1.5, 1.1], [px, y, pz], { bevel: 0.12 });
            k.soft('matte', rng.pick(SKINS), [0.78, 0.78, 0.78], [px, y + 1.52, pz], { r: 0.2 });
            k.soft('matte', rng.pick(['#2a1a16', '#6b3a1c', '#e8b64a', '#d0457a']), [0.88, 0.4, 0.88], [px, y + 2.02, pz], { r: 0.18 });
            if (rng.chance(0.16)) k.halo('#ffffff', 1.5, [px - sx * 0.4, y + 1.9, pz + 0.9], 0.9);
          }
          k.box('matte', tint(floor, 0, 0, 0.03), [2, 0.7, 34], [cx + sx * (W + 2.6 + row * 2), -2.1 + row * 0.7, -21], { bevel: 0.05, shade: 0.2 });
        }
      }
      // Arch of bulbs at the back, a big star over it
      k.at(cx, 0, -56, () => {
        k.box('matte', curtain, [120, 40, 1], [0, -2, -3], { shade: 0.1 });
        for (let i = -26; i <= 26; i++) k.cyl('matte', tint(curtain, 0, 0, i % 2 ? 0.05 : -0.035), [1.25, 1.05, 40], [i * 2.2, -2, -2.2], { seg: 10, shade: 0.3 });
        for (const [r, c, z] of [[10.5, accent, 0], [8.8, '#ffd27a', 0.5], [7.1, '#8ee7ff', 1]]) {
          k.at(0, 6.2, z, () => {
            k.ring('glow', mul(c, 1.05), [r, 0.3], [0, 0, 0], { seg: 48 });
            for (let i = 0; i < 26; i++) k.ball('glow', mul('#fff6dc', 1.4), 0.3, [Math.sin((i / 26) * Math.PI * 2) * (r - 0.8), Math.cos((i / 26) * Math.PI * 2) * (r - 0.8), 0.2], { seg: 8 });
          });
        }
        const star = Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? 1.5 : 3.6), Math.cos((i * Math.PI) / 5) * (i % 2 ? 1.5 : 3.6)]);
        k.poly('glow', mul('#ffe27a', 1.1), star, 0.5, [0, 19.6, 1.4]);
      });
      // Spotlights from a truss
      k.box('metal', '#8b7fb0', [46, 0.5, 0.5], [cx, 16.4, -22], {});
      for (let i = -4; i <= 4; i++) {
        const c = [accent, '#8ee7ff', '#ffe27a'][(i + 9) % 3];
        k.box('matte', '#241738', [1.2, 1.5, 1.2], [cx + i * 4.6, 15, -22], { bevel: 0.15 });
        k.halo(c, 2, [cx + i * 4.6, 15, -21], 0.8);
        const lean = -i * 1.6 + rng.range(-2, 2);
        k.quad('beam', c, [[cx + i * 4.6 - 0.4, 15, -21.8], [cx + i * 4.6 + 0.4, 15, -21.8], [cx + i * 4.6 + lean + 3, 0, -21.8], [cx + i * 4.6 + lean - 3, 0, -21.8]], [0.26, 0.26, 0, 0]);
      }
      lights.push([accent, 30, cx - title * 7, 6, -10, 30], ['#8ee7ff', 24, cx + title * 7, 6, -14, 30]);
    });
    // Glitter in the air
    for (let i = 0; i < 70; i++) {
      const z = rng.range(2, -30);
      k.cbox('glow', mul(rng.pick(['#ffe27a', '#ffffff', accent]), 0.9), [0.12, 0.12, 0.03], [rng.range(-1, 1) * half(z), rng.range(1, 13), z], { rx: rng.range(0, 3), rz: rng.range(0, 3), bevel: 0.01 });
    }
    void x;
    const [c, s] = [Math.cos(ry), Math.sin(ry)];
    return lights.map(([col, p, lx, ly, lz, reach]) => [col, p, lx * c + lz * s, ly, 10 - lx * s + lz * c, reach]);
  },
};

// ---------------------------------------------------------------- farm

const CROPS = {
  carrot(k, px, z) {
    k.cyl('plastic', '#ff7a1f', [0.34, 0.52, 0.75], [px, -0.05, z], { seg: 10 });
    for (let i = 0; i < 5; i++) k.box('matte', tint('#3fae36', 0, 0, i * 0.02 - 0.04), [0.2, 1.15, 0.12], [px, 0.6, z], { ry: i * 1.3, rx: 0.42, taper: 0.4, bevel: 0.03 });
  },
  pumpkin(k, px, z) {
    for (let i = 0; i < 6; i++) k.soft('plastic', tint('#ff8a1c', 0, 0, i % 2 ? 0.02 : -0.03), [0.85, 1.25, 0.95], [px + Math.sin(i * 1.05) * 0.42, -0.05, z + Math.cos(i * 1.05) * 0.42], { ry: i * 1.05, r: 0.36, seg: 3 });
    k.box('matte', '#4f7d2a', [0.24, 0.55, 0.24], [px, 1.1, z], { rz: 0.25, bevel: 0.05 });
  },
  cabbage(k, px, z) {
    k.soft('matte', '#9be35a', [1, 0.95, 1], [px, 0, z], { r: 0.36, seg: 3 });
    for (let i = 0; i < 6; i++) k.soft('matte', tint('#55b83c', 0, 0, (i % 3) * 0.03), [0.85, 0.85, 0.2], [px + Math.sin(i * 1.05) * 0.55, -0.05, z + Math.cos(i * 1.05) * 0.55], { ry: i * 1.05, rx: 0.5, r: 0.09 });
  },
  corn(k, px, z) {
    k.cyl('matte', '#4d9c34', [0.13, 0.09, 3.7], [px, 0, z], { seg: 8 });
    for (let i = 0; i < 6; i++) k.box('matte', tint('#4fae38', 0, 0, (i % 3) * 0.03 - 0.02), [0.3, 1.7, 0.1], [px, 0.5 + i * 0.45, z], { ry: i * 2.2, rx: 0.8, taper: 0.25, bevel: 0.02 });
    k.soft('plastic', '#ffd23c', [0.42, 1.1, 0.42], [px + 0.18, 2, z + 0.15], { r: 0.17, rz: -0.25 });
  },
};

export const farm = {
  mood: { sky: '#d9ecff', ground: '#9a8a58', ambient: 1.05, keyPower: 2.8, fog: [40, 180, 0.72], sun: [0.55, 0.27], disc: 2.2, discSize: 0.042, rays: 0.4, glowPower: 0.75, bloom: 0.22, saturation: 1.08, tilt: 0.035, exposure: 1.1 },
  build({ k, rng, pal, x, half, focus, title, scatter, centered }) {
    const [, , grass, soil] = pal;
    k.box('grass', grass, [160, 2, 130], [0, -2, -48], { bevel: 0.2, shade: 0 });
    // Beds of crops that run towards the horizon, on the side of the title
    const kinds = ['carrot', 'pumpkin', 'cabbage', 'corn'];
    const start = rng.int(0, 3);
    const lane = x(focus, 0);
    for (let row = 0; row < 7; row++) {
      const px = lane + title * (3.9 + row * 2.9);
      const kind = kinds[(start + row) % kinds.length];
      k.box('matte', tint(soil, 0, 0, rng.range(-0.02, 0.02)), [2, 0.6, 38], [px, -0.42, -14.5], { bevel: 0.22, shade: 0.2 });
      for (let i = 0; i < 17; i++) {
        const z = 3.4 - i * 2.05;
        if (kind === 'corn' && z > -6) CROPS.cabbage(k, px, z);
        else k.at(px + rng.range(-0.12, 0.12), 0.12, z, { ry: rng.range(0, 6), s: rng.range(0.9, 1.15) }, () => CROPS[kind](k, 0, 0));
      }
    }
    for (let i = 0; i < 3; i++) {
      const px = lane - title * (4.2 + i * 2.9);
      k.box('matte', tint(soil, 0, 0, 0.01), [2, 0.6, 26], [px, -0.42, -16], { bevel: 0.22, shade: 0.2 });
      for (let j = 0; j < 12; j++) k.at(px, 0.12, -4 - j * 2.05, { ry: rng.range(0, 6) }, () => CROPS[kinds[(start + i + 2) % 4]](k, 0, 0));
    }
    for (let i = 0; i < 22; i++) k.box('matte', tint('#dcb877', 0, 0, rng.range(-0.04, 0.03)), [3.9, 0.3, 2.1], [lane * (1 - i * 0.012) + rng.range(-0.15, 0.15), -0.16, 7 - i * 1.95], { ry: rng.range(-0.08, 0.08), bevel: 0.1 });

    // Red barn: the sign of a farm
    k.at(x(centered ? title * 0.55 : title * 0.3, -40), 0, -40, { ry: -title * 0.32, s: 1.25 }, () => {
      const red = '#d8362c';
      k.box('matte', red, [13, 8, 12], [0, 0, 0], { bevel: 0.16, shade: 0.3 });
      k.poly('matte', red, [[-6.5, 0], [6.5, 0], [4.4, 3.6], [0, 5.8], [-4.4, 3.6]], 12, [0, 8, 0]);
      for (const sx of [-1, 1]) {
        k.cbox('matte', '#7a828f', [5, 0.5, 13.4], [sx * 5.6, 9.9, 0], { rz: -sx * 1.04, bevel: 0.1 });
        k.cbox('matte', '#8a93a0', [5.4, 0.5, 13.4], [sx * 2.35, 12.9, 0], { rz: -sx * 0.47, bevel: 0.1 });
        k.box('matte', '#ffffff', [0.5, 8, 0.4], [sx * 6.4, 0, 6.1], { bevel: 0.06 });
        k.cbox('matte', '#ffffff', [0.45, 7.4, 0.3], [0, 2.9, 6.36], { rz: sx * 0.72 });
      }
      k.box('matte', '#a8231d', [5.6, 5.8, 0.3], [0, 0, 6.05], { bevel: 0.05 });
      for (const [w, h, px, py] of [[6.2, 0.45, 0, 5.6], [0.45, 5.8, -2.9, 0], [0.45, 5.8, 2.9, 0], [6.2, 0.4, 0, 0]]) k.box('matte', '#ffffff', [w, h, 0.36], [px, py, 6.15], { bevel: 0.05 });
      k.box('matte', '#ffffff', [2.7, 2.7, 0.3], [0, 8.7, 6.05], { bevel: 0.06 });
      k.box('matte', '#4a1512', [2, 2, 0.36], [0, 9.05, 6.1], { bevel: 0.05 });
      k.cyl('metal', '#c9d2de', [2.7, 2.7, 13], [title * -10.4, 0, -2], { seg: 20 });
      k.ball('metal', '#dfe6f0', 2.75, [title * -10.4, 13, -2], { seg: 18 });
    });
    windmill(k, x(title * 0.86, -42), -42, 1.35, -title * 0.3, { spin: rng.range(0.1, 1.4), roof: '#2f7bd8' });

    // Hay bales and fence
    for (const [ndc, z, s] of [[-title * 0.92, -5, 1.15], [-title * 0.74, -12, 1], [title * 0.93, 1.2, 0.72]]) k.at(x(ndc, z), 1.15 * s, z, { ry: 0.5 * title, s }, () => {
      k.cbox('matte', '#e9bd4b', [2.6, 2.3, 2], [0, 0, 0], { bevel: 0.3 });
      for (const q of [-0.7, 0.7]) k.cbox('matte', '#b5462f', [0.16, 2.36, 2.06], [q, 0, 0], { bevel: 0.3 });
    });
    for (let i = -14; i <= 14; i++) k.box('plastic', '#fffaf0', [0.4, 1.8, 0.3], [i * 3, 0, -34], { bevel: 0.07 });
    for (const y of [0.6, 1.2]) k.box('plastic', '#fffaf0', [86, 0.26, 0.18], [0, y, -33.9], { bevel: 0.05 });
    for (const [z, h] of [[-92, 16], [-66, 9]]) for (let hx = -half(z) * 1.3; hx < half(z) * 1.3; hx += 15) k.soft('grass', tint(grass, 0.02, 0, z < -80 ? 0.1 : 0.02), [rng.range(22, 34), h * rng.range(0.8, 1.2), 16], [hx, -2, z], { r: 5, seg: 4, shade: 0.1 });
    scatter(12, { z: [-46, -60], clear: 0.12, spread: 1.05 }, (tx, z) => blockTree(k, tx, z, { s: rng.range(1.1, 1.5), leaf: tint(grass, 0, 0, rng.range(-0.1, -0.04)) }));
    blockTree(k, x(-title * 1.08, -6), -6, { s: 1.2, tall: 1.3, detail: 16, leaf: tint(grass, -0.01, 0, -0.05) });
    scatter(14, { z: [4.4, -4], clear: 0.27 }, (fx, z) => tuft(k, fx, z, { s: rng.range(0.6, 0.9), color: grass }));
    for (let i = 0; i < 7; i++) cloud(k, x(rng.range(-1, 1), -90), rng.range(20, 36), -90, { s: rng.range(2.2, 4) });
    return [];
  },
};

// ---------------------------------------------------------------- prison

export const prison = {
  nativeTime: 'night',
  mood: { glow: '#a8ccff', key: '#ffe9cf', keyPower: 1.6, keyFrom: [0.72, 0.72, 1.15], sky: '#8fa8ee', ground: '#5a5464', ambient: 1.15, fog: [34, 180, 0.6], sun: [-0.35, 0.34], disc: 1.5, discSize: 0.05, moon: true, glowPower: 0.5, stars: 0.9, bloom: 0.42, saturation: 1.1, skyHeight: 0.45, rimPower: 0.4, vignette: 0.28, tilt: 0.05, exposure: 1.12 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const [, , ground, wall, accent] = pal;
    for (let i = -11; i <= 11; i++) for (let j = 0; j < 12; j++) k.box('matte', tint(ground, 0, 0, rng.range(-0.02, 0.02)), [4.92, 0.5, 4.92], [i * 5, -0.5, 6 - j * 5], { bevel: 0.05, shade: 0 });
    // Cell block with barred windows, some lit
    const bz = -34;
    k.box('matte', wall, [half(bz) * 2.4, 17, 8], [0, 0, bz - 4], { bevel: 0.2, shade: 0.3 });
    k.box('matte', tint(wall, 0, 0, 0.05), [half(bz) * 2.4, 1.1, 8.8], [0, 16.6, bz - 4], { bevel: 0.15 });
    for (let i = -7; i <= 7; i++) for (let j = 0; j < 3; j++) {
      const [wx, wy] = [i * 5.4, 2.6 + j * 4.7];
      const lit = rng.chance(0.4);
      k.box('matte', tint(wall, 0, 0, 0.07), [3, 3.2, 0.4], [wx, wy - 0.3, bz], { bevel: 0.08 });
      k.box(lit ? 'glow' : 'matte', lit ? mul(accent, 1) : '#0d1226', [2.3, 2.5, 0.42], [wx, wy, bz + 0.03], { bevel: 0.04 });
      for (const q of [-0.72, -0.24, 0.24, 0.72]) k.cyl('metal', '#5a6478', [0.09, 0.09, 2.5], [wx + q, wy, bz + 0.32], { seg: 8 });
      k.box('metal', '#5a6478', [2.3, 0.14, 0.14], [wx, wy + 1.2, bz + 0.32], {});
    }
    // Brick wall in front with a hole broken through it and a rope of barbed wire on top
    const wz = -19;
    const hole = x(focus * 0.92, wz);
    for (let j = 0; j < 9; j++) for (let i = -17; i <= 17; i++) {
      const [bx, by] = [i * 2.3 + (j % 2) * 1.15, j * 0.92];
      if (Math.hypot((bx - hole) / 4.1, (by - 2.4) / 4.3) < 1) continue;
      k.box('matte', tint('#9a5648', 0, 0, rng.range(-0.05, 0.05)), [2.22, 0.86, 1.2], [bx, by, wz], { bevel: 0.07, shade: 0.12 });
    }
    k.box('matte', '#8b93a6', [84, 0.55, 1.7], [0, 8.25, wz], { bevel: 0.1 });
    for (let i = 0; i < 64; i++) k.ring('metal', '#c9d2e0', [0.66, 0.05], [(i - 32) * 1.15, 9.4, wz], { ry: 1.05, seg: 14 });
    scatter(18, { z: [-9, -17], clear: 0, spread: 0.9 }, (px, z) => k.cbox('matte', tint('#9a5648', 0, 0, rng.range(-0.06, 0.04)), [1.6, 0.8, 1.1], [hole + (px - hole) * 0.4, 0.35, z], { ry: rng.range(0, 3), rz: rng.range(-0.3, 0.3), bevel: 0.07 }));

    // Watchtower with a searchlight that sweeps the yard
    k.at(x(title * 0.7, -24), 0, -24, { ry: -title * 0.35, s: 1.15 }, () => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('matte', '#59647c', [0.6, 11, 0.6], [a * 2.1, 0, b * 2.1], { bevel: 0.08 });
      for (const y of [2, 6]) for (const s of [-1, 1]) k.cbox('matte', '#59647c', [0.34, 6, 0.34], [0, y + 1.6, 2.1], { rz: s * 0.78 });
      k.box('matte', '#6d7892', [6.2, 0.7, 6.2], [0, 10.8, 0], { bevel: 0.12 });
      k.box('matte', '#59647c', [5.6, 1.7, 5.6], [0, 11.4, 0], { bevel: 0.1 });
      k.box('glow', mul('#ffdf9a', 0.95), [5, 2.3, 5], [0, 13, 0], { bevel: 0.05 });
      for (const a of [-1, 0, 1]) k.box('matte', '#3a4358', [0.36, 2.4, 5.7], [a * 2.6, 13, 0], {});
      k.box('matte', '#c8402f', [7.4, 1.9, 7.4], [0, 15.3, 0], { taper: 0.35, bevel: 0.14 });
      k.ball('glow', mul('#fffbe0', 1.6), 0.85, [title * -2.4, 12.6, 3.2], {});
      k.halo('#fff2c4', 5, [title * -2.4, 12.6, 4], 0.8);
    });
    const [lx, ly] = [x(title * 0.62, -20), 14.2];
    const tx = x(focus * 0.35, -4);
    k.quad('beam', '#fff0c0', [[lx, ly + 0.5, -20], [lx, ly - 0.5, -20], [tx - 3.5, 0.05, -4], [tx + 3.5, 0.05, -4]], [0.42, 0.42, 0.05, 0.05]);
    k.at(tx, 0.04, -4, { rx: -Math.PI / 2 }, () => k.halo('#ffeeb8', 6.5, [0, 0, 0], 0.55));
    // Red alarm lights, crates and barrels
    for (const ndc of [-0.95, -0.2, 0.5]) {
      const ax = x(ndc, wz + 0.8);
      k.ball('glow', mul('#ff3040', 1.4), 0.42, [ax, 9.1, wz + 0.5], { seg: 12 });
      k.halo('#ff3040', 3.4, [ax, 9.1, wz + 1.2], 0.75);
    }
    crate(k, x(title * 0.88, -1), 0, -1, { s: 1, ry: 0.4 });
    crate(k, x(title * 1.02, -4), 0, -4, { s: 1.2, ry: 0.1 });
    barrel(k, x(-title * 0.95, -5), 0, -5, { s: 1.1, color: '#3d6bd8' });
    barrel(k, x(-title * 0.84, -8), 0, -8, { s: 1.1, color: '#d8362c' });
    return [['#ff3040', 26, x(title * 0.9, -14), 7, -14, 26], ['#ffe2a0', 26, tx, 5, -5, 20]];
  },
};

// ---------------------------------------------------------------- city after the end

export const wasteland = {
  nativeTime: 'sunset',
  mood: { glow: '#e8ff7a', key: '#f4ffd0', keyPower: 2, sky: '#b8d890', ground: '#4a5238', ambient: 1.15, fog: [20, 120, 0.86], mist: 0.3, sun: [0.45, 0.16], disc: 1.5, discSize: 0.075, rays: 0.4, glowPower: 0.9, bloom: 0.32, saturation: 1.06, skyHeight: 0.5, rimPower: 0.5, vignette: 0.3, tilt: 0.05, exposure: 1.06 },
  build({ k, rng, pal, x, focus, title, aim, tanH, centered, scatter }) {
    const [, , road, wall, accent] = pal;
    const ry = aim(focus * 0.45);
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : focus * tanH * 5;
      const W = 8;
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 26; j++) {
        // Broken slabs: some have sunk, some stick out
        const lift = rng.chance(0.2) ? rng.range(-0.15, 0.22) : 0;
        k.box('matte', tint(road, 0, 0, rng.range(-0.025, 0.025)), [2.3, 1, 3.4], [cx + i * 2.36, -1 + lift, 3 - j * 3.5], { rz: lift * 0.5, rx: lift * 0.35, bevel: 0.07, shade: 0 });
      }
      for (let i = 0; i < 12; i++) if (rng.chance(0.75)) k.box('matte', '#d8cf9a', [0.36, 0.04, 2.4], [cx, 0.01, -3 - i * 6], { shade: 0 });
      for (const sx of [-1, 1]) {
        k.box('matte', tint(road, 0, 0, 0.06), [9, 0.7, 150], [cx + sx * (W + 4.6), -0.35, -66], { bevel: 0.1, shade: 0 });
        // Ruined buildings: stepped tops, dark windows, vines
        let z = 1;
        while (z > -84) {
          const w = rng.range(9, 13);
          const h = rng.range(9, 18) + (z < -40 ? 8 : 0);
          const c = tint(wall, rng.range(-0.03, 0.03), 0, rng.range(-0.05, 0.04));
          const bx = cx + sx * (W + 11);
          building(k, bx, z - w / 2, { w, h, d: 10, ry: -sx * (Math.PI / 2), color: c, lit: [accent, '#ffb04a'], litChance: 0.08, glow: 0.9, dark: '#161c16', roof: false });
          for (let i = 0; i < 5; i++) {
            const bh = rng.range(0.8, 4.4);
            k.box('matte', tint(c, 0, 0, rng.range(-0.04, 0.03)), [rng.range(3, 9), bh, w / 5], [bx, h - 0.1, z - (i + 0.5) * (w / 5)], { bevel: 0.14 });
          }
          const front = cx + sx * (W + 5.9);
          for (let i = 0; i < 4; i++) k.box('matte', tint('#5f8a35', 0, 0, rng.range(-0.05, 0.03)), [0.3, rng.range(2.5, 6), rng.range(0.7, 1.8)], [front, h - rng.range(5, 7.5), z - rng.range(0.5, w - 0.5)], { bevel: 0.1 });
          z -= w + rng.range(0.4, 2.4);
        }
        // Bent street lamps
        for (let j = 0; j < 4; j++) k.at(cx + sx * (W + 0.9), 0, -8 - j * 15, { rz: sx * rng.range(-0.05, 0.22), rx: rng.range(-0.12, 0.12) }, () => {
          k.cyl('metal', '#4c5248', [0.17, 0.12, 7.4], [0, 0, 0], { seg: 8 });
          k.box('metal', '#4c5248', [2.4, 0.18, 0.22], [-sx * 1.1, 7.3, 0], {});
        });
      }
      // Wrecks and a burning barrel
      const wreck = (dx, z, ry2, c) => k.at(cx + dx, 0.05, z, { ry: ry2, rz: 0.06 }, () => car(k, 0, 0, 0, c, 1.05, { lights: false }));
      wreck(title * 4.4, -13, 0.9, '#8a5a3c');
      wreck(-title * 5.6, -20, -0.5, '#5f6f78');
      wreck(title * 2.4, -30, 2.2, '#7a7f4a');
      // Far figures with raised arms walk down the street
      for (let i = 0; i < 13; i++) {
        const z = -21 - i * 3.3;
        k.at(cx + rng.range(-1, 1) * W * 0.95, 0, z, { ry: rng.range(-0.5, 0.5), rz: rng.range(-0.1, 0.1), s: 1.08 }, () => {
          const skin = tint('#7fae52', 0, 0, rng.range(-0.05, 0.03));
          const cloth = rng.pick(['#4a4f63', '#6b4438', '#39543f', '#5a4a6b']);
          k.box('matte', cloth, [1.5, 1.6, 0.8], [0, 1.7, 0], { bevel: 0.1 });
          k.soft('matte', skin, [1.1, 1.05, 1.05], [0.08, 3.35, 0], { r: 0.28, rz: 0.12 });
          for (const s of [-1, 1]) {
            k.box('matte', '#2f3442', [0.7, 1.75, 0.75], [s * 0.38, 0, s * 0.25], { bevel: 0.08 });
            k.cbox('matte', skin, [0.62, 0.62, 1.9], [s * 1.05, 2.9, 0.85], { rx: rng.range(-0.25, 0.15), bevel: 0.1 });
            k.box('glow', mul('#ffec5a', 1.2), [0.2, 0.17, 0.08], [0.08 + s * 0.24, 3.8, 0.54], {});
          }
        });
      }
    });
    const bx = x(title * 0.6, -7.5);
    barrel(k, bx, 0, -7.5, { s: 1.25, color: '#6b4a3a' });
    flame(k, bx, 2.1, -7.5, 1.15);
    k.halo('#ff9a3c', 4.2, [bx, 3.2, -6.6], 0.6);
    barrel(k, x(-title * 0.96, -4), 0, -4, { s: 1.2, color: '#7d9a2a' });
    crate(k, x(title * 0.96, -0.5), 0, -0.5, { s: 1.05, ry: 0.5, color: '#8a6a42' });
    // Striped barrier
    k.at(x(title * 0.3, -4.5), 0, -4.5, { ry: -title * 0.25 }, () => {
      for (const sx of [-1, 1]) for (const q of [-1, 1]) k.cbox('matte', '#6b5a44', [0.18, 2.1, 0.18], [sx * 1.6, 0.9, q * 0.35], { rx: q * 0.32 });
      for (const y of [0.75, 1.5]) for (let i = 0; i < 6; i++) k.box('plastic', i % 2 ? '#1c1f24' : '#ffc52e', [0.75, 0.5, 0.18], [(i - 2.5) * 0.75, y, 0.12], { bevel: 0.03 });
    });
    scatter(16, { z: [3.4, -16], clear: 0.27 }, (px, z) => rock(k, px, z, { s: rng.range(0.25, 0.6), color: tint(wall, 0, 0, 0.02) }));
    scatter(16, { z: [4, -12], clear: 0.29 }, (px, z) => tuft(k, px, z, { s: rng.range(0.6, 0.9), color: '#7f9a3c' }));
    return [['#ff9a3c', 34, bx, 4, -5.5, 24], [mix(accent, '#ffffff', 0.2), 14, x(focus, -12), 6, -12, 26]];
  },
};
