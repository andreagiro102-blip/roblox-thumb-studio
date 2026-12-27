/** Dramatic and dreamy worlds: volcano. */
import { mix, mul, tint } from './kit.js';
import { rock } from './props.js';

export const volcano = {
  nativeTime: 'night',
  mood: { key: '#ffd2b8', keyPower: 2.4, sky: '#9a7fb8', ground: '#c8401c', ambient: 1.9, fog: [34, 170, 0.72], sun: [0.95, 0.08], disc: 0, discSize: 0.001, glowPower: 0.35, rays: 0, bloom: 0.5, saturation: 1.08, skyHeight: 0.3, rimPower: 1.2, vignette: 0.16, bloomThreshold: 1.15 },
  build({ k, rng, pal, x, focus, title, scatter }) {
    // Cooler and darker than the palette's brown: only then the lava looks hot
    const ground = mix(pal[2], '#1c1a2b', 0.45);
    const stone = mix(pal[3], '#2a2238', 0.5);
    const lava = pal[4];
    const lit = mix(stone, '#6a5570', 0.4);

    // Lava sea with a stone shore; the light of the ground comes from here
    k.quad('lava', mul(mix(lava, '#ff3a08', 0.45), 1.15), [[-90, -0.55, 12], [90, -0.55, 12], [90, -0.55, -110], [-90, -0.55, -110]]);

    // Causeway of basalt slabs under and behind the hero
    const cx = x(focus, 0);
    for (let row = 0; row < 15; row++) {
      const z = 7 - row * 2.35;
      const width = row < 5 ? 4 : row < 9 ? 3 : 2;
      for (let i = 0; i < width; i++) {
        const px = cx + (i - (width - 1) / 2) * 2.75 + (row % 2 ? 0.6 : -0.5) - (row > 5 ? (row - 5) * 0.32 * Math.sign(focus || 1) : 0);
        const h = 0.62 + rng.range(-0.1, 0.12);
        k.box('matte', tint(ground, 0, 0, rng.range(-0.012, 0.03)), [2.62, h, 2.22], [px, -0.6, z], { ry: rng.range(-0.05, 0.05), bevel: 0.13, shade: 0.75 });
      }
    }

    // The volcano, the landmark of the scene
    const vz = -62;
    // Beside the hero, not behind: its fire is what tells the theme
    const vx = x(focus * 0.12 + rng.range(-0.05, 0.05), vz);
    const s = 0.88;
    k.at(vx, -1, vz, { s, ry: rng.range(-0.3, 0.3) }, () => {
      const steps = [[34, 6, 0.86], [27.5, 5.4, 0.84], [21.5, 5, 0.82], [16.2, 4.6, 0.82], [12, 3.2, 0.9]];
      let y = 0;
      for (const [w, h, taper] of steps) {
        k.box('matte', tint(stone, 0, 0, y * 0.0012), [w, h, w], [0, y, 0], { taper, bevel: 0.5, shade: 0.3 });
        for (let i = 0; i < 5; i++) {
          // Buttresses on the flanks only: in front they would chop the lava falls
          const a = (i % 2 ? 1 : -1) * rng.range(1.0, 1.5);
          const bw = w * rng.range(0.14, 0.24);
          k.box('matte', tint(stone, 0, 0, rng.range(-0.02, 0.03)), [bw, h * rng.range(0.55, 0.95), bw], [Math.sin(a) * w * 0.45, y, Math.cos(a) * w * 0.45], { ry: a, taper: 0.75, bevel: 0.3 });
        }
        y += h * 0.95;
      }
      // Crater and rivers of lava that follow the steps
      k.box('glow', mul(lava, 1.8), [8.6, 1, 8.6], [0, y - 0.4, 0], { bevel: 0.2 });
      for (const off of [0, rng.range(0.45, 0.75), -rng.range(0.45, 0.75)]) {
        let yy = y;
        let wide = off ? 1.3 : 2.3;
        for (let i = steps.length - 1; i >= 0; i--) {
          const [w, h, taper] = steps[i];
          const d0 = (w * taper) / 2;
          const d1 = w / 2;
          const px = Math.sin(off) * d1 * 0.9;
          k.at(px, yy - h * 0.95, d1 + 0.12, { rx: -Math.atan((d1 - d0) / h) }, () => {
            k.box('glow', mul(mix(lava, '#ff4a08', 0.4), 1.35), [wide, h * 1.06, 0.5], [0, 0, 0], { bevel: 0.14 });
            k.box('glow', mul('#ffb52e', 1.5), [wide * 0.4, h * 1.06, 0.56], [0, 0, 0.02], { bevel: 0.1 });
          });
          k.box('glow', mul(mix(lava, '#ff4a08', 0.4), 1.4), [wide * 1.2, 0.8, 2.8], [px, yy - h * 0.95 - 0.45, d1 + 0.5], { bevel: 0.14 });
          yy -= h * 0.95;
          wide *= 1.16;
          if (off && i <= 2) break;
        }
      }
      // Smoke: rounded blocks lit from below
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        const size = 4.5 + t * 9;
        const c = mix(mix(lava, '#ffb060', 0.3), '#3a1c26', Math.min(1, 0.32 + t * 1.1));
        k.soft('matte', c, [size, size * 0.8, size], [t * t * 15 * title + rng.range(-1.6, 1.6), y + 0.5 + t * 19, rng.range(-1, 2)], { r: size * 0.3, seg: 3, ry: rng.range(0, 1), shade: -0.4 });
      }
      k.halo(lava, 24, [0, y + 2, 9], 0.45);
    });

    // Rows of basalt columns, taller towards the edges
    const column = (px, z, w, h) => {
      k.cyl('matte', tint(stone, 0, 0, rng.range(-0.03, 0.02)), [w, w * 0.94, h], [px, -0.9, z], { seg: 6, flat: true, bevel: 0.12, ry: rng.range(-0.1, 0.1), shade: 0.45, top: lit });
    };
    for (const sx of [-1, 1]) {
      const own = sx === title;
      for (let i = 0; i < 11; i++) {
        const z = -5 - i * 2.6;
        const ndc = sx * ((own ? 0.86 : 1.02) + rng.range(-0.1, 0.18));
        column(x(ndc, z), z, rng.range(1.1, 1.6), rng.range(2, 4.6) + i * 0.42);
        column(x(ndc, z) + sx * 2.4, z - 0.8, rng.range(1.2, 1.7), rng.range(5, 8.5) + i * 0.4);
      }
      // Foreground pieces, dark against the lava
      column(x(sx * 1.08, 1.5), 1.5, 1.15, own ? 6.8 : 5);
      column(x(sx * 0.93, 2.2), 2.2, 0.75, own ? 2.6 : 1.5);
      column(x(sx * 1.22, 0), 0, 1.3, 10);
    }

    // Small islands and glowing cracks between them
    scatter(13, { z: [-3, -34], clear: 0.3, spread: 0.9 }, (px, z) => {
      const w = rng.range(1.6, 3.4);
      k.box('matte', tint(ground, 0, 0, rng.range(-0.01, 0.03)), [w, 0.75, w * 0.8], [px, -0.75, z], { ry: rng.range(0, 1.5), bevel: 0.14, shade: 0.8 });
      if (rng.chance(0.6)) rock(k, px, z, { s: rng.range(0.6, 1.2), color: stone });
    });

    // Far mountains
    for (let i = 0; i < 12; i++) {
      const z = -88 - rng.range(0, 8);
      const ndc = -1.3 + i * 0.24 + rng.range(-0.05, 0.05);
      const h = rng.range(5, 11) + Math.abs(ndc) * 9;
      k.box('matte', stone, [rng.range(13, 24), h, 12], [x(ndc, z), -1, z], { taper: rng.range(0.25, 0.75), bevel: 0.6, ry: rng.range(-0.5, 0.5) });
      k.box('matte', stone, [rng.range(5, 10), h * rng.range(1.15, 1.5), 8], [x(ndc, z) + rng.range(-5, 5), -1, z - 3], { taper: rng.range(0.15, 0.6), bevel: 0.5, ry: rng.range(-0.5, 0.5) });
    }

    // Embers: tiny glowing cubes, more on the hero's side
    for (let i = 0; i < 46; i++) {
      const z = rng.range(0, -26);
      const ndc = rng.chance(0.65) ? focus + rng.range(-0.55, 0.55) : rng.range(-1, 1);
      const e = rng.range(0.05, 0.13);
      k.cbox('glow', mul(mix(lava, '#ff5a10', 0.3), 1.6), [e, e, e], [x(ndc, z), rng.range(0.4, 9), z], { rx: rng.range(0, 3), rz: rng.range(0, 3), bevel: 0.01 });
    }
    return [
      [lava, 90, x(focus, -6) + title * 9, 1.2, -9, 40],
      [lava, 45, x(title * 0.5, -5), 1.6, -5, 34],
    ];
  },
};
