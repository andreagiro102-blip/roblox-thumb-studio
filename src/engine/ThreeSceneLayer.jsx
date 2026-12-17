import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createSeededRandom(seed = 42) {
  let s = Math.abs(Math.floor(seed)) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createRobloxStudTextures(baseHex = '#2a3346', accentHex = '#3b4a68') {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle plastic tile seam
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  const cells = 2;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const cx = (gx + 0.5) * step;
      const cy = (gy + 0.5) * step;
      const r = step * 0.28;

      // Color stud shadow & specular top
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, r, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      grad.addColorStop(0, accentHex);
      grad.addColorStop(1, baseHex);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
      ctx.stroke();

      // Bump map bright raised cylinder
      bctx.fillStyle = '#e8e8e8';
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createSkyGradientTexture(topColor, midColor, bottomColor) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, topColor);
  g.addColorStop(0.55, midColor);
  g.addColorStop(1, bottomColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCyberArena(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#040713', sky || '#0d1533', '#190a2b');
  scene.fog = new THREE.FogExp2(sky || '#0b1024', 0.022);

  // Reflective wet dark studio floor with stud bump
  const { map, bumpMap } = createRobloxStudTextures('#101729', '#1c2845');
  map.repeat.set(16, 16);
  bumpMap.repeat.set(16, 16);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.14,
      roughness: 0.22,
      metalness: 0.65,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Glowing floor grid lines
  const grid = new THREE.GridHelper(64, 32, accent, '#1e2948');
  grid.position.y = 0.02;
  grid.material.opacity = 0.42;
  grid.material.transparent = true;
  scene.add(grid);

  // Hero Neon Energy Portal Ring behind character zone
  const portalGroup = new THREE.Group();
  portalGroup.position.set(2.2, 4.1, -4.2);
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.22, 24, 96),
    new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 3.4,
      roughness: 0.15,
      metalness: 0.8,
    })
  );
  portalGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.09, 16, 80),
    new THREE.MeshStandardMaterial({
      color: secondary,
      emissive: secondary,
      emissiveIntensity: 2.8,
    })
  );
  portalGroup.add(innerRing);

  const portalDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.55, 64),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.12,
    })
  );
  portalGroup.add(portalDisc);
  scene.add(portalGroup);

  // Architectural Cyber Monoliths & Glowing Pillars
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.28,
    metalness: 0.78,
  });
  const stripMatA = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 3.0,
  });
  const stripMatB = new THREE.MeshStandardMaterial({
    color: secondary,
    emissive: secondary,
    emissiveIntensity: 3.0,
  });

  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (6.2 + rand() * 11);
    const z = -18 + i * 1.9 + (rand() - 0.5) * 2;
    const h = 4 + rand() * 11;
    const w = 1.2 + rand() * 1.8;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), pillarMat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 0.18, w + 0.08),
      side < 0 ? stripMatA : stripMatB
    );
    strip.position.set(x, h * 0.78, z);
    scene.add(strip);
  }

  // Floating shattered cyber energy shards
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.85,
    roughness: 0.15,
    emissive: accent,
    emissiveIntensity: 0.35,
  });
  for (let i = 0; i < 24; i++) {
    const s = 0.25 + rand() * 0.65;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), shardMat);
    shard.position.set((rand() - 0.35) * 20, 1.2 + rand() * 7.5, -11 + rand() * 14);
    shard.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(shard);
  }

  // Dramatic 3-point Neon Rim Lighting
  scene.add(new THREE.AmbientLight('#334155', 0.9));
  const key = new THREE.DirectionalLight('#ffffff', 2.0);
  key.position.set(-8, 14, 10);
  key.castShadow = true;
  scene.add(key);

  const rimCyan = new THREE.PointLight(accent, 42, 32, 1.4);
  rimCyan.position.set(3, 5, -3);
  scene.add(rimCyan);

  const rimMag = new THREE.PointLight(secondary, 36, 30, 1.4);
  rimMag.position.set(-8, 4.5, 1);
  scene.add(rimMag);
}

