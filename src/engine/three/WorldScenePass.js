/**
 * First pass of a world render: draws the scene with MSAA and keeps its depth, then adds contact shading in the
 * creases and a soft depth of field on what is far.
 *
 * The shading is computed at half size with a 2x2 pattern of sample directions; the last step averages exactly
 * 2x2 of those pixels, so the pattern cancels out instead of showing up as a woven texture.
 */
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DISTANCE = /* glsl */ `
  uniform sampler2D tDepth;
  uniform vec2 uTexel, uClip;
  varying vec2 vUv;
  float dist(vec2 uv) {
    float z = texture2D(tDepth, uv).x;
    return uClip.x * uClip.y / (uClip.y - z * (uClip.y - uClip.x));
  }
`;

const shared = () => ({ tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uClip: { value: new THREE.Vector2(0.1, 200) } });
const quadMaterial = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });

const AO_FRAGMENT = /* glsl */ `
  ${DISTANCE}
  uniform float uScale;
  void main() {
    float d = dist(vUv);
    float occ = 0.0;
    if (d < 60.0) {
      float r = clamp(uScale * 0.85 / d, 3.0, 90.0);
      vec2 cell = mod(floor(gl_FragCoord.xy), 2.0);
      float spin = (cell.x + cell.y * 2.0) * 0.7854 / 2.0;
      for (int i = 0; i < 8; i++) {
        float a = spin + float(i) * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * r * sqrt((float(i) + 0.6) / 8.0) * uTexel;
        // Opposite samples: a flat slope cancels out, only creases darken
        float g = d - (dist(vUv + o) + dist(vUv - o)) * 0.5;
        occ += smoothstep(0.02, 0.4, g) * smoothstep(2.4, 0.8, g);
      }
      occ *= (1.0 - smoothstep(35.0, 60.0, d)) / 8.0;
    }
    gl_FragColor = vec4(occ, 0.0, 0.0, 1.0);
  }
`;

const FINISH_FRAGMENT = /* glsl */ `
  ${DISTANCE}
  uniform sampler2D tColor, tAo;
  uniform vec2 uRange;
  uniform float uBlur, uAo;
  void main() {
    vec3 col = texture2D(tColor, vUv).rgb;
    float radius = uBlur * smoothstep(uRange.x, uRange.y, dist(vUv));
    if (radius > 0.6) {
      float total = 1.0;
      for (int i = 1; i <= 14; i++) {
        float a = float(i) * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * sqrt(float(i) / 14.0) * radius * uTexel;
        // Near objects must not bleed into the blurred distance
        float w = smoothstep(uRange.x * 0.8, uRange.x * 1.15, dist(vUv + o)) + 0.001;
        col += texture2D(tColor, vUv + o).rgb * w;
        total += w;
      }
      col /= total;
    }
    float occ = 0.0;
    for (int i = 0; i < 4; i++) occ += texture2D(tAo, vUv + (vec2(float(i / 2), mod(float(i), 2.0)) * 2.0 - 1.0) * uTexel).r;
    col *= 1.0 - uAo * 0.62 * occ * 0.25;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export class WorldScenePass extends Pass {
  constructor(width, height) {
    super();
    this.scene = null;
    this.camera = null;
    this.target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(width, height) });
    this.aoTarget = new THREE.WebGLRenderTarget(Math.ceil(width / 2), Math.ceil(height / 2), { depthBuffer: false });
    // Pixels covered by one world unit at distance 1
    this.aoMaterial = quadMaterial({ ...shared(), uScale: { value: 1 } }, AO_FRAGMENT);
    // uBlur: radius in pixels at infinity; uRange: distances where the blur starts and is complete
    this.finishMaterial = quadMaterial({ ...shared(), tColor: { value: null }, tAo: { value: this.aoTarget.texture }, uRange: { value: new THREE.Vector2(16, 60) }, uBlur: { value: 0 }, uAo: { value: 1 } }, FINISH_FRAGMENT);
    this.quad = new FullScreenQuad(this.finishMaterial);
  }

  configure({ blur = 0, blurRange = [16, 60], ao = 1 }) {
    const u = this.finishMaterial.uniforms;
    u.uBlur.value = blur;
    u.uRange.value.set(...blurRange);
    u.uAo.value = ao;
  }

  setSize(width, height) {
    this.target.setSize(width, height);
    this.aoTarget.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
  }

  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    for (const { uniforms: u } of [this.aoMaterial, this.finishMaterial]) {
      u.tDepth.value = this.target.depthTexture;
      u.uTexel.value.set(1 / this.target.width, 1 / this.target.height);
      u.uClip.value.set(this.camera.near, this.camera.far);
    }
    this.aoMaterial.uniforms.uScale.value = this.target.height * 0.5 * this.camera.projectionMatrix.elements[5];
    this.finishMaterial.uniforms.tColor.value = this.target.texture;

    this.quad.material = this.aoMaterial;
    renderer.setRenderTarget(this.aoTarget);
    this.quad.render(renderer);
    this.quad.material = this.finishMaterial;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.aoTarget.dispose();
    this.aoMaterial.dispose();
    this.finishMaterial.dispose();
    this.quad.dispose();
  }
}
