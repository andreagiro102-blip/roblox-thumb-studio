/** Open-air worlds: meadow. */
import { mix, tint } from './kit.js';
import { blockTree, cloud, flower, mushroom, rock, tuft } from './props.js';

/** Terrace of dirt blocks with a grass lid, the most recognisable Roblox terrain. */
export function terrace(k, x, z, w, h, d, { grass, dirt, ry = 0 }) {
  k.box('matte', dirt, [w, h, d], [x, -0.4, z], { ry, bevel: 0.12, shade: 0.4 });
  k.box('grass', tint(grass, 0, 0, -0.03), [w + 0.35, 0.75, d + 0.35], [x, h - 0.85, z], { ry, bevel: 0.16, top: grass, shade: 0.25 });
  return h - 0.1;
}

export function windmill(k, x, z, s, ry, { wall = '#fff1dc', roof = '#e2483d', spin = 0.4 } = {}) {
  k.at(x, 0, z, { s, ry }, () => {
    k.box('matte', wall, [4, 6.6, 4], [0, 0, 0], { taper: 0.72, bevel: 0.16, shade: 0.3 });
    k.box('matte', '#a8a29a', [4.3, 0.8, 4.3], [0, -0.1, 0], { bevel: 0.14 });
    k.box('matte', roof, [3.7, 2.2, 3.7], [0, 6.4, 0], { taper: 0.18, bevel: 0.14 });
    k.box('matte', '#8a4b26', [1.1, 1.9, 0.3], [0, 0.5, 1.95], { bevel: 0.08 });
    k.box('glow', '#ffd98a', [0.8, 0.8, 0.2], [0, 3.9, 1.62], { bevel: 0.05 });
    k.box('matte', '#8a4b26', [0.5, 0.5, 1.2], [0, 5.5, 1.7], { bevel: 0.08 });
    k.at(0, 5.75, 2.35, { rz: spin }, () => {
      for (let i = 0; i < 4; i++) {
        k.at(0, 0, 0, { rz: (i * Math.PI) / 2 }, () => {
          k.box('matte', '#8a4b26', [0.2, 4.2, 0.16], [0, 0, 0], { bevel: 0.03 });
          k.box('matte', '#fffaf0', [1.05, 3.1, 0.1], [0.5, 1, 0], { bevel: 0.04, shade: 0.1 });
        });
      }
      k.box('matte', roof, [0.7, 0.7, 0.4], [0, -0.35, 0.1], { bevel: 0.1 });
    });
  });
}