function buildFloatingIsland(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#0b4899', sky || '#38bdf8', '#fde68a');
  scene.fog = new THREE.FogExp2('#60c5fa', 0.013);

  const { map: grassMap, bumpMap: grassBump } = createRobloxStudTextures('#22c55e', '#4ade80');
  grassMap.repeat.set(8, 8);
  grassBump.repeat.set(8, 8);

  // Main Sky Island Top Plateau (Roblox Stud Plastic)
  const grassTop = new THREE.Mesh(
    new THREE.BoxGeometry(14, 1.3, 12),
    new THREE.MeshStandardMaterial({
      map: grassMap,
      bumpMap: grassBump,
      bumpScale: 0.18,
      roughness: 0.32,
      metalness: 0.05,
    })
  );
  grassTop.position.set(1.5, 0, -1.5);
  grassTop.receiveShadow = true;
  grassTop.castShadow = true;
  scene.add(grassTop);

  // Rock Underside Cliff
  const cliff = new THREE.Mesh(
    new THREE.ConeGeometry(8.2, 8.5, 7),
    new THREE.MeshStandardMaterial({
      color: '#785a46',
      roughness: 0.82,
      flatShading: true,
    })
  );
  cliff.rotation.x = Math.PI;
  cliff.position.set(1.5, -4.8, -1.5);
  scene.add(cliff);

  // Glowing Mythic Crystal Shrine on Island
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: accent || '#a855f7',
    emissive: accent || '#a855f7',
    emissiveIntensity: 1.25,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const crystalPositions = [
    [4.4, 2.3, -3.5, 1.4, 4.6, 0.2],
    [5.7, 1.6, -2.2, 0.9, 3.1, -0.35],
    [3.1, 1.5, -4.3, 0.85, 2.9, 0.3],
    [-3.6, 1.5, -3.2, 0.95, 3.3, -0.25],
  ];
  for (const [x, y, z, r, h, tilt] of crystalPositions) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), crystalMat);
    c.position.set(x, y, z);
    c.rotation.z = tilt;
    c.castShadow = true;
    scene.add(c);
  }

  // Stylized Glossy Roblox Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.38 });
  const treeCoords = [
    [-4.2, 0.65, -4.5],
    [6.4, 0.65, -5.2],
    [-2.1, 0.65, -6.2],
  ];
  for (const [tx, ty, tz] of treeCoords) {
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 0.9), trunkMat);
    trunk.position.set(tx, ty + 1.4, tz);
    scene.add(trunk);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.6, 3.1), leafMat);
    canopy.position.set(tx, ty + 3.7, tz);
    canopy.castShadow = true;
    scene.add(canopy);
  }

  // Distant Floating Mini Islands & Fluffy Stylized Clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 });
  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Mesh(
      new THREE.BoxGeometry(2.5 + rand() * 4.5, 1.1 + rand() * 0.9, 2 + rand() * 2.5),
      cloudMat
    );
    cloud.position.set((rand() - 0.5) * 42, -3 + rand() * 14, -14 - rand() * 18);
    scene.add(cloud);
  }

  // Golden floating stars/gems
  const goldMat = new THREE.MeshStandardMaterial({
    color: secondary || '#fbbf24',
    emissive: secondary || '#f59e0b',
    emissiveIntensity: 0.9,
    metalness: 0.85,
    roughness: 0.15,
  });
  for (let i = 0; i < 18; i++) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 + rand() * 0.35, 0), goldMat);
    gem.position.set((rand() - 0.4) * 18, 1.5 + rand() * 6.5, -8 + rand() * 10);
    gem.rotation.set(rand() * 2, rand() * 2, 0);
    scene.add(gem);
  }

  scene.add(new THREE.HemisphereLight('#e0f2fe', '#3b82f6', 1.15));
  const sun = new THREE.DirectionalLight('#fff4d6', 2.4);
  sun.position.set(10, 16, 8);
  sun.castShadow = true;
  scene.add(sun);

  const glow = new THREE.PointLight(accent || '#a855f7', 26, 22, 1.5);
  glow.position.set(4.5, 3.2, -3);
  scene.add(glow);
}

