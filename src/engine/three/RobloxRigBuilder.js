/**
 * BloxThumb Studio v8 — Articulated Beveled 3D Roblox Character Rig Builder
 *
 * Builds a studio-grade R15-articulated Roblox character with:
 * - Chamfered/beveled limbs & torso (catches studio softbox specular highlights like Blender GFX!)
 * - Authentic lathe-sculpted Roblox dome head + crisp 512x512 procedural expression textures
 * - Full kinematic joint hierarchy (Head, Torso, Shoulders, Elbows, Hips, Knees)
 * - 6 sculpted 3D outfits (jacket, hoodie, suit, engineer, armor, classic)
 * - 10 3D hats + 2 3D eyewear styles + 11 3D hand props attached to hand bones (the newer ones in rigAccessories.js)
 */
import * as THREE from 'three';
import { resolveCharacterPoseJoints } from '../../../shared/sceneCore.js';
import { createBendableLimbGeometry, createLimbCurve } from './limbGeometry.js';
import { HATS, PROPS } from './rigAccessories.js';

const DEG = Math.PI / 180;

function createBeveledBoxGeometry(width, height, depth, radius = 0.08, bevel = 0.045) {
  const b = Math.min(bevel, width * 0.16, height * 0.16, depth * 0.16);
  const w = Math.max(0.02, width - b * 2);
  const h = Math.max(0.02, height - b * 2);
  const d = Math.max(0.02, depth - b * 2);
  const r = Math.min(radius, w * 0.42, h * 0.42);

  const shape = new THREE.Shape();
  const x = -w * 0.5;
  const y = -h * 0.5;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: 0,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createRobloxHeadGeometry(radius = 0.58, height = 1.14) {
  const halfH = height * 0.5;
  const bevelR = 0.2;
  const pts = [
    new THREE.Vector2(0.001, -halfH),
    new THREE.Vector2(radius - bevelR, -halfH),
  ];
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const a = (-Math.PI / 2) + (i / segs) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius - bevelR + Math.cos(a) * bevelR,
        -halfH + bevelR + Math.sin(a) * bevelR
      )
    );
  }
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radius - bevelR + Math.cos(a) * bevelR,
        halfH - bevelR + Math.sin(a) * bevelR
      )
    );
  }
  pts.push(new THREE.Vector2(0.001, halfH));
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Near-black clothes render as flat silhouettes: no light can show the folds and bevels of a colour
 * that reflects nothing. Lift only the darkest tones to a minimum luminance, keeping their hue.
 */
export function liftDarkColor(color, minLuminance = 0.034) {
  const c = new THREE.Color(color || '#ffffff');
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  if (lum >= minLuminance) return c;
  if (lum < 0.0005) return c.setRGB(minLuminance, minLuminance, minLuminance * 1.25);
  return c.multiplyScalar(minLuminance / lum);
}

export function makePlasticMat(color, { roughness = 0.28, metalness = 0.04, clearcoat = 0.42, emissive = null, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color || '#ffffff'),
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness: 0.16,
    ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {}),
  });
}

