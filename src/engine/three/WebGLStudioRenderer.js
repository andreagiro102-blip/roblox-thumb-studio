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
import { WorldScenePass } from './WorldScenePass.js';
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
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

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
    this.worldPass = new WorldScenePass(w, h);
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
    this.worldPass.configure({ blur: options.blur ?? 0, blurRange: options.blurRange, ao: options.ao ?? 1 });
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
    renderer.setClearColor(0x000000, 0);
    renderer.toneMappingExposure = Number(options.exposure ?? 1.32);
    // ACES bleaches saturated colours; 'neutral' keeps the skin and clothes the user picked
    renderer.toneMapping = options.toneMapping === 'neutral' ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;

    // Pass 1: Clean alpha render of the subject
    renderer.clear();
    renderer.render(scene, camera);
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
      this.roomEnvRT?.dispose?.();
      this.studioEnvRT?.dispose?.();
      this.renderer?.dispose?.();
    } catch {}
    this.composer = null;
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
