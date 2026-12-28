/** Wild open-air worlds: jungle, island, snow. */
import { mix, mul, tint } from './kit.js';
import { blockTree, chest, cloud, crystal, lightShaft, mushroom, palmTree, pineTree, ridge, rock, tuft } from './props.js';

/** Big folded leaf that leans out of the ground: the jungle's foreground. */
function fern(k, x, z, s, color, y = 0) {
  const r = k.rng;
  k.at(x, y, z, { s, ry: r.range(0, 6) }, () => {
    for (let i = 0; i < 7; i++) {
      k.at(0, 0, 0, { ry: (i / 7) * Math.PI * 2 + r.range(-0.2, 0.2) }, () => {
        let px = 0;
        let py = 0;
        const c = tint(color, r.range(-0.02, 0.02), 0, r.range(-0.04, 0.05));
        for (let j = 0; j < 4; j++) {
          const a = 1.05 - j * 0.42;
          const w = [0.32, 0.62, 0.56, 0.26][j];
          for (const side of [-1, 1]) k.cbox('matte', side > 0 ? c : tint(c, 0, 0, -0.05), [0.62, 0.06, w * 0.52], [px + Math.cos(a) * 0.27, py + Math.sin(a) * 0.27, side * w * 0.22], { rz: a, rx: side * 0.4, bevel: 0.02, shade: 0.1 });
          px += Math.cos(a) * 0.52;
          py += Math.sin(a) * 0.52;
        }
      });
    }
  });
}

function vine(k, x, y, z, length, color) {
  const r = k.rng;
  let px = x;
  for (let i = 0; i < length / 0.55; i++) {
    px += r.range(-0.05, 0.05);
    k.box('matte', tint(color, 0, 0, -0.07), [0.12, 0.62, 0.12], [px, y - (i + 1) * 0.55, z], { bevel: 0.03, shade: 0 });
    if (i % 2) k.cbox('matte', tint(color, 0, 0, r.range(-0.03, 0.06)), [0.42, 0.3, 0.1], [px + r.sign() * 0.22, y - i * 0.55, z + 0.08], { rz: r.range(-0.6, 0.6), rx: 0.3, bevel: 0.04 });
  }
}

