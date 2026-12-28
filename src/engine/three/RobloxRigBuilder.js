/**
 * BloxThumb Studio — Articulated Beveled 3D Roblox Character Rig Builder
 *
 * Builds a studio-grade R15-articulated Roblox character with:
 * - Chamfered/beveled limbs & torso (catches studio softbox specular highlights like Blender GFX!)
 * - Authentic lathe-sculpted Roblox dome head + crisp 512x512 procedural expression textures
 * - Full kinematic joint hierarchy (Head, Torso, Shoulders, Elbows, Hips, Knees)
 * - Sculpted 3D outfits (here and in rigOutfits.js)
 * - 3D hats, eyewear and hand props attached to the bones (the newer ones in rigAccessories.js)
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { resolveCharacterPoseJoints } from '../../../shared/sceneCore.js';
import { createBendableLimbGeometry, createLimbCurve } from './limbGeometry.js';
import { makeFaceTexture } from './faceTexture.js';
import { buildHair, HAIR_STYLES } from './hair.js';
import { HATS, PROPS } from './rigAccessories.js';
import { OUTFITS } from './rigOutfits.js';

const DEG = Math.PI / 180;
const HEAD_SCALE = 1.3;

/** Box with smooth round edges. Small parts keep crisper ones, as moulded plastic does. */
function createBeveledBoxGeometry(width, height, depth, radius = 0.08, bevel = 0.045) {
  const smallest = Math.min(width, height, depth);
  return new RoundedBoxGeometry(width, height, depth, smallest > 0.3 ? 4 : 2, Math.min(Math.max(bevel, radius * 0.75), smallest * 0.48));
}

const HEAD = { radius: 0.58, height: 1.14, bevel: 0.27 };

function headProfile(grow = 0) {
  const { radius, height, bevel } = HEAD;
  const flat = radius - bevel;
  const half = height / 2;
  const pts = [[0.001, -half - grow], [flat, -half - grow]];
  const corner = (y, from) => {
    for (let i = 0; i <= 10; i++) {
      const a = from + (i / 10) * (Math.PI / 2);
      pts.push([flat + Math.cos(a) * (bevel + grow), y + Math.sin(a) * (bevel + grow)]);
    }
  };
  corner(-half + bevel, -Math.PI / 2);
  corner(half - bevel, 0);
  pts.push([0.001, half + grow]);
  return pts.map(([x, y]) => new THREE.Vector2(x, y));
}

/** The face lies on the head like paint: same profile, a hair further out, mapped by height and angle. */
function createFaceGeometry() {
  const angle = 1.1;
  const top = 0.545;
  const pts = headProfile(0.006).filter((p) => p.x > 0.3 && Math.abs(p.y) <= top + 0.02);
  const geo = new THREE.LatheGeometry(pts, 40, -angle, angle * 2);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) uv.setY(i, (position.getY(i) + top) / (top * 2));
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

let weave = null;
/** Fine cloth grain with broad soft folds, as a height map. */
function clothBump() {
  if (weave) return weave;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = (i / 4) % 2 ? '#ffffff' : '#000000';
    ctx.fillRect(0, i, size, 2);
    ctx.fillRect(i, 0, 2, size);
  }
  weave = new THREE.CanvasTexture(canvas);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(2.2, 2.2);
  weave.anisotropy = 8;
  weave.userData.cached = true;
  return weave;
}

