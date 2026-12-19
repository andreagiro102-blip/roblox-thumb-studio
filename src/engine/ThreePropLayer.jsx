import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

function createGlossyMat(color, { metalness = 0.28, roughness = 0.16, emissive = '#000000', emissiveIntensity = 0, clearcoat = 0.9 } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness,
    roughness,
    emissive,
    emissiveIntensity,
    clearcoat,
    clearcoatRoughness: 0.08,
  });
}

function createEggTexture(baseHex, spotHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, baseHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Stylized Roblox simulator spots & lightning zig-zag band
  ctx.fillStyle = spotHex;
  const spots = [
    [90, 140, 42], [220, 105, 32], [370, 160, 46], [450, 290, 38],
    [130, 320, 50], [285, 250, 44], [340, 390, 36], [60, 420, 28],
    [220, 430, 34], [440, 110, 26],
  ];
  for (const [x, y, r] of spots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy gold crack accent line
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 275);
  for (let x = 0; x <= 512; x += 64) {
    ctx.lineTo(x, 275 + (x % 128 === 0 ? -18 : 18));
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMythicSword(group, { primary, accent, secondary, metalness }) {
  const bladeMat = createGlossyMat(primary, {
    metalness: Math.min(1, metalness + 0.35),
    roughness: 0.12,
    emissive: primary,
    emissiveIntensity: 0.9,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: primary,
    emissiveIntensity: 2.4,
    roughness: 0.05,
  });
  const goldMat = createGlossyMat(accent, { metalness: 0.92, roughness: 0.15 });
  const gripMat = createGlossyMat('#18181b', { metalness: 0.15, roughness: 0.65, clearcoat: 0.2 });

  // Main angled broad/katana blade
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.1, 0.11), bladeMat);
  blade.position.y = 1.05;
  group.add(blade);

  // Glowing energy core strip down the center
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.95, 0.14), edgeMat);
  core.position.y = 1.02;
  group.add(core);

  // Tapered tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 4), bladeMat);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1, 1, 0.32);
  tip.position.y = 2.96;
  group.add(tip);

  // Ornate winged crossguard
  const guard = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.34), goldMat);
  guard.position.y = -0.52;
  group.add(guard);

  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), goldMat);
  leftWing.rotation.z = Math.PI / 2 + 0.3;
  leftWing.position.set(-0.85, -0.42, 0);
  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 4), goldMat);
  rightWing.rotation.z = -Math.PI / 2 - 0.3;
  rightWing.position.set(0.85, -0.42, 0);
  group.add(leftWing, rightWing);

  // Center jewel in crossguard
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    createGlossyMat(secondary, { emissive: secondary, emissiveIntensity: 1.8, roughness: 0.05 })
  );
  gem.position.set(0, -0.52, 0.18);
  group.add(gem);

  // Handle & pommel
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.05, 14), gripMat);
  grip.position.y = -1.16;
  group.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
  pommel.position.y = -1.78;
  group.add(pommel);

  // Orbiting anime slash aura ring
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.055, 12, 64, Math.PI * 1.4),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85 })
  );
  aura.position.y = 0.9;
  aura.rotation.set(0.9, 0.4, 0.5);
  group.add(aura);

  group.rotation.z = -0.45;
}

function buildPetEgg(group, { primary, accent, secondary }) {
  const tex = createEggTexture(primary, accent);
  const eggGeo = new THREE.SphereGeometry(1.25, 42, 36);
  // Morph sphere into classic cute tall Roblox simulator egg silhouette
  const pos = eggGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + 1.25) / 2.5;
    const taper = 1.06 - t * 0.24;
    pos.setXYZ(i, x * taper, y * 1.24, z * taper);
  }
  eggGeo.computeVertexNormals();

  const egg = new THREE.Mesh(
    eggGeo,
    new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.12,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  group.add(egg);

  // Golden stand nest ring
  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.16, 16, 48),
    createGlossyMat(accent, { metalness: 0.92, roughness: 0.16 })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -1.25;
  group.add(baseRing);

  // Floating mythic crown halo on top
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.075, 14, 48),
    createGlossyMat(secondary, { emissive: secondary, emissiveIntensity: 1.8, metalness: 0.5 })
  );
  halo.rotation.x = Math.PI / 2 - 0.15;
  halo.position.y = 1.72;
  group.add(halo);
}