function makeFaceTexture(expression = 'happy') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawGlossyEye = (cx, cy, rx = 24, ry = 36, lookY = 0) => {
    ctx.fillStyle = '#090b12';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glossy anime/Roblox catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.28, cy - ry * 0.28 + lookY, rx * 0.32, ry * 0.24, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + rx * 0.26, cy + ry * 0.28, rx * 0.14, 0, Math.PI * 2);
    ctx.fill();
  };

  if (expression === 'shocked') {
    // Wide shocked eyes with white sclera
    for (const cx of [176, 336]) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090b12';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(cx, 212, 44, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.arc(cx, 214, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 6, 206, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // High surprised brows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(176, 152, 44, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(336, 152, 44, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Big open O mouth
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(256, 344, 52, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tongue
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.ellipse(256, 382, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'angry') {
    drawGlossyEye(182, 224, 24, 30);
    drawGlossyEye(330, 224, 24, 30);
    // Sharp furrowed V-brows
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(132, 162);
    ctx.lineTo(222, 198);
    ctx.moveTo(380, 162);
    ctx.lineTo(290, 198);
    ctx.stroke();
    // Gritted fierce grin
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.roundRect(174, 306, 164, 62, 24);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(182, 337);
    ctx.lineTo(330, 337);
    ctx.lineWidth = 7;
    ctx.stroke();
  } else if (expression === 'smug') {
    drawGlossyEye(180, 218, 22, 30);
    drawGlossyEye(332, 214, 22, 34);
    // Asymmetric confident brows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(142, 174);
    ctx.quadraticCurveTo(180, 164, 216, 178);
    ctx.moveTo(294, 166);
    ctx.quadraticCurveTo(334, 134, 374, 160);
    ctx.stroke();
    // Smirk
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(192, 336);
    ctx.quadraticCurveTo(270, 362, 338, 308);
    ctx.stroke();
  } else if (expression === 'cool') {
    drawGlossyEye(180, 214, 20, 28);
    drawGlossyEye(332, 214, 20, 28);
    // Bright confident white-tooth smile
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(164, 306);
    ctx.quadraticCurveTo(256, 324, 348, 300);
    ctx.quadraticCurveTo(324, 386, 256, 386);
    ctx.quadraticCurveTo(184, 386, 164, 306);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'excited') {
    // Huge starry/sparkling eyes
    drawGlossyEye(178, 210, 30, 42);
    drawGlossyEye(334, 210, 30, 42);
    // Raised happy brows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(178, 160, 36, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(334, 160, 36, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Huge happy open mouth
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(160, 298);
    ctx.lineTo(352, 298);
    ctx.quadraticCurveTo(344, 396, 256, 396);
    ctx.quadraticCurveTo(168, 396, 160, 298);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(178, 302, 156, 22);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(256, 376, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'nervous') {
    for (const cx of [180, 332]) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090b12';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(cx, 218, 36, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.arc(cx + 6, 222, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    // Worried tilted brows
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(138, 178);
    ctx.lineTo(212, 154);
    ctx.moveTo(374, 178);
    ctx.lineTo(300, 154);
    ctx.stroke();
    // Wavy nervous mouth
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(182, 344);
    ctx.bezierCurveTo(212, 318, 240, 368, 256, 342);
    ctx.bezierCurveTo(272, 318, 302, 368, 330, 342);
    ctx.stroke();
    // Anime blue sweat drop
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(408, 138);
    ctx.quadraticCurveTo(436, 194, 408, 214);
    ctx.quadraticCurveTo(380, 194, 408, 138);
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic bright Roblox Happy smile
    drawGlossyEye(182, 214, 24, 36);
    drawGlossyEye(330, 214, 24, 36);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(148, 162);
    ctx.quadraticCurveTo(182, 148, 216, 162);
    ctx.moveTo(296, 162);
    ctx.quadraticCurveTo(330, 148, 364, 162);
    ctx.stroke();
    // Bold smile
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(256, 274, 82, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addHatMesh(headGroup, hat, hatColor = '#facc15', accentColor = '#38e8ff') {
  if (!hat || hat === 'none') return;
  const g = new THREE.Group();

  if (hat === 'hard-hat') {
    const shellMat = makePlasticMat(hatColor || '#facc15', { roughness: 0.18, clearcoat: 0.85 });
    const stripeMat = makePlasticMat('#0f172a', { roughness: 0.35 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      shellMat
    );
    dome.position.y = 0.24;
    dome.castShadow = true;
    g.add(dome);

    const ridge = new THREE.Mesh(createBeveledBoxGeometry(0.24, 0.22, 1.3, 0.06, 0.04), shellMat);
    ridge.position.set(0, 0.84, 0);
    g.add(ridge);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.78, 0.09, 28), shellMat);
    brim.position.set(0, 0.26, 0.1);
    brim.scale.set(1.0, 1, 1.18);
    g.add(brim);

    const badge = new THREE.Mesh(createBeveledBoxGeometry(0.28, 0.2, 0.08, 0.04, 0.02), stripeMat);
    badge.position.set(0, 0.52, 0.65);
    g.add(badge);
  } else if (hat === 'crown') {
    const goldMat = makePlasticMat(hatColor || '#facc15', { roughness: 0.16, metalness: 0.85, clearcoat: 0.9 });
    const gemMat = makePlasticMat(accentColor || '#38e8ff', {
      roughness: 0.1,
      metalness: 0.1,
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 0.8,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.5, 0.28, 16), goldMat);
    band.position.y = 0.68;
    g.add(band);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 4), goldMat);
      spike.position.set(Math.sin(ang) * 0.48, 0.96, Math.cos(ang) * 0.48);
      g.add(spike);
      if (i % 2 === 0) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), gemMat);
        gem.position.set(Math.sin(ang) * 0.55, 0.7, Math.cos(ang) * 0.55);
        g.add(gem);
      }
    }
  } else if (hat === 'headphones') {
    const bodyMat = makePlasticMat('#1e293b', { roughness: 0.24, metalness: 0.35, clearcoat: 0.7 });
    const glowMat = makePlasticMat(accentColor || '#38e8ff', {
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 1.1,
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.09, 12, 28, Math.PI), bodyMat);
    arc.position.y = 0.08;
    g.add(arc);
    for (const sx of [-0.66, 0.66]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 20), bodyMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.05, 0);
      g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 10, 20), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx + (sx > 0 ? 0.1 : -0.1), 0.05, 0);
      g.add(ring);
    }
  } else if (hat === 'cap') {
    const capMat = makePlasticMat(hatColor || '#ef4444', { roughness: 0.35, clearcoat: 0.25 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.63, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    dome.position.y = 0.22;
    g.add(dome);
    const bill = new THREE.Mesh(createBeveledBoxGeometry(0.92, 0.09, 0.66, 0.18, 0.03), capMat);
    bill.position.set(0, 0.26, 0.58);
    bill.rotation.x = 0.14;
    g.add(bill);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), capMat);
    btn.position.y = 0.86;
    g.add(btn);
  } else if (hat === 'hair-spiky') {
    const hairMat = makePlasticMat(hatColor || '#1e1b4b', { roughness: 0.32, clearcoat: 0.35 });
    hairMat.flatShading = true;
    // Cap down to the hairline, longer on the back: lower on the front it hid the eyes
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.67, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hairMat);
    cap.position.set(0, 0.28, -0.04);
    g.add(cap);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.6, 0.5, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), hairMat);
    hairMat.side = THREE.DoubleSide;
    back.position.set(0, 0.05, -0.04);
    g.add(back);
    // Chunky locks: [base point, tip point, thickness]. Few and big, so they read as hair and not as nails
    const locks = [
      [[0, 0.72, 0.1], [0.1, 1.5, 0.3], 0.4],
      [[-0.3, 0.66, 0.12], [-0.62, 1.34, 0.34], 0.36],
      [[0.32, 0.66, 0.1], [0.72, 1.3, 0.26], 0.36],
      [[-0.46, 0.46, -0.06], [-1.08, 0.94, 0.06], 0.32],
      [[0.46, 0.46, -0.06], [1.1, 0.9, 0], 0.32],
      [[-0.18, 0.7, -0.26], [-0.42, 1.4, -0.52], 0.4],
      [[0.22, 0.7, -0.26], [0.46, 1.38, -0.56], 0.4],
      [[0, 0.44, -0.5], [0, 0.72, -1.2], 0.4],
      [[-0.36, 0.2, -0.46], [-0.78, 0.2, -1.0], 0.32],
      [[0.36, 0.2, -0.46], [0.78, 0.2, -1.0], 0.32],
      // Fringe over the forehead, tips above the brows
      [[-0.34, 0.5, 0.42], [-0.44, 0.2, 0.7], 0.2],
      [[-0.06, 0.54, 0.5], [-0.16, 0.2, 0.76], 0.22],
      [[0.24, 0.52, 0.46], [0.26, 0.22, 0.74], 0.2],
      [[0.46, 0.44, 0.3], [0.58, 0.12, 0.42], 0.18],
      [[-0.52, 0.4, 0.22], [-0.62, 0.08, 0.32], 0.18],
    ];
    const up = new THREE.Vector3(0, 1, 0);
    for (const [from, to, thickness] of locks) {
      const a = new THREE.Vector3(...from);
      const dir = new THREE.Vector3(...to).sub(a);
      const lock = new THREE.Mesh(new THREE.ConeGeometry(thickness, dir.length(), 5), hairMat);
      lock.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      lock.position.copy(a).addScaledVector(dir, 0.5);
      lock.castShadow = true;
      g.add(lock);
    }
  } else if (hat === 'visor') {
    const frameMat = makePlasticMat('#0f172a', { roughness: 0.2, metalness: 0.6, clearcoat: 0.8 });
    const glowMat = makePlasticMat(accentColor || '#38e8ff', {
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 24, 1, true), frameMat);
    band.position.y = 0.32;
    g.add(band);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.26, 24, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
      glowMat
    );
    lens.position.y = 0.08;
    g.add(lens);
  } else if (Object.hasOwn(HATS, hat)) {
    HATS[hat](g, { box: createBeveledBoxGeometry, mat: makePlasticMat, color: liftDarkColor(hatColor || '#1e1b4b', 0.02), accent: accentColor || '#38e8ff' });
  }

  headGroup.add(g);
}

