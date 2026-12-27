/**
 * Sky, fog, light and finishes of the generated worlds.
 *
 * The fog takes its colour from the very same function that paints the sky, so far shapes melt into the exact
 * tone behind them, warm next to the sun and cool on the other side.
 *
 * Materials and their uniforms are created once and reused by every world: compiling shaders is the slowest
 * part of a render on software GL. A render only changes uniform values.
 */
import * as THREE from 'three';
import { createSkyLight, createSoftSun } from '../AccumulationPass.js';
import { mix, mul, rgb } from './kit.js';

const uniforms = {
  uTop: { value: new THREE.Color() },
  uBottom: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 0.2, -1) },
  uSun: { value: new THREE.Vector4(1, 0.03, 0, 0) }, // glow strength, disc radius, disc brightness, moon flag
  uFog: { value: new THREE.Vector4(18, 90, 1, 0) }, // near, far, max, ground mist
  uSky: { value: new THREE.Vector4(0.55, 0, 0, 0) }, // gradient height, stars, light rays, nebula
  uSeed: { value: 0 },
};

const COMMON = /* glsl */ `
  uniform vec3 uTop, uBottom, uGlow, uSunDir;
  uniform vec4 uSun, uFog, uSky;
  uniform float uSeed;
  float wHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float wNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 wSky(vec3 d) {
    float h = clamp(d.y / uSky.x, 0.0, 1.0);
    vec3 c = mix(uBottom, uTop, pow(h, 0.72));
    float s = max(dot(d, uSunDir), 0.0);
    c += uGlow * uSun.x * (pow(s, 8.0) * 0.2 + pow(s, 60.0) * 0.4);
    return c;
  }
`;

const VERTEX_DECL = 'varying vec3 vWPos;\nvarying vec3 vWNor;\n';
const DETAIL = {
  // Gentle colour patches: big surfaces stay alive without looking dirty
  matte: 'float wN = wNoise(wUv * 0.55 + uSeed) * 0.6 + wNoise(wUv * 2.7) * 0.4; diffuseColor.rgb *= 0.87 + 0.26 * wN;',
  grass: 'float wN = wNoise(wUv * 0.22 + uSeed); float wB = wNoise(wUv * vec2(9.0, 9.0)); diffuseColor.rgb *= mix(vec3(0.8, 0.9, 0.78), vec3(1.16, 1.1, 0.92), wN) * (0.88 + 0.24 * wB);',
  plastic: '',
  metal: '',
  water: `
    vec2 q = vWPos.xz;
    float w1 = wNoise(q * vec2(0.55, 1.5) + uSeed); float w2 = wNoise(q * vec2(1.5, 3.6) - uSeed);
    float crest = smoothstep(0.62, 0.86, w1 * 0.6 + w2 * 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.72 + 0.5 * w1), vec3(0.92, 0.98, 1.0), crest * 0.5);`,
  lava: `
    vec2 q = vWPos.xz * 0.55 + uSeed;
    float a = wNoise(q + wNoise(q * 1.9) * 1.3); float b = wNoise(q * 2.6 + a * 2.0);
    float hot = a * 0.65 + b * 0.35;
    vec3 base = diffuseColor.rgb;
    diffuseColor.rgb = mix(base * 0.16, base, smoothstep(0.24, 0.46, hot));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(2.2, 0.95, 0.14), smoothstep(0.55, 0.85, hot));`,
};

function patch(material, kind) {
  const detail = DETAIL[kind] || '';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX_DECL + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vWNor = normal;'
    );
    shader.fragmentShader = VERTEX_DECL + COMMON + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wA = abs(vWNor);
        vec2 wUv = wA.y > 0.6 ? vWPos.xz : wA.x > wA.z ? vWPos.zy : vWPos.xy;
        ${detail}`
      )
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        vec3 wRay = vWPos - cameraPosition;
        float wDist = length(wRay);
        wRay /= wDist;
        float wF = smoothstep(uFog.x, uFog.y, wDist) * uFog.z;
        wF = max(wF, uFog.w * exp(-max(vWPos.y, 0.0) * 0.9) * smoothstep(8.0, 30.0, wDist));
        ${kind === 'beam'
          ? 'gl_FragColor.rgb *= 1.0 - wF * 0.85;'
          : 'gl_FragColor.rgb = mix(gl_FragColor.rgb, wSky(vec3(wRay.x, max(wRay.y, 0.0), wRay.z)), wF);'}`
      );
  };
  material.customProgramCacheKey = () => `bloxthumb-world-${kind}`;
  material.userData.cached = true;
  return material;
}