function buildBlockyPet(group, { primary, accent, secondary, isDragon }) {
  const bodyMat = createGlossyMat(primary, { metalness: 0.18, roughness: 0.16, clearcoat: 1 });
  const accentMat = createGlossyMat(accent, { metalness: 0.4, roughness: 0.18, emissive: accent, emissiveIntensity: 0.35 });
  const eyeWhite = createGlossyMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4, roughness: 0.05 });
  const pupilMat = createGlossyMat('#090b12', { roughness: 0.08 });

  // Classic Roblox Pet Simulator chunky cube body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.85, 1.95), bodyMat);
  group.add(body);

  // Cute contrasting belly patch
  const belly = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 0.14), accentMat);
  belly.position.set(0, -0.32, 0.96);
  group.add(belly);

  // Big expressive glossy eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.12), pupilMat);
    eye.position.set(side * 0.46, 0.24, 0.98);
    group.add(eye);

    const glint = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), eyeWhite);
    glint.position.set(side * 0.46 + 0.09, 0.34, 1.04);
    group.add(glint);

    // Stubby cube feet
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.52), accentMat);
    foot.position.set(side * 0.56, -1.06, 0.35);
    group.add(foot);
  }

  // Cute snout / mouth block
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.24), accentMat);
  snout.position.set(0, -0.08, 1.05);
  group.add(snout);

  if (isDragon) {
    // Dragon horns & glowing wings
    const hornMat = createGlossyMat(accent, { metalness: 0.85, roughness: 0.15 });
    const wingMat = createGlossyMat(secondary, { emissive: secondary, emissiveIntensity: 0.95, roughness: 0.14 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 5), hornMat);
      horn.position.set(side * 0.58, 1.25, 0.15);
      horn.rotation.z = -side * 0.28;
      horn.rotation.x = -0.2;
      group.add(horn);

      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.16), wingMat);
      wing.position.set(side * 1.45, 0.32, -0.25);
      wing.rotation.z = side * 0.34;
      wing.rotation.y = -side * 0.35;
      group.add(wing);
    }
    // Back spikes
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 4), hornMat);
      spike.position.set(0, 1.05, -0.45 + i * 0.42);
      group.add(spike);
    }
  } else {
    // Cat ears + whiskers + cute tail
    const innerEar = createGlossyMat(secondary, { roughness: 0.3 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.72, 4), bodyMat);
      ear.rotation.y = Math.PI / 4;
      ear.position.set(side * 0.64, 1.22, 0.1);
      group.add(ear);

      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 4), innerEar);
      earIn.rotation.y = Math.PI / 4;
      earIn.position.set(side * 0.64, 1.18, 0.24);
      group.add(earIn);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), accentMat);
    tail.position.set(0, -0.2, -1.25);
    tail.rotation.x = -0.55;
    group.add(tail);
  }
}

