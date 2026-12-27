/**
 * BloxThumb Studio v6 — Shared Offscreen WebGL Studio Renderer with HDR Bloom
 *
 * Solves two major architectural limitations of per-layer WebGLRenderer instances:
 * 1. Browser WebGL context limit (8-16 contexts) — now unlimited 3D worlds, 3D avatars,
 *    and 3D props can coexist simultaneously without losing contexts or black canvases.
 * 2. True Blender/Roblox GFX post-processing — EffectComposer + UnrealBloomPass +
 *    custom atmospheric vignette/chromatic shader + ACES Filmic tone mapping +
 *    studio softbox PMREM reflections.
 *
 * Supports both:
 * - Opaque World rendering (full HDR Bloom + ACES + Cinematic Post Shader)
 * - Transparent Alpha Subject rendering (for 3D Avatars & 3D Props with true HDR
 *   additive bloom halos composited cleanly onto transparent 2D canvases!)
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { AccumulationPass } from './AccumulationPass.js';
import { bloomBlur } from '../../../shared/layerBleed.js';

const CINEMATIC_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.28 },
    uChromatic: { value: 0.0012 },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.04 },
    uWarmth: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uWarmth;
    varying vec2 vUv;

    void main() {
      vec2 center = vUv - 0.5;
      float dist = length(center);

      // Subtle radial chromatic aberration stronger near screen edges
      vec2 shift = center * dist * uChromatic;
      float r = texture2D(tDiffuse, vUv + shift).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - shift).b;
      float a = texture2D(tDiffuse, vUv).a;
      vec3 col = vec3(r, g, b);

      // Gentle temperature shift
      col.r *= (1.0 + uWarmth * 0.14);
      col.b *= (1.0 - uWarmth * 0.14);

      // Saturation boost
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // S-curve contrast around mid-grey
      col = (col - 0.5) * uContrast + 0.5;

      // Smooth radial vignette
      float vig = smoothstep(0.95, 0.25, dist * (1.0 + uVignette * 0.85));
      col *= mix(1.0, vig, uVignette);

      gl_FragColor = vec4(max(col, 0.0), a);
    }
  `,
};

const QUAD_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** First step of the world pipeline: the averaged render, handed to bloom and grading. */
class AccumulatedScenePass extends Pass {
  constructor(width, height) {
    super();
    this.accumulation = new AccumulationPass(width, height);
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: 'uniform sampler2D tColor; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tColor, vUv).rgb, 1.0); }',
      depthTest: false,
      depthWrite: false,
    }));
    this.scene = null;
    this.camera = null;
    this.options = {};
  }

  render(renderer, writeBuffer) {
    this.quad.material.uniforms.tColor.value = this.accumulation.render(renderer, this.scene, this.camera, this.options);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.accumulation.dispose();
    this.quad.material.dispose();
    this.quad.dispose();
  }
}

