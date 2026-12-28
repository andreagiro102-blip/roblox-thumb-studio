/** Magic school at night: castle under a huge moon, floating candles and books, glowing crystals. */
import { mix, mul, tint } from './kit.js';
import { crystal, pineTree, ridge, rock, torch } from './props.js';

function tower(k, x, z, { r = 3, h = 16, wall, roof, light, windows = 4 }) {
  k.at(x, 0, z, () => {
    k.cyl('matte', wall, [r * 1.08, r, h], [0, 0, 0], { seg: 14, shade: 0.35 });
    k.cyl('matte', tint(wall, 0, 0, 0.05), [r * 1.05, r * 1.28, 1.6], [0, h - 0.6, 0], { seg: 14 });
    for (let i = 0; i < 8; i++) k.box('matte', tint(wall, 0, 0, 0.05), [r * 0.42, 1, r * 0.3], [Math.sin(i * 0.785) * r * 1.16, h + 0.9, Math.cos(i * 0.785) * r * 1.16], { ry: i * 0.785, bevel: 0.08 });
    k.cyl('matte', roof, [r * 1.34, 0.08, r * 2.3], [0, h + 1.1, 0], { seg: 14, shade: 0.3 });
    k.ball('glow', mul(light, 1.1), r * 0.15, [0, h + 1.1 + r * 2.3, 0], { seg: 10 });
    for (let i = 0; i < windows; i++) {
      const y = h * (0.16 + (i / Math.max(1, windows - 1)) * 0.7);
      const a = ((i * 5) % 3 - 1) * 0.55;
      k.box('matte', tint(wall, 0, 0, -0.16), [r * 0.62, r * 1.06, 0.3], [Math.sin(a) * r, y - 0.2, Math.cos(a) * r], { ry: a, bevel: 0.06 });
      k.box('glow', mul(light, 1.12), [r * 0.42, r * 0.82, 0.4], [Math.sin(a) * r * 1.01, y, Math.cos(a) * r * 1.01], { ry: a, bevel: 0.05 });
    }
  });
}