function addEyewearMesh(headGroup, eyewear, accentColor = '#38e8ff') {
  if (!eyewear || eyewear === 'none') return;
  const g = new THREE.Group();
  const frameMat = makePlasticMat('#0f172a', { roughness: 0.18, metalness: 0.65, clearcoat: 0.85 });

  if (eyewear === 'shades') {
    const lensMat = makePlasticMat('#1e1b4b', { roughness: 0.06, metalness: 0.85, clearcoat: 1.0 });
    for (const sx of [-0.24, 0.24]) {
      const lens = new THREE.Mesh(createBeveledBoxGeometry(0.4, 0.27, 0.09, 0.07, 0.025), lensMat);
      lens.position.set(sx, 0.08, 0.59);
      g.add(lens);
    }
    const bridge = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.07, 0.08, 0.02, 0.015), frameMat);
    bridge.position.set(0, 0.14, 0.59);
    g.add(bridge);
    for (const sx of [-0.56, 0.56]) {
      const arm = new THREE.Mesh(createBeveledBoxGeometry(0.06, 0.07, 0.56, 0.02, 0.015), frameMat);
      arm.position.set(sx, 0.13, 0.34);
      g.add(arm);
    }
  } else if (eyewear === 'cyber-glasses') {
    const neonMat = makePlasticMat(accentColor || '#38e8ff', {
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 1.35,
      roughness: 0.1,
      metalness: 0.2,
    });
    // See-through lens: the expression stays readable behind the glow
    neonMat.transparent = true;
    neonMat.opacity = 0.42;
    neonMat.depthWrite = false;
    const visor = new THREE.Mesh(createBeveledBoxGeometry(0.98, 0.28, 0.12, 0.08, 0.03), neonMat);
    visor.renderOrder = 2;
    visor.position.set(0, 0.08, 0.6);
    g.add(visor);
    const bar = new THREE.Mesh(createBeveledBoxGeometry(1.04, 0.08, 0.14, 0.03, 0.02), frameMat);
    bar.position.set(0, 0.22, 0.6);
    g.add(bar);
  }

  headGroup.add(g);
}

