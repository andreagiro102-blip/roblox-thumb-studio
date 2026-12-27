/**
 * Offline-style render: the same picture is drawn many times, each time with the sun, the sky, the lens and the pixel
 * grid moved a little, and the results are averaged.
 *
 * One pass of a rasterizer has hard shadows and no sky occlusion. The average of a few dozen has soft shadows that
 * widen with distance, real ambient occlusion, a real depth of field and clean edges, all from the same scene.
 * The positions come from a fixed sequence, so the same scene always gives the same pixels.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Radical inverse: well spread points without clumps. */
function halton(index, base) {
  let f = 1;
  let r = 0;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    f /= base;
    r += f * (i % base);
  }
  return r;
}

function onDisc(i, count) {
  const r = Math.sqrt((i + 0.5) / count);
  const a = i * 2.399963;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/**
 * A sky that casts shadows. Every pass lights the scene from one direction of the hemisphere around `axis`.
 * `power` is the light received by a surface that faces the axis with nothing in the way.
 */
export function createSkyLight(scene, { sky, horizon, power, axis = [0, 1, 0], target = [0, 0, 0], reach = 30, mapSize = 1024, distance = 60 }) {
  const light = new THREE.DirectionalLight('#ffffff', 0);
  light.target.position.set(...target);
  light.castShadow = true;
  light.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: distance * 2 });
  light.shadow.bias = -0.0008;
  light.shadow.normalBias = reach * 0.0025;
  scene.add(light, light.target);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...axis).normalize());
  const [top, low] = [new THREE.Color(...[sky].flat()), new THREE.Color(...[horizon].flat())];
  const dir = new THREE.Vector3();
  return (i, count) => {
    // Evenly over the hemisphere; the last degrees above the horizon only make long streaks
    const y = 0.06 + 0.94 * ((i + 0.5) / count);
    const a = halton(i + 1, 2) * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    dir.set(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(turn);
    light.position.copy(light.target.position).addScaledVector(dir, distance);
    light.color.copy(low).lerp(top, Math.pow(y, 0.6));
    light.intensity = power * 2;
  };
}

/** Gives a directional light the width of a real source: `size` is its radius seen from the subject, in radians. */
export function createSoftSun(light, size) {
  const base = light.position.clone().sub(light.target.position);
  const dist = base.length();
  const side = new THREE.Vector3().crossVectors(base, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(side, base).normalize();
  return (i, count) => {
    // Another order than the lens, or blur and shadow would move together
    const [x, y] = onDisc((i * 7) % count, count);
    light.position.copy(light.target.position).add(base).addScaledVector(side, x * size * dist).addScaledVector(up, y * size * dist);
  };
}

const ADD = {
  uniforms: { tColor: { value: null }, uWeight: { value: 1 }, uClamp: { value: 6 } },
  vertexShader: VERTEX,
  // A single white-hot pixel would leave a jagged edge even after the average
  fragmentShader: 'uniform sampler2D tColor; uniform float uWeight, uClamp; varying vec2 vUv; void main() { vec4 c = texture2D(tColor, vUv); gl_FragColor = vec4(min(c.rgb, vec3(uClamp)), c.a) * uWeight; }',
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  blendEquation: THREE.AddEquation,
  depthTest: false,
  depthWrite: false,
  transparent: true,
};

export class AccumulationPass {
  constructor(width, height) {
    this.sample = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 0 });
    this.sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false });
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial(ADD));
  }

  /**
   * Returns the texture with the average, linear and premultiplied. `movers` are called before each pass with
   * (index, count); `lens` is { radius, focus } in world units.
   */
  render(renderer, scene, camera, { samples = 32, movers = [], lens = null, clearAlpha = 1 } = {}) {
    const { width, height } = this.sample;
    const projection = camera.projectionMatrix.clone();
    const position = camera.position.clone();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.sum);
    renderer.clear();
    renderer.setClearColor(0x000000, clearAlpha);
    this.quad.material.uniforms.tColor.value = this.sample.texture;
    this.quad.material.uniforms.uWeight.value = 1 / samples;
    for (let i = 0; i < samples; i++) {
      for (const move of movers) move(i, samples);
      const e = camera.projectionMatrix.copy(projection).elements;
      e[8] += ((halton(i + 1, 2) - 0.5) * 2) / width;
      e[9] += ((halton(i + 1, 3) - 0.5) * 2) / height;
      if (lens?.radius > 0) {
        const [x, y] = onDisc(i, samples);
        const [dx, dy] = [x * lens.radius, y * lens.radius];
        camera.position.copy(position).addScaledVector(right, dx).addScaledVector(up, dy);
        // Slides the picture back so that the plane in focus stays still
        e[8] -= (e[0] * dx) / lens.focus;
        e[9] -= (e[5] * dy) / lens.focus;
      }
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
      renderer.setRenderTarget(this.sample);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(this.sum);
      this.quad.render(renderer);
    }
    camera.position.copy(position);
    camera.projectionMatrix.copy(projection);
    camera.projectionMatrixInverse.copy(projection).invert();
    camera.updateMatrixWorld();
    renderer.setRenderTarget(null);
    renderer.autoClear = autoClear;
    return this.sum.texture;
  }

  dispose() {
    this.sample.dispose();
    this.sum.dispose();
    this.quad.material.dispose();
    this.quad.dispose();
  }
}