export const arcane = {
  nativeTime: 'night',
  mood: { glow: '#c9b0ff', key: '#e4dcff', keyPower: 2, sky: '#9a88ff', ground: '#3a2a68', ambient: 1.25, fog: [60, 260, 0.5], mist: 0.04, sun: [0.78, 0.25], disc: 0.86, discSize: 0.15, moon: true, glowPower: 0.2, stars: 1, bloom: 0.24, saturation: 1.18, skyHeight: 0.62, rimPower: 0.5, vignette: 0.24, tilt: 0.05, exposure: 1.12 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const [, , ground, wall, accent] = pal;
    // Pale walls, roofs in another hue than the sky, warm windows: the castle must read behind a title
    const roof = tint(mix(accent, ground, 0.42), 0.02, 0.25, -0.02);
    const stone = mix(tint(wall, 0, 0.1, 0.16), '#ffd9b0', 0.35);
    const light = '#ffb640';
    k.box('matte', tint(ground, 0, 0, -0.05), [170, 2, 150], [0, -2.2, -58], { shade: 0 });
    // Terrace of big slabs with a circle of runes around the hero
    const hx = x(focus, 0);
    for (let i = -8; i <= 8; i++) for (let j = 0; j < 7; j++) k.box('plastic', tint(ground, 0, 0, 0.05 + rng.range(-0.02, 0.025)), [3.1, 0.5, 3.1], [i * 3.16, -0.5, 6 - j * 3.16], { bevel: 0.07, shade: 0 });
    for (const [r, tube] of [[4.9, 0.1], [4.1, 0.06]]) k.ring('glow', mul(accent, 1.1), [r, tube], [hx, 0.04, -0.6], { rx: Math.PI / 2, seg: 60 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      k.at(hx + Math.sin(a) * 4.5, 0.03, -0.6 + Math.cos(a) * 4.5, { ry: a }, () => {
        k.box('glow', mul(accent, 1.05), [0.1, 0.05, 0.5], [0, 0, 0], { bevel: 0.01 });
        k.box('glow', mul(accent, 1.05), [0.36, 0.05, 0.1], [0, 0, (i % 3 - 1) * 0.16], { ry: (i % 2) * 0.6, bevel: 0.01 });
      });
    }

    // Castle on its hill, on the side of the title
    const cz = -56;
    const cx = x(title * 0.36, cz);
    k.soft('matte', tint(ground, 0, 0, 0.02), [74, 9, 34], [cx, -3.5, cz], { r: 4, seg: 4 });
    k.at(cx, 3.6, cz, { ry: -title * 0.1 }, () => {
      k.box('matte', stone, [36, 9, 10], [0, 0, 0], { bevel: 0.3, shade: 0.35 });
      for (let i = -8; i <= 8; i++) k.box('matte', tint(stone, 0, 0, 0.05), [1.3, 1.4, 1.2], [i * 2.2, 8.9, 4.5], { bevel: 0.1 });
      for (let i = -5; i <= 5; i++) if (i) k.box('glow', mul(light, rng.range(0.9, 1.12)), [1.4, 2.6, 0.3], [i * 3, 3.6, 5], { bevel: 0.1 });
      k.box('matte', tint(stone, 0, 0, 0.08), [5, 6, 0.8], [0, 0, 5.1], { bevel: 0.2 });
      k.box('glow', mul(light, 1), [3.2, 4.6, 0.5], [0, 0, 5.5], { bevel: 0.3 });
      // Heights and tips stay inside the picture: a roof cut by the edge is a wall
      const o = { wall: stone, roof, light };
      tower(k, -19, 1, { r: 2.9, h: 12, windows: 3, ...o });
      tower(k, 19, 1, { r: 2.9, h: 13, windows: 3, ...o });
      tower(k, -9.5, -3, { r: 3.1, h: 15.5, ...o });
      tower(k, 10, -3, { r: 2.7, h: 14.5, ...o });
      tower(k, 0.5, -5, { r: 3.7, h: 17.5, ...o });
    });
    for (const [z, h, tone] of [[-118, 24, 0.12], [-88, 15, 0.05]]) ridge(k, { from: -half(z) * 1.2, to: half(z) * 1.2, z, height: [h * 0.5, h], width: [12, 22], color: tint(ground, 0, -0.1, tone), taper: [0.25, 0.55] });
    scatter(20, { z: [-24, -44], clear: 0.16, spread: 1.05 }, (px, z) => pineTree(k, px, z, { y: -0.8, s: rng.range(0.9, 1.5), leaf: tint('#2b5a78', rng.range(-0.03, 0.03), 0, rng.range(-0.04, 0.03)) }));

    // Crystals frame the picture, books and candles float in it
    for (const [ndc, z, s, c] of [[title * 0.98, -1.5, 1.35, accent], [-title * 0.98, -4.5, 1.7, '#ff7af0'], [title * 0.8, -10, 1.6, '#8f7bff'], [-title * 0.72, -14, 1.5, accent]]) {
      const px = x(ndc, z);
      rock(k, px, z + 0.4, { s: s * 0.7, color: tint(ground, 0, 0, 0.08) });
      for (let i = -1; i <= 1; i++) crystal(k, px + i * 0.75 * s, 0, z - Math.abs(i) * 0.3, { s: s * (i ? 0.7 : 1.15), color: c, glow: 0.85, rz: -i * 0.35 });
      k.halo(c, 2.6 * s, [px, 1.6 * s, z + 1], 0.2);
    }
    for (let i = 0; i < 16; i++) {
      const z = rng.range(-5, -26);
      const ndc = rng.range(-1, 1);
      // Not in front of the hero, nor of the castle roofs
      if (Math.abs(ndc - focus) < 0.2 || Math.abs(ndc - title * 0.36) < 0.3) continue;
      const [px, y] = [x(ndc, z), rng.range(5.5, 11)];
      k.cyl('plastic', '#fff4dc', [0.2, 0.2, 1], [px, y, z], { seg: 10 });
      k.ball('glow', mul('#ffc24a', 1.5), 0.17, [px, y + 1.18, z], { seg: 8 });
      k.halo('#ffb84a', 1.3, [px, y + 1.2, z + 0.2], 0.7);
    }
    for (const [ndc, z, y, c] of [[title * 0.12, -8, 2.7, '#e2483d'], [title * 0.52, -12, 1.8, '#2f9bd8'], [-title * 0.93, -9, 6.2, '#3fae5a']]) k.at(x(ndc, z), y, z, { ry: rng.range(-0.5, 0.5), rz: rng.range(-0.3, 0.3), rx: 0.5, s: 1.15 }, () => {
      for (const s of [-1, 1]) {
        k.cbox('plastic', c, [1.3, 0.14, 1.7], [s * 0.62, 0, 0], { rz: s * 0.28, bevel: 0.04 });
        k.cbox('matte', '#fff4dc', [1.16, 0.22, 1.54], [s * 0.6, 0.16, 0], { rz: s * 0.28, bevel: 0.04 });
      }
      k.halo(accent, 2, [0, 0, -0.4], 0.35);
    });
    for (const sx of [-1, 1]) torch(k, x(sx * 0.62 + focus * 0.1, -17), 0, -17, { s: 1.3 });
    for (let i = 0; i < 50; i++) {
      const z = rng.range(3, -24);
      k.ball('glow', mul(rng.pick([accent, '#ffe27a', '#ff9af0']), 1.2), rng.range(0.03, 0.08), [rng.range(-1, 1) * half(z), rng.range(0.4, 10), z], { seg: 6 });
    }
    return [[accent, 24, hx + title * 5, 2.4, -3, 18], ['#ff7af0', 18, x(-title * 0.95, -4), 3, -3, 16], [mix(light, '#ffffff', 0.35), 90, cx, 15, -40, 60]];
  },
};