function addHandPropMesh(handAnchor, propType, propColor = '#22c55e', accentColor = '#38e8ff') {
  if (!propType || propType === 'none') return;
  const g = new THREE.Group();

  if (propType === 'cash-stack') {
    const billMat = makePlasticMat('#22c55e', { roughness: 0.32, clearcoat: 0.3 });
    const bandMat = makePlasticMat('#facc15', { roughness: 0.2, metalness: 0.5 });
    const stack = new THREE.Mesh(createBeveledBoxGeometry(0.68, 0.28, 1.05, 0.04, 0.025), billMat);
    stack.position.set(0, -0.05, 0.35);
    g.add(stack);
    const band = new THREE.Mesh(createBeveledBoxGeometry(0.71, 0.31, 0.26, 0.03, 0.02), bandMat);
    band.position.set(0, -0.05, 0.35);
    g.add(band);
  } else if (propType === 'wrench') {
    const metalMat = makePlasticMat('#e2e8f0', { roughness: 0.18, metalness: 0.85, clearcoat: 0.7 });
    const gripMat = makePlasticMat(propColor || '#ef4444', { roughness: 0.3, clearcoat: 0.5 });
    const shaft = new THREE.Mesh(createBeveledBoxGeometry(0.18, 0.14, 1.45, 0.04, 0.02), metalMat);
    shaft.position.set(0, 0, 0.48);
    g.add(shaft);
    const grip = new THREE.Mesh(createBeveledBoxGeometry(0.24, 0.2, 0.62, 0.05, 0.03), gripMat);
    grip.position.set(0, 0, 0.1);
    g.add(grip);
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 18, Math.PI * 1.45), metalMat);
    head.rotation.x = Math.PI / 2;
    head.rotation.z = Math.PI * 0.28;
    head.position.set(0, 0, 1.28);
    g.add(head);
  } else if (propType === 'server-blade') {
    const chassisMat = makePlasticMat('#0f172a', { roughness: 0.26, metalness: 0.55, clearcoat: 0.5 });
    const ledMat = makePlasticMat(accentColor || '#38e8ff', {
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 1.5,
    });
    const led2Mat = makePlasticMat('#4ade80', {
      emissive: '#4ade80',
      emissiveIntensity: 1.4,
    });
    const blade = new THREE.Mesh(createBeveledBoxGeometry(1.35, 0.32, 0.92, 0.05, 0.03), chassisMat);
    blade.position.set(0, 0.02, 0.48);
    g.add(blade);
    const strip = new THREE.Mesh(createBeveledBoxGeometry(1.12, 0.07, 0.06, 0.02, 0.01), ledMat);
    strip.position.set(0, 0.06, 0.94);
    g.add(strip);
    for (let i = -2; i <= 2; i++) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), i % 2 === 0 ? led2Mat : ledMat);
      dot.position.set(i * 0.2, -0.06, 0.94);
      g.add(dot);
    }
  } else if (propType === 'sword') {
    const hiltMat = makePlasticMat('#1e293b', { roughness: 0.25, metalness: 0.7 });
    const guardMat = makePlasticMat('#facc15', { roughness: 0.2, metalness: 0.85 });
    const bladeColor = propColor || accentColor || '#38e8ff';
    const bladeMat = makePlasticMat(bladeColor, { roughness: 0.16, metalness: 0.2, emissive: bladeColor, emissiveIntensity: 0.55 });
    const coreMat = makePlasticMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.7 });
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.58, 12), hiltMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.set(0, 0, 0.05);
    g.add(hilt);
    const guard = new THREE.Mesh(createBeveledBoxGeometry(0.62, 0.16, 0.14, 0.04, 0.02), guardMat);
    guard.position.set(0, 0, 0.36);
    g.add(guard);
    // Tapered blade with a bright core line. It lies flat towards the camera side so it never
    // collapses into a thin laser when the wrist turns.
    const outline = new THREE.Shape();
    outline.moveTo(-0.17, 0.42);
    outline.lineTo(-0.22, 1.98);
    outline.lineTo(0, 2.5);
    outline.lineTo(0.22, 1.98);
    outline.lineTo(0.17, 0.42);
    outline.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 2 });
    bladeGeo.translate(0, 0, -0.035);
    bladeGeo.rotateX(Math.PI / 2);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    g.add(blade);
    const core = new THREE.Mesh(createBeveledBoxGeometry(0.07, 0.2, 1.6, 0.02, 0.015), coreMat);
    core.position.set(0, 0, 1.26);
    g.add(core);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), guardMat);
    pommel.position.set(0, 0, -0.28);
    g.add(pommel);
    g.rotation.z = Math.PI / 4;
    g.userData.longProp = { tip: 2.5 };
  } else if (propType === 'tablet') {
    const frameMat = makePlasticMat('#1e293b', { roughness: 0.24, metalness: 0.5 });
    const screenMat = makePlasticMat(accentColor || '#38e8ff', {
      emissive: accentColor || '#38e8ff',
      emissiveIntensity: 1.15,
      roughness: 0.12,
    });
    const body = new THREE.Mesh(createBeveledBoxGeometry(0.95, 0.68, 0.1, 0.06, 0.025), frameMat);
    body.position.set(0, 0.15, 0.38);
    body.rotation.x = -0.35;
    g.add(body);
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.54, 0.04), screenMat);
    scr.position.set(0, 0.15, 0.43);
    scr.rotation.x = -0.35;
    g.add(scr);
  } else if (propType === 'hammer') {
    const handleMat = makePlasticMat('#78350f', { roughness: 0.42 });
    const headMat = makePlasticMat(propColor || '#ef4444', { roughness: 0.22, metalness: 0.45, clearcoat: 0.65 });
    const trimMat = makePlasticMat('#facc15', { roughness: 0.18, metalness: 0.85 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.85, 12), handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, 0.72);
    g.add(handle);
    const head = new THREE.Mesh(createBeveledBoxGeometry(1.18, 0.62, 0.62, 0.09, 0.05), headMat);
    head.position.set(0, 0, 1.65);
    g.add(head);
    const band = new THREE.Mesh(createBeveledBoxGeometry(0.28, 0.66, 0.66, 0.04, 0.02), trimMat);
    band.position.set(0, 0, 1.65);
    g.add(band);
  } else if (propType === 'trophy') {
    const goldMat = makePlasticMat('#facc15', { roughness: 0.14, metalness: 0.9, clearcoat: 0.95 });
    const baseMat = makePlasticMat('#0f172a', { roughness: 0.25, metalness: 0.4 });
    const base = new THREE.Mesh(createBeveledBoxGeometry(0.56, 0.22, 0.56, 0.06, 0.03), baseMat);
    base.position.set(0, 0.1, 0.35);
    g.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.36, 16), goldMat);
    stem.position.set(0, 0.36, 0.35);
    g.add(stem);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.56, 20), goldMat);
    cup.position.set(0, 0.78, 0.35);
    g.add(cup);
  } else if (Object.hasOwn(PROPS, propType)) {
    PROPS[propType](g, { box: createBeveledBoxGeometry, mat: makePlasticMat, color: propColor || '#22c55e', accent: accentColor || '#38e8ff' });
  }

  handAnchor.add(g);
}