let library = null;
/** Finishes available to the builders. */
export function worldMaterials() {
  if (library) return library;
  const standard = (kind, o) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), kind);
  library = {
    matte: standard('matte', { roughness: 0.86 }),
    grass: standard('grass', { roughness: 0.92 }),
    plastic: standard('plastic', { roughness: 0.46 }),
    gloss: standard('plastic', { roughness: 0.16, metalness: 0.05 }),
    metal: standard('metal', { roughness: 0.27, metalness: 0.82 }),
    water: standard('water', { roughness: 0.12, metalness: 0.1 }),
    glass: standard('plastic', { roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false }),
    lava: patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'lava'),
    glow: patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'glow'),
    beam: patch(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 'beam'),
  };
  return library;
}

let skyMaterial = null;
export function createSky() {
  if (!skyMaterial) {
    skyMaterial = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: /* glsl */ `
        ${COMMON}
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 c = wSky(d);
          float s = dot(d, uSunDir);
          vec2 p = vec2(atan(d.x, -d.z), d.y);
          if (uSky.w > 0.0) {
            // Space nebula: two soft layers in the glow colour
            float n = wNoise(p * 3.1 + uSeed) * 0.6 + wNoise(p * 7.3 - uSeed) * 0.4;
            c += mix(uGlow, vec3(0.75, 0.08, 0.6), 0.8) * uSky.w * smoothstep(0.42, 0.9, n) * 0.6;
            c += uBottom * uSky.w * smoothstep(0.5, 0.85, wNoise(p * 4.2 - uSeed * 2.0)) * 0.7;
          }
          if (uSky.y > 0.0) {
            vec2 g = p * 46.0;
            vec2 cell = floor(g);
            float r = wHash(cell + uSeed);
            vec2 o = fract(g) - 0.5 - (vec2(wHash(cell + 3.1), wHash(cell + 7.7)) - 0.5) * 0.6;
            float star = smoothstep(0.03 + 0.09 * fract(r * 57.0), 0.0, length(o)) * step(0.8, r);
            c += vec3(0.9, 0.96, 1.0) * star * uSky.y * smoothstep(0.02, 0.3, d.y) * 1.8;
          }
          if (uSky.z > 0.0) {
            // Broad rays that open from the sun
            vec3 right = normalize(cross(uSunDir, vec3(0, 1, 0)));
            vec3 up = cross(right, uSunDir);
            float ang = atan(dot(d, up), dot(d, right));
            float ray = wNoise(vec2(ang * 5.0 + uSeed, 1.7)) * 0.65 + wNoise(vec2(ang * 13.0, 4.1)) * 0.35;
            c += uGlow * uSky.z * smoothstep(0.42, 0.8, ray) * smoothstep(0.72, 1.0, s) * 0.5;
          }
          float disc = smoothstep(cos(uSun.y * 1.06), cos(uSun.y), s);
          vec3 face = uGlow * uSun.z;
          if (uSun.w > 0.5) {
            vec2 mp = p * 30.0;
            face = mix(vec3(1.0), vec3(0.72, 0.8, 0.92), smoothstep(0.45, 0.62, wNoise(mp + 5.0))) * uSun.z;
          }
          c = mix(c, face, disc);
          // One bit of noise: long gradients would band in 8 bits
          c *= 1.0 + (wHash(gl_FragCoord.xy * 0.37) - 0.5) * 0.02;
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    });
    skyMaterial.userData.cached = true;
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), skyMaterial);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/** Time of day applied on top of a world's own mood. */
const TIMES = {
  day: { top: '#2f8fff', bottom: '#cfeeff', glow: '#fff1c4', key: '#fff4dc', keyPower: 3.1, sky: '#d9ecff', ground: '#b9a98a', ambient: 1.5, stars: 0, disc: 1.5, moon: false, blend: 0.8 },
  sunset: { top: '#4a1c6b', bottom: '#ff9a52', glow: '#ffb04a', key: '#ffc27a', keyPower: 3.2, sky: '#ffb7a0', ground: '#6a4660', ambient: 1.1, stars: 0.15, disc: 2.4, moon: false, blend: 0.8 },
  night: { top: '#050a24', bottom: '#23407c', glow: '#9cc4ff', key: '#a9c8ff', keyPower: 1.7, sky: '#6f8fe0', ground: '#1b2036', ambient: 0.95, stars: 1, disc: 1.5, moon: true, blend: 0.85 },
};

/**
 * Final mood: the world's defaults, then the requested time of day. `indoor` worlds keep their own walls and
 * lamps and take only a hint of the outside light.
 */
export function resolveMood(world, palette, time) {
  const base = {
    top: palette[0], bottom: palette[1], glow: palette[4], key: '#fff4dc', keyPower: 2.5, sky: '#dcecff', ground: '#8f8064', ambient: 1.15,
    stars: 0, disc: 1.5, discSize: 0.045, moon: false, glowPower: 1, rays: 0, nebula: 0, skyHeight: 0.55,
    fog: [22, 95, 0.96], mist: 0, sun: [0.75, 0.3], keyFrom: [0.7, 1.15, 0.75], exposure: 1, indoor: Boolean(world.indoor), bloom: 0.42, saturation: 1.1, night: false,
    ...world.mood,
  };
  const t = TIMES[time];
  if (!t || (world.nativeTime || 'day') === time) return { ...base, night: base.night || base.moon };
  const k = world.indoor ? 0.3 : t.blend;
  const next = { ...base };
  for (const name of ['top', 'bottom', 'glow', 'key', 'sky', 'ground']) next[name] = mix(base[name], t[name], k);
  for (const name of ['keyPower', 'ambient']) next[name] = base[name] + (t[name] - base[name]) * k;
  if (!world.indoor) Object.assign(next, { stars: Math.max(t.stars, base.nebula ? base.stars : 0), disc: t.disc, moon: t.moon, night: time === 'night' });
  return next;
}

export function applyMood(scene, mood, { focusNdc, tanH, seed }) {
  const set = (u, c) => u.value.setRGB(...rgb(c));
  set(uniforms.uTop, mood.top);
  set(uniforms.uBottom, mood.bottom);
  set(uniforms.uGlow, mood.glow);
  // The light source of the sky sits behind the hero
  uniforms.uSunDir.value.set(focusNdc * tanH * mood.sun[0], mood.sun[1], -1).normalize();
  uniforms.uSun.value.set(mood.glowPower, mood.discSize, mood.disc, mood.moon ? 1 : 0);
  uniforms.uFog.value.set(mood.fog[0], mood.fog[1], mood.fog[2], mood.mist);
  uniforms.uSky.value.set(mood.skyHeight, mood.stars, mood.rays, mood.nebula);
  uniforms.uSeed.value = (seed % 97) * 1.37;

  // Most of the sky light casts shadows; the rest stands for what bounces around and reaches every corner
  const open = mood.skyShadow ?? 0.72;
  scene.add(new THREE.HemisphereLight(new THREE.Color(...rgb(mood.sky)), new THREE.Color(...rgb(mood.ground)), mood.ambient * (1 - open * 0.62)));
  const moveSky = createSkyLight(scene, {
    sky: rgb(mood.sky),
    horizon: rgb(mix(mood.sky, mood.bottom, 0.5)),
    power: mood.ambient * open * 1.25,
    // A room has no wall behind the camera: its light comes in from there
    axis: mood.indoor ? [0, 0.7, 1] : [0, 1, 0.25],
    target: [0, 0, -12],
    reach: 32,
    mapSize: 1024,
  });

  const key = new THREE.DirectionalLight(new THREE.Color(...rgb(mood.key)), mood.keyPower);
  // Same side as the key light of the characters, whatever the focus: their shadows must agree
  const from = new THREE.Vector3(mood.keyFrom[0],mood.keyFrom[1], mood.keyFrom[2]).normalize();
  key.target.position.set(0, 0, -12);
  key.position.copy(key.target.position).addScaledVector(from, 60);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -26, near: 5, far: 120 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  key.shadow.radius = 1;
  scene.add(key, key.target);

  // Soft light from the side of the hero's back: an edge on every block
  const rim = new THREE.DirectionalLight(new THREE.Color(...mul(mood.glow, 1)), mood.rimPower ?? 0.5);
  rim.position.set(focusNdc * 14, 9, -24);
  scene.add(rim);
  return [moveSky, createSoftSun(key, mood.sunSize ?? 0.045)];
}