export const meadow = {
  mood: { sky: '#d6ecff', ground: '#7fae58', ambient: 1.05, keyPower: 2.7, fog: [34, 150, 0.8], sun: [0.55, 0.27], disc: 2.2, discSize: 0.04, rays: 0.4, glowPower: 0.7, bloom: 0.22, saturation: 1.06, tilt: 0.03, exposure: 1.1 },
  build({ k, rng, pal, x, half, focus, title, scatter, centered }) {
    const grass = pal[2];
    const dirt = pal[3];
    k.box('grass', grass, [140, 2, 120], [0, -2, -44], { bevel: 0.2, shade: 0 });

    // Path: loose slabs that shrink towards the horizon, starting under the hero
    const sand = mix('#dcb877', grass, 0.06);
    const bend = rng.range(0.6, 1.2) * title;
    const pathX = (z) => {
      const i = (7 - z) / 1.9;
      return x(focus, 0) * (1 - i * 0.012) + Math.sin(i * 0.22) * bend * i * 0.32;
    };
    const offPath = (px, z) => Math.abs(px - pathX(z)) > 2.7;
    for (let i = 0; i < 26; i++) {
      const z = 7 - i * 1.9;
      const cx = pathX(z);
      k.box('matte', tint(sand, 0, 0, rng.range(-0.04, 0.03)), [4.4 + rng.range(-0.5, 0.5), 0.3, 2.1], [cx + rng.range(-0.2, 0.2), -0.14, z], { ry: rng.range(-0.1, 0.1) + bend * 0.06, bevel: 0.1 });
    }

    // Distant hills in soft layers, bluer with distance
    for (const [z, h, tone, step] of [[-92, 17, 0.1, 22], [-68, 11, 0.02, 18], [-50, 6.5, -0.02, 14]]) {
      for (let hx = -half(z) * 1.3; hx < half(z) * 1.3; hx += step * rng.range(0.6, 0.9)) {
        const w = step * rng.range(1.2, 1.9);
        k.soft('grass', tint(grass, tone * 0.4, 0, tone), [w, h * rng.range(0.75, 1.3), 16], [hx, -2, z + rng.range(-4, 4)], { r: 5, seg: 4, shade: 0.1 });
      }
    }
    scatter(16, { z: [-34, -58], clear: 0.16, spread: 1.05 }, (tx, z) => blockTree(k, tx, z, { y: -0.2, s: rng.range(0.9, 1.35), leaf: tint(grass, rng.range(-0.03, 0.02), 0, rng.range(-0.1, -0.03)), trunk: dirt }));

    // Terraces that close the sides
    for (const sx of [-1, 1]) {
      const far = sx === Math.sign(focus);
      const base = x(sx * (far ? 1.02 : 0.98), -12);
      const h1 = terrace(k, base + sx * 3, -13, 11, 2.1, 9, { grass, dirt, ry: sx * 0.12 });
      const h2 = terrace(k, base + sx * 7, -17, 11, 4.4, 9, { grass, dirt, ry: -sx * 0.1 });
      blockTree(k, base + sx * 1.2, -14, { y: h1, s: 1.05, leaf: tint(grass, 0.02, 0, -0.05), trunk: dirt });
      blockTree(k, base + sx * 6, -17.5, { y: h2, s: 1.25, leaf: tint(grass, -0.02, 0, -0.03), trunk: dirt });
      rock(k, base - sx * 3.2, -10, { s: 0.9, color: '#a9adb5' });
      for (let i = 0; i < 4; i++) flower(k, base + sx * rng.range(-1.5, 3), -9.6 + rng.range(-0.6, 0.4), { y: h1 - 0.05, s: 1.2, color: rng.pick(['#ff5f8f', '#ffffff', '#ffd23c', '#b06bff']) });
    }
    windmill(k, x((centered ? title * 0.62 : title * 0.52) + rng.range(-0.05, 0.05), -31), -31, 1.25, -title * 0.3, { spin: rng.range(0.1, 1.4) });

    // White fence along the title side of the path
    k.at(x(title * 0.62, -7), 0, -7, { ry: title * 0.5 }, () => {
      for (let i = -3; i <= 3; i++) k.box('plastic', '#fffaf0', [0.34, 1.5, 0.28], [i * 1.7, -0.1, 0], { bevel: 0.07 });
      for (const yy of [0.45, 0.98]) k.box('plastic', '#fffaf0', [11.4, 0.24, 0.16], [0, yy, 0.03], { bevel: 0.05 });
    });

    // Foreground: a tree cropped by each edge, flowers and grass at the bottom
    blockTree(k, x(title * 1.02, 0.5), 0.5, { s: 0.98, tall: 1.75, detail: 22, leaf: tint(grass, 0.015, 0, -0.06), trunk: dirt });
    if (rng.chance(0.75) || centered) blockTree(k, x(-title * 1.1, -4), -4, { s: 1.1, tall: 1.3, detail: 18, leaf: tint(grass, -0.02, 0, -0.05), trunk: dirt });
    scatter(26, { z: [4.4, -9], clear: 0.27 }, (fx, z) => offPath(fx, z) && tuft(k, fx, z, { s: rng.range(0.7, 1.05), color: tint(grass, 0, 0, rng.range(-0.02, 0.05)) }));
    scatter(18, { z: [4, -12], clear: 0.29 }, (fx, z) => offPath(fx, z) && flower(k, fx, z, { s: rng.range(0.8, 1.15), color: rng.pick(['#ff5f8f', '#f3ecdf', '#ffd23c', '#b06bff', '#ff7a3c']) }));
    mushroom(k, x(-title * 0.92, 1.5), 1.5, { s: 0.6 });
    rock(k, x(title * 0.86, 2.2), 2.2, { s: 0.7, color: '#a9adb5' });

    scatter(7, { z: [-60, -95], clear: 0.1, spread: 1 }, (cx, z) => cloud(k, cx, rng.range(17, 34), z, { s: rng.range(2.2, 4) }));
    return [];
  },
};
