/** Interiors in one-point perspective: haunted hall. */
import { mix, mul, tint } from './kit.js';
import { lightShaft } from './props.js';

export const haunted = {
  indoor: true,
  nativeTime: 'night',
  mood: { key: '#8fb4e8', keyPower: 0.75, keyFrom: [0.5, 1, 0.9], sky: '#5f86b8', ground: '#22303a', ambient: 0.95, fog: [18, 70, 0.85], mist: 0.22, disc: 0, discSize: 0.001, glowPower: 0.3, sun: [1, 0.04], skyHeight: 0.6, bloom: 0.45, saturation: 1.02, rimPower: 0.5, vignette: 0.42, blurRange: [24, 70], tilt: 0.05, bloomThreshold: 0.9 },
  build({ k, rng, pal, focus, title, aim, tanH, centered }) {
    const floor = pal[2];
    const wall = pal[3];
    const eerie = pal[4];
    const ry = aim(focus * 0.8);
    const W = centered ? 5 : 5.6;
    const H = 8.2;
    const L = 54;
    const lights = [];

    k.at(0, 0, 10, { ry }, () => {
      const shift = -focus * tanH * 1.2;
      const end = -L;
      // Checkered floor, worn: a few tiles are missing or tilted
      for (let i = 0; i < 12; i++) {
        for (let j = 0; j < 30; j++) {
          const tx = -W + 0.5 + i * ((W * 2) / 12);
          const z = -1.5 - j * 1.75;
          if (rng.chance(0.035)) continue;
          const c = (i + j) % 2 ? tint(floor, 0, 0, 0.13) : floor;
          k.box('gloss', tint(c, 0, 0, rng.range(-0.012, 0.012)), [(W * 2) / 12 - 0.03, 0.3, 1.71], [tx + shift, -0.3, z], { bevel: 0.03, rx: rng.chance(0.05) ? 0.05 : 0, shade: 0 });
        }
      }
      k.box('matte', '#07090c', [W * 2 + 2, 0.3, L], [shift, -0.75, end / 2], { shade: 0 });
      // Ceiling with panels
      k.box('matte', tint(wall, 0, 0, -0.08), [W * 2 + 2, 0.6, L + 4], [shift, H, end / 2], { shade: 0 });
      for (let j = 0; j < 14; j++) k.box('matte', tint(wall, 0, 0, -0.05), [W * 2, 0.35, 0.4], [shift, H - 0.3, -3 - j * 3.8], { shade: 0 });

      for (const sx of [-1, 1]) {
        const at = shift + sx * W;
        const calm = sx === title;
        k.box('matte', wall, [0.6, H, L + 4], [at + sx * 0.3, 0, end / 2], { shade: 0.35 });
        // Lower wainscot and rail
        k.box('matte', mix(wall, eerie, 0.1), [0.24, 2.7, L], [at - sx * 0.02, 0, end / 2], { shade: 0.45, bevel: 0.04 });
        k.box('plastic', tint(wall, 0, 0, 0.1), [0.36, 0.22, L], [at - sx * 0.05, 2.7, end / 2], { bevel: 0.05 });
        k.box('plastic', tint(wall, 0, 0, -0.06), [0.34, 0.5, L], [at - sx * 0.05, 0, end / 2], { bevel: 0.05 });

        let z = -5.2;
        while (z > end + 4) {
          k.box('matte', tint(wall, 0, 0, 0.035), [0.75, H, 0.7], [at - sx * 0.12, 0, z], { bevel: 0.08, shade: 0.4 });
          const kind = rng.next();
          if (kind < 0.55) {
            // Lockers: some ajar, one or two dented
            const n = 5;
            for (let i = 0; i < n; i++) {
              const lz = z - 1 - i * 1.02;
              const c = tint(mix('#2f5d74', wall, 0.45), 0, 0, rng.range(-0.02, 0.025));
              k.box('plastic', tint(c, 0, 0, -0.07), [0.9, 5.2, 0.98], [at - sx * 0.45, 0, lz], { bevel: 0.04, shade: 0.45 });
              const ajar = rng.chance(0.24);
              k.at(at - sx * 0.92, 0.2, lz + 0.44, { ry: ajar ? sx * rng.range(0.35, 1.0) : 0 }, () => {
                k.box('plastic', c, [0.09, 4.8, 0.88], [0, 0, -0.44], { bevel: 0.03, shade: 0.4 });
                for (let v = 0; v < 3; v++) k.box('matte', '#0c1218', [0.05, 0.08, 0.5], [-sx * 0.04, 3.9 + v * 0.22, -0.44], { bevel: 0.01 });
                k.box('metal', '#9aa8b5', [0.12, 0.4, 0.1], [-sx * 0.07, 2.3, -0.76], { bevel: 0.02 });
              });
            }
          } else {
            // Door with a small window; an eerie light behind the ones on the hero's side
            const lit = !calm && rng.chance(0.75);
            const dz = z - 3.1;
            k.box('matte', '#191417', [0.3, 5.6, 3.1], [at - sx * 0.1, 0, dz], { bevel: 0.05 });
            k.box('matte', '#5a3b30', [0.26, 5.1, 2.5], [at - sx * 0.22, 0, dz], { bevel: 0.06, shade: 0.5 });
            k.box(lit ? 'glow' : 'gloss', lit ? mul(eerie, 1.5) : '#0a1016', [0.2, 1.15, 1.2], [at - sx * 0.3, 3.2, dz], { bevel: 0.03 });
            k.box('matte', '#2a1c18', [0.26, 1.2, 0.12], [at - sx * 0.31, 3.2, dz], {});
            k.box('metal', '#c8b070', [0.3, 0.2, 0.2], [at - sx * 0.4, 2.3, dz + 0.95], { bevel: 0.05 });
            if (lit) k.quad('beam', eerie, [[at - sx * 0.4, 4.2, dz - 0.6], [at - sx * 0.4, 4.2, dz + 0.6], [at - sx * 5, 0.02, dz + 1.8], [at - sx * 5, 0.02, dz - 1]], [0.2, 0.2, 0, 0]);
          }
          z -= 6.6;
        }
      }

      // Ceiling lamps: most dead, one hanging askew, one alive over the hero
      for (let j = 0; j < 6; j++) {
        const z = -8 - j * 7.6;
        const on = j === 1 || j === 3;
        const hang = !on && rng.chance(0.5);
        k.at(shift, H - 0.5, z, { rz: hang ? 0.42 : 0 }, () => {
          k.box('metal', '#4a5562', [3.4, 0.24, 1], [0, 0, 0], { bevel: 0.06 });
          k.box(on ? 'glow' : 'gloss', on ? mul(mix('#e8fff2', eerie, 0.35), 2.2) : '#2b343d', [3, 0.12, 0.7], [0, -0.1, 0], { bevel: 0.03 });
        });
        if (on) {
          lightShaft(k, mix('#dffbee', eerie, 0.5), [shift, H - 0.6, z], [shift, 0.05, z], 2.6, 0.06);
          lights.push([mix('#dffbee', eerie, 0.4), 46, shift, H - 1.4, z, 26]);
        }
      }

      // End of the corridor: double doors open on a cold glow, with something standing in it
      k.box('matte', tint(wall, 0, 0, -0.05), [W * 2, H, 0.8], [shift, 0, end], { shade: 0.2 });
      k.box('glow', mul(eerie, 1.7), [4.6, 6.4, 0.3], [shift, 0, end + 0.4], { fade: (t) => 0.55 + 0.45 * t });
      for (const sx of [-1, 1]) {
        k.box('matte', '#12161c', [0.5, 6.9, 0.7], [shift + sx * 2.5, 0, end + 0.6], {});
        k.at(shift + sx * 2.3, 0, end + 0.8, { ry: sx * 1.05 }, () => k.box('matte', '#1c2730', [2.2, 6.3, 0.2], [-sx * 1.1, 0, 0], { bevel: 0.05 }));
      }
      k.box('matte', '#12161c', [5.5, 0.6, 0.7], [shift, 6.4, end + 0.6], {});
      k.halo(eerie, 11, [shift, 3.4, end + 3], 0.4);
      const ghost = shift + rng.range(-0.7, 0.7);
      k.box('matte', '#020304', [1.05, 2.1, 0.6], [ghost, 1.7, end + 2], {});
      k.box('matte', '#020304', [0.7, 0.85, 0.6], [ghost, 3.85, end + 2], {});
      for (const sx of [-1, 1]) {
        k.box('matte', '#020304', [0.42, 1.8, 0.5], [ghost + sx * 0.28, 0, end + 2], {});
        k.box('matte', '#020304', [0.34, 2.5, 0.5], [ghost + sx * 0.78, 1.35, end + 2], { rz: sx * 0.08 });
      }

      // Debris on the floor, away from the hero
      for (let i = 0; i < 16; i++) {
        const z = -8 - rng.range(0, 30);
        const px = shift + title * rng.range(1.2, W - 1.2) * (rng.chance(0.75) ? 1 : -1);
        if (rng.chance(0.6)) k.box('matte', '#c9d2d6', [0.7, 0.03, 0.5], [px, 0.01, z], { ry: rng.range(0, 3), bevel: 0.005 });
        else k.box('matte', tint(wall, 0, 0, 0.06), [rng.range(0.3, 0.8), rng.range(0.2, 0.5), 0.5], [px, 0, z], { ry: rng.range(0, 3), jitter: true });
      }
      // Overturned chair on the title side
      k.at(shift + title * 2.7, 0.42, -11.5, { ry: rng.range(-0.7, 0.7), rz: 1.35 * title }, () => {
        k.box('plastic', '#a8622e', [1.2, 0.14, 1.2], [0, 1, 0], { bevel: 0.05 });
        k.box('plastic', '#a8622e', [1.2, 1.1, 0.14], [0, 1.5, -0.55], { bevel: 0.05 });
        for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', '#78838f', [0.1, 1, 0.1], [a * 0.5, 0, b * 0.5], {});
      });
    });

    const c = Math.cos(ry);
    const s = Math.sin(ry);
    // Lamps were placed in the corridor's frame: bring them to the world's
    return [...lights.map(([col, p, lx, ly, lz, reach]) => [col, p, lx * c + lz * s, ly, 10 - lx * s + lz * c, reach]), [eerie, 34, -s * 46, 5.5, 10 - c * 46, 40]];
  },
};