function buildVolcanoBoss(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#120308', sky || '#3b0910', '#9a2008');
  scene.fog = new THREE.FogExp2('#26070c', 0.024);

  // Glowing Lava Lake Plane
  const lavaMat = new THREE.MeshStandardMaterial({
    color: accent || '#ff4d00',
    emissive: accent || '#ff3c00',
    emissiveIntensity: 2.2,
    roughness: 0.35,
  });
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), lavaMat);
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -0.3;
  scene.add(lava);

  // Obsidian Studded Arena Platform
  const { map, bumpMap } = createRobloxStudTextures('#18181b', '#27272a');
  map.repeat.set(6, 6);
  bumpMap.repeat.set(6, 6);
  const arena = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.8, 1.4, 8),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.2,
      roughness: 0.38,
      metalness: 0.55,
    })
  );
  arena.position.set(1.2, 0.2, -1);
  arena.receiveShadow = true;
  scene.add(arena);

  // Jagged Basalt Volcanic Spikes
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#1c1917',
    roughness: 0.65,
    metalness: 0.3,
    flatShading: true,
  });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 10 + rand() * 9;
    const h = 5 + rand() * 13;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(1.6 + rand() * 1.8, h, 5), rockMat);
    spike.position.set(Math.cos(angle) * dist, h * 0.4, Math.sin(angle) * dist - 4);
    spike.rotation.z = (rand() - 0.5) * 0.45;
    scene.add(spike);
  }

  // Magma Core Ring
  const core = new THREE.Mesh(
    new THREE.TorusGeometry(4.8, 0.28, 16, 64),
    new THREE.MeshStandardMaterial({
      color: secondary || '#facc15',
      emissive: accent || '#ff4500',
      emissiveIntensity: 3.2,
    })
  );
  core.position.set(2.5, 3.8, -5.5);
  core.rotation.y = -0.25;
  scene.add(core);

  scene.add(new THREE.AmbientLight('#451a1a', 1.0));
  const magmaLight = new THREE.PointLight(accent || '#ff4d00', 55, 36, 1.3);
  magmaLight.position.set(2, 2.2, -2);
  scene.add(magmaLight);

  const key = new THREE.DirectionalLight('#fde68a', 1.9);
  key.position.set(-7, 12, 9);
  scene.add(key);
}

function buildNeonObby(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#0c4a6e', sky || '#0284c7', '#fb923c');
  scene.fog = new THREE.FogExp2('#38bdf8', 0.015);

  const colors = [
    accent || '#ef4444',
    '#f97316',
    secondary || '#facc15',
    '#22c55e',
    '#06b6d4',
    '#a855f7',
  ];

  // Ascending Glossy Beveled Roblox Stud Obby Platforms
  for (let i = 0; i < 14; i++) {
    const col = colors[i % colors.length];
    const { map, bumpMap } = createRobloxStudTextures(col, '#ffffff');
    map.repeat.set(3, 2);
    bumpMap.repeat.set(3, 2);

    const plat = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.85, 2.8),
      new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.16,
        roughness: 0.18,
        clearcoat: 0.9,
      })
    );
    plat.position.set(-6.5 + i * 1.65, -1.2 + i * 0.82, 4.5 - i * 2.15);
    plat.rotation.y = -0.18;
    plat.castShadow = true;
    plat.receiveShadow = true;
    scene.add(plat);

    // Neon Hazard Laser Bars on every 3rd platform
    if (i % 3 === 1) {
      const laser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 4.4, 12),
        new THREE.MeshStandardMaterial({
          color: '#ff1f40',
          emissive: '#ff1f40',
          emissiveIntensity: 3.5,
        })
      );
      laser.rotation.z = Math.PI / 2;
      laser.position.set(plat.position.x, plat.position.y + 1.1, plat.position.z);
      scene.add(laser);
    }
  }

  // Dramatic Clouds Below
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(3 + rand() * 5, 1.2 + rand() * 0.8, 2.4 + rand() * 3),
      cloudMat
    );
    c.position.set((rand() - 0.5) * 34, -4.5 + rand() * 5, -16 + rand() * 20);
    scene.add(c);
  }

  scene.add(new THREE.HemisphereLight('#ffffff', '#0ea5e9', 1.3));
  const sun = new THREE.DirectionalLight('#fff7ed', 2.4);
  sun.position.set(8, 16, 10);
  scene.add(sun);
}