function buildTreasureChest(group, { primary, accent, secondary }) {
  const woodMat = createGlossyMat(primary || '#7c3f1d', { metalness: 0.15, roughness: 0.42, clearcoat: 0.4 });
  const goldMat = createGlossyMat(accent || '#fbbf24', { metalness: 0.94, roughness: 0.14 });
  const gemMat = createGlossyMat(secondary || '#22c55e', {
    emissive: secondary || '#10b981',
    emissiveIntensity: 1.7,
    roughness: 0.06,
  });

  // Base box
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 1.65), woodMat);
  base.position.y = -0.45;
  group.add(base);

  // Gold straps & trim
  for (const sx of [-1.05, 0, 1.05]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 1.74), goldMat);
    strap.position.set(sx, -0.45, 0);
    group.add(strap);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.22), goldMat);
  lock.position.set(0, 0.02, 0.88);
  group.add(lock);

  // Open curved lid tilted back
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.18, -0.82);
  lidGroup.rotation.x = -0.78;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 2.35, 16, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.82);
  lidGroup.add(lid);
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.18, 1.7), goldMat);
  lidBand.position.set(0, 0.05, 0.82);
  lidGroup.add(lidBand);
  group.add(lidGroup);

  // Overflowing glowing gems & gold nuggets inside
  const coords = [
    [-0.6, 0.35, 0.1, 0.36], [0, 0.52, 0, 0.45], [0.65, 0.38, 0.12, 0.34],
    [-0.3, 0.45, 0.42, 0.28], [0.35, 0.42, -0.22, 0.3], [0, 0.92, 0.15, 0.32],
  ];
  for (const [gx, gy, gz, s] of coords) {
    const g = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), gemMat);
    g.position.set(gx, gy, gz);
    g.rotation.set(gx, gy * 2, gz);
    group.add(g);
  }
}

function buildDominusCrown(group, { primary, accent, secondary }) {
  const goldMat = createGlossyMat(accent || '#fbbf24', { metalness: 0.95, roughness: 0.12 });
  const bodyMat = createGlossyMat(primary || '#f8fafc', { metalness: 0.35, roughness: 0.18 });
  const gemMat = createGlossyMat(secondary || '#38bdf8', {
    emissive: secondary || '#00d8ff',
    emissiveIntensity: 2.0,
    roughness: 0.05,
  });

  // Base royal band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.05, 0.65, 24), goldMat);
  band.position.y = -0.35;
  group.add(band);

  // Velvet/matte inner dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.02, 24, 18), bodyMat);
  dome.position.y = 0.05;
  group.add(dome);

  // 6 dramatic tall crown spikes with glowing jewels
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.25, 4), goldMat);
    spike.position.set(Math.cos(a) * 1.12, 0.52, Math.sin(a) * 1.12);
    spike.rotation.z = -Math.cos(a) * 0.2;
    spike.rotation.x = Math.sin(a) * 0.2;
    group.add(spike);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), gemMat);
    orb.position.set(Math.cos(a) * 1.26, 1.2, Math.sin(a) * 1.26);
    group.add(orb);
  }

  // Center front medallion gem
  const heroGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), gemMat);
  heroGem.position.set(0, -0.32, 1.18);
  group.add(heroGem);
}

function buildGemCluster(group, { primary, accent, secondary }) {
  const matA = createGlossyMat(primary, { emissive: primary, emissiveIntensity: 1.1, roughness: 0.05, metalness: 0.2 });
  const matB = createGlossyMat(accent, { emissive: accent, emissiveIntensity: 1.0, roughness: 0.05, metalness: 0.25 });
  const matC = createGlossyMat(secondary, { emissive: secondary, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.25 });

  const specs = [
    [0, 0.2, 0, 0.72, 2.6, 0, 0, matA],
    [-0.85, -0.1, 0.25, 0.52, 1.9, 0.35, 0.2, matB],
    [0.88, -0.05, -0.15, 0.55, 2.0, -0.38, -0.15, matC],
    [0.25, -0.35, 0.78, 0.44, 1.45, -0.18, 0.42, matB],
    [-0.45, -0.35, -0.72, 0.48, 1.6, 0.24, -0.4, matA],
  ];
  for (const [x, y, z, r, h, rz, rx, mat] of specs) {
    const shard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, r, h, 6), mat);
    shard.position.set(x, y, z);
    shard.rotation.set(rx, x * 2, rz);
    group.add(shard);
  }
}

