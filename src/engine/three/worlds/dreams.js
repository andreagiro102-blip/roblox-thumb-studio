/** Dreamy worlds: candy, alien planet, sky obby. */
import { mix, mul, tint } from './kit.js';
import { cloud, crystal, rock } from './props.js';

const CANDY = ['#ff5fa8', '#5fd4ff', '#ffe14d', '#9b7bff', '#6fe08a', '#ff8a4a'];

function lollipop(k, x, z, s, color, { y = 0, h = 3.2, rz = 0, ry = 0 } = {}) {
  k.at(x, y, z, { s, rz, ry }, () => {
    k.cyl('plastic', '#fffaf2', [0.15, 0.15, h + 0.6], [0, -0.3, 0], { seg: 10 });
    k.at(0, h + 1.1, 0, { rx: Math.PI / 2 }, () => {
      k.cyl('gloss', color, [1.4, 1.4, 0.55], [0, -0.27, 0], { seg: 28, bevel: 0.16, shade: 0 });
      // Swirl: short bars along a spiral, slightly raised
      for (let i = 0; i < 26; i++) {
        const a = i * 0.42;
        const r = 0.12 + i * 0.043;
        k.cbox('gloss', '#ffffff', [0.2 + r * 0.36, 0.66, 0.17], [Math.cos(a) * r, 0, Math.sin(a) * r], { ry: -a - Math.PI / 2, bevel: 0.05, shade: 0 });
      }
    });
  });
}