function buildTreasureVault(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#021c14', sky || '#064e3b', '#020617');
  scene.fog = new THREE.FogExp2('#042f2e', 0.02);

  const { map, bumpMap } = createRobloxStudTextures('#0f172a', '#1e293b');
  map.repeat.set(14, 14);
  bumpMap.repeat.set(14, 14);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.14,
      roughness: 0.2,
      metalness: 0.75,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const goldMat = new THREE.MeshStandardMaterial({
    color: secondary || '#fbbf24',
    emissive: '#b45309',
    emissiveIntensity: 0.28,
    metalness: 0.94,
    roughness: 0.14,
  });

  // Stacked 3D Gold Ingots
  for (let stack = 0; stack < 12; stack++) {
    const sx = -5 + (stack % 4) * 3.4 + (rand() - 0.5) * 1.1;
    const sz = -2 - Math.floor(stack / 4) * 3.2;
    const levels = 2 + Math.floor(rand() * 4);
    for (let lv = 0; lv < levels; lv++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.95), goldMat);
      bar.position.set(sx, 0.3 + lv * 0.58, sz);
      bar.rotation.y = (rand() - 0.5) * 0.35;
      scene.add(bar);
    }
  }

  // Giant Glowing Emerald Gems
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: accent || '#22c55e',
    emissive: accent || '#10b981',
    emissiveIntensity: 1.4,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1,
  });
  for (let i = 0; i < 14; i++) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + rand() * 0.7, 0), gemMat);
    gem.position.set((rand() - 0.4) * 16, 1.2 + rand() * 5.8, -10 + rand() * 11);
    gem.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(gem);
  }

  scene.add(new THREE.AmbientLight('#1e293b', 1.0));
  const goldLight = new THREE.PointLight('#fde047', 48, 30, 1.4);
  goldLight.position.set(2, 6, 3);
  scene.add(goldLight);

  const emeraldLight = new THREE.PointLight(accent || '#22c55e', 42, 30, 1.4);
  emeraldLight.position.set(-5, 5, -3);
  scene.add(emeraldLight);
}

function buildHauntedMansion(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#030208', sky || '#140b24', '#08050f');
  scene.fog = new THREE.FogExp2(sky || '#11091f', 0.036);

  const { map, bumpMap } = createRobloxStudTextures('#15131f', '#221f33');
  map.repeat.set(14, 14);
  bumpMap.repeat.set(14, 14);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.16,
      roughness: 0.35,
      metalness: 0.45,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Gothic Corridor Walls & Arches
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#181624',
    roughness: 0.78,
    metalness: 0.2,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#0d0d12',
    roughness: 0.4,
    metalness: 0.85,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: accent || '#ef4444',
    emissive: accent || '#ef4444',
    emissiveIntensity: 3.4,
  });

  for (let i = 0; i < 7; i++) {
    const z = 4 - i * 4.5;
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, 11, 1.5), stoneMat);
      col.position.set(side * 6.5, 5.5, z);
      scene.add(col);

      // Flickering lantern on alternating pillars
      if (i % 2 === 1) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.45), lanternMat);
        lamp.position.set(side * 5.6, 5.2, z);
        scene.add(lamp);
      }
    }
    // Overhead gothic beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.2, 1.1), stoneMat);
    beam.position.set(0, 10.6, z);
    scene.add(beam);
  }

  // Eerie Glowing Doorway at End of Corridor
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 0.8), ironMat);
  doorFrame.position.set(0.5, 4.1, -18);
  scene.add(doorFrame);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 7.2),
    new THREE.MeshBasicMaterial({ color: secondary || '#a855f7' })
  );
  doorGlow.position.set(0.5, 3.8, -17.55);
  scene.add(doorGlow);

  // Floating eerie eyes/wisps in fog
  const eyeMat = new THREE.MeshBasicMaterial({ color: accent || '#ff2244' });
  for (let i = 0; i < 10; i++) {
    const ex = (rand() - 0.5) * 14;
    const ey = 1.6 + rand() * 5.5;
    const ez = -6 - rand() * 14;
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), eyeMat);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), eyeMat);
    e1.position.set(ex - 0.32, ey, ez);
    e2.position.set(ex + 0.32, ey, ez);
    scene.add(e1, e2);
  }

  scene.add(new THREE.AmbientLight('#1f1636', 0.85));
  const doorLight = new THREE.PointLight(secondary || '#a855f7', 55, 35, 1.3);
  doorLight.position.set(0.5, 4.5, -14);
  scene.add(doorLight);

  const dangerLight = new THREE.PointLight(accent || '#ef4444', 42, 26, 1.4);
  dangerLight.position.set(-4.5, 5, -2);
  scene.add(dangerLight);
}