/** Cloth: no reflections, a soft bright edge where the light grazes it. */
export function makeClothMat(color, { roughness = 0.82 } = {}) {
  const c = new THREE.Color(color || '#ffffff');
  return new THREE.MeshPhysicalMaterial({ color: c, roughness, metalness: 0, sheen: 0.35, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.4), bumpMap: clothBump(), bumpScale: 0.6 });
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
    // A coloured blade is energy and glows, a grey one is steel
    const hsl = new THREE.Color(bladeColor).getHSL({});
    const steel = hsl.l > 0.7 || hsl.s < 0.25;
    const bladeMat = steel
      ? makePlasticMat('#eef4ff', { roughness: 0.2, metalness: 0.3, clearcoat: 0.8, emissive: '#9db8e8', emissiveIntensity: 0.22 })
      : makePlasticMat(bladeColor, { roughness: 0.16, metalness: 0.2, emissive: bladeColor, emissiveIntensity: 0.55 });
    const coreMat = steel ? makePlasticMat('#a9b9d2', { roughness: 0.3, metalness: 0.3 }) : makePlasticMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.7 });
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
    g.userData.longProp = { tip: 2.5, flat: true };
    g.scale.setScalar(1.2);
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
  const goldMat = makePlasticMat('#ffcf4a', { roughness: 0.25, metalness: 0.8 });

  const put = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    torsoGroup.add(mesh);
  };
  const flat = (points, depth, bevel = 0.03) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 });
  if (outfit === 'jacket') {
    // Open jacket over a white T-shirt: two fronts with thickness, collar, hem and zip
    const base = liftDarkColor(shirtColor);
    const cloth = makeClothMat(base);
    const trim = makeClothMat(shirtAccent);
    put(createBeveledBoxGeometry(0.98, 1.6, 0.1, 0.04, 0.03), makeClothMat('#f4f6fb'), 0, 0.93, 0.5);
    for (const s of [-1, 1]) {
      put(flat([[0.3 * s, 0], [0.94 * s, 0], [0.94 * s, 1.62], [0.5 * s, 1.62], [0.24 * s, 1.1]], 0.09), cloth, 0, 0.12, 0.5);
      put(flat([[0.2 * s, 1.1], [0.46 * s, 1.64], [0.72 * s, 1.64], [0.62 * s, 1.24]], 0.06, 0.025), trim, 0, 0.12, 0.6);
      put(createBeveledBoxGeometry(0.05, 1.08, 0.05, 0.02, 0.015), metalMat, 0.27 * s, 0.66, 0.62, 0, 0, -0.05 * s);
      put(createBeveledBoxGeometry(0.42, 0.07, 0.05, 0.02, 0.015), trim, 0.64 * s, 0.5, 0.62, 0, 0, 0.35 * s);
      put(createBeveledBoxGeometry(0.72, 0.2, 0.14, 0.05, 0.04), trim, 0.63 * s, 0.16, 0.56);
    }
    put(createBeveledBoxGeometry(2.02, 0.22, 0.96, 0.08, 0.05), trim, 0, 0.16, -0.05);
    put(new THREE.TorusGeometry(0.56, 0.13, 12, 30, Math.PI * 1.5).rotateZ(-Math.PI * 0.25), trim, 0, 1.76, -0.06, Math.PI / 2 + 0.2);
  } else if (outfit === 'hoodie') {
    const base = liftDarkColor(shirtColor);
    const trim = makeClothMat(base.clone().multiplyScalar(0.72));
    const cloth = makeClothMat(base);
    const add = (geometry, material, x, y, z, rx = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, 0, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      torsoGroup.add(mesh);
    };
    add(createBeveledBoxGeometry(2.02, 0.24, 1.08, 0.08, 0.05), trim, 0, 0.16, 0);
    // Kangaroo pocket: cloth on cloth, with its two slanted openings
    const pocket = new THREE.Shape([[-0.62, 0], [0.62, 0], [0.62, 0.24], [0.4, 0.56], [-0.4, 0.56], [-0.62, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)));
    add(new THREE.ExtrudeGeometry(pocket, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3 }), trim, 0, 0.31, 0.49);
    // Broad accent band across the chest
    add(createBeveledBoxGeometry(1.985, 0.3, 1.045, 0.03, 0.03), accentMat, 0, 1.13, 0);
    // The hood lies on the shoulders, open at the front
    add(new THREE.TorusGeometry(0.6, 0.2, 14, 32, Math.PI * 1.56).rotateZ(-Math.PI * 0.28), cloth, 0, 1.78, -0.06, Math.PI / 2 + 0.16);
    add(new THREE.SphereGeometry(0.62, 24, 16).scale(1, 0.72, 0.52), cloth, 0, 1.6, -0.52);
    for (const sx of [-0.2, 0.2]) {
      add(new THREE.CylinderGeometry(0.036, 0.036, 0.5, 10), whiteMat, sx, 1.42, 0.55, -0.04, sx * 0.25);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), accentMat, sx * 1.12, 1.14, 0.58);
    }
  } else if (outfit === 'suit') {
    // Shirt and tie in the opening, lapels folded over the blazer, buttons, handkerchief
    const lapel = makeClothMat(liftDarkColor(shirtColor).multiplyScalar(0.7));
    put(flat([[-0.36, 1.62], [0.36, 1.62], [0.04, 0.62], [-0.04, 0.62]], 0.05), whiteMat, 0, 0.12, 0.48);
    put(flat([[-0.1, 1.5], [0.1, 1.5], [0.15, 0.86], [0, 0.66], [-0.15, 0.86]], 0.06), accentMat, 0, 0.12, 0.54);
    put(createBeveledBoxGeometry(0.26, 0.2, 0.16, 0.06, 0.05), accentMat, 0, 1.66, 0.58);
    for (const s of [-1, 1]) {
      put(flat([[0.02 * s, 0.58], [0.36 * s, 1.64], [0.7 * s, 1.64], [0.76 * s, 1.24], [0.6 * s, 1.18], [0.66 * s, 1.06]], 0.05), lapel, 0, 0.12, 0.53);
      put(createBeveledBoxGeometry(0.44, 0.09, 0.06, 0.03, 0.02), lapel, 0.6 * s, 0.46, 0.53);
    }
    for (const y of [0.32, 0.56]) put(new THREE.SphereGeometry(0.055, 14, 10), goldMat, 0.06, y, 0.54);
    put(flat([[0.5, 1.02], [0.76, 1.02], [0.72, 1.14], [0.63, 1.08], [0.54, 1.16]], 0.03, 0.015), whiteMat, 0, 0.12, 0.56);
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
  } else if (outfit === 'apron') {
    const cloth = makeClothMat(shirtAccent || '#ffffff');
    const trim = makeClothMat(liftDarkColor(shirtColor).multiplyScalar(0.75));
    put(flat([[-0.8, -0.16], [0.8, -0.16], [0.84, 0.62], [0.52, 0.8], [0.5, 1.36], [-0.5, 1.36], [-0.52, 0.8], [-0.84, 0.62]], 0.07), cloth, 0, 0.12, 0.5);
    put(flat([[-0.36, 0.1], [0.36, 0.1], [0.36, 0.52], [-0.36, 0.52]], 0.04), trim, 0, 0.12, 0.58);
    put(createBeveledBoxGeometry(2.03, 0.16, 1.06, 0.05, 0.03), trim, 0, 0.78, 0);
    for (const s of [-1, 1]) put(createBeveledBoxGeometry(0.14, 0.5, 0.06, 0.03, 0.02), cloth, 0.46 * s, 1.62, 0.52, -0.1, 0, -0.1 * s);
  } else if (outfit === 'armor') {
    // Fully metallic dark plates only mirror the dark studio: keep enough diffuse to read the shape
    const base = liftDarkColor(shirtColor || '#1e293b', 0.06);
    const plate = makePlasticMat(base.clone().lerp(new THREE.Color('#ffffff'), 0.12), { roughness: 0.3, metalness: 0.35, clearcoat: 0.7 });
    const deep = makePlasticMat(base.clone().multiplyScalar(0.45), { roughness: 0.45, metalness: 0.3 });
    const trim = makePlasticMat(shirtAccent || '#38e8ff', { roughness: 0.3, metalness: 0.4, clearcoat: 0.6 });
    const core = makePlasticMat('#000000', { emissive: shirtAccent || '#38e8ff', emissiveIntensity: 1.6, roughness: 0.4 });
    put(createBeveledBoxGeometry(2.0, 0.62, 1.06, 0.08, 0.05), deep, 0, 0.42, 0);
    for (const s of [-1, 1]) {
      // Breastplate in two halves with an edge in the accent colour, ribs below
      put(flat([[0.05 * s, 0.1], [0.62 * s, 0], [0.92 * s, 0.24], [0.94 * s, 0.86], [0.42 * s, 0.94], [0.05 * s, 0.76]], 0.12, 0.05), plate, 0, 0.76, 0.48);
      put(flat([[0.3 * s, 0.86], [0.94 * s, 0.78], [0.94 * s, 0.9], [0.42 * s, 1.0]], 0.08, 0.03), trim, 0, 0.76, 0.54);
      for (const y of [0.32, 0.54]) put(createBeveledBoxGeometry(0.66, 0.14, 0.1, 0.05, 0.04), plate, 0.42 * s, y, 0.54, 0, 0, -0.12 * s);
    }
    put(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 6).rotateX(Math.PI / 2), core, 0, 1.2, 0.66);
    put(createBeveledBoxGeometry(2.04, 0.2, 1.1, 0.06, 0.04), trim, 0, 0.12, 0);
    put(createBeveledBoxGeometry(0.4, 0.3, 0.14, 0.08, 0.05), goldMat, 0, 0.12, 0.55);
    put(createBeveledBoxGeometry(1.3, 0.24, 1.12, 0.1, 0.07), deep, 0, 1.72, 0);
  } else if (Object.hasOwn(OUTFITS, outfit)) {
    OUTFITS[outfit]({ put, box: createBeveledBoxGeometry, cloth: makeClothMat, plastic: makePlasticMat, shirt: liftDarkColor(shirtColor), accent: shirtAccent || '#38bdf8' });
  }
}