export const jungle = {
  mood: { sky: '#d8f0c0', ground: '#4d7a3c', ambient: 1.25, key: '#fff0c0', keyPower: 3.3, fog: [20, 95, 0.9], sun: [0.7, 0.3], disc: 0, discSize: 0.001, glowPower: 0.32, rays: 0.4, bloom: 0.3, saturation: 1.05, mist: 0.08, tilt: 0.04, exposure: 1.22, skyHeight: 0.42 },
  build({ k, rng, pal, x, half, focus, title, scatter, aspect }) {
    const leaf = pal[2];
    const stone = pal[3];
    const grass = tint(leaf, -0.02, 0, 0.03);
    k.box('grass', grass, [140, 2, 120], [0, -2, -44], { shade: 0 });

    // Stepped temple with a stairway and a lit doorway, half eaten by plants
    const tz = -40;
    const tx = x(focus * 0.04 + rng.range(-0.05, 0.05), tz);
    k.at(tx, -0.4, tz, { ry: title * 0.16 }, () => {
      let y = 0;
      for (let i = 0; i < 5; i++) {
        const w = 24 - i * 4.1;
        k.box('matte', tint(stone, 0, 0, i * 0.012), [w, 2.9, w], [0, y, 0], { taper: 0.95, bevel: 0.22, shade: 0.35, top: mix(stone, leaf, 0.45) });
        for (let j = 0; j < 7; j++) if (rng.chance(0.55)) k.box('matte', tint(stone, 0, 0, rng.range(-0.06, 0.05)), [rng.range(1.6, 2.6), 1.2, 0.3], [(j - 3) * (w / 7.4), y + rng.range(0.3, 1.4), w / 2 - 0.02], { bevel: 0.08 });
        if (i < 4) for (const sx of [-1, 1]) if (rng.chance(0.75)) k.soft('matte', tint(leaf, 0, 0, rng.range(-0.05, 0.05)), [rng.range(2, 3.6), rng.range(0.9, 1.6), 1.8], [sx * w * rng.range(0.26, 0.45), y + 2.5, w / 2 - 0.6], { r: 0.35 });
        y += 2.75;
      }
      for (let s = 0; s < 22; s++) k.box('matte', tint(stone, 0, 0, 0.05 - (s % 2) * 0.025), [4.6, 0.72, 1.4], [0, s * 0.625, 13.4 - s * 0.49], { bevel: 0.08, shade: 0.3 });
      for (const sx of [-1, 1]) k.box('matte', tint(stone, 0, 0, -0.03), [0.9, 15.6, 0.9], [sx * 2.8, 0, 13.2], { rx: -0.665, bevel: 0.12 });
      k.box('matte', stone, [6.6, 4.2, 5], [0, y, 0], { bevel: 0.2 });
      k.box('matte', tint(stone, 0, 0, 0.05), [8, 0.9, 6.4], [0, y + 4, 0], { bevel: 0.2, top: mix(stone, leaf, 0.5) });
      k.box('glow', mul(pal[4], 1.25), [2.2, 3, 0.3], [0, y + 0.1, 2.5], { bevel: 0.05 });
      k.halo(pal[4], 9, [0, y + 1.8, 4], 0.5);
    });

    // Stone path and fallen ruins
    for (let i = 0; i < 15; i++) {
      const z = 6.5 - i * 2.2;
      const cx = x(focus, 0) * (1 - i * 0.05) + tx * i * 0.05;
      for (const sx of [-1, 0, 1]) if (rng.chance(0.9)) k.box('matte', tint(mix(stone, '#c8bd9a', 0.35), 0, 0, rng.range(-0.05, 0.03)), [1.6, 0.34, 1.9], [cx + sx * 1.72 + rng.range(-0.1, 0.1), -0.2, z], { ry: rng.range(-0.1, 0.1), bevel: 0.12 });
    }
    const pillar = (px, z, h, broken) => {
      k.box('matte', stone, [2, 0.7, 2], [px, -0.1, z], { bevel: 0.12 });
      for (let i = 0; i < h; i++) k.box('matte', tint(stone, 0, 0, rng.range(-0.03, 0.03)), [1.45, 1.35, 1.45], [px + rng.range(-0.05, 0.05), 0.55 + i * 1.3, z], { ry: rng.range(-0.06, 0.06), bevel: 0.12, ...(broken && i === h - 1 ? { jitter: true, taper: 0.8 } : {}) });
      if (!broken) k.box('matte', tint(stone, 0, 0, 0.03), [2.1, 0.7, 2.1], [px, 0.55 + h * 1.3, z], { bevel: 0.12, top: mix(stone, leaf, 0.6) });
      k.soft('matte', tint(leaf, 0, 0, -0.02), [1.7, 0.7, 1.2], [px + 0.3, 0.4 + h * (broken ? 0.55 : 1.3), z + 0.5], { r: 0.25 });
    };
    pillar(x(title * 0.6, -9), -9, 4, true);
    pillar(x(title * 0.36, -17), -17, 5, false);
    pillar(x(-title * 0.98, -11), -11, 3, true);
    pillar(x(-title * 0.86, -19), -19, 5, false);
    k.at(x(title * 0.4, -6), 0.55, -6, { ry: 0.5, rz: Math.PI / 2 }, () => k.box('matte', stone, [1.3, 2.4, 1.3], [0, 0, 0], { bevel: 0.14 }));

    // Giant trees close the sides; their crowns make a dark roof over the frame
    const trunk = '#5d4630';
    for (const sx of [-1, 1]) {
      const own = sx === title;
      for (const [ndc, z, w] of [[own ? 1.02 : 1.14, 0.5, 1.7], [1.0, -8, 2.3], [0.92, -20, 2.6], [1.12, -30, 3]]) {
        const px = x(sx * ndc, z);
        k.box('matte', tint(trunk, 0, 0, rng.range(-0.03, 0.02)), [w, 22, w], [px, -0.5, z], { taper: 0.7, bevel: 0.3, shade: 0.35 });
        for (let j = 0; j < 4; j++) k.box('matte', trunk, [w * 0.45, 2.6, w * 0.45], [px + Math.cos(j * 1.6 + 0.4) * w * 0.6, -0.4, z + Math.sin(j * 1.6 + 0.4) * w * 0.6], { taper: 0.2, bevel: 0.12 });
        const roof = 6.2 + (10 - z) * 0.16;
        for (let j = 0; j < 7; j++) {
          const s = rng.range(2, 3.6) * (1 + -z * 0.02);
          k.soft('matte', tint(leaf, rng.range(-0.02, 0.015), 0, rng.range(-0.13, -0.03)), [s, s * 0.72, s], [px - sx * rng.range(-1.2, 3.6), roof + rng.range(0, 3.4), z + rng.range(-1.5, 1.5)], { r: 0.4, ry: rng.range(-0.4, 0.4), shade: 0.4 });
        }
      }
      for (let j = 0; j < 4; j++) vine(k, x(sx * rng.range(0.7, 0.98), -5), 8.4, -5 + rng.range(-3, 2), rng.range(2, own ? 3.4 : 4.6), leaf);
    }
    scatter(18, { z: [-26, -58], clear: 0.14 }, (px, z) => {
      if (Math.abs(px - tx) > 13) blockTree(k, px, z, { s: rng.range(1.5, 2.3), tall: 1.4, leaf: tint(leaf, rng.range(-0.03, 0.02), 0, rng.range(-0.08, 0)), trunk });
    });
    ridge(k, { from: -half(-80) * 1.2, to: half(-80) * 1.2, z: -80, height: [9, 20], width: [10, 16], color: leaf, taper: [0.5, 0.8] });

    // Undergrowth
    scatter(aspect < 1.4 ? 9 : 17, { z: [3.6, -14], clear: aspect < 1.4 ? 0.5 : 0.3 }, (px, z) => fern(k, px, z, rng.range(0.8, 1.35), tint(leaf, rng.range(-0.03, 0.03), 0, rng.range(0, 0.09))));
    scatter(20, { z: [4, -10], clear: 0.26 }, (px, z) => tuft(k, px, z, { s: rng.range(0.7, 1.1), color: grass }));
    mushroom(k, x(title * 0.86, 1.8), 1.8, { s: 0.55, cap: '#ff9a2e' });
    rock(k, x(-title * 0.98, 2), 2, { s: 0.8, color: stone, top: mix(stone, leaf, 0.6) });
    for (let i = 0; i < 4; i++) {
      const bx = x(focus * 0.4, -14) + title * (i * 4 - 3);
      lightShaft(k, mix(pal[4], pal[1], 0.4), [bx - title * 5, 17, -16 - i * 2], [bx, 0, -14 - i * 2], rng.range(1.4, 2.6), 0.13);
    }
    return [[pal[4], 60, tx, 15, tz + 18, 30]];
  },
};