function buildMysteryCrate(group, { primary, accent, secondary }) {
  const frameMat = createGlossyMat('#18181b', { metalness: 0.82, roughness: 0.22 });
  const panelMat = createGlossyMat(primary, { metalness: 0.35, roughness: 0.2, clearcoat: 0.9 });
  const glowMat = createGlossyMat(accent, { emissive: accent, emissiveIntensity: 2.2, roughness: 0.08 });

  const core = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), panelMat);
  group.add(core);

  // Heavy sci-fi corner bumpers & edge bars
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 2.16), frameMat);
      barZ.position.set(sx * 0.96, sy * 0.96, 0);
      group.add(barZ);

      const barX = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.26, 0.26), frameMat);
      barX.position.set(0, sy * 0.96, sx * 0.96);
      group.add(barX);

      const barY = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.16, 0.26), frameMat);
      barY.position.set(sx * 0.96, 0, sy * 0.96);
      group.add(barY);
    }
  }

  // Glowing front & side energy rings
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.1, 14, 32), glowMat);
  ring.position.set(0, 0, 1.0);
  group.add(ring);

  const centerGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    createGlossyMat(secondary, { emissive: secondary, emissiveIntensity: 2.2 })
  );
  centerGem.position.set(0, 0, 1.05);
  group.add(centerGem);
}

function buildTrophyCup(group, { accent, secondary }) {
  const goldMat = createGlossyMat(accent || '#fbbf24', { metalness: 0.96, roughness: 0.12 });
  const baseMat = createGlossyMat('#18181b', { metalness: 0.4, roughness: 0.25 });
  const starMat = createGlossyMat(secondary || '#ffffff', { emissive: accent || '#fbbf24', emissiveIntensity: 1.3 });

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 1.5), baseMat);
  pedestal.position.y = -1.35;
  group.add(pedestal);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.95, 20), goldMat);
  stem.position.y = -0.65;
  group.add(stem);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.45, 1.55, 28), goldMat);
  bowl.position.y = 0.52;
  group.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.1, 14, 48), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.28;
  group.add(rim);

  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 12, 28, Math.PI), goldMat);
    handle.position.set(side * 0.95, 0.65, 0);
    handle.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(handle);
  }

  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), starMat);
  badge.position.set(0, 0.56, 0.82);
  group.add(badge);
}

function fitObjectToStudio(obj, targetSize = 2.8) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const s = targetSize / maxDim;
  obj.scale.multiplyScalar(s);
  obj.position.sub(center.multiplyScalar(s));
}