function candyCane(k, x, z, s, { rz = 0, flip = 1, color = '#ff3d6e' } = {}) {
  k.at(x, -0.2, z, { s, rz }, () => {
    const n = 13;
    for (let i = 0; i < n; i++) k.cyl('gloss', i % 2 ? '#ffffff' : color, [0.34, 0.34, 0.44], [0, i * 0.42, 0], { seg: 14, bevel: 0.05, shade: 0 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI * 1.05;
      k.cyl('gloss', (i + n) % 2 ? '#ffffff' : color, [0.34, 0.34, 0.46], [flip * (1 - Math.cos(a)), n * 0.42 + Math.sin(a), 0], { seg: 14, bevel: 0.05, rz: -flip * a, shade: 0 });
    }
  });
}

/** Layer cake with icing that drips over the edge. */
function cake(k, x, z, s, tiers, colors) {
  const r = k.rng;
  k.at(x, -0.6, z, { s, ry: r.range(0, 1) }, () => {
    let y = 0;
    tiers.forEach(([rad, h], i) => {
      const c = colors[i % colors.length];
      k.cyl('matte', mix(c, '#fff0dc', 0.45), [rad, rad, h], [0, y, 0], { seg: 26, bevel: 0.1 });
      k.cyl('gloss', c, [rad * 1.05, rad * 1.02, h * 0.3], [0, y + h * 0.8, 0], { seg: 26, bevel: 0.12, shade: 0 });
      const drips = Math.round(rad * 5);
      for (let j = 0; j < drips; j++) {
        const a = (j / drips) * Math.PI * 2;
        const len = h * r.range(0.18, 0.5);
        k.soft('gloss', c, [rad * 0.3, len + 0.3, 0.3], [Math.sin(a) * rad, y + h * 0.9 - len, Math.cos(a) * rad], { ry: a, r: 0.14, shade: 0 });
      }
      y += h * 1.06;
    });
    k.ball('gloss', '#ff2f4f', tiers.at(-1)[0] * 0.42, [0, y + tiers.at(-1)[0] * 0.3, 0], { seg: 18, shade: 0.15 });
  });
}

export const candy = {
  mood: { sky: '#ffe6f6', ground: '#ff9ed0', ambient: 1.15, key: '#fff4e4', keyPower: 2.4, fog: [30, 140, 0.8], sun: [0.75, 0.3], disc: 1.9, discSize: 0.045, rays: 0.4, glowPower: 0.55, bloom: 0.22, saturation: 1.08, tilt: 0.03, bloomThreshold: 1.25 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const icing = tint(pal[2], 0, 0, -0.05);
    const blue = pal[3];
    k.box('matte', icing, [150, 2, 130], [0, -2, -48], { shade: 0 });
    // Chocolate river that winds to the horizon on the title side, with cream banks
    for (let i = 0; i < 20; i++) {
      const z = 5 - i * 3.1;
      const cx = x(title * 0.3, z) + Math.sin(i * 0.55 + rng.range(0, 0.2)) * 2.2;
      k.soft('gloss', '#7a3f22', [5.4, 0.34, 3.6], [cx, -0.28, z], { r: 0.12, shade: 0 });
      for (const sx of [-1, 1]) k.soft('plastic', '#fff0f6', [1.5, 0.6, 3.3], [cx + sx * 3, -0.24, z], { r: 0.26, shade: 0.1 });
    }
    // Biscuit path for the hero
    for (let i = 0; i < 13; i++) {
      const z = 6.6 - i * 2.5;
      const cx = x(focus, 0) * (1 - i * 0.02) - title * i * 0.15;
      k.soft('matte', tint('#e0a45c', 0, 0, rng.range(-0.03, 0.03)), [4.4, 0.36, 2.3], [cx, -0.16, z], { r: 0.16, ry: rng.range(-0.06, 0.06) });
      for (let j = 0; j < 6; j++) k.soft('matte', '#7a4526', [0.26, 0.12, 0.26], [cx + rng.range(-1.8, 1.8), 0.16, z + rng.range(-0.8, 0.8)], { r: 0.05, seg: 1 });
    }

    // Ice-cream hills and a big cake as landmark
    for (let i = 0; i < 9; i++) {
      const ndc = -1.2 + i * 0.3;
      const c = tint([pal[0], blue, '#fff2b8', '#c9a6ff'][i % 4], 0, 0, 0.04);
      const w = rng.range(17, 25);
      k.soft('plastic', c, [w, w * rng.range(0.55, 0.95), 14], [x(ndc, -82), -3, -82], { r: 6.5, seg: 4, shade: 0.15 });
      k.soft('plastic', '#ffffff', [w * 0.62, w * 0.2, 9], [x(ndc, -82), -3 + w * 0.66, -79.5], { r: 1.6, seg: 3, shade: 0.1 });
    }
    cake(k, x(focus * 0.1 + rng.range(-0.05, 0.05), -44), -44, 1.55, [[6, 4], [4.4, 3.4], [2.8, 2.8]], [pal[0], blue, '#fff36b']);
    cake(k, x(title * 0.92, -34), -34, 1, [[4, 3], [2.6, 2.4]], [blue, '#ff7ab8']);

    // Doughnuts standing in the ground
    const doughnut = (px, z, s, c, ry) => {
      k.at(px, 1.55 * s, z, { s, ry }, () => {
        k.ring('matte', '#e0a45c', [1.5, 0.72], [0, 0, 0], { shade: 0.2 });
        k.ring('gloss', c, [1.5, 0.71], [0, 0, 0.14], { shade: 0.05 });
        for (let i = 0; i < 20; i++) {
          const a = rng.range(0, Math.PI * 2);
          const rr = 1.5 + rng.range(-0.36, 0.36);
          k.cbox('plastic', rng.pick(CANDY), [0.3, 0.12, 0.12], [Math.cos(a) * rr, Math.sin(a) * rr, 0.82], { rz: rng.range(0, 3), bevel: 0.04, shade: 0 });
        }
      });
    };
    doughnut(x(title * 0.64, -12), -12, 1.35, '#ff7ab8', -title * 0.3);
    doughnut(x(-title * 0.94, -15), -15, 1.7, '#8a5cff', title * 0.4);

    // Sweets in the ground, bigger towards the edges
    scatter(20, { z: [-7, -40], clear: 0.2 }, (px, z, i) => lollipop(k, px, z, rng.range(0.9, 1.6), CANDY[i % CANDY.length], { h: rng.range(2.4, 4), rz: rng.range(-0.1, 0.1), ry: rng.range(-0.4, 0.4) }));
    scatter(12, { z: [-9, -34], clear: 0.24 }, (px, z, i) => candyCane(k, px, z, rng.range(0.7, 1.1), { rz: rng.range(-0.1, 0.1), flip: rng.sign(), color: i % 2 ? '#ff3d6e' : '#27b8e8' }));
    lollipop(k, x(title * 0.97, 0), 0, 1.35, '#ff5fa8', { h: 3.6, rz: title * 0.08 });
    lollipop(k, x(-title * 0.99, -1), -1, 1.2, '#5fc8ff', { h: 3, rz: -title * 0.1 });
    candyCane(k, x(title * 1.12, -4), -4, 1.35, { flip: -title });
    candyCane(k, x(-title * 1.13, -5), -5, 1.4, { flip: title, color: '#27b8e8' });
    scatter(24, { z: [3.8, -13], clear: 0.27 }, (px, z, i) => {
      const s = rng.range(0.45, 1.05);
      // Gumdrops coated in sugar
      k.soft('plastic', CANDY[(i * 3) % CANDY.length], [s * 1.2, s * 1.15, s * 1.2], [px, -0.1, z], { r: s * 0.42, seg: 3, shade: 0.25 });
    });
    for (let i = 0; i < 80; i++) {
      const z = rng.range(5, -14);
      k.cbox('plastic', rng.pick(CANDY), [0.34, 0.12, 0.12], [rng.range(-half(z), half(z)) * 1.1, 0.04, z], { ry: rng.range(0, 3), bevel: 0.04, shade: 0 });
    }
    scatter(9, { z: [-60, -100], clear: 0.12, spread: 1 }, (cx, z, i) => cloud(k, cx, rng.range(17, 36), z, { s: rng.range(2.2, 4), color: i % 2 ? '#ffd2ea' : '#ffffff', bright: 1.35 }));
    return [];
  },
};

export const space = {
  nativeTime: 'night',
  mood: { key: '#e8dcff', keyPower: 2.3, sky: '#8f7bff', ground: '#3a2a6a', ambient: 1.0, fog: [30, 150, 0.6], sun: [0.8, 0.14], disc: 0, discSize: 0.001, glowPower: 0.16, stars: 1, nebula: 0.9, bloom: 0.5, saturation: 1.1, skyHeight: 0.6, rimPower: 1.1, vignette: 0.28, tilt: 0.05 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const soil = pal[2];
    const stone = pal[3];
    const glow = pal[4];
    k.box('matte', soil, [160, 2, 140], [0, -2, -54], { shade: 0 });
    // Uneven slabs near the camera
    scatter(34, { z: [5, -30], clear: 0, spread: 1.2 }, (px, z) => k.box('matte', tint(soil, 0, 0, rng.range(-0.03, 0.035)), [rng.range(2.5, 6), 0.4, rng.range(2, 4.5)], [px, -0.3 + rng.range(-0.05, 0.05), z], { ry: rng.range(0, 3), bevel: 0.14, shade: 0 }));

    // Craters: a ring of blocks around a darker, glowing floor
    const crater = (px, z, r) => {
      k.cyl('matte', tint(soil, 0, 0, -0.1), [r, r, 0.12], [px, 0.06, z], { seg: 20, shade: 0 });
      const n = Math.round(r * 7);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        k.box('matte', tint(soil, 0, 0, rng.range(0, 0.06)), [r * 0.5, rng.range(0.35, 0.75) * Math.min(1.4, r * 0.4), r * 0.36], [px + Math.sin(a) * r, -0.1, z + Math.cos(a) * r], { ry: a, taper: [0.9, 0.5], bevel: 0.1 });
      }
    };
    crater(x(title * 0.5, -7), -7, 2.4);
    crater(x(-title * 0.8, -15), -15, 2.8);
    crater(x(title * 0.15, -24), -24, 4);

    // Ringed planet, the landmark; a small moon on the other side
    const pz = -150;
    const px = x(focus * 0.05 + title * rng.range(0.1, 0.2), pz);
    const planet = rng.pick(['#ff8a5c', '#ff6fae', '#4fc3ff']);
    k.at(px, 48, pz, { rz: title * 0.36, rx: 0.28 }, () => {
      for (let i = 0; i < 9; i++) {
        const c = i % 2 ? mix(planet, '#ffffff', 0.22) : tint(planet, 0, 0, rng.range(-0.05, 0.03));
        k.ball('plastic', mul(c, 1.7), 17, [0, 0, 0], { seg: 40, from: i / 9, to: (i + 1) / 9, shade: 0 });
      }
      for (const [r, tube, c] of [[25, 1.5, '#ffe2b8'], [29.5, 1.1, '#c9a6ff']]) k.ring('matte', mul(c, 2), [r, tube], [0, 0, 0], { seg: 64, rx: Math.PI / 2, scale: [1, 1, 0.12], shade: 0 });
    });
    k.ball('matte', '#b9b4d8', 6.5, [x(-title * 0.72, -140), 58, -140], { seg: 26, shade: 0.2 });

    // Leaning rock spires, glowing crystals at their feet
    const spire = (sx, z, w, h) => {
      const lean = rng.range(-0.12, 0.12);
      k.box('matte', stone, [w, h * 0.62, w * 0.9], [sx, -0.5, z], { taper: 0.72, bevel: 0.25, rz: lean, ry: rng.range(-0.4, 0.4), shade: 0.45 });
      k.box('matte', tint(stone, 0, 0, 0.03), [w * 0.7, h * 0.55, w * 0.62], [sx - Math.sin(lean) * h * 0.55, h * 0.52, z], { taper: 0.4, bevel: 0.2, rz: lean * 1.6, shade: 0.2 });
    };
    for (const sx of [-1, 1]) {
      const own = sx === title;
      spire(x(sx * 1.06, -1), -1, 2.2, own ? 8 : 6);
      spire(x(sx * 0.95, -10), -10, 2.8, own ? 8 : 10);
      spire(x(sx * 1.02, -20), -20, 4, 14);
      spire(x(sx * 0.78, -34), -34, 4.5, 12);
      for (let i = 0; i < 5; i++) {
        const z = 1.5 - i * 2.6;
        crystal(k, x(sx * rng.range(0.8, 1), z), -0.2, z, { s: rng.range(0.55, 1.25), color: i % 3 === 2 ? '#ff6fe0' : glow, rz: rng.range(-0.45, 0.45), ry: rng.range(0, 1), glow: i % 2 ? 0.7 : 0 });
      }
    }
    for (let i = 0; i < 11; i++) k.box('matte', stone, [rng.range(12, 22), rng.range(5, 15), 9], [x(-1.2 + i * 0.24, -95), -1, -95 + rng.range(-5, 5)], { taper: rng.range(0.2, 0.6), bevel: 0.5, ry: rng.range(-0.5, 0.5) });

    // Rocket parked on the title side
    k.at(x(title * 0.56, -23), 0, -23, { ry: 0.5, s: 1.25 }, () => {
      k.cyl('gloss', '#f3f0ff', [1.55, 1.75, 5.2], [0, 1.6, 0], { seg: 20 });
      k.cyl('gloss', '#f3f0ff', [1.75, 1.15, 1.5], [0, 6.75, 0], { seg: 20, bevel: 0.05, shade: 0 });
      k.cyl('gloss', '#ff4a6e', [1.2, 0.1, 2.1], [0, 8.2, 0], { seg: 20, bevel: 0.04, shade: 0 });
      k.cyl('gloss', '#ff4a6e', [1.72, 1.74, 0.5], [0, 2.2, 0], { seg: 20, shade: 0 });
      k.cyl('metal', '#5a5f7a', [0.95, 0.7, 0.9], [0, 0.8, 0], { seg: 16 });
      for (let i = 0; i < 4; i++) k.at(0, 0, 0, { ry: (i * Math.PI) / 2 + 0.3 }, () => k.poly('gloss', '#ff4a6e', [[1.4, 3.8], [3, 1.5], [3, 0], [2.4, 0.4], [1.4, 1.5]], 0.36, [0, 0, 0], { bevel: 0.08 }));
      k.at(0, 5.2, 1.62, { rx: Math.PI / 2 }, () => {
        k.cyl('metal', '#c8ccdf', [0.72, 0.72, 0.3], [0, -0.1, 0], { seg: 20 });
        k.cyl('glow', mul(glow, 1.1), [0.5, 0.5, 0.3], [0, 0, 0], { seg: 20 });
      });
    });
    // Floating rocks
    for (let i = 0; i < 9; i++) {
      const z = rng.range(-18, -50);
      const ndc = rng.range(-1, 1);
      if (Math.abs(ndc - focus) < 0.22) continue;
      rock(k, x(ndc, z), z, { y: rng.range(8, 15), s: rng.range(0.7, 1.7), color: stone });
    }
    scatter(14, { z: [4, -12], clear: 0.28 }, (rx, z) => rock(k, rx, z, { s: rng.range(0.25, 0.7), color: stone }));
    return [
      [glow, 45, x(title * 0.85, -2), 1.6, -2, 22],
      ['#ff6fe0', 45, x(-title * 0.85, -4), 1.6, -5, 22],
    ];
  },
};