function ship(k, x, z, s, ry, { hull = '#7a4526', sail = '#fff4e0', flag = '#22232b' } = {}) {
  k.at(x, 0, z, { s, ry }, () => {
    k.at(0, 1.6, 0, { rx: Math.PI }, () => k.box('matte', hull, [10, 2.6, 3.8], [0, 0, 0], { taper: [0.72, 0.55], bevel: 0.25, shade: -0.25 }));
    k.box('matte', '#ffcf4a', [10.3, 0.26, 4], [0, 1.45, 0], { bevel: 0.08 });
    k.box('matte', tint(hull, 0, 0, -0.03), [3, 1.7, 3.9], [-3.9, 1.6, 0], { bevel: 0.14 });
    k.box('matte', tint(hull, 0, 0, 0.04), [2, 1, 3.3], [4.4, 1.6, 0], { bevel: 0.14, taper: [0.8, 0.6] });
    k.cbox('matte', hull, [4, 0.34, 0.34], [6.3, 2.6, 0], { rz: 0.35 });
    for (let i = 0; i < 4; i++) k.box('matte', '#1c1410', [0.7, 0.6, 0.2], [-2.5 + i * 1.7, 0.45, 1.75], { bevel: 0.05 });
    for (const [mx, h, w] of [[-2.2, 9.4, 4.4], [1.7, 10.6, 5]]) {
      k.cyl('matte', '#8a5a34', [0.24, 0.17, h], [mx, 1.5, 0], { seg: 8 });
      for (const [yy, ww, hh] of [[3.0, w, 3.4], [6.7, w * 0.74, 2.5]]) {
        // Yards are braced towards the viewer, each sail bulges in three slats
        k.at(mx, yy, 0, { ry: -1.05 }, () => {
          for (const q of [-1, 0, 1]) k.cbox('matte', mul(tint(sail, 0, 0, q === 0 ? 0 : -0.03), 1.25), [0.14, hh, ww / 3 + 0.12], [0.75 - Math.abs(q) * 0.24, hh / 2, q * (ww / 3)], { ry: q * 0.34, bevel: 0.04, shade: 0.12 });
          k.cbox('matte', '#8a5a34', [0.2, 0.2, ww + 0.8], [0.2, hh, 0], { bevel: 0.05 });
        });
      }
      k.cbox('matte', flag, [1.5, 0.95, 0.08], [mx - 0.8, h + 1.1, 0], { bevel: 0.02, shade: 0 });
    }
  });
}

