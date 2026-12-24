/** Bank vault: a steel room full of gold, the round door open behind the hero. */
import { mix, mul, tint } from './kit.js';
import { coin, lightShaft } from './props.js';

const GOLD = '#ffc22e';

function goldBar(k, x, y, z, s = 1, ry = 0) {
  k.box('metal', tint(GOLD, 0, 0, k.rng.range(-0.03, 0.04)), [1.5 * s, 0.48 * s, 0.72 * s], [x, y, z], { ry, taper: [0.84, 0.7], bevel: 0.07 * s, shade: 0.12 });
}

/** Neat pyramid of bars, alternate layers crossed. */
function goldStack(k, x, z, s, wide, high, ry = 0) {
  k.at(x, 0, z, { ry, s }, () => {
    for (let r = 0; r < high; r++) {
      const n = wide - Math.floor(r / 2);
      const across = r % 2;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 2; j++) {
          if (across) goldBar(k, (j - 0.5) * wide * 0.78, r * 0.47, (i - (n - 1) / 2) * 0.8, 1, 0);
          else k.at((i - (n - 1) / 2) * 0.8, r * 0.47, (j - 0.5) * wide * 0.78, { ry: Math.PI / 2 }, () => goldBar(k, 0, 0, 0));
        }
      }
    }
  });
}

/** Heap of coins: a dome of blocks covered with tilted coins. */
function coinHeap(k, x, z, w, h) {
  const r = k.rng;
  k.soft('metal', tint(GOLD, 0, 0, -0.09), [w * 1.7, h * 1.5, w * 1.5], [x, -h * 0.72, z], { r: h * 0.7, seg: 4, shade: 0 });
  const n = Math.round(w * 26);
  for (let i = 0; i < n; i++) {
    const a = r.range(0, Math.PI * 2);
    const q = Math.sqrt(r.next());
    const y = h * 0.78 * Math.pow(1 - q * q, 0.8);
    coin(k, x + Math.cos(a) * q * w, y + 0.05, z + Math.sin(a) * q * w * 0.85, { s: r.range(0.62, 0.95), rx: r.range(-0.7, 0.7), ry: r.range(0, 3), rz: r.range(-0.7, 0.7) });
  }
}