const kicksBall = (layer) => layer.rightProp === 'football' && ['power-kick', 'flying-kick'].includes(layer.pose);

/**
 * Builds an articulated 3D Roblox R15 character group ready for Three.js rendering.
 */
export function buildRobloxCharacterRig(layer) {
  const joints = resolveCharacterPoseJoints(layer.pose || 'hero-idle', layer.joints);

  const skinColor = layer.skinColor || '#f2bd94';
  const shirtColor = layer.shirtColor || '#0ea5e9';
  const shirtAccent = layer.shirtAccent || '#38bdf8';
  const pantsColor = layer.pantsColor || '#1e293b';
  const shoeColor = layer.shoeColor || '#0f172a';
  const hatColor = layer.hatColor || '#facc15';
  const propColor = layer.propColor || '#22c55e';
  const outfit = layer.outfit || 'jacket';

  const skinMat = makePlasticMat(skinColor, { roughness: 0.46, clearcoat: 0.2 });
  // Dark skin drinks the light of a night scene and would come out almost black: its own color, given back, keeps it as chosen
  const skin = new THREE.Color(skinColor);
  const light = 0.2126 * skin.r + 0.7152 * skin.g + 0.0722 * skin.b;
  skinMat.emissive.copy(skin);
  skinMat.emissiveIntensity = 0.75 * Math.max(0, 1 - light * 4) ** 1.5;
  const cloth = outfit === 'armor' ? (c) => makePlasticMat(c, { roughness: 0.4, clearcoat: 0.3 }) : makeClothMat;
  const shirtMat = cloth(liftDarkColor(shirtColor));
  const sleeveMat = ['classic', 'dress'].includes(outfit) ? skinMat : cloth(liftDarkColor(shirtColor));
  const cuffMat = cloth(shirtAccent);
  const pantsMat = makeClothMat(liftDarkColor(pantsColor));
  const hemMat = makeClothMat(liftDarkColor(pantsColor).multiplyScalar(1.5));
  const shoeMat = makePlasticMat(liftDarkColor(shoeColor, 0.024), { roughness: 0.25, clearcoat: 0.5 });
  const stripeMat = makePlasticMat(shirtAccent, { roughness: 0.35 });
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

  const torsoMesh = new THREE.Mesh(createBeveledBoxGeometry(1.96, 1.66, 1.02, 0.16, 0.1), shirtMat);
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

  // A large head: at the size of a phone the face is what tells the story
  const headAnchor = new THREE.Group();
  headAnchor.scale.setScalar(HEAD_SCALE);
  headAnchor.position.set(0, 0.76, 0);
  headGroup.add(headAnchor);

  const headMesh = new THREE.Mesh(new THREE.LatheGeometry(headProfile(), 48, Math.PI), skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headAnchor.add(headMesh);

  // Scenes of the versions before 9 had hair among the hats
  const legacyHair = layer.hat === 'hair-spiky';
  const hat = legacyHair ? 'none' : layer.hat;
  const hairStyle = legacyHair ? 'spiky' : layer.hair;
  const hairColor = (legacyHair ? hatColor : layer.hairColor) || '#4a2c1c';

  const faceMesh = new THREE.Mesh(
    createFaceGeometry(),
    new THREE.MeshPhysicalMaterial({ map: makeFaceTexture(layer.expression || 'happy', { eyeColor: layer.eyeColor, browColor: hairStyle && hairStyle !== 'none' ? `#${new THREE.Color(hairColor).multiplyScalar(0.36).getHexString()}` : undefined, skinColor }), transparent: true, depthWrite: false, roughness: 0.4, clearcoat: 0.3 })
  );
  faceMesh.receiveShadow = true;
  headAnchor.userData.isHead = true;
  character.userData.face = faceMesh;
  headAnchor.add(faceMesh);

  if (HAIR_STYLES.includes(hairStyle) && hat !== 'ninja-mask') {
    headAnchor.add(buildHair(hairStyle, hairColor, { under: Boolean(hat) && !['none', 'crown', 'headphones', 'visor'].includes(hat) }));
  }
  const hatGroup = new THREE.Group();
  headAnchor.add(hatGroup);
  addHatMesh(hatGroup, hat, hatColor, shirtAccent);
  // Hats are made for a bald head
  if (hairStyle && hairStyle !== 'none') hatGroup.scale.setScalar(1.1);
  hatGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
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
    const sleeve = new THREE.Mesh(createBendableLimbGeometry(curve, { width: 0.84, depth: 0.88, radius: 0.15 }), sleeveMat);
    sleeve.position.y = top;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulder.add(sleeve);

    if (outfit === 'armor') {
      const base = liftDarkColor(shirtColor, 0.06);
      const plate = makePlasticMat(base.clone().lerp(new THREE.Color('#ffffff'), 0.12), { roughness: 0.3, metalness: 0.35, clearcoat: 0.7 });
      for (const [size, y, material] of [[[1.04, 0.44, 1.08], 0.3, plate], [[1.1, 0.13, 1.14], 0.08, cuffMat], [[0.98, 0.34, 1.0], -0.08, plate]]) {
        const pad = new THREE.Mesh(createBeveledBoxGeometry(...size, 0.14, 0.1), material);
        pad.position.set(isLeft ? 0.06 : -0.06, y, 0);
        pad.castShadow = true;
        pad.receiveShadow = true;
        shoulder.add(pad);
      }
    }

    // Everything past the elbow hangs from the end of the folded sleeve
    const wrist = new THREE.Group();
    const end = curve.pointAt(sleeveLength);
    wrist.position.set(0, top + end.y, end.z);
    wrist.rotation.x = -elbowBend * DEG;
    shoulder.add(wrist);
    bones[isLeft ? 'leftWrist' : 'rightWrist'] = wrist;

    if (!['classic', 'dress'].includes(outfit)) {
      const cuff = new THREE.Mesh(createBeveledBoxGeometry(0.88, 0.16, 0.92, 0.04, 0.025), cuffMat);
      cuff.position.set(0, 0.03, 0);
      cuff.castShadow = true;
      wrist.add(cuff);
    }

    const palm = new THREE.Mesh(createBeveledBoxGeometry(0.76, 0.5, 0.8, 0.14, 0.1), skinMat);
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
    const held = isLeft ? layer.leftProp : layer.rightProp;
    // In a kick the ball leaves the hand for the foot (buildLeg)
    if (!kicksBall(layer) || isLeft) addHandPropMesh(propAnchor, held, propColor, shirtAccent);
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
    const leg = new THREE.Mesh(createBendableLimbGeometry(curve, { width: 0.92, depth: 0.94, radius: 0.15 }), pantsMat);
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

    // Turned-up hem, then a sneaker in layers: sole, upper, toe cap, laces, stripe
    const part = (geometry, material, x, y, z, rx = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.x = rx;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      ankle.add(mesh);
    };
    part(createBeveledBoxGeometry(0.98, 0.2, 1.0, 0.1, 0.06), hemMat, 0, 0.1, 0);
    part(createBeveledBoxGeometry(1.0, 0.4, 1.18, 0.16, 0.1), shoeMat, 0, -0.12, 0.1);
    part(createBeveledBoxGeometry(0.92, 0.26, 0.4, 0.12, 0.09), soleMat, 0, -0.18, 0.62);
    part(createBeveledBoxGeometry(1.06, 0.17, 1.4, 0.08, 0.05), soleMat, 0, -0.35, 0.15);
    for (const z of [0.36, 0.5]) part(createBeveledBoxGeometry(0.56, 0.07, 0.08, 0.03, 0.02), soleMat, 0, 0.09 - (z - 0.36) * 0.5, z, 0.3);
    for (const x of [-0.5, 0.5]) part(createBeveledBoxGeometry(0.05, 0.14, 0.6, 0.02, 0.015), stripeMat, x, -0.12, 0.05, 0.25);

    if (!isLeft && kicksBall(layer)) {
      const ball = new THREE.Group();
      ball.position.set(-0.12, -0.35, 1.42);
      ball.scale.setScalar(1.12);
      ankle.add(ball);
      addHandPropMesh(ball, 'football');
      ball.children[0].position.y = 0.86;
    }
  };

  buildLeg('left');
  buildLeg('right');

  character.userData.bones = bones;
  // Height above the ground of the lowest foot, for the shadow
  character.userData.airborne = Math.max(0, Number(joints.bodyY || 0)) * 3;
  return character;
}