export const island = {
  mood: { sky: '#d8f2ff', ground: '#e2c98a', ambient: 1.05, keyPower: 2.8, fog: [50, 190, 0.7], sun: [0.75, 0.27], disc: 2.2, discSize: 0.042, rays: 0.35, glowPower: 0.7, bloom: 0.24, saturation: 1.06, tilt: 0.03, exposure: 1.04 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const sand = pal[2];
    const wood = pal[3];
    k.quad('water', mix(pal[0], '#19d3d8', 0.45), [[-190, -0.35, 6], [190, -0.35, 6], [190, -0.35, -230], [-190, -0.35, -230]]);
    // Shallow water ring and stepped beach
    k.soft('matte', mix(sand, '#59e0dc', 0.55), [half(-6) * 3.1, 0.5, 22], [x(focus * 0.2, -4), -0.78, -5], { r: 0.2, ry: 0.04 * title, shade: 0 });
    k.soft('matte', tint(sand, 0, 0, -0.04), [half(-2) * 2.9, 0.62, 17], [x(focus * 0.3, -2), -0.52, -1], { r: 0.25, ry: 0.05 * title, shade: 0.1 });
    k.soft('matte', sand, [half(0) * 2.4, 0.6, 13.5], [x(focus * 0.55, 0), -0.36, 1.2], { r: 0.28, ry: 0.07 * title, shade: 0.1 });

    ship(k, x(title * 0.36 + rng.range(-0.05, 0.05), -52), -52, 1.45, rng.range(-0.45, -0.1) * title + (title > 0 ? Math.PI : 0));

    // Islands on the horizon: rock, sand, trees
    const islet = (ndc, z, s) => {
      const px = x(ndc, z);
      k.soft('matte', sand, [15 * s, 1.6 * s, 10 * s], [px, -0.8, z], { r: 0.6 });
      k.box('matte', '#8d8577', [8 * s, 6 * s, 6 * s], [px + s, -0.4, z - 1], { taper: 0.62, bevel: 0.5, jitter: true, top: '#57b947' });
      k.box('matte', '#9a9283', [5 * s, 9 * s, 5 * s], [px - 1.5 * s, -0.4, z - 2], { taper: 0.55, bevel: 0.5, jitter: true, top: '#57b947' });
      for (const [dx, dz] of [[-5, 1], [4.6, 1.6], [2.4, 3]]) palmTree(k, px + dx * s, z + dz, { s: 0.7 * s, lean: rng.range(-0.5, 0.5) });
    };
    islet(-title * rng.range(0.78, 0.92), -46, 1.2);
    islet(title * rng.range(0.84, 0.98), -78, 1.7);
    islet(focus * 0.2 - title * 0.12, -120, 1.8);

    // Jetty going out from the beach on the hero's side
    k.at(x(-title * 0.74, -8), 0, -6, { ry: title * 0.24 }, () => {
      for (let i = 0; i < 13; i++) k.box('matte', tint(wood, 0, 0, rng.range(-0.04, 0.04)), [3, 0.2, 0.92], [0, 0.42, -i], { ry: rng.range(-0.03, 0.03), bevel: 0.05 });
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) k.cyl('matte', tint(wood, 0, 0, -0.06), [0.2, 0.2, 2.3], [sx * 1.5, -1, -i * 3.8], { seg: 8 });
    });

    // Palms frame the picture, the leaves hang into the sky
    palmTree(k, x(title * 0.98, 0.8), 0.8, { s: 1.12, lean: -title * 0.42 });
    palmTree(k, x(title * 1.12, -5), -5, { s: 1.35, lean: -title * 0.62 });
    palmTree(k, x(-title * 1.06, -4), -4, { s: 1.2, lean: title * 0.45 });
    chest(k, x(title * (rng.chance(0.5) ? 0.42 : 0.55), -3.4), -0.02, -3.4, { s: 0.85, ry: -title * -0.45 });
    rock(k, x(title * 0.84, -4.5), -4.5, { y: 0, s: 1.15, color: '#a09a90' });
    rock(k, x(-title * 0.9, 1.6), 1.6, { y: 0, s: 0.85, color: '#a09a90' });
    // Surfboard and beach things
    k.soft('gloss', '#ff5a5a', [1.05, 3.9, 0.22], [x(-title * 0.99, -1.4), 0, -1.4], { r: 0.1, rz: title * 0.12 });
    k.soft('gloss', '#fff4d8', [0.26, 3.92, 0.26], [x(-title * 0.99, -1.4), 0, -1.4], { r: 0.1, rz: title * 0.12 });
    scatter(9, { z: [3.4, -5], clear: 0.28, spread: 0.95 }, (px, z) => {
      if (rng.chance(0.5)) {
        const c = rng.pick(['#ff7a59', '#ffb14a', '#ff6f91']);
        for (let i = 0; i < 5; i++) k.cbox('matte', c, [0.42, 0.13, 0.17], [px + Math.cos(i * 1.257) * 0.2, 0.0, z + Math.sin(i * 1.257) * 0.2], { ry: -i * 1.257, bevel: 0.04 });
      } else rock(k, px, z, { s: rng.range(0.16, 0.3), color: '#fff2e0' });
    });
    scatter(8, { z: [2, -7], clear: 0.32 }, (px, z) => tuft(k, px, z, { s: 0.9, color: '#6fc24a' }));
    scatter(8, { z: [-90, -130], clear: 0.12, spread: 1 }, (cx, z) => cloud(k, cx, rng.range(18, 46), z, { s: rng.range(3, 5.4) }));
    return [];
  },
};

