/** Battle covers: dojo at sunset, stone arena. */
import { mix, mul, tint } from './kit.js';
import { barrel, cloud, flame, ridge, rock, torch } from './props.js';

/** Japanese roof: curved in three blocks per side, upturned corners. */
function pagodaRoof(k, y, w, d, color, trim) {
  k.box('matte', color, [w, 0.55, d], [0, y, 0], { taper: 0.93, bevel: 0.14, shade: 0.4 });
  k.box('matte', color, [w * 0.86, 0.8, d * 0.86], [0, y + 0.48, 0], { taper: 0.74, bevel: 0.12 });
  k.box('matte', color, [w * 0.62, 0.9, d * 0.62], [0, y + 1.2, 0], { taper: 0.6, bevel: 0.12 });
  k.box('matte', trim, [w * 1.01, 0.16, d * 1.01], [0, y - 0.06, 0], { bevel: 0.04 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('matte', color, [w * 0.11, 0.8, w * 0.11], [sx * w * 0.475, y + 0.18, sz * d * 0.475], { rz: -sx * 0.55, rx: sz * 0.55, taper: 0.5, bevel: 0.06 });
}

function cherryTree(k, x, z, s, blossom, lean = 1) {
  const r = k.rng;
  k.at(x, -0.1, z, { s, ry: r.range(-0.3, 0.3) }, () => {
    const bark = '#4a2c2a';
    k.box('matte', bark, [0.95, 2.4, 0.95], [0, 0, 0], { rz: -lean * 0.2, taper: 0.78, bevel: 0.14, shade: 0.35 });
    k.box('matte', bark, [0.7, 2.5, 0.7], [lean * 0.45, 2.1, 0], { rz: -lean * 0.55, taper: 0.7, bevel: 0.1 });
    k.box('matte', bark, [0.48, 2.1, 0.48], [lean * 0.4, 2.3, 0.1], { rz: lean * 0.65, taper: 0.7, bevel: 0.08 });
    const spots = [[1.8, 3.9, 0, 2.6], [-0.7, 3.8, 0.2, 2.1], [0.6, 4.7, -0.2, 2.5], [2.9, 3.5, 0.4, 1.7], [1.1, 3.7, 1.1, 1.7], [-1.7, 3.5, -0.1, 1.4], [2.1, 4.9, 0.3, 1.6]];
    for (const [bx, by, bz, w] of spots) k.soft('matte', tint(blossom, r.range(-0.015, 0.015), 0, r.range(-0.05, 0.05)), [w, w * 0.66, w * 0.95], [bx * lean, by, bz], { r: w * 0.2, ry: r.range(-0.3, 0.3), shade: 0.35 });
    for (let i = 0; i < 12; i++) {
      const [bx, by, bz, w] = spots[i % spots.length];
      const size = r.range(0.45, 0.85);
      k.soft('matte', tint(blossom, 0, 0, r.range(0, 0.08)), [size, size * 0.8, size], [(bx + r.range(-0.5, 0.5) * w) * lean, by + r.range(-0.1, 0.6) * w * 0.7, bz + w * 0.45], { r: 0.14, shade: 0.2 });
    }
  });
}

function stoneLantern(k, x, z, s, glow) {
  k.at(x, 0, z, { s }, () => {
    const c = '#8b8078';
    k.box('matte', c, [1.5, 0.45, 1.5], [0, 0, 0], { bevel: 0.1 });
    k.box('matte', c, [0.62, 1.6, 0.62], [0, 0.4, 0], { bevel: 0.08, shade: 0.35 });
    k.box('matte', c, [1.3, 0.34, 1.3], [0, 1.95, 0], { bevel: 0.08 });
    k.box('glow', mul(glow, 1.3), [0.8, 0.78, 0.8], [0, 2.28, 0], { bevel: 0.05 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('matte', c, [0.2, 0.8, 0.2], [sx * 0.42, 2.28, sz * 0.42], { bevel: 0.03 });
    k.box('matte', c, [1.8, 0.62, 1.8], [0, 3.05, 0], { taper: 0.42, bevel: 0.1 });
    k.box('matte', c, [0.4, 0.4, 0.4], [0, 3.62, 0], { bevel: 0.1 });
    k.halo(glow, 2.4, [0, 2.65, 0.6], 0.5);
  });
}

export const dojo = {
  nativeTime: 'sunset',
  mood: { glow: '#ff9a4a', key: '#ffe2c4', keyPower: 2.5, sky: '#c4a8ff', ground: '#8a5068', ambient: 1.25, fog: [36, 200, 0.62], sun: [0.5, 0.22], disc: 1.5, discSize: 0.135, glowPower: 0.55, rays: 0.25, bloom: 0.26, saturation: 1.05, skyHeight: 0.4, rimPower: 0.7, vignette: 0.22, tilt: 0.04, exposure: 1.08 },
  build({ k, rng, pal, x, half, focus, title, scatter, centered, aspect }) {
    // Crowns are wide: in narrow boxes the trees step outwards, or they would hide the gate
    const out = aspect < 1.4 ? 1 + (1.4 - aspect) * 0.75 : 1;
    const wood = pal[2];
    const red = pal[3];
    const glow = mix(pal[4], '#ffb04a', 0.5);
    const blossom = '#ffb3cb';
    k.box('matte', '#8f6a55', [160, 2, 130], [0, -2.15, -52], { shade: 0 });
    // Wooden platform: long planks towards the horizon
    const hx = x(focus, 0);
    for (let i = -7; i <= 7; i++) {
      const c = tint(wood, 0, 0, rng.range(-0.035, 0.045));
      for (let j = 0; j < 3; j++) k.box('plastic', tint(c, 0, 0, rng.range(-0.015, 0.015)), [1.42, 0.34, 5.6], [hx + i * 1.47, -0.34, 5 - j * 5.66 + ((i + 20) % 2) * -1.6], { bevel: 0.05, shade: 0 });
    }
    for (const sx of [-1, 1]) k.box('matte', red, [0.6, 0.6, 18], [hx + sx * 11.2, -0.3, -2], { bevel: 0.1 });
    // Stone path beyond it
    for (let i = 0; i < 12; i++) k.box('matte', tint('#a8988c', 0, 0, rng.range(-0.05, 0.03)), [3.8, 0.4, 1.7], [hx * (1 - i * 0.03), -0.35, -10.6 - i * 2.2], { ry: rng.range(-0.06, 0.06), bevel: 0.12 });

    // Torii gate straight behind the hero, the sun disc between its posts
    k.at(x(focus * 0.96, -13.5), -0.1, -13.5, { ry: rng.range(-0.05, 0.05) }, () => {
      for (const sx of [-1, 1]) {
        k.cyl('plastic', red, [0.62, 0.5, 10], [sx * 4.7, 0, 0], { seg: 14, rz: sx * 0.035 });
        k.cyl('matte', '#2a1a1e', [0.78, 0.7, 1], [sx * 4.72, 0, 0], { seg: 14 });
        k.box('plastic', red, [0.5, 1.5, 0.5], [sx * 1.4, 8.4, 0], { bevel: 0.06 });
      }
      k.box('plastic', red, [11.6, 0.8, 0.7], [0, 7.6, 0], { bevel: 0.1 });
      k.box('plastic', red, [12.4, 0.8, 1], [0, 9.7, 0], { bevel: 0.1 });
      k.box('matte', '#2a1a1e', [13.6, 0.6, 1.4], [0, 10.45, 0], { bevel: 0.12 });
      for (const sx of [-1, 1]) {
        k.cbox('matte', '#2a1a1e', [2.4, 0.62, 1.4], [sx * 7.4, 11.0, 0], { rz: sx * 0.28, bevel: 0.12 });
        k.cbox('plastic', red, [2, 0.76, 1], [sx * 6.8, 10.3, 0], { rz: sx * 0.24, bevel: 0.1 });
      }
      k.box('plastic', '#ffd27a', [1.5, 1.7, 0.3], [0, 8.4, 0.3], { bevel: 0.07 });
    });

    // Pagoda on the title side, warm windows
    k.at(x(title * (centered ? 0.72 : 0.42) + rng.range(-0.05, 0.05), -38), -0.3, -38, { ry: title * -0.3, s: 1.25 }, () => {
      k.box('matte', '#a8988c', [13, 1.2, 12], [0, 0, 0], { bevel: 0.2 });
      let y = 1.2;
      for (let i = 0; i < 4; i++) {
        const w = 8.4 - i * 1.5;
        k.box('matte', '#fff0dc', [w, 2.7, w], [0, y, 0], { bevel: 0.1, shade: 0.3 });
        for (let q = -2; q <= 2; q++) k.box('matte', red, [0.3, 2.7, 0.3], [q * (w / 4.2), y, w / 2], { bevel: 0.04 });
        for (let q = 0; q < 4; q++) k.box('glow', mul(glow, rng.range(0.85, 1.1)), [w / 6.2, 1.3, 0.14], [(q - 1.5) * (w / 4.2), y + 0.7, w / 2 + 0.02], { bevel: 0.03 });
        pagodaRoof(k, y + 2.7, w + 4, w + 4, '#33303f', red);
        y += 4.3;
      }
      k.cyl('metal', '#ffc93a', [0.22, 0.06, 3], [0, y + 0.3, 0], { seg: 8 });
    });

    // Snow-capped mountain and purple ridges
    const mz = -112;
    const mx = x(title * 0.08 - focus * 0.1, mz);
    k.box('matte', '#6b4a78', [92, 26, 30], [mx, -1, mz], { taper: 0.42, bevel: 0.8 });
    k.box('matte', '#fff0ea', [38, 9.5, 13], [mx, 24.6, mz], { taper: 0.42, bevel: 0.6 });
    for (let i = 0; i < 5; i++) k.box('matte', '#fff0ea', [4.4, rng.range(4, 8), 2], [mx - 15 + i * 7.5, 25.5 - rng.range(4, 7), mz + 7.4], { bevel: 0.5, rx: -0.3 });
    ridge(k, { from: -half(-80) * 1.2, to: half(-80) * 1.2, z: -80, height: [5, 11], width: [9, 15], color: '#5a3a5c', taper: [0.3, 0.6] });

    // Cherry trees and lanterns frame the picture
    const L = (sx) => (sx > 0 ? -1 : 1);
    cherryTree(k, x(title * 1.12 * out, -2), -2, 1.2, blossom, L(title));
    cherryTree(k, x(-title * 1.1 * out, -4), -4, 1.35, blossom, L(-title));
    cherryTree(k, x(title * 0.92 * out, -15), -15, 1.4, blossom, L(title));
    cherryTree(k, x(-title * 0.98 * out, -19), -19, 1.5, blossom, L(-title));
    scatter(9, { z: [-26, -52], clear: 0.2 }, (px, z) => Math.abs(px / (10 - z) - title * 0.25) > 0.14 && cherryTree(k, px, z, rng.range(1.1, 1.7), blossom, rng.sign()));
    stoneLantern(k, x(title * 0.62, -4.5), -4.5, 0.95, glow);
    stoneLantern(k, x(-title * 0.94, -8), -8, 1.05, glow);
    stoneLantern(k, x(title * 0.3, -14), -14, 1, glow);
    // Sword rack in the corner
    k.at(x(title * 0.86, 0.8), 0, 0.8, { ry: -title * 0.5 }, () => {
      for (const sx of [-1, 1]) k.box('plastic', '#3a2026', [0.24, 1.7, 0.7], [sx * 1.1, 0, 0], { bevel: 0.05 });
      for (let i = 0; i < 2; i++) {
        k.cbox('gloss', i ? '#22252f' : red, [2.9, 0.17, 0.2], [0.1, 0.85 + i * 0.6, 0.2], { bevel: 0.05 });
        k.cbox('metal', '#ffc93a', [0.12, 0.42, 0.42], [-1.1, 0.85 + i * 0.6, 0.2], {});
        k.cbox('matte', '#f4ead8', [0.85, 0.16, 0.19], [-1.55, 0.85 + i * 0.6, 0.2], { bevel: 0.04 });
      }
    });
    // Petals in the air and on the planks
    for (let i = 0; i < 70; i++) {
      const z = rng.range(3, -26);
      const air = rng.chance(0.6);
      k.cbox('matte', tint(blossom, 0, 0, rng.range(-0.02, 0.1)), [0.17, 0.04, 0.12], [rng.range(-1, 1) * half(z), air ? rng.range(0.5, 9) : 0.04, z], { rx: air ? rng.range(0, 3) : 0, ry: rng.range(0, 3), rz: air ? rng.range(0, 3) : 0, bevel: 0.01, shade: 0 });
    }
    for (let i = 0; i < 5; i++) cloud(k, x(rng.range(-1, 1), -100), rng.range(24, 42), -100, { s: rng.range(2.4, 4), color: '#ffc0a8', bright: 1.15 });
    return [[glow, 7, x(title * 0.62, -4.5), 2.8, -2.6, 12]];
  },
};

export const arena = {
  nativeTime: 'sunset',
  mood: { glow: '#ffab5a', key: '#fff0d8', keyPower: 2.7, sky: '#a4b6ff', ground: '#a8806a', ambient: 1.3, fog: [38, 200, 0.5], sun: [0.85, 0.32], disc: 1.7, discSize: 0.045, glowPower: 0.55, rays: 0.4, bloom: 0.3, saturation: 1.08, skyHeight: 0.28, rimPower: 0.7, exposure: 1.08, vignette: 0.26, tilt: 0.06 },
  build({ k, rng, pal, x, focus, title, scatter }) {
    const sand = pal[2];
    const stone = pal[3];
    const banner = pal[4];
    k.box('matte', sand, [150, 2, 130], [0, -2.1, -48], { shade: 0 });
    // Round fighting floor: rings of slabs around the hero, some broken
    const hx = x(focus, 0);
    for (let ring = 0; ring < 6; ring++) {
      const r = 2 + ring * 2.35;
      const n = Math.max(6, Math.round(r * 2.4));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3;
        if (ring > 3 && rng.chance(0.24)) continue;
        k.box('matte', tint(mix(stone, sand, ring % 2 ? 0.5 : 0.25), 0, 0, rng.range(-0.04, 0.04)), [((Math.PI * 2 * r) / n) * 0.97, 0.42 + rng.range(-0.05, 0.03), 2.25], [hx + Math.sin(a) * r, -0.42, -1 + Math.cos(a) * r], { ry: a, bevel: 0.08, shade: 0 });
      }
    }
    k.cyl('matte', tint(banner, 0, -0.1, -0.12), [1.05, 1.05, 0.4], [hx, -0.4, -1], { seg: 24, shade: 0 });

    // Coliseum: three curved storeys of arches, open to the sky
    const R = 40;
    const cz = -8;
    const cx = x(focus * 0.15, -20);
    const bays = 30;
    for (let i = 0; i <= bays; i++) {
      const a = -Math.PI * 0.62 + (i / bays) * Math.PI * 1.24;
      const px = cx + Math.sin(a) * R;
      const pz = cz - Math.cos(a) * R;
      const broken = rng.chance(0.16);
      k.at(px, -0.2, pz, { ry: -a }, () => {
        const w = 5.7;
        // Podium wall with its cornice
        k.box('matte', tint(stone, 0, 0, rng.range(-0.02, 0.02)), [w, 4.6, 3], [0, 0, 0], { bevel: 0.14, shade: 0.35 });
        k.box('matte', tint(stone, 0, 0, 0.09), [w + 0.1, 0.6, 3.6], [0, 4.5, 0.1], { bevel: 0.12 });
        // Crowd: rows of little blocks, softened by distance
        for (let row = 0; row < 3; row++) {
          k.box('matte', tint(stone, 0, 0, 0.02), [w, 1.5, 1.9], [0, 4.6 + row * 1.35, -1.6 - row * 1.8], { bevel: 0.08 });
          for (let p = 0; p < 5; p++) {
            if (rng.chance(0.18)) continue;
            const c = rng.pick(['#e2483d', '#3f8fe0', '#ffc93a', '#5fb85a', '#f2e6d2', '#9b6bd8']);
            const bx = (p - 2) * 1.08 + rng.range(-0.12, 0.12);
            const by = 6.1 + row * 1.35 + (rng.chance(0.3) ? 0.25 : 0);
            k.box('plastic', c, [0.72, 0.8, 0.5], [bx, by, -1.4 - row * 1.8], { bevel: 0.07 });
            k.box('plastic', '#f5cd70', [0.46, 0.46, 0.46], [bx, by + 0.82, -1.4 - row * 1.8], { bevel: 0.09 });
          }
        }
        // Arcade behind the seats
        const top = broken ? rng.range(3, 6) : 8.4;
        for (const sx of [-1, 1]) k.box('matte', tint(stone, 0, 0, -0.02), [1.3, top, 2.2], [sx * 2.2, 8.6, -7.6], { bevel: 0.12 });
        k.box('matte', mix(stone, '#2a2030', 0.65), [w, Math.min(top, 7), 0.6], [0, 8.6, -8.6], {});
        if (!broken) {
          for (const [ax, ay, rot] of [[-1.1, 5.9, 0.6], [1.1, 5.9, -0.6]]) k.cbox('matte', stone, [1.9, 1, 2.2], [ax, 8.6 + ay, -7.6], { rz: rot, bevel: 0.1 });
          k.box('matte', tint(stone, 0, 0, 0.05), [w + 0.1, 1.5, 2.8], [0, 15.4, -7.6], { bevel: 0.14 });
          for (const sx of [-1, 1]) k.box('matte', tint(stone, 0, 0, 0.05), [1.4, 1.1, 1.4], [sx * 1.5, 16.8, -7.6], { bevel: 0.12 });
        }
        if (i % 3 === 1) {
          k.box('matte', '#6b4a2e', [3, 0.24, 0.24], [0, 4.7, 1.75], {});
          k.box('plastic', i % 2 ? banner : '#3a56c8', [2.4, 3.3, 0.14], [0, 1.3, 1.75], { bevel: 0.03, shade: 0.25 });
          k.poly('plastic', i % 2 ? banner : '#3a56c8', [[-1.2, 0], [1.2, 0], [0, -1]], 0.14, [0, 1.32, 1.75]);
          k.cbox('metal', '#ffc93a', [0.9, 0.9, 0.12], [0, 3.1, 1.85], { rz: Math.PI / 4, bevel: 0.03 });
        }
        if (i % 3 === 0) flame(k, 0, 5.1, 1.2, 1.25);
      });
    }
    // Champion's gate behind the hero, half raised portcullis
    const ga = Math.atan2(x(focus, -44) - cx, 36);
    k.at(cx + Math.sin(ga) * (R - 2.2), -0.2, cz - Math.cos(ga) * (R - 2.2), { ry: -ga }, () => {
      for (const sx of [-1, 1]) {
        k.box('matte', tint(stone, 0, 0, 0.04), [3, 13, 4], [sx * 5, 0, 0], { bevel: 0.24, shade: 0.3 });
        k.box('matte', tint(stone, 0, 0, 0.1), [3.6, 1, 4.6], [sx * 5, 12.6, 0], { bevel: 0.18 });
        flame(k, sx * 5, 13.7, 0, 2);
      }
      k.box('matte', tint(stone, 0, 0, 0.04), [8, 3, 3.4], [0, 9.4, 0], { bevel: 0.2 });
      k.box('glow', mul('#ffb45a', 0.9), [7, 9.4, 0.3], [0, 0, -1.2], { fade: (t) => 0.5 + 0.5 * t });
      for (let i = 0; i < 6; i++) k.box('metal', '#4a4450', [0.32, 5, 0.32], [(i - 2.5) * 1.2, 4.8, 0.6], { bevel: 0.04 });
      for (let i = 0; i < 3; i++) k.box('metal', '#4a4450', [7, 0.32, 0.4], [0, 5.6 + i * 1.5, 0.6], { bevel: 0.04 });
      k.box('metal', '#ffc93a', [2.4, 2.4, 0.4], [0, 9.8, 1.7], { bevel: 0.1 });
    });

    // Pillars, weapons and torches around the floor
    const pillar = (px, z, h, broken) => {
      k.box('matte', tint(stone, 0, 0, 0.05), [2.5, 0.8, 2.5], [px, -0.1, z], { bevel: 0.14 });
      k.cyl('matte', tint(stone, 0, 0, 0.03), [0.95, 0.85, h], [px, 0.6, z], { seg: 12, shade: 0.3 });
      if (broken) k.box('matte', stone, [1.6, 0.8, 1.6], [px, h + 0.3, z], { jitter: true, taper: 0.7 });
      else k.box('matte', tint(stone, 0, 0, 0.06), [2.4, 0.8, 2.4], [px, h + 0.6, z], { bevel: 0.14 });
    };
    pillar(x(title * 1.0, 0), 0, 8, false);
    pillar(x(title * 0.86, -9), -9, 3.6, true);
    pillar(x(-title * 1.06, -3), -3, 8, false);
    pillar(x(-title * 0.96, -13), -13, 5, true);
    torch(k, x(title * 0.62, -8), 0, -8, { s: 1.3 });
    torch(k, x(-title * 0.86, -7), 0, -7, { s: 1.3 });
    // Swords stuck in the sand, a shield, barrels
    const sword = (px, z, s, rz) => k.at(px, 0, z, { s, rz, ry: rng.range(-0.5, 0.5) }, () => {
      k.box('metal', '#dfe6f0', [0.42, 2.2, 0.12], [0, 0, 0], { bevel: 0.04 });
      k.box('metal', '#ffc93a', [1.2, 0.2, 0.26], [0, 2.2, 0], { bevel: 0.05 });
      k.box('matte', '#5b2f22', [0.22, 0.75, 0.22], [0, 2.4, 0], { bevel: 0.04 });
      k.box('metal', '#ffc93a', [0.34, 0.3, 0.34], [0, 3.12, 0], { bevel: 0.08 });
    });
    sword(x(title * 0.72, -1.5), -1.5, 0.95, title * 0.2);
    sword(x(title * 0.48, -6), -6, 1, -0.16);
    sword(x(-title * 0.92, -2.5), -2.5, 0.85, -title * 0.24);
    k.at(x(title * 0.84, 1.4), 0.75, 1.4, { rx: 1.15, ry: -title * 0.4 }, () => {
      k.cyl('plastic', banner, [1.05, 1.05, 0.2], [0, 0, 0], { seg: 22, shade: 0 });
      k.cyl('metal', '#ffc93a', [0.36, 0.3, 0.4], [0, 0, 0], { seg: 16, shade: 0 });
      k.ring('metal', '#c8b68a', [1.05, 0.11], [0, 0.1, 0], { rx: Math.PI / 2, shade: 0 });
    });
    barrel(k, x(-title * 0.98, 1), 0, 1, { s: 0.95 });
    scatter(18, { z: [3.6, -20], clear: 0.27 }, (px, z) => rock(k, px, z, { s: rng.range(0.2, 0.65), color: stone }));
    return [
      ['#ff8a3a', 12, x(title * 0.62, -8), 4.8, -6, 18],
      ['#ff8a3a', 12, x(-title * 0.86, -7), 4.8, -5, 18],
    ];
  },
};