function addOutfitDetails(torsoGroup, outfit, shirtColor, shirtAccent) {
  const accentMat = makePlasticMat(shirtAccent || '#38bdf8', { roughness: 0.26, clearcoat: 0.45 });
  const darkMat = makePlasticMat('#0f172a', { roughness: 0.32, clearcoat: 0.35 });
  const whiteMat = makePlasticMat('#f8fafc', { roughness: 0.3, clearcoat: 0.35 });
  const metalMat = makePlasticMat('#e2e8f0', { roughness: 0.16, metalness: 0.85, clearcoat: 0.8 });

  if (outfit === 'jacket') {
    // Inner dark shirt strip + zipper + lapels + collar
    const inner = new THREE.Mesh(createBeveledBoxGeometry(0.42, 1.62, 0.1, 0.04, 0.02), darkMat);
    inner.position.set(0, 0.92, 0.49);
    torsoGroup.add(inner);
    const zip = new THREE.Mesh(createBeveledBoxGeometry(0.08, 1.56, 0.12, 0.02, 0.01), metalMat);
    zip.position.set(0, 0.92, 0.51);
    torsoGroup.add(zip);
    for (const sx of [-0.46, 0.46]) {
      const stripe = new THREE.Mesh(createBeveledBoxGeometry(0.14, 1.58, 0.08, 0.03, 0.015), accentMat);
      stripe.position.set(sx, 0.92, 0.51);
      torsoGroup.add(stripe);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.12, 10, 20), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.76, 0);
    torsoGroup.add(collar);
  } else if (outfit === 'hoodie') {
    const pocket = new THREE.Mesh(createBeveledBoxGeometry(1.18, 0.48, 0.16, 0.1, 0.03), accentMat);
    pocket.position.set(0, 0.44, 0.5);
    torsoGroup.add(pocket);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.18, 10, 20), makePlasticMat(shirtColor));
    hood.rotation.x = Math.PI / 2 + 0.25;
    hood.position.set(0, 1.74, -0.14);
    torsoGroup.add(hood);
    for (const sx of [-0.18, 0.18]) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 8), whiteMat);
      str.position.set(sx, 1.38, 0.54);
      torsoGroup.add(str);
    }
  } else if (outfit === 'suit') {
    // Crisp shirt V + glossy tie + blazer buttons
    const shirt = new THREE.Mesh(createBeveledBoxGeometry(0.56, 1.35, 0.1, 0.04, 0.02), whiteMat);
    shirt.position.set(0, 1.04, 0.49);
    torsoGroup.add(shirt);
    const tie = new THREE.Mesh(createBeveledBoxGeometry(0.2, 1.1, 0.12, 0.03, 0.02), accentMat);
    tie.position.set(0, 0.98, 0.52);
    torsoGroup.add(tie);
    const knot = new THREE.Mesh(createBeveledBoxGeometry(0.26, 0.22, 0.14, 0.04, 0.02), accentMat);
    knot.position.set(0, 1.56, 0.53);
    torsoGroup.add(knot);
  } else if (outfit === 'engineer') {
    // Reflective safety stripes + tech badge
    const glowStripe = makePlasticMat('#fde047', { emissive: '#facc15', emissiveIntensity: 0.45, roughness: 0.22 });
    const hStripe = new THREE.Mesh(createBeveledBoxGeometry(2.02, 0.18, 1.08, 0.03, 0.02), glowStripe);
    hStripe.position.set(0, 0.48, 0);
    torsoGroup.add(hStripe);
    for (const sx of [-0.52, 0.52]) {
      const vStripe = new THREE.Mesh(createBeveledBoxGeometry(0.18, 1.56, 1.08, 0.03, 0.02), glowStripe);
      vStripe.position.set(sx, 0.94, 0);
      torsoGroup.add(vStripe);
    }
    const badge = new THREE.Mesh(createBeveledBoxGeometry(0.32, 0.24, 0.08, 0.04, 0.02), accentMat);
    badge.position.set(0.46, 1.32, 0.54);
    torsoGroup.add(badge);
  } else if (outfit === 'armor') {
    // Fully metallic dark plates only mirror the dark studio: keep enough diffuse to read the shape
    const plateMat = makePlasticMat(liftDarkColor(shirtColor || '#1e293b', 0.06), { roughness: 0.26, metalness: 0.45, clearcoat: 0.85 });
    const coreMat = makePlasticMat(shirtAccent || '#38e8ff', {
      emissive: shirtAccent || '#38e8ff',
      emissiveIntensity: 1.5,
      roughness: 0.1,
    });
    const chest = new THREE.Mesh(createBeveledBoxGeometry(1.78, 0.96, 0.24, 0.12, 0.05), plateMat);
    chest.position.set(0, 1.18, 0.48);
    torsoGroup.add(chest);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16), coreMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 1.18, 0.58);
    torsoGroup.add(core);
    for (const sx of [-1.04, 1.04]) {
      const pauldron = new THREE.Mesh(createBeveledBoxGeometry(0.52, 0.42, 1.12, 0.1, 0.04), plateMat);
      pauldron.position.set(sx, 1.66, 0);
      pauldron.rotation.z = sx > 0 ? -0.22 : 0.22;
      torsoGroup.add(pauldron);
    }
  }
}