export const skyObby = {
  mood: { sky: '#e4f4ff', ground: '#b9d8f5', ambient: 1.15, key: '#fff4e0', keyPower: 2.5, fog: [50, 230, 0.6], sun: [0.8, 0.3], disc: 2, discSize: 0.042, rays: 0.4, glowPower: 0.55, bloom: 0.22, saturation: 1.1, tilt: 0.0, bloomThreshold: 1.3 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const colors = [pal[3], pal[4], '#35c8ff', '#6fdc4a', '#a06bff', '#ff8a3c'];
    /** Obby platform: coloured slab, darker rim, a few studs. */
    const platform = (px, y, z, w, d, color, o = {}) => {
      const h = o.h ?? 0.9;
      k.box('plastic', color, [w, h, d], [px, y - h, z], { ry: o.ry || 0, bevel: 0.12, shade: 0.3 });
      k.box('plastic', tint(color, 0, 0, -0.12), [w * 0.9, 0.5, d * 0.9], [px, y - h - 0.42, z], { ry: o.ry || 0, bevel: 0.1 });
      if (o.studs) k.at(px, y, z, { ry: o.ry || 0 }, () => k.studs('plastic', tint(color, 0, 0, 0.03), [w - 0.2, d - 0.2], [0, 0, 0], { step: 1 }));
    };

    // Start platform under the hero: wide enough to hold the feet and the front edge of the frame
    const hx = x(focus, 0);
    platform(hx, 0, 1.6, 9, 10, colors[2], { studs: true, h: 1.3 });
    k.box('plastic', '#ffffff', [9.2, 0.42, 0.42], [hx, -0.1, -3.3], { bevel: 0.1 });

    // Course: jumps that climb towards the finish tower beside the hero
    let px = hx;
    let pz = -7.5;
    let py = 0.3;
    const goal = [x(focus * 0.1 + title * 0.12, -50), -50];
    for (let i = 0; i < 9; i++) {
      const t = (i + 1) / 10;
      px = hx + (goal[0] - hx) * t + Math.sin(i * 1.5 + rng.range(-0.4, 0.4)) * 3.4;
      pz = -7.5 - i * 4.4;
      py += rng.range(0.35, 0.95);
      const c = colors[(i + 3) % colors.length];
      const kind = i % 4;
      if (kind === 0) platform(px, py, pz, 3.6, 3, c, { studs: i < 5, ry: rng.range(-0.2, 0.2) });
      else if (kind === 1) {
        // Kill brick between two safe blocks
        platform(px - 2.2, py, pz, 1.8, 2.4, c, { studs: true });
        k.box('glow', mul('#ff2f3f', 1.15), [2.4, 0.6, 2], [px, py - 0.75, pz], { bevel: 0.08 });
        platform(px + 2.2, py, pz, 1.8, 2.4, c, { studs: true });
      } else if (kind === 2) {
        for (let j = 0; j < 4; j++) platform(px - 2.4 + j * 1.6, py + j * 0.34, pz - j * 0.4, 1.3, 1.9, colors[(i + j) % colors.length], { h: 0.5 });
      } else {
        platform(px, py, pz, 3, 3, c, { studs: true });
        // Spinning bar
        k.cyl('metal', '#c8d2e0', [0.24, 0.24, 1.3], [px, py, pz], { seg: 10 });
        k.cbox('plastic', '#ff3f4f', [4.4, 0.42, 0.42], [px, py + 1, pz], { ry: rng.range(0, 1.5), bevel: 0.12 });
      }
    }
    // Finish: striped tower with a flag
    k.at(goal[0], 0, goal[1], { ry: 0.25 }, () => {
      for (let i = 0; i < 9; i++) k.cyl('plastic', i % 2 ? '#ffffff' : pal[3], [3.2, 3.2, 2.2], [0, -5 + i * 2.2, 0], { seg: 8, bevel: 0.14, shade: 0.1 });
      k.cyl('plastic', pal[4], [4.2, 4.2, 1], [0, 14.6, 0], { seg: 8, bevel: 0.2 });
      for (let i = 0; i < 8; i++) k.box('plastic', '#ffffff', [1.1, 1.3, 1.1], [Math.sin((i * Math.PI) / 4) * 3.5, 15.5, Math.cos((i * Math.PI) / 4) * 3.5], { ry: (i * Math.PI) / 4, bevel: 0.12 });
      k.cyl('metal', '#e2e8f0', [0.2, 0.2, 7], [0, 15.4, 0], { seg: 8 });
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) k.box('plastic', (a + b) % 2 ? '#1c2130' : '#ffffff', [0.92, 0.92, 0.14], [0.7 + a * 0.9, 19.2 + b * 0.9, Math.sin(a * 0.9) * 0.2], { bevel: 0.02, shade: 0 });
    });

    // Rainbow: concentric arches of blocks, behind everything
    const rz = -86;
    const rainbow = ['#ff4b5c', '#ff9a3c', '#ffe14d', '#5fdc5a', '#3fb8ff', '#9b6bff'];
    const cx = x(focus * 0.25, rz);
    rainbow.forEach((c, i) => {
      const r = 41 - i * 2;
      for (let j = 0; j <= 38; j++) {
        const a = (j / 38) * Math.PI;
        k.cbox('plastic', mul(c, 1.15), [3.7, 2.05, 2.4], [cx + Math.cos(a) * r, -9 + Math.sin(a) * r, rz], { rz: a + Math.PI / 2, bevel: 0.08, shade: 0 });
      }
    });

    // Floating islands with other courses, low contrast on the title side
    const isle = (ndc, y, z, s) => {
      const ix = x(ndc, z);
      k.at(ix, y, z, { s, ry: rng.range(-0.4, 0.4) }, () => {
        k.box('grass', '#6fdc4a', [6, 1, 5], [0, -1, 0], { bevel: 0.25 });
        k.at(0, -1, 0, { rx: Math.PI }, () => {
          k.box('matte', '#a8704a', [5.4, 1.8, 4.4], [0, 0, 0], { taper: 0.7, bevel: 0.3, shade: -0.2 });
          k.box('matte', '#8f5c3c', [3.4, 2, 2.8], [0, 1.7, 0], { taper: 0.4, bevel: 0.25, shade: -0.2 });
        });
        const c = rng.pick(colors);
        k.box('plastic', c, [1.2, rng.range(1.5, 4), 1.2], [-1.6, 0, -0.6], { bevel: 0.14 });
        k.box('plastic', rng.pick(colors), [1.2, rng.range(0.8, 2.4), 1.2], [0.2, 0, -0.8], { bevel: 0.14 });
        k.box('matte', '#8a5a34', [0.5, 1.4, 0.5], [1.8, 0, 0.6], {});
        k.soft('matte', '#3fae4a', [1.9, 1.7, 1.9], [1.8, 1.2, 0.6], { r: 0.4 });
      });
    };
    isle(title * 0.66, 1.4, -27, 1.4);
    isle(title * 0.86, 7.5, -44, 1.7);
    isle(-title * 0.88, 4.2, -24, 1.3);
    isle(-title * 0.74, 12, -56, 1.8);
    isle(title * 0.4, 12.5, -66, 1.5);

    // Framing blocks close to the camera
    platform(x(title * 0.94, 0), 0.5, 0, 3.4, 3.4, colors[0], { studs: true, ry: 0.2, h: 1.1 });
    platform(x(title * 0.72, -5), -0.8, -5, 3, 3, colors[1], { studs: true, ry: -0.2 });
    platform(x(-title * 1.02, -5), 2.6, -5, 3, 3, colors[4], { studs: true, ry: 0.3 });

    // Sea of clouds below, puffs around
    for (let i = 0; i < 52; i++) {
      const z = 4 - Math.pow(rng.next(), 0.7) * 108;
      cloud(k, rng.range(-1.25, 1.25) * half(z), -8.5 - Math.max(0, -z) * 0.03 + rng.range(-1, 1), z, { s: rng.range(1.7, 2.7) * (1 - z * 0.014), bright: 1.12 });
    }
    scatter(9, { z: [-50, -110], clear: 0.12, spread: 1.05 }, (cxx, z) => cloud(k, cxx, rng.range(14, 38), z, { s: rng.range(2, 4) }));
    return [];
  },
};