export function ThreePropLayer({ layer }) {
  const canvasRef = useRef(null);
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setLoadErr('');

    const w = Math.max(128, Math.min(1024, Math.round(layer.width || 560)));
    const h = Math.max(128, Math.min(1024, Math.round(layer.height || 560)));

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setSize(w, h, false);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = Number(layer.exposure ?? 1.32);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    const zoom = Math.max(0.45, Math.min(2.4, Number(layer.zoom ?? 1.05)));
    camera.position.set(0, 0.35, 6.2 / zoom);
    camera.lookAt(0, 0, 0);

    // 3-Point Studio Rim Lighting
    scene.add(new THREE.AmbientLight('#ffffff', 0.55));
    const key = new THREE.DirectionalLight('#fff8ed', 2.4);
    key.position.set(5, 7, 6);
    scene.add(key);

    const rim1 = new THREE.PointLight(layer.rimLightColor || layer.primaryColor || '#38e8ff', 42, 18, 1.4);
    rim1.position.set(-4.5, 2.5, -2.5);
    scene.add(rim1);

    const rim2 = new THREE.PointLight(layer.accentColor || '#facc15', 34, 18, 1.4);
    rim2.position.set(4.8, -1.5, 2.5);
    scene.add(rim2);

    const root = new THREE.Group();
    root.rotation.set(
      Number(layer.pitch ?? 0.22),
      Number(layer.yaw ?? 0.48),
      Number(layer.roll ?? 0)
    );
    scene.add(root);

    let disposed = false;
    const renderNow = () => {
      if (!disposed) renderer.render(scene, camera);
    };

    const cfg = {
      primary: layer.primaryColor || '#38bdf8',
      accent: layer.accentColor || '#facc15',
      secondary: layer.secondaryColor || '#a855f7',
      metalness: Number(layer.metalness ?? 0.35),
    };

    const propType = layer.propType || 'pet-dragon';

    if (propType === 'custom-model' && layer.modelUrl) {
      const fmt = (layer.modelFormat || (layer.modelUrl.endsWith('.obj') ? 'obj' : 'glb')).toLowerCase();
      if (fmt === 'obj') {
        const loader = new OBJLoader();
        loader.load(
          layer.modelUrl,
          (obj) => {
            if (disposed) return;
            const fallbackMat = createGlossyMat(cfg.primary, { metalness: cfg.metalness, roughness: 0.24 });
            obj.traverse((child) => {
              if (child.isMesh && !child.material) child.material = fallbackMat;
            });
            fitObjectToStudio(obj, 3.0);
            root.add(obj);
            renderNow();
          },
          undefined,
          () => {
            if (!disposed) setLoadErr('Errore caricamento modello .OBJ');
          }
        );
      } else {
        const loader = new GLTFLoader();
        loader.load(
          layer.modelUrl,
          (gltf) => {
            if (disposed) return;
            const obj = gltf.scene || gltf.scenes?.[0];
            if (obj) {
              fitObjectToStudio(obj, 3.0);
              root.add(obj);
              renderNow();
            }
          },
          undefined,
          () => {
            if (!disposed) setLoadErr('Errore caricamento modello .GLB/.GLTF');
          }
        );
      }
    } else {
      if (propType === 'mythic-sword') buildMythicSword(root, cfg);
      else if (propType === 'pet-egg') buildPetEgg(root, cfg);
      else if (propType === 'pet-cat') buildBlockyPet(root, { ...cfg, isDragon: false });
      else if (propType === 'treasure-chest') buildTreasureChest(root, cfg);
      else if (propType === 'dominus-crown') buildDominusCrown(root, cfg);
      else if (propType === 'gem-cluster') buildGemCluster(root, cfg);
      else if (propType === 'mystery-crate') buildMysteryCrate(root, cfg);
      else if (propType === 'trophy-cup') buildTrophyCup(root, cfg);
      else buildBlockyPet(root, { ...cfg, isDragon: true });
      renderNow();
    }

    return () => {
      disposed = true;
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            m.map?.dispose?.();
            m.dispose?.();
          }
        }
      });
      envRT.dispose();
      renderer.dispose();
    };
  }, [
    layer.width,
    layer.height,
    layer.propType,
    layer.primaryColor,
    layer.accentColor,
    layer.secondaryColor,
    layer.yaw,
    layer.pitch,
    layer.roll,
    layer.zoom,
    layer.metalness,
    layer.exposure,
    layer.rimLightColor,
    layer.modelUrl,
    layer.modelFormat,
  ]);

  const filters = [];
  if (layer.rimLightColor && layer.rimLightSize > 0) {
    filters.push(`drop-shadow(0 0 ${layer.rimLightSize}px ${layer.rimLightColor})`);
  }
  if (layer.shadow?.enabled) {
    filters.push(
      `drop-shadow(${layer.shadow.offsetX || 0}px ${layer.shadow.offsetY || 18}px ${
        layer.shadow.blur || 28
      }px ${layer.shadow.color || 'rgba(0,0,0,0.68)'})`
    );
  }

  if (loadErr) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          border: '2px dashed rgba(248,113,113,0.5)',
          borderRadius: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fca5a5',
          fontSize: 18,
          fontFamily: 'Inter, sans-serif',
          background: 'rgba(15,23,42,0.55)',
          padding: 16,
          textAlign: 'center',
        }}
      >
        {loadErr}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        filter: filters.length ? filters.join(' ') : undefined,
      }}
    />
  );
}