/**
 * Builds an articulated 3D Roblox R15 character group ready for Three.js rendering.
 */
export function buildRobloxCharacterRig(layer) {
  const joints = resolveCharacterPoseJoints(layer.pose || 'hero-idle', layer.joints);

  const skinColor = layer.skinColor || '#f5cd30';
  const shirtColor = layer.shirtColor || '#0ea5e9';
  const shirtAccent = layer.shirtAccent || '#38bdf8';
  const pantsColor = layer.pantsColor || '#1e293b';
  const shoeColor = layer.shoeColor || '#0f172a';
  const hatColor = layer.hatColor || '#facc15';
  const propColor = layer.propColor || '#22c55e';
  const outfit = layer.outfit || 'jacket';

  const skinMat = makePlasticMat(skinColor, { roughness: 0.42, clearcoat: 0.22 });
  const shirtMat = makePlasticMat(liftDarkColor(shirtColor), { roughness: 0.3, clearcoat: 0.38 });
  const sleeveMat = makePlasticMat(outfit === 'classic' ? skinColor : liftDarkColor(shirtColor), { roughness: 0.3, clearcoat: 0.38 });
  const cuffMat = makePlasticMat(shirtAccent, { roughness: 0.28, clearcoat: 0.42 });
  const pantsMat = makePlasticMat(liftDarkColor(pantsColor), { roughness: 0.55, clearcoat: 0.16 });
  const shoeMat = makePlasticMat(liftDarkColor(shoeColor, 0.024), { roughness: 0.25, clearcoat: 0.5 });
  const soleMat = makePlasticMat('#f8fafc', { roughness: 0.35, clearcoat: 0.2 });

  const character = new THREE.Group();
  character.position.y = Number(joints.bodyY || 0) - 0.12;
  const bones = { character };

  // Pelvis / Waist anchor
  const hipsGroup = new THREE.Group();
  character.add(hipsGroup);
  bones.hips = hipsGroup;

  const belt = new THREE.Mesh(createBeveledBoxGeometry(1.94, 0.34, 1.0, 0.08, 0.04), pantsMat);
  belt.position.set(0, 0.02, 0);
  belt.castShadow = true;
  belt.receiveShadow = true;
  hipsGroup.add(belt);

  // ---- TORSO ----
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.14, 0);
  torsoGroup.rotation.order = 'YXZ';
  torsoGroup.rotation.set(
    Number(joints.torsoPitch || 0) * DEG,
    Number(joints.torsoYaw || 0) * DEG,
    Number(joints.torsoRoll || 0) * DEG
  );
  hipsGroup.add(torsoGroup);
  bones.torso = torsoGroup;

  const torsoMesh = new THREE.Mesh(createBeveledBoxGeometry(1.96, 1.66, 1.02, 0.1, 0.05), shirtMat);
  torsoMesh.position.set(0, 0.92, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  addOutfitDetails(torsoGroup, outfit, shirtColor, shirtAccent);

  // ---- NECK & HEAD ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.82, 0);
  headGroup.rotation.order = 'YXZ';
  headGroup.rotation.set(
    Number(joints.headPitch || 0) * DEG,
    Number(joints.headYaw || 0) * DEG,
    Number(joints.headRoll || 0) * DEG
  );
  torsoGroup.add(headGroup);
  bones.head = headGroup;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.28, 16), skinMat);
  neck.position.set(0, 0.08, 0);
  headGroup.add(neck);

  const headAnchor = new THREE.Group();
  headAnchor.position.set(0, 0.62, 0);
  headGroup.add(headAnchor);

  const headMesh = new THREE.Mesh(createRobloxHeadGeometry(0.58, 1.14), skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headAnchor.add(headMesh);

  // Curved front face decal (zero seam distortion!)
  const faceTex = makeFaceTexture(layer.expression || 'happy');
  const faceGeo = new THREE.CylinderGeometry(
    0.588,
    0.588,
    0.84,
    24,
    1,
    true,
    -Math.PI * 0.32,
    Math.PI * 0.64
  );
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  headAnchor.userData.isHead = true;
  character.userData.face = faceMesh;
  faceMesh.position.y = -0.02;
  headAnchor.add(faceMesh);

  addHatMesh(headAnchor, layer.hat, hatColor, shirtAccent);
  addEyewearMesh(headAnchor, layer.eyewear, shirtAccent);

  // ---- ARMS (Left = +X, Right = -X when character faces +Z) ----
  const buildArm = (side) => {
    const isLeft = side === 'left';
    const sx = isLeft ? 1.41 : -1.41;
    const pitch = Number(isLeft ? joints.leftArmPitch : joints.rightArmPitch) || 0;
    const roll = Number(isLeft ? joints.leftArmRoll : joints.rightArmRoll) || 0;
    const yaw = Number(isLeft ? joints.leftArmYaw : joints.rightArmYaw) || 0;
    const elbowBend = Math.max(0, Math.min(145, Number(isLeft ? joints.leftElbowBend : joints.rightElbowBend) || 0));

    // The pivot sits inside the block (like a real R15 shoulder), so a raised arm stays against the torso
    const shoulder = new THREE.Group();
    shoulder.position.set(sx, 1.34, 0);
    shoulder.rotation.order = 'XYZ';
    shoulder.rotation.set(pitch * DEG, yaw * DEG, roll * DEG);
    torsoGroup.add(shoulder);
    bones[isLeft ? 'leftShoulder' : 'rightShoulder'] = shoulder;

    const top = 0.4;
    const sleeveLength = 1.84;
    const curve = createLimbCurve({ length: sleeveLength, bendAt: 1.0, bend: -elbowBend * DEG, zone: 0.24 });
    const sleeve = new THREE.Mesh(createBendableLimbGeometry(curve, { width: 0.84, depth: 0.88, radius: 0.1 }), sleeveMat);
    sleeve.position.y = top;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulder.add(sleeve);

    // Everything past the elbow hangs from the end of the folded sleeve
    const wrist = new THREE.Group();
    const end = curve.pointAt(sleeveLength);
    wrist.position.set(0, top + end.y, end.z);
    wrist.rotation.x = -elbowBend * DEG;
    shoulder.add(wrist);
    bones[isLeft ? 'leftWrist' : 'rightWrist'] = wrist;

    if (outfit !== 'classic') {
      const cuff = new THREE.Mesh(createBeveledBoxGeometry(0.88, 0.16, 0.92, 0.04, 0.025), cuffMat);
      cuff.position.set(0, 0.03, 0);
      cuff.castShadow = true;
      wrist.add(cuff);
    }

    const palm = new THREE.Mesh(createBeveledBoxGeometry(0.74, 0.46, 0.78, 0.07, 0.04), skinMat);
    palm.position.set(0, -0.24, 0);
    palm.castShadow = true;
    palm.receiveShadow = true;
    wrist.add(palm);

    // Thumb on the inner side: enough to read as a hand and to close around a prop
    const thumb = new THREE.Mesh(createBeveledBoxGeometry(0.2, 0.32, 0.26, 0.05, 0.03), skinMat);
    thumb.position.set(isLeft ? -0.36 : 0.36, -0.2, 0.26);
    thumb.rotation.z = isLeft ? -0.22 : 0.22;
    thumb.castShadow = true;
    wrist.add(thumb);

    const propAnchor = new THREE.Group();
    propAnchor.position.set(0, -0.28, 0.14);
    wrist.add(propAnchor);
    addHandPropMesh(propAnchor, isLeft ? layer.leftProp : layer.rightProp, propColor, shirtAccent);
    propAnchor.userData.isHandProp = true;
  };

  buildArm('left');
  buildArm('right');

  // ---- LEGS (Left = +X, Right = -X) ----
  const buildLeg = (side) => {
    const isLeft = side === 'left';
    const sx = isLeft ? 0.49 : -0.49;
    const pitch = Number(isLeft ? joints.leftLegPitch : joints.rightLegPitch) || 0;
    const roll = Number(isLeft ? joints.leftLegRoll : joints.rightLegRoll) || 0;
    const kneeBend = Math.max(0, Math.min(140, Number(isLeft ? joints.leftKneeBend : joints.rightKneeBend) || 0));

    const hip = new THREE.Group();
    hip.position.set(sx, -0.1, 0);
    hip.rotation.order = 'XYZ';
    hip.rotation.set(pitch * DEG, 0, roll * DEG);
    hipsGroup.add(hip);
    bones[isLeft ? 'leftHip' : 'rightHip'] = hip;

    const top = 0.2;
    const legLength = 2.0;
    const curve = createLimbCurve({ length: legLength, bendAt: 1.16, bend: kneeBend * DEG, zone: 0.24 });
    const leg = new THREE.Mesh(createBendableLimbGeometry(curve, { width: 0.92, depth: 0.94, radius: 0.1 }), pantsMat);
    leg.position.y = top;
    leg.castShadow = true;
    leg.receiveShadow = true;
    hip.add(leg);

    const ankle = new THREE.Group();
    const end = curve.pointAt(legLength);
    ankle.position.set(0, top + end.y, end.z);
    ankle.rotation.x = kneeBend * DEG;
    hip.add(ankle);
    bones[isLeft ? 'leftAnkle' : 'rightAnkle'] = ankle;

    // Stylized sneaker / boot
    const shoe = new THREE.Mesh(createBeveledBoxGeometry(0.98, 0.36, 1.16, 0.12, 0.06), shoeMat);
    shoe.position.set(0, -0.08, 0.1);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    ankle.add(shoe);

    const sole = new THREE.Mesh(createBeveledBoxGeometry(1.0, 0.13, 1.2, 0.06, 0.03), soleMat);
    sole.position.set(0, -0.27, 0.1);
    ankle.add(sole);
  };

  buildLeg('left');
  buildLeg('right');

  character.userData.bones = bones;
  return character;
}