function buildSpaceStation(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#02040a', sky || '#070f26', '#0d061f');
  scene.fog = new THREE.FogExp2('#050918', 0.015);

  const { map, bumpMap } = createRobloxStudTextures('#121a2e', '#1e2c4d');
  map.repeat.set(16, 16);
  bumpMap.repeat.set(16, 16);

  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.12,
      roughness: 0.24,
      metalness: 0.82,
    })
  );
  deck.rotation.x = -Math.PI / 2;
  scene.add(deck);

  // Giant Alien Planet on Horizon
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 48),
    new THREE.MeshStandardMaterial({
      color: secondary || '#7c3aed',
      emissive: '#1e1b4b',
      emissiveIntensity: 0.5,
      roughness: 0.55,
    })
  );
  planet.position.set(7, 9.5, -34);
  scene.add(planet);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(17.5, 0.45, 12, 96),
    new THREE.MeshStandardMaterial({
      color: accent || '#38bdf8',
      emissive: accent || '#38bdf8',
      emissiveIntensity: 1.8,
    })
  );
  ring.position.copy(planet.position);
  ring.rotation.set(1.3, 0.35, 0.2);
  scene.add(ring);

  // Starfield
  const starMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.08 + rand() * 0.1, 6, 6), starMat);
    s.position.set((rand() - 0.5) * 70, 2 + rand() * 28, -22 - rand() * 30);
    scene.add(s);
  }

  // Holographic Reactor Core & Orbital Ribs
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.4, 1),
    new THREE.MeshStandardMaterial({
      color: accent || '#38bdf8',
      emissive: accent || '#0ea5e9',
      emissiveIntensity: 2.6,
      wireframe: true,
    })
  );
  core.position.set(2.4, 3.8, -5);
  scene.add(core);

  const hullMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.25 });
  for (let i = 0; i < 6; i++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(11, 0.45, 10, 32, Math.PI), hullMat);
    arch.position.set(0, 0, 4 - i * 5.2);
    scene.add(arch);
  }

  scene.add(new THREE.AmbientLight('#1e293b', 0.95));
  const cyanKey = new THREE.PointLight(accent || '#38bdf8', 50, 35, 1.3);
  cyanKey.position.set(2.5, 4.5, -3);
  scene.add(cyanKey);
  const magRim = new THREE.PointLight(secondary || '#a855f7', 38, 30, 1.4);
  magRim.position.set(-8, 6, 2);
  scene.add(magRim);
}

function buildAnimeDojo(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#0b0720', sky || '#2e1065', '#be185d');
  scene.fog = new THREE.FogExp2('#240d3b', 0.019);

  const { map, bumpMap } = createRobloxStudTextures('#271729', '#3d2440');
  map.repeat.set(12, 12);
  bumpMap.repeat.set(12, 12);
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1, 28),
    new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.14, roughness: 0.38, metalness: 0.25 })
  );
  deck.position.set(0, -0.5, -2);
  scene.add(deck);

  // Huge Glowing Full Moon
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 64),
    new THREE.MeshBasicMaterial({ color: secondary || '#fef08a' })
  );
  moon.position.set(2.6, 6.8, -22);
  scene.add(moon);

  // Iconic Vermilion Torii Gate
  const redMat = new THREE.MeshStandardMaterial({
    color: accent || '#ef4444',
    emissive: '#7f1d1d',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const blackCapMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.5 });

  const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 9.5, 16), redMat);
  leftPillar.position.set(-2.6, 4.7, -8.5);
  const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 9.5, 16), redMat);
  rightPillar.position.set(7.4, 4.7, -8.5);
  const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 0.7), redMat);
  lowerBar.position.set(2.4, 7.6, -8.5);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.9, 1.15), redMat);
  topBar.position.set(2.4, 9.5, -8.5);
  const capBar = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.36, 1.35), blackCapMat);
  capBar.position.set(2.4, 10.1, -8.5);
  scene.add(leftPillar, rightPillar, lowerBar, topBar, capBar);

  // Floating Sakura Petals / Spirit Crystals
  const petalMat = new THREE.MeshStandardMaterial({
    color: '#f9a8d4',
    emissive: '#ec4899',
    emissiveIntensity: 1.4,
  });
  for (let i = 0; i < 36; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.45), petalMat);
    p.position.set((rand() - 0.4) * 20, 0.8 + rand() * 8.5, -10 + rand() * 14);
    p.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(p);
  }

  scene.add(new THREE.HemisphereLight('#f9a8d4', '#1e1b4b', 1.1));
  const moonLight = new THREE.DirectionalLight('#fef08a', 2.1);
  moonLight.position.set(3, 12, -10);
  scene.add(moonLight);
  const auraLight = new THREE.PointLight(accent || '#ec4899', 46, 32, 1.4);
  auraLight.position.set(2.5, 4.5, -5);
  scene.add(auraLight);
}