export const vault = {
  indoor: true,
  mood: { glow: '#ffd98a', key: '#fff0d0', keyPower: 1.7, keyFrom: [0.45, 1.3, 0.9], sky: '#b8c8ee', ground: '#8a6a34', ambient: 1.15, fog: [34, 110, 0.35], disc: 0, discSize: 0.001, glowPower: 0.25, sun: [1, 0.08], skyHeight: 0.6, bloom: 0.28, bloomThreshold: 1.35, saturation: 1.06, rimPower: 0.3, vignette: 0.34, blurRange: [22, 60], tilt: 0.04, env: 0.75 },
  build({ k, rng, pal, x, focus, title, aim, tanH, centered }) {
    const floor = pal[2];
    const steel = pal[3];
    const warm = pal[4];
    const ry = aim(focus * 0.72);
    const lights = [];
    k.at(0, 0, 10, { ry }, () => {
      const cx = centered ? 0 : -focus * tanH * 1.5;
      const W = 10.5;
      const H = 12;
      const end = -39;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 18; j++) k.box('gloss', tint(floor, 0, 0, ((i + j) % 2 ? 0.035 : 0) + rng.range(-0.006, 0.006)), [2.42, 0.4, 2.42], [cx + (i - 4) * 2.46, -0.4, 1 - j * 2.46], { bevel: 0.05, shade: 0 });
      k.box('matte', tint(steel, 0, 0, -0.18), [W * 2 + 2, 0.8, 46], [cx, H, -18], { shade: 0 });
      for (let j = 0; j < 6; j++) k.box('metal', tint(steel, 0, 0, -0.08), [W * 2, 0.7, 0.9], [cx, H - 0.6, -2 - j * 6.6], { bevel: 0.1, shade: 0 });

      // Side walls: safe-deposit boxes with handles, a few open and full
      for (const sx of [-1, 1]) {
        const wx = cx + sx * W;
        const calm = sx === title;
        k.box('matte', tint(steel, 0, 0, -0.14), [0.8, H, 46], [wx + sx * 0.4, 0, -18], { shade: 0.3 });
        for (let bay = 0; bay < 5; bay++) {
          const z0 = -1.6 - bay * 7.4;
          k.box('metal', tint(steel, 0, 0, 0.06), [0.9, H, 0.8], [wx - sx * 0.1, 0, z0 + 3.4], { bevel: 0.1, shade: 0.25 });
          for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 4; c++) {
              const y = 1.0 + r * 1.62;
              const z = z0 + 2.2 - c * 1.62;
              const open = !calm && rng.chance(0.08);
              const col = tint(steel, 0, 0, rng.range(-0.035, 0.045));
              if (open) {
                k.box('matte', '#080a12', [0.2, 1.4, 1.4], [wx - sx * 0.05, y, z], {});
                k.at(wx - sx * 0.2, y, z + 0.72, { ry: -sx * -1.1 }, () => k.box('metal', col, [0.14, 1.45, 1.4], [0, 0, -0.7], { bevel: 0.04 }));
                for (let b = 0; b < 2; b++) goldBar(k, wx - sx * 0.35, y + 0.1 + b * 0.32, z, 0.72, Math.PI / 2);
              } else {
                k.box('metal', col, [0.34, 1.5, 1.5], [wx - sx * 0.08, y, z], { bevel: 0.07, shade: 0.2 });
                k.box('metal', mix(warm, '#d8b060', 0.5), [0.16, 0.14, 0.55], [wx - sx * 0.3, y + 0.7, z], { bevel: 0.03 });
              }
            }
          }
          k.box('glow', mul(warm, calm ? 0.7 : 1), [0.16, 0.14, 6], [wx - sx * 0.35, 10.9, z0 - 0.2], { bevel: 0.02 });
        }
      }

      // End wall with the round opening, light coming through, the thick door swung aside
      const dy = 5.3;
      const R = 4.7;
      k.box('matte', tint(steel, 0, 0, -0.1), [W * 2, H, 0.6], [cx, 0, end - 1.4], {});
      k.at(cx, dy, end, () => {
        k.at(0, 0, -0.5, { rx: Math.PI / 2 }, () => k.cyl('glow', mul('#ffe6a8', 1.15), [R, R, 0.3], [0, 0, 0], { seg: 40 }));
        k.ring('metal', tint(steel, 0, 0, 0.14), [R + 0.65, 0.85], [0, 0, 0], { seg: 48, shade: 0 });
        k.ring('metal', GOLD, [R + 0.1, 0.24], [0, 0, 0.72], { seg: 48, shade: 0 });
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          k.at(Math.cos(a) * (R + 1), Math.sin(a) * (R + 1), 0.75, { rx: Math.PI / 2 }, () => k.cyl('metal', tint(steel, 0, 0, 0.24), [0.27, 0.27, 0.3], [0, 0, 0], { seg: 10, shade: 0 }));
        }
        k.halo('#ffdf9a', 12, [0, 0, 2], 0.45);
        // Door: hinge on the title side, seen three-quarters
        k.at(title * (R + 1.1), 0, 0.9, { ry: -title * 0.72 }, () => k.at(title * R * 0.98, 0, 1.2, { rx: Math.PI / 2 }, () => {
          k.cyl('metal', tint(steel, 0, 0, 0.1), [R, R, 1.3], [0, 0, 0], { seg: 40, shade: 0, bevel: 0.2 });
          k.cyl('metal', tint(steel, 0, 0, 0.02), [R * 0.76, R * 0.76, 0.4], [0, 1.15, 0], { seg: 40, shade: 0 });
          k.cyl('metal', GOLD, [R * 0.36, R * 0.36, 0.5], [0, 1.4, 0], { seg: 24, shade: 0 });
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + 0.3;
            k.at(0, 1.85, 0, { ry: a }, () => {
              k.box('metal', '#e8edf5', [0.32, 0.32, R * 0.66], [0, 0, R * 0.3], { bevel: 0.08, shade: 0 });
              k.ball('metal', GOLD, 0.34, [0, 0.16, R * 0.64], { seg: 12, shade: 0 });
            });
          }
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            k.cyl('metal', tint(steel, 0, 0, 0.28), [0.22, 0.22, 0.3], [Math.sin(a) * R * 0.87, 1.2, Math.cos(a) * R * 0.87], { seg: 10, shade: 0 });
          }
        }));
      });
      k.box('metal', tint(steel, 0, 0, 0.02), [R * 2.1, 0.5, 4], [cx, -0.3, end + 1.6], { bevel: 0.1 });

      // Treasure: heaps against the walls, stacks in rows; the middle stays free
      for (const sx of [-1, 1]) {
        const own = sx === title;
        coinHeap(k, cx + sx * (W - 2.6), -13, own ? 2.7 : 2.9, own ? 2.2 : 3);
        coinHeap(k, cx + sx * (W - 2.9), -22, 3.2, 3.4);
        coinHeap(k, cx + sx * (W - 3), -31, 3.4, 3.2);
        goldStack(k, cx + sx * (W - 5.8), -17.5, 1.05, 4, 7, rng.range(-0.15, 0.15));
        goldStack(k, cx + sx * (W - 5.6), -26.5, 1.1, 4, 8, rng.range(-0.15, 0.15));
      }
      // Money pallets
      k.at(cx + title * (W - 4), 0, -8.4, { ry: title * 0.35 }, () => {
        k.box('matte', '#8a5a34', [3.4, 0.3, 2.4], [0, 0, 0], { bevel: 0.05 });
        for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
          if (r === 2 && i === 2) continue;
          k.box('matte', tint('#4fae5c', 0, 0, rng.range(-0.03, 0.03)), [1, 0.56, 1.04], [(i - 1) * 1.06, 0.3 + r * 0.58, (j - 0.5) * 1.1], { bevel: 0.06 });
          k.box('matte', '#f2ead0', [0.3, 0.58, 1.07], [(i - 1) * 1.06, 0.3 + r * 0.58, (j - 0.5) * 1.1], { bevel: 0.03 });
        }
      });
      for (let j = 0; j < 3; j++) {
        const z = -6 - j * 11;
        k.box('metal', '#2c3448', [2.6, 0.3, 2.6], [cx, H - 0.8, z], { bevel: 0.08 });
        k.box('glow', mul('#fff0c8', 1.3), [2, 0.14, 2], [cx, H - 0.92, z], { bevel: 0.04 });
        lightShaft(k, '#ffe2a8', [cx, H - 0.9, z], [cx, 0.05, z], 2.2, 0.07);
      }
      lights.push(['#ffe6b8', 30, cx + title * 3, 9.5, -12, 34], ['#ffe6b8', 30, cx - title * 3, 9.5, -20, 34]);
    });
    // Foreground, in screen terms: the pallet fills one corner, coins the other
    coinHeap(k, x(-title * 1.04, 0.6), 0.6, 1.8, 1.7);
    for (let i = 0; i < 16; i++) {
      const z = rng.range(3.4, -4);
      const ndc = title * rng.range(0.25, 0.98);
      coin(k, x(ndc, z), 0.06, z, { s: rng.range(0.7, 0.9), rx: rng.range(-0.1, 0.1), ry: rng.range(0, 3) });
    }
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    return lights.map(([col, p, lx, ly, lz, reach]) => [col, p, lx * c + lz * s, ly, 10 - lx * s + lz * c, reach]);
  },
};