export const snow = {
  mood: { sky: '#dcefff', ground: '#a8c8e6', ambient: 1.0, key: '#fff3e0', keyPower: 2.6, fog: [36, 210, 0.7], sun: [0.7, 0.24], disc: 1.8, discSize: 0.036, rays: 0.3, glowPower: 0.5, bloom: 0.2, saturation: 1.22, tilt: 0.03, bloomThreshold: 1.4, exposure: 1.06 },
  build({ k, rng, pal, x, half, focus, title, scatter }) {
    const white = mix(pal[2], '#c9e2f6', 0.35);
    const ice = pal[3];
    k.box('matte', white, [160, 2, 140], [0, -2, -54], { shade: 0 });
    // Frozen lake with bright cracks
    const lx = x(title * 0.34, -13);
    k.soft('gloss', mix(ice, '#4aa6e0', 0.55), [15, 0.3, 11], [lx, -0.24, -13], { r: 0.14, shade: 0 });
    for (let i = 0; i < 9; i++) k.box('matte', '#e8f7ff', [rng.range(1.5, 4.5), 0.05, 0.09], [lx + rng.range(-5, 5), 0.03, -13 + rng.range(-4, 4)], { ry: rng.range(0, 3), bevel: 0.01 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      k.soft('matte', white, [rng.range(1.8, 3), rng.range(0.5, 1), 1.7], [lx + Math.cos(a) * 7.8, -0.25, -13 + Math.sin(a) * 5.9], { r: 0.3, ry: -a, shade: 0.2 });
    }

    // Peaks: blue rock with a snow cap that runs down in blocks
    const peak = (px, z, w, h) => {
      const rockC = tint(mix(ice, '#3f74c0', 0.7), 0, 0, rng.range(-0.04, 0.03));
      const ry = rng.range(-0.5, 0.5);
      k.box('matte', rockC, [w, h * 0.62, w * 0.8], [px, -1, z], { taper: 0.6, bevel: 0.5, ry, shade: 0.15 });
      k.box('matte', white, [w * 0.63, h * 0.27, w * 0.53], [px, h * 0.6 - 1.2, z], { taper: 0.55, bevel: 0.4, ry, shade: 0.25 });
      k.box('matte', white, [w * 0.35, h * 0.2, w * 0.3], [px, h * 0.85 - 1.2, z], { taper: 0.25, bevel: 0.3, ry, shade: 0.15 });
      for (let i = 0; i < 6; i++) {
        const a = -1.2 + i * 0.48;
        k.box('matte', i % 2 ? white : rockC, [w * 0.17, h * rng.range(0.24, 0.42), w * 0.15], [px + Math.sin(a + ry) * w * 0.36, h * rng.range(0.1, 0.3), z + Math.cos(a + ry) * w * 0.3], { taper: 0.5, bevel: 0.3, ry: a });
      }
    };
    for (let i = 0; i < 8; i++) {
      const ndc = -1.2 + i * 0.34 + rng.range(-0.07, 0.07);
      peak(x(ndc, -88), -88, rng.range(24, 36), rng.range(18, 25) + (Math.abs(ndc - focus * 0.15) < 0.25 ? 12 : 0));
    }
    peak(x(title * 1.04, -48), -48, 24, 22);
    peak(x(-title * 1.12, -54), -54, 24, 25);

    // Log cabin with warm windows
    k.at(x(title * 0.66, -24), -0.1, -24, { ry: -title * 0.4, s: 1.15 }, () => {
      const log = '#8a5530';
      for (let i = 0; i < 6; i++) k.box('matte', tint(log, 0, 0, i % 2 ? 0.03 : -0.02), [7.2, 0.74, 5.4], [0, i * 0.7, 0], { bevel: 0.16 });
      for (const sx of [-1, 1]) {
        k.cbox('matte', white, [5.1, 0.62, 6.7], [sx * 2.1, 5.35, 0], { rz: -sx * 0.62, bevel: 0.24, shade: 0.12 });
        k.cbox('matte', tint(log, 0, 0, -0.08), [5, 0.3, 6.3], [sx * 2.0, 5.0, 0], { rz: -sx * 0.62, bevel: 0.08 });
        k.box('glow', mul('#ffc45a', 1.3), [1.25, 1.25, 0.2], [sx * 2.1, 1.75, 2.72], { bevel: 0.04 });
        for (const [w, h] of [[1.55, 0.16], [0.16, 1.55]]) k.cbox('matte', '#5e371d', [w, h, 0.3], [sx * 2.1, 2.37, 2.76], { bevel: 0.03 });
      }
      k.poly('matte', log, [[-3.1, 0], [3.1, 0], [0, 2.3]], 5.2, [0, 4.1, 0]);
      k.box('matte', '#5e371d', [1.5, 2.7, 0.24], [0, 0, 2.74], { bevel: 0.06 });
      k.box('matte', '#9b8f8a', [1.1, 3.4, 1.1], [2.1, 4.6, -1], { bevel: 0.12 });
      k.box('matte', white, [1.35, 0.4, 1.35], [2.1, 8, -1], { bevel: 0.14 });
      for (let i = 0; i < 4; i++) k.soft('matte', mul('#ffffff', 1.3), [0.9 + i * 0.45, 0.8 + i * 0.35, 0.9 + i * 0.4], [2.2 + i * 0.6, 8.6 + i * 1.1, -1], { r: 0.4 });
      k.halo('#ffb24a', 6, [0, 2, 4], 0.4);
    });

    // Snow-laden pines: a far belt, mid groups, one at each edge
    scatter(30, { z: [-30, -62], clear: 0.15, spread: 1.1 }, (px, z) => Math.abs(px - x(title * 0.66, -24)) > 6 && pineTree(k, px, z, { s: rng.range(0.95, 1.6), leaf: '#2f7a68', snow: white }));
    for (const sx of [-1, 1]) {
      pineTree(k, x(sx * 1.0, -6), -6, { s: 1.45, leaf: '#2c7a62', snow: white });
      pineTree(k, x(sx * 0.86, -13), -13, { s: 1.2, leaf: '#2f8068', snow: white });
      pineTree(k, x(sx * 1.16, -1), -1, { s: 1.35, leaf: '#286f5a', snow: white });
      k.soft('matte', white, [9, 2.2, 6], [x(sx * 1.05, -8), -1, -8], { r: 0.8, seg: 3, shade: 0.15 });
      k.soft('matte', white, [6, 1.5, 3.4], [x(sx * 1.08, 2), -0.8, 2], { r: 0.6, seg: 3, shade: 0.15 });
    }
    for (let i = 0; i < 5; i++) crystal(k, x(-title * (0.9 + i * 0.045), 0.6 - i * 0.7), -0.2, 0.6 - i * 0.7, { s: rng.range(0.7, 1.25), color: pal[4], rz: rng.range(-0.4, 0.4), glow: i === 2 ? 0.5 : 0 });

    // Snowman on the title side
    k.at(x(title * 0.8, 0.6), -0.1, 0.6, { s: 0.92, ry: -title * -0.35 }, () => {
      k.soft('matte', white, [2, 1.6, 1.9], [0, 0, 0], { r: 0.55, seg: 3 });
      k.soft('matte', white, [1.5, 1.25, 1.4], [0, 1.45, 0], { r: 0.42, seg: 3 });
      k.soft('matte', white, [1.15, 1.05, 1.1], [0, 2.55, 0], { r: 0.34, seg: 3 });
      for (const sx of [-1, 1]) k.soft('gloss', '#15171f', [0.17, 0.2, 0.12], [sx * 0.24, 3.1, 0.54], { r: 0.05 });
      k.cbox('matte', '#ff8a2a', [0.17, 0.17, 0.7], [0, 2.98, 0.8], { taper: 0.6 });
      k.box('matte', '#d63a3a', [1.4, 0.3, 1.35], [0, 2.42, 0], { bevel: 0.1 });
      k.box('matte', '#d63a3a', [0.34, 0.95, 0.2], [0.34, 1.6, 0.74], { bevel: 0.06 });
      k.box('matte', '#22242e', [1.35, 0.14, 1.35], [0, 3.52, 0], { bevel: 0.04 });
      k.box('matte', '#22242e', [0.85, 0.75, 0.85], [0, 3.6, 0], { bevel: 0.07 });
      for (const sx of [-1, 1]) k.cbox('matte', '#6b4326', [1.3, 0.12, 0.12], [sx * 1.15, 2.35, 0], { rz: sx * 0.5 });
    });
    scatter(16, { z: [4, -10], clear: 0.28 }, (px, z) => k.soft('matte', white, [rng.range(0.5, 1.5), rng.range(0.25, 0.55), rng.range(0.5, 1.1)], [px, -0.08, z], { r: 0.2 }));
    scatter(5, { z: [-90, -120], clear: 0.1, spread: 1 }, (cx, z) => cloud(k, cx, rng.range(32, 48), z, { s: rng.range(2.6, 4.2) }));
    return [['#ffb24a', 34, x(title * 0.58, -19), 2.4, -19, 16]];
  },
};