/** Tone curve and gamma of a subject on a transparent background. Same curve as the worlds: they must match. */
const SUBJECT_FINISH = {
  uniforms: { tColor: { value: null }, uExposure: { value: 1 } },
  vertexShader: QUAD_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D tColor;
    uniform float uExposure;
    varying vec2 vUv;
    // Khronos PBR neutral: keeps the colours the user picked, rolls off only the highlights
    vec3 neutral(vec3 c) {
      float x = min(c.r, min(c.g, c.b));
      float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= offset;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < 0.76) return c;
      float d = 0.24;
      float newPeak = 1.0 - d * d / (peak + d - 0.76);
      c *= newPeak / peak;
      float g = 1.0 - 1.0 / (0.15 * (peak - newPeak) + 1.0);
      return mix(c, vec3(newPeak), g);
    }
    void main() {
      vec4 t = texture2D(tColor, vUv);
      if (t.a < 0.002) { gl_FragColor = vec4(0.0); return; }
      vec3 c = clamp(neutral(t.rgb / t.a * uExposure), 0.0, 1.0);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      float a = min(t.a, 1.0);
      gl_FragColor = vec4(c * a, a);
    }
  `,
  depthTest: false,
  depthWrite: false,
};

/** Passes averaged for a picture. Without a graphics card each one costs a hundred times more. */
const SAMPLES = { world: 40, subject: 32 };
const SOFTWARE_SAMPLES = { world: 20, subject: 18 };
const DRAFT_SAMPLES = { world: 6, subject: 5 };

/**
 * Builds a rich multi-softbox studio environment scene for glossy clearcoat reflections
 * (much cleaner highlights on Roblox plastic & metallic edges than plain grey rooms).
 */
function buildStudioSoftboxScene() {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c1020');

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const panels = [
    // Overhead warm-white main studio softbox
    { pos: [0, 8, 2], rot: [Math.PI / 2, 0, 0], scale: [12, 8, 1], color: '#ffffff', intensity: 3.4 },
    // Left cool cyan rim softbox
    { pos: [-9, 3, -1], rot: [0, Math.PI / 2, 0], scale: [10, 7, 1], color: '#7dd3fc', intensity: 2.6 },
    // Right warm gold/magenta accent strip
    { pos: [9, 3.5, 1], rot: [0, -Math.PI / 2, 0], scale: [9, 6, 1], color: '#fde68a', intensity: 2.4 },
    // Back dramatic rim bar
    { pos: [0, 5, -9], rot: [0, 0, 0], scale: [14, 3.5, 1], color: '#e0f2fe', intensity: 2.8 },
    // Ground subtle bounce card
    { pos: [0, -6, 0], rot: [-Math.PI / 2, 0, 0], scale: [16, 16, 1], color: '#1e293b', intensity: 0.75 },
  ];

  for (const p of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
  }

  return envScene;
}

class SharedWebGLStudio {
  constructor() {
    this.renderer = null;
    this.canvas = null;
    this.roomEnvRT = null;
    this.studioEnvRT = null;
    this.composer = null;
    this.worldPass = null;
    this.subjectPass = null;
    this.subjectSize = '';
    this.subjectQuad = null;
    this.software = false;
    this.bloomPass = null;
    this.postPass = null;
    this.outputPass = null;
    this.curW = 0;
    this.curH = 0;
    this.composerSize = '';
    this.tempCanvasA = null;
    this.tempCanvasB = null;
    this.contextLost = false;
  }

  ensureInitialized(width, height) {
    const w = Math.max(64, Math.min(2560, Math.round(width || 1280)));
    const h = Math.max(64, Math.min(2560, Math.round(height || 720)));

    if (!this.renderer || this.contextLost) {
      this.dispose();
      this.canvas = document.createElement('canvas');
      this.canvas.width = w;
      this.canvas.height = h;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        // The average of the passes does the antialiasing
        antialias: false,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

      const gl = this.renderer.getContext();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      this.software = /swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''));

      this.canvas.addEventListener(
        'webglcontextlost',
        (e) => {
          e.preventDefault();
          this.contextLost = true;
        },
        false
      );
      this.canvas.addEventListener(
        'webglcontextrestored',
        () => {
          this.contextLost = false;
        },
        false
      );

      // Build cached PMREM environment maps ONCE (huge speedup!)
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();

      const roomEnv = new RoomEnvironment();
      this.roomEnvRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();

      const softboxScene = buildStudioSoftboxScene();
      this.studioEnvRT = pmrem.fromScene(softboxScene, 0.03);
      softboxScene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });

      pmrem.dispose();

      this.curW = 0;
      this.curH = 0;
      this.contextLost = false;
    }

    if (this.curW !== w || this.curH !== h) {
      this.renderer.setSize(w, h, false);
      this.curW = w;
      this.curH = h;
    }

    return { renderer: this.renderer, w, h };
  }

  /** How many passes to average. `draft` is for a picture that will be redrawn in a moment. */
  samples(kind, draft) {
    return (draft ? DRAFT_SAMPLES : this.software ? SOFTWARE_SAMPLES : SAMPLES)[kind];
  }

  /** Post-processing buffers, only for worlds: characters and props never pay for them. */
  ensureComposer(w, h) {
    if (this.composer && this.composerSize === `${w}x${h}`) return;
    this.disposeComposer();
    this.composerSize = `${w}x${h}`;

    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.worldPass = new AccumulatedScenePass(w, h);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.48, 0.55, 0.82);
    this.postPass = new ShaderPass(CINEMATIC_POST_SHADER);
    this.outputPass = new OutputPass();

    this.composer.addPass(this.worldPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.postPass);
    this.composer.addPass(this.outputPass);
  }

  disposeComposer() {
    // The composer frees only its own two buffers, not the ones of its passes
    for (const pass of this.composer?.passes || []) pass.dispose?.();
    this.composer?.dispose?.();
    this.composer = null;
    this.composerSize = '';
  }

  getEnvironment(mode = 'studio') {
    if (!this.renderer) this.ensureInitialized(512, 512);
    return mode === 'room' ? this.roomEnvRT?.texture : this.studioEnvRT?.texture;
  }

  /** What a subject standing at `position` sees around itself: its fill light and its reflections. */
  captureEnvironment(scene, position) {
    this.ensureInitialized(512, 512);
    const toneMapping = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const target = pmrem.fromScene(scene, 0.03, 0.4, 150, { size: 128, position });
    pmrem.dispose();
    this.renderer.toneMapping = toneMapping;
    return target;
  }

  /**
   * Renders an opaque 3D World scene with full HDR UnrealBloomPass + Cinematic Post Shader
   * and blits the result onto targetCanvas.
   */
  renderWorldToCanvas(targetCanvas, scene, camera, options = {}) {
    if (!targetCanvas || !scene || !camera) return false;
    const targetW = Math.max(64, Math.round(options.width || targetCanvas.width || 1920));
    const targetH = Math.max(64, Math.round(options.height || targetCanvas.height || 1080));

    const maxDim = options.maxDim || (options.highRes ? 1920 : 1600);
    const scale = Math.min(1, maxDim / Math.max(targetW, targetH));
    const renderW = Math.max(64, Math.round(targetW * scale));
    const renderH = Math.max(64, Math.round(targetH * scale));

    const { renderer } = this.ensureInitialized(renderW, renderH);

    if (!scene.environment) {
      scene.environment = this.getEnvironment(options.envMode || 'studio');
      scene.environmentIntensity = options.envIntensity ?? 0.55;
    }

    renderer.setClearColor(0x050711, 1);
    renderer.toneMappingExposure = Number(options.exposure ?? 1.25);
    // Same choice as the characters: 'neutral' keeps saturated colours, ACES bleaches them
    renderer.toneMapping = options.toneMapping === 'neutral' ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;

    this.ensureComposer(renderW, renderH);
    this.worldPass.scene = scene;
    this.worldPass.camera = camera;
    this.worldPass.options = { samples: this.samples('world', options.draft), movers: options.movers, lens: options.lens };
    this.bloomPass.enabled = (options.bloomStrength ?? 0.45) > 0.01;
    this.bloomPass.strength = Math.max(0, Math.min(2.2, Number(options.bloomStrength ?? 0.48)));
    this.bloomPass.radius = Math.max(0.1, Math.min(1.2, Number(options.bloomRadius ?? 0.58)));
    this.bloomPass.threshold = Math.max(0.2, Math.min(1.8, Number(options.bloomThreshold ?? 0.78)));

    this.postPass.uniforms.uVignette.value = Number(options.vignette ?? 0.24);
    this.postPass.uniforms.uChromatic.value = Number(options.chromatic ?? 0.0012);
    this.postPass.uniforms.uSaturation.value = Number(options.saturation ?? 1.08);
    this.postPass.uniforms.uContrast.value = Number(options.contrast ?? 1.04);
    this.postPass.uniforms.uWarmth.value = Number(options.warmth ?? 0);

    this.composer.render();
    renderer.setRenderTarget(null);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
      targetCanvas.width = targetW;
      targetCanvas.height = targetH;
    }
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.canvas, 0, 0, targetW, targetH);
    return true;
  }

  /**
   * Renders a transparent-background 3D Subject (3D Posed Avatar or 3D Hero Prop)
   * with crisp alpha AND optional true HDR Bloom halo composited cleanly without
   * black background boxes!
   */
  renderSubjectToCanvas(targetCanvas, scene, camera, options = {}) {
    if (!targetCanvas || !scene || !camera) return false;
    const targetW = Math.max(64, Math.round(options.width || targetCanvas.width || 600));
    const targetH = Math.max(64, Math.round(options.height || targetCanvas.height || 600));

    const maxDim = options.maxDim || (options.highRes ? 1280 : 960);
    const scale = Math.min(1, maxDim / Math.max(targetW, targetH));
    const renderW = Math.max(64, Math.round(targetW * scale));
    const renderH = Math.max(64, Math.round(targetH * scale));

    const { renderer } = this.ensureInitialized(renderW, renderH);

    if (!scene.environment) {
      scene.environment = this.getEnvironment(options.envMode || 'studio');
      scene.environmentIntensity = options.envIntensity ?? 0.92;
    }

    scene.background = null;
    if (!this.subjectPass || this.subjectSize !== `${renderW}x${renderH}`) {
      this.subjectPass?.dispose();
      this.subjectPass = new AccumulationPass(renderW, renderH);
      this.subjectSize = `${renderW}x${renderH}`;
    }
    this.subjectQuad ||= new FullScreenQuad(new THREE.ShaderMaterial(SUBJECT_FINISH));
    const u = this.subjectQuad.material.uniforms;
    u.tColor.value = this.subjectPass.render(renderer, scene, camera, { samples: this.samples('subject', options.draft), movers: options.movers, clearAlpha: 0 });
    u.uExposure.value = Number(options.exposure ?? 1);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    this.subjectQuad.render(renderer);

    if (targetCanvas.width !== targetW || targetCanvas.height !== targetH) {
      targetCanvas.width = targetW;
      targetCanvas.height = targetH;
    }
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return false;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.canvas, 0, 0, targetW, targetH);

    // Pass 2 (Optional HDR Glow Halo): Extract bright emissive regions onto an additive
    // translucent bloom aura using canvas multi-pass blur — preserves 100% crisp alpha!
    const bloomStrength = Number(options.bloomStrength ?? 0.45);
    if (bloomStrength > 0.04) {
      if (!this.tempCanvasA) this.tempCanvasA = document.createElement('canvas');
      const bw = Math.max(64, Math.round(targetW * 0.5));
      const bh = Math.max(64, Math.round(targetH * 0.5));
      this.tempCanvasA.width = bw;
      this.tempCanvasA.height = bh;
      const bctx = this.tempCanvasA.getContext('2d');
      bctx.clearRect(0, 0, bw, bh);
      // Threshold high-luminance specular & emissive peaks via high contrast/brightness filter
      bctx.filter = `contrast(220%) brightness(115%) saturate(165%) blur(${bloomBlur(bloomStrength, options.bloomScale ?? 1)}px)`;
      bctx.drawImage(this.canvas, 0, 0, bw, bh);
      bctx.filter = 'none';
      // Keep the light on the subject when its alpha is about to be outlined: the outline would turn the
      // faint halo into a solid fog
      if (options.bloomInside) {
        bctx.globalCompositeOperation = 'destination-in';
        bctx.drawImage(this.canvas, 0, 0, bw, bh);
        bctx.globalCompositeOperation = 'source-over';
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.65, bloomStrength * 0.52);
      ctx.drawImage(this.tempCanvasA, 0, 0, targetW, targetH);
      ctx.restore();
    }

    return true;
  }

  dispose() {
    try {
      this.disposeComposer();
      this.subjectPass?.dispose();
      this.subjectQuad?.material.dispose();
      this.subjectQuad?.dispose();
      this.roomEnvRT?.dispose?.();
      this.studioEnvRT?.dispose?.();
      this.renderer?.dispose?.();
    } catch {}
    this.composer = null;
    this.subjectPass = null;
    this.subjectQuad = null;
    this.roomEnvRT = null;
    this.studioEnvRT = null;
    this.renderer = null;
    this.canvas = null;
    this.curW = 0;
    this.curH = 0;
  }
}

export const webglStudio = new SharedWebGLStudio();

/**
 * Utility to cleanly dispose all geometries & non-cached materials in a Three.js scene
 * after rendering. Marks cached textures with `userData.cached = true` so shared PBR
 * textures are NEVER disposed prematurely.
 */
export function disposeSceneGraph(root) {
  if (!root) return;
  root.traverse((obj) => {
    // Frees the shadow map: without this every redraw leaked one
    if (obj.isLight) obj.dispose?.();
    if (obj.geometry && !obj.geometry.userData?.cached) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || m.userData?.cached) continue;
        const texKeys = ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'];
        for (const k of texKeys) {
          if (m[k] && !m[k].userData?.cached) {
            m[k].dispose?.();
          }
        }
        m.dispose?.();
      }
    }
  });
}