function buildCityHeist(scene, { accent, secondary, sky, rand }) {
  scene.background = createSkyGradientTexture('#030712', sky || '#0f172a', '#1e1b4b');
  scene.fog = new THREE.FogExp2('#0c1229', 0.017);

  // Rooftop Helipad Floor
  const { map, bumpMap } = createRobloxStudTextures('#1e293b', '#334155');
  map.repeat.set(12, 12);
  bumpMap.repeat.set(12, 12);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(24, 1.2, 24),
    new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.14, roughness: 0.35, metalness: 0.45 })
  );
  roof.position.set(0, -0.6, 0);
  scene.add(roof);

  // Glowing Helipad Ring
  const heliRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.7, 48),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide })
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(1.8, 0.05, -1.5);
  scene.add(heliRing);

  // Neon City Skyscrapers
  const bldgMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.72 });
  const winCyan = new THREE.MeshStandardMaterial({ color: accent || '#38bdf8', emissive: accent || '#38bdf8', emissiveIntensity: 2.2 });
  const winPink = new THREE.MeshStandardMaterial({ color: secondary || '#ef4444', emissive: secondary || '#ef4444', emissiveIntensity: 2.2 });

  for (let i = 0; i < 24; i++) {
    const bx = -24 + i * 2.4 + (rand() - 0.5) * 2;
    const bz = -15 - rand() * 18;
    const bw = 2.2 + rand() * 2.6;
    const bh = 8 + rand() * 22;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
    b.position.set(bx, bh / 2 - 4, bz);
    scene.add(b);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.1, 0.25, bw + 0.1),
      i % 2 === 0 ? winCyan : winPink
    );
    strip.position.set(bx, bh - 4.4, bz);
    scene.add(strip);
  }

  scene.add(new THREE.AmbientLight('#334155', 0.95));
  // Police Blue & Red Rim Lights
  const blueRim = new THREE.PointLight(accent || '#3b82f6', 50, 32, 1.3);
  blueRim.position.set(8, 5, -2);
  scene.add(blueRim);
  const redRim = new THREE.PointLight(secondary || '#ef4444', 48, 32, 1.3);
  redRim.position.set(-8, 5, 1);
  scene.add(redRim);
}

export function ThreeSceneLayer({ layer }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = Math.max(64, Math.round(layer.width || 1920));
    const h = Math.max(64, Math.round(layer.height || 1080));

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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = Number(layer.exposure ?? 1.25);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(Number(layer.fov || 46), w / h, 0.1, 160);

    const angle = Number(layer.cameraAngle ?? 0.35);
    const dist = Number(layer.cameraDistance ?? 13.5);
    const height = Number(layer.cameraHeight ?? 4.2);
    camera.position.set(Math.sin(angle) * dist, height, Math.cos(angle) * dist);
    camera.lookAt(0.8, 2.2, -2.5);

    const rand = createSeededRandom(layer.seed || 42);
    const cfg = {
      accent: layer.accentColor || '#00d8ff',
      secondary: layer.secondaryColor || '#ff2a85',
      sky: layer.skyColor || '#0d1533',
      rand,
    };

    const preset = layer.scenePreset || 'cyber-arena';
    if (preset === 'floating-island') buildFloatingIsland(scene, cfg);
    else if (preset === 'volcano-boss') buildVolcanoBoss(scene, cfg);
    else if (preset === 'neon-obby') buildNeonObby(scene, cfg);
    else if (preset === 'treasure-vault') buildTreasureVault(scene, cfg);
    else if (preset === 'haunted-mansion') buildHauntedMansion(scene, cfg);
    else if (preset === 'space-station') buildSpaceStation(scene, cfg);
    else if (preset === 'anime-dojo') buildAnimeDojo(scene, cfg);
    else if (preset === 'city-heist') buildCityHeist(scene, cfg);
    else buildCyberArena(scene, cfg);

    renderer.render(scene, camera);

    return () => {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            m.map?.dispose?.();
            m.bumpMap?.dispose?.();
            m.dispose?.();
          }
        }
      });
      if (scene.background?.dispose) scene.background.dispose();
      renderer.dispose();
    };
  }, [
    layer.width,
    layer.height,
    layer.scenePreset,
    layer.accentColor,
    layer.secondaryColor,
    layer.skyColor,
    layer.cameraAngle,
    layer.cameraHeight,
    layer.cameraDistance,
    layer.fov,
    layer.exposure,
    layer.seed,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
