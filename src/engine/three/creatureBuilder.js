/**
 * Blocky 3D creatures (`creature3d`): pets with a big head and glossy eyes, and the monsters of horror and boss covers.
 *
 * Built around the origin, facing +z, about 5.5 units tall so that zoom 1 fills the layer box.
 * `userData.face` is the flat area that carries the expression: the audit measures how much of it is visible.
 */
import * as THREE from 'three';
import { CREATURE_TYPES } from '../../../shared/worldCatalog.js';
import { buildRobloxCharacterRig, liftDarkColor, makePlasticMat } from './RobloxRigBuilder.js';
import { shapeGeometry } from './worlds/kit.js';

const hex = (c) => `#${new THREE.Color(c).getHexString()}`;
function shade(color, dl = 0, ds = 0, dh = 0) {
  const c = new THREE.Color(color);
  const hsl = c.getHSL({ h: 0, s: 0, l: 0 });
  return hex(c.setHSL((hsl.h + dh + 1) % 1, THREE.MathUtils.clamp(hsl.s + ds, 0, 1), THREE.MathUtils.clamp(hsl.l + dl, 0, 1)));
}

// ---------------------------------------------------------------- parts

function addMesh(parent, geometry, material, at = [0, 0, 0], rot = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...rot);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
/** Rounded block placed by its centre. `taper` narrows the top. */
const soft = (parent, material, size, at, { rot, r = 0.22, taper = 1 } = {}) => addMesh(parent, shapeGeometry('soft', ...size, r, 4, taper), material, at, rot);
const block = (parent, material, size, at, { rot, bevel = 0.06, taper = 1 } = {}) => addMesh(parent, shapeGeometry('box', ...size, bevel, taper), material, at, rot);

function plate(parent, material, points, depth, at, rot, bevel = 0.05) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 });
  geo.translate(0, 0, -depth / 2);
  return addMesh(parent, geo, material, at, rot);
}

/** Chain of blocks along a curve in the y/z plane (tails). */
function chain(parent, count, at, step, sizeAt, materialAt, startAngle, bend, side = 0) {
  const p = new THREE.Vector3(...at);
  let a = startAngle;
  for (let i = 0; i < count; i++) {
    const s = sizeAt(i);
    soft(parent, materialAt(i), [s, s, step * 1.35], [p.x, p.y, p.z], { rot: [a, side, 0], r: s * 0.3 });
    p.add(new THREE.Vector3(0, 0, -step).applyEuler(new THREE.Euler(a, side, 0)));
    a += bend;
  }
}

/** Pure emitter: with the studio light on top of it a red glow would turn pink. */
const glowMat = (color, power = 1) => makePlasticMat('#000000', { emissive: color, emissiveIntensity: power, roughness: 0.6, clearcoat: 0 });

// ---------------------------------------------------------------- faces

function eyeGlossy(ctx, x, y, rx, ry, iris) {
  ctx.fillStyle = '#0a0b14';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coloured light in the lower half: this is what makes big eyes look alive
  const g = ctx.createRadialGradient(x, y + ry * 0.55, 2, x, y + ry * 0.4, rx * 1.05);
  g.addColorStop(0, iris);
  g.addColorStop(1, 'rgba(10,11,20,0)');
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.88, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = g;
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.3, y - ry * 0.4, rx * 0.36, ry * 0.27, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + rx * 0.36, y + ry * 0.34, rx * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Face decal, drawn on a 1024x1024 canvas stretched on a w x h plane. `spec`: eye spacing, height and size (0..1),
 * iris colour, mouth height and kind. Expressions: happy | angry | shocked.
 */
function petFace(head, w, h, z, expression, { spacing = 0.27, eyeY = 0.42, eyeW = 0.122, eyeH = 0.18, mouthZ = null, iris = '#5aa9ff', mouthY = 0.72, mouth = 'smile', lid = '#333', blush = '#ff7d9c', lashes = false } = {}) {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  // Correct the stretch of the plane, or round eyes would become ovals
  const k = w / h;
  ctx.scale(1 / k, 1);
  const W = S * k;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const [lx, rx] = [W * (0.5 - spacing), W * (0.5 + spacing)];
  const y = S * eyeY;
  const ew = W * eyeW;
  const eh = S * eyeH;

  if (blush) {
    for (const [x, d] of [[lx, -1], [rx, 1]]) {
      const g = ctx.createRadialGradient(x + d * ew * 0.9, y + eh * 1.35, 4, x + d * ew * 0.9, y + eh * 1.35, ew * 0.95);
      g.addColorStop(0, `${blush}cc`);
      g.addColorStop(1, `${blush}00`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, S);
    }
  }
  if (expression === 'shocked') {
    for (const x of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0a0b14';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.ellipse(x, y, ew * 1.12, eh * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      eyeGlossy(ctx, x, y, ew * 0.46, eh * 0.46, iris);
    }
  } else {
    for (const x of [lx, rx]) eyeGlossy(ctx, x, y, ew, eh, iris);
    if (expression === 'angry') {
      for (const [x, d] of [[lx, 1], [rx, -1]]) {
        // Lid in the colour of the fur, then a thick brow on its edge
        ctx.fillStyle = lid;
        ctx.beginPath();
        ctx.moveTo(x - d * ew * 1.4, y - eh * 1.25);
        ctx.lineTo(x - d * ew * 1.4, y - eh * 0.78);
        ctx.lineTo(x + d * ew * 1.25, y - eh * 0.12);
        ctx.lineTo(x + d * ew * 1.25, y - eh * 1.25);
        ctx.fill();
        ctx.strokeStyle = '#0a0b14';
        ctx.lineWidth = 34;
        ctx.beginPath();
        ctx.moveTo(x - d * ew * 1.15, y - eh * 0.82);
        ctx.lineTo(x + d * ew * 1.05, y - eh * 0.2);
        ctx.stroke();
      }
    }
  }
  if (lashes && expression !== 'angry') {
    ctx.strokeStyle = '#0a0b14';
    ctx.lineWidth = 16;
    for (const [x, d] of [[lx, -1], [rx, 1]]) {
      for (const a of [0.55, 0.95]) {
        ctx.beginPath();
        ctx.moveTo(x + d * Math.cos(a) * ew * 0.95, y - Math.sin(a) * eh * 0.95);
        ctx.lineTo(x + d * Math.cos(a) * ew * 1.5, y - Math.sin(a) * eh * 1.35);
        ctx.stroke();
      }
    }
  }

  // On a muzzle the mouth needs its own plane, further out than the eyes
  if (mouthZ !== null) {
    const front = document.createElement('canvas');
    front.width = S;
    front.height = S;
    const mouthCtx = front.getContext('2d');
    mouthCtx.scale(1 / k, 1);
    mouthCtx.lineCap = 'round';
    mouthCtx.lineJoin = 'round';
    drawMouth(mouthCtx, W * 0.5, S * mouthY, expression, mouth);
    facePlane(head, w, h, mouthZ, front);
  } else {
    drawMouth(ctx, W * 0.5, S * mouthY, expression, mouth);
  }
  return facePlane(head, w, h, z, canvas);
}

function drawMouth(ctx, mx, my, expression, mouth) {
  if (mouth === 'none') return;
  ctx.strokeStyle = '#0a0b14';
  ctx.lineWidth = 17;
  if (expression === 'shocked') {
    ctx.fillStyle = '#6b1420';
    ctx.beginPath();
    ctx.ellipse(mx, my + 26, 44, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'angry') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(mx - 105, my + 58);
    ctx.quadraticCurveTo(mx, my - 26, mx + 105, my + 58);
    ctx.quadraticCurveTo(mx, my + 74, mx - 105, my + 58);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 9;
    for (const t of [-52, 0, 52]) {
      ctx.beginPath();
      ctx.moveTo(mx + t, my + 14 + Math.abs(t) * 0.22);
      ctx.lineTo(mx + t, my + 64);
      ctx.stroke();
    }
  } else if (mouth === 'cat') {
    ctx.beginPath();
    ctx.arc(mx - 42, my, 42, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx + 42, my, 42, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
  } else {
    // Open happy mouth with a tongue
    ctx.fillStyle = '#7a1626';
    const open = new Path2D(`M ${mx - 88} ${my} Q ${mx} ${my + 20} ${mx + 88} ${my} Q ${mx + 64} ${my + 104} ${mx} ${my + 104} Q ${mx - 64} ${my + 104} ${mx - 88} ${my} Z`);
    ctx.fill(open);
    ctx.save();
    ctx.clip(open);
    ctx.fillStyle = '#ff7b8f';
    ctx.beginPath();
    ctx.ellipse(mx, my + 98, 50, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.stroke(open);
  }
}

function facePlane(head, w, h, z, canvas = null) {
  let map = null;
  if (canvas) {
    map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: map ? 1 : 0 }));
  mesh.position.set(0, 0, z);
  const front = new THREE.Vector3(0, 0, 1);
  mesh.userData.samples = [[-0.27, 0.1], [0.27, 0.1], [-0.27, -0.02], [0.27, -0.02], [0, -0.24], [-0.1, -0.24], [0.1, -0.24]].map(([x, y]) => ({ point: new THREE.Vector3(x * w, y * h, 0.02), normal: front }));
  head.add(mesh);
  return mesh;
}

// ---------------------------------------------------------------- pets

/** Common pet body: head, trunk, four paws. Returns the groups the species decorate. */
function petBase(root, mats, { headSize = [3.5, 2.9, 2.7], headAt = [0, 1.25, 0.45], paw = mats.accent, belly = mats.accent } = {}) {
  const head = new THREE.Group();
  head.position.set(...headAt);
  head.userData.isHead = true;
  root.add(head);
  soft(head, mats.body, headSize, [0, 0, 0], { r: 0.5 });
  soft(root, mats.body, [2.15, 1.75, 2.5], [0, -0.95, -0.35], { r: 0.42 });
  soft(root, belly, [1.4, 1.25, 0.34], [0, -0.95, 0.8], { r: 0.17 });
  for (const sx of [-1, 1]) {
    for (const [z, h] of [[0.5, 1.05], [-1.15, 0.95]]) {
      soft(root, mats.body, [0.84, h, 0.88], [sx * 0.68, -1.8, z], { r: 0.22 });
      soft(root, paw, [0.92, 0.46, 1.04], [sx * 0.68, -2.24, z + 0.07], { r: 0.2 });
    }
  }
  return { head, top: headSize[1] / 2, front: headSize[2] / 2, half: headSize[0] / 2, size: headSize };
}

const SPECIES = {
  cat(root, m, c, expression) {
    const { head, top, front } = petBase(root, m);
    for (const sx of [-1, 1]) {
      plate(head, m.body, [[-0.62, 0], [0.62, 0], [0.16 * sx, 1.15]], 0.5, [sx * 1.08, top - 0.18, -0.05], [-0.08, 0, -sx * 0.16], 0.12);
      plate(head, m.pink, [[-0.34, 0], [0.34, 0], [0.1 * sx, 0.68]], 0.1, [sx * 1.07, top - 0.02, 0.32], [-0.08, 0, -sx * 0.16], 0.05);
      for (const [y, r] of [[-0.52, 0.12], [-0.8, -0.1]]) block(head, m.dark, [0.85, 0.06, 0.06], [sx * 1.68, y, front - 0.32], { rot: [0, sx * 0.4, sx * r], bevel: 0.02 });
    }
    // Stripes wrap over the top of the head
    for (const x of [-0.52, 0, 0.52]) soft(head, m.shade, [0.26, 0.62 - Math.abs(x) * 0.35, 1.7], [x, top - 0.24 + Math.abs(x) * 0.08, front - 0.78], { r: 0.09 });
    for (const z of [-0.2, -0.85]) soft(root, m.shade, [2.24, 0.7, 0.32], [0, -0.42, z], { r: 0.12 });
    soft(head, m.accent, [1.35, 0.74, 0.34], [0, -0.7, front - 0.02], { r: 0.18 });
    soft(head, m.pink, [0.4, 0.26, 0.2], [0, -0.43, front + 0.17], { r: 0.09 });
    chain(root, 7, [0.1, -0.75, -1.6], 0.5, () => 0.52, (i) => (i > 4 ? m.accent : i % 2 ? m.shade : m.body), 0.55, 0.3, -0.5);
    return petFace(head, 3.1, 2.6, front + 0.19, expression, { mouth: 'cat', mouthY: 0.745, eyeY: 0.45, iris: '#57d24a', lid: c.body });
  },

  dog(root, m, c, expression) {
    const { head, top, front, half } = petBase(root, m);
    for (const sx of [-1, 1]) {
      soft(head, m.shade, [0.62, 1.95, 1.2], [sx * (half + 0.1), 0.18, 0.05], { r: 0.26, rot: [0.1, 0, sx * 0.16] });
      soft(head, m.shade, [0.95, 0.5, 1.15], [sx * (half - 0.28), top - 0.12, 0.05], { r: 0.22, rot: [0, 0, -sx * 0.2] });
    }
    soft(head, m.accent, [0.75, 1.3, 0.2], [0, 0.75, front - 0.05], { r: 0.1 });
    soft(head, m.accent, [1.6, 0.95, 0.62], [0, -0.66, front + 0.1], { r: 0.26 });
    soft(head, m.dark, [0.62, 0.42, 0.34], [0, -0.32, front + 0.4], { r: 0.15 });
    if (expression === 'happy') soft(head, m.tongue, [0.44, 0.52, 0.2], [0, -1.06, front + 0.36], { r: 0.09, rot: [-0.1, 0, 0] });
    soft(root, m.collar, [2.1, 0.36, 2.0], [0, -0.32, 0.1], { r: 0.14 });
    soft(root, m.gold, [0.5, 0.5, 0.16], [0, -0.62, 1.22], { r: 0.08 });
    chain(root, 4, [0, -0.5, -1.55], 0.48, (i) => 0.58 - i * 0.05, (i) => (i > 2 ? m.accent : m.body), 1.0, 0.18, -0.45);
    return petFace(head, 3.1, 2.6, front + 0.06, expression, { eyeY: 0.4, spacing: 0.29, mouthY: 0.76, mouthZ: front + 0.43, mouth: 'cat', iris: '#c9803a', lid: c.body });
  },

  bunny(root, m, c, expression) {
    const { head, top, front } = petBase(root, m, { belly: m.white });
    for (const sx of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(sx * 0.78, top - 0.15, -0.1);
      ear.rotation.set(-0.08, 0, -sx * 0.14);
      head.add(ear);
      soft(ear, m.body, [0.88, 2.0, 0.55], [0, 0.85, 0], { r: 0.26 });
      soft(ear, m.accent, [0.48, 1.35, 0.2], [0, 0.85, 0.24], { r: 0.1 });
      if (sx < 0) {
        soft(ear, m.body, [0.88, 0.6, 1.15], [0, 1.75, 0.32], { r: 0.24, rot: [0.35, 0, 0] });
      } else {
        soft(ear, m.body, [0.84, 0.95, 0.55], [0, 1.85, 0], { r: 0.26 });
        soft(ear, m.accent, [0.46, 0.75, 0.2], [0, 1.68, 0.24], { r: 0.1 });
      }
      soft(head, m.body, [0.74, 0.58, 0.32], [sx * 0.34, -0.68, front + 0.02], { r: 0.2 });
    }
    soft(head, m.accent, [0.42, 0.28, 0.22], [0, -0.4, front + 0.12], { r: 0.1 });
    for (const sx of [-1, 1]) soft(head, m.white, [0.23, 0.4, 0.12], [sx * 0.125, -1.02, front + 0.08], { r: 0.05 });
    soft(root, m.white, [1.0, 1.0, 0.9], [0, -0.7, -1.75], { r: 0.42 });
    // Bow, so a white pet does not vanish on a bright background
    for (const sx of [-1, 1]) plate(root, m.accent, [[0, -0.14], [sx * 0.8, -0.42], [sx * 0.8, 0.42], [0, 0.14]], 0.2, [0, -0.62, 1.2], [0, 0, 0], 0.08);
    soft(root, m.shadeAccent, [0.36, 0.36, 0.44], [0, -0.62, 1.24], { r: 0.1 });
    return petFace(head, 3.1, 2.6, front + 0.03, expression, { mouthY: 1.2, mouth: 'none', eyeY: 0.42, iris: c.accent, lid: shade(c.body, -0.05) });
  },

  unicorn(root, m, c, expression) {
    const { head, top, front, half } = petBase(root, m, { headSize: [3.3, 2.75, 2.6] });
    const mane = [c.accent, '#8f7bff', '#5fd4ff', '#ffd24a', c.accent, '#8f7bff', '#5fd4ff'].map((x) => makePlasticMat(x, { roughness: 0.3, clearcoat: 0.4 }));
    // Spiral horn: stacked twisted blocks
    for (let i = 0; i < 6; i++) block(head, m.gold, [0.72 - i * 0.1, 0.42, 0.72 - i * 0.1], [0, top + 0.1 + i * 0.32, front - 0.75 + i * 0.07], { rot: [0.2, i * 0.45, 0], bevel: 0.07, taper: 0.86 });
    for (const sx of [-1, 1]) {
      plate(head, m.body, [[-0.36, 0], [0.36, 0], [0.05 * sx, 0.85]], 0.34, [sx * 1.15, top - 0.12, -0.1], [0, 0, -sx * 0.2], 0.1);
      plate(head, m.accent, [[-0.18, 0], [0.18, 0], [0.03 * sx, 0.5]], 0.08, [sx * 1.15, top, 0.17], [0, 0, -sx * 0.2], 0.04);
    }
    // Mane: chunky locks over the top and down one side
    [[0.3, top + 0.15, 0.75, 0.95], [-0.35, top + 0.28, 0.35, 1.05], [0.15, top + 0.3, -0.35, 1.1], [-0.2, top + 0.1, -1.0, 1.0]].forEach(([x, y, z, s], i) => soft(head, mane[i], [s, s * 0.75, s], [x, y, z], { r: 0.26, rot: [0, i * 0.4, 0.2 - i * 0.12] }));
    [[half + 0.05, 0.75, 0.15], [half + 0.15, 0.05, -0.05], [half + 0.1, -0.7, 0.05], [half - 0.1, -1.35, 0.05]].forEach(([x, y, z], i) => soft(head, mane[i + 2], [0.68, 0.92, 1.15 - i * 0.1], [x, y, z], { r: 0.26, rot: [0, 0, 0.12 - i * 0.1] }));
    soft(head, m.muzzle, [1.6, 0.85, 0.4], [0, -0.72, front], { r: 0.2 });
    chain(root, 5, [0, -0.5, -1.55], 0.5, (i) => 0.75 - Math.abs(i - 2) * 0.08, (i) => mane[i], 0.2, -0.32, -0.5);
    return petFace(head, 2.9, 2.5, front + 0.22, expression, { mouth: 'cat', mouthY: 0.76, eyeY: 0.43, iris: c.accent, lashes: true, lid: shade(c.body, -0.05) });
  },

  dragon(root, m, c, expression) {
    const { head, top, front, half } = petBase(root, m);
    for (const sx of [-1, 1]) {
      // Horns bend back in three blocks
      [[0.62, 0.7, 0, 0], [0.46, 0.65, 0.5, -0.18], [0.28, 0.6, 0.98, -0.42]].forEach(([w, h, y, z], i) => block(head, m.accent, [w, h, w], [sx * (1.0 + i * 0.13), top + 0.15 + y, -0.25 + z], { rot: [-0.25 - i * 0.22, 0, -sx * 0.25], taper: i === 2 ? 0.25 : 0.82, bevel: 0.08 }));
      plate(head, m.shade, [[0, -0.4], [0.95 * sx, 0.1], [0.7 * sx, -0.25], [0.9 * sx, -0.55], [0, -0.75]], 0.16, [sx * (half - 0.08), 0.1, -0.35], [0, -sx * 0.35, 0], 0.05);
      // Wings: a bone and a scalloped membrane
      const wing = new THREE.Group();
      wing.position.set(sx * 0.95, -0.35, -0.95);
      wing.rotation.set(0.1, -sx * 0.3, sx * 0.12);
      wing.scale.setScalar(1.12);
      root.add(wing);
      plate(wing, m.accent, [[0, -0.35], [0.55, 1.5], [2.5, 2.25], [2.35, 1.2], [1.95, 1.15], [1.8, 0.35], [1.25, 0.45], [0.95, -0.35], [0.5, -0.1]].map(([x, y]) => [x * sx, y]), 0.1, [0, 0, 0], [0, 0, 0], 0.05);
      const bone = (x0, y0, x1, y1, t) => block(wing, m.body, [t, Math.hypot(x1 - x0, y1 - y0) + t * 0.7, 0.3], [sx * (x0 + x1) * 0.5, (y0 + y1) / 2, 0.06], { rot: [0, 0, -sx * Math.atan2(x1 - x0, y1 - y0)], bevel: 0.08 });
      bone(0, -0.3, 0.55, 1.55, 0.34);
      bone(0.55, 1.5, 2.55, 2.28, 0.28);
      bone(0.55, 1.5, 1.85, 0.4, 0.17);
      bone(0.55, 1.5, 0.98, -0.3, 0.17);
      if (expression !== 'shocked') block(head, m.white, [0.24, 0.42, 0.16], [sx * 0.46, -1.02, front + 0.24], { rot: [Math.PI, 0, 0], taper: 0.15, bevel: 0.03 });
      soft(head, m.dark, [0.17, 0.13, 0.08], [sx * 0.28, -0.42, front + 0.34], { r: 0.04 });
    }
    for (let i = 0; i < 4; i++) block(head, m.accent, [0.3, 0.62 - i * 0.06, 0.55], [0, top + 0.18, 0.7 - i * 0.6], { taper: [0.7, 0.2], bevel: 0.05 });
    soft(head, m.body, [1.75, 0.92, 0.55], [0, -0.62, front + 0.06], { r: 0.24 });
    for (let i = 0; i < 3; i++) soft(root, m.accent, [1.45, 0.36, 0.36], [0, -0.55 - i * 0.42, 0.88], { r: 0.12 });
    chain(root, 6, [0, -1.2, -1.45], 0.52, (i) => 0.95 - i * 0.12, () => m.body, 0.15, 0.2, -0.65);
    return petFace(head, 3.1, 2.6, front + 0.05, expression, { eyeY: 0.4, spacing: 0.29, mouthY: 0.76, mouthZ: front + 0.36, mouth: 'cat', iris: c.accent, lid: c.body, blush: null });
  },

  slime(root, m, c, expression) {
    const head = new THREE.Group();
    head.position.set(0, -0.35, 0);
    head.userData.isHead = true;
    root.add(head);
    // Opaque back shell, bright core, transparent front shell: jelly that still has a solid outline
    const size = [4.7, 3.9, 4.1];
    const jelly = { roughness: 0.08, clearcoat: 1 };
    const back = makePlasticMat(shade(c.body, -0.06), jelly);
    back.side = THREE.BackSide;
    const frontMat = makePlasticMat(c.body, { ...jelly, emissive: c.body, emissiveIntensity: 0.12 });
    Object.assign(frontMat, { transparent: true, opacity: 0.6, depthWrite: false });
    soft(head, back, size, [0, 0, 0], { r: 0.95, taper: 0.88 }).castShadow = false;
    soft(head, makePlasticMat(shade(c.body, 0.1), { emissive: c.body, emissiveIntensity: 0.28 }), [3.3, 2.6, 2.7], [0, -0.15, 0], { r: 0.6, taper: 0.88 });
    for (const [x, y, z, s] of [[1.4, 0.8, 1.35, 0.28], [-1.55, -0.9, 1.4, 0.22], [1.6, -0.4, 1.3, 0.18], [-1.2, 1.15, 1.2, 0.2]]) soft(head, makePlasticMat(c.accent, { emissive: c.accent, emissiveIntensity: 0.35 }), [s, s, s], [x, y, z], { r: s * 0.4 });
    const shell = soft(head, frontMat, size, [0, 0, 0], { r: 0.95, taper: 0.88 });
    shell.renderOrder = 2;
    // Puddle and drips
    for (const [x, z, w, d] of [[0, 0.1, 5.4, 4.7], [-2.1, 1.3, 1.6, 1.4], [2.25, 0.9, 1.5, 1.5], [0.7, 2.0, 1.8, 1.2]]) soft(root, m.gloss, [w, 0.42, d], [x, -2.25, z], { r: 0.2 });
    soft(head, m.gloss, [0.95, 0.75, 0.95], [-0.95, 2.05, 0.1], { r: 0.34 });
    // Hard highlights of a wet surface
    const wet = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 });
    for (const [x, y, w, h] of [[-0.78, 1.32, 0.8, 0.22], [-1.3, 1.02, 0.22, 0.42]]) soft(head, wet, [w, h, 0.05], [x, y, size[2] / 2 - 0.06], { r: 0.1, rot: [-0.06, 0, 0] }).renderOrder = 3;
    const face = petFace(head, 3.9, 3.2, size[2] / 2 + 0.06, expression, { eyeY: 0.47, spacing: 0.22, eyeW: 0.1, eyeH: 0.165, mouthY: 0.68, iris: c.accent, lid: c.body });
    face.renderOrder = 4;
    return face;
  },

  // -------------------------------------------------------------- boss and horror

  monster(root, m, c, expression) {
    const skin = makePlasticMat(liftDarkColor(c.body, 0.012), { roughness: 0.42, clearcoat: 0.5 });
    const skin2 = makePlasticMat(liftDarkColor(shade(c.body, 0.04), 0.022), { roughness: 0.5, clearcoat: 0.3 });
    const glow = glowMat(c.accent, 1.35);
    const bone = makePlasticMat('#f3ead6', { roughness: 0.3, clearcoat: 0.6, emissive: '#7a1510', emissiveIntensity: 0.25 });
    // Hunched trunk with ribs, wide shoulders, thin waist
    soft(root, skin, [2.0, 1.4, 1.4], [0, -1.0, -0.25], { r: 0.3 });
    soft(root, skin, [3.3, 1.9, 1.9], [0, 0.35, -0.35], { r: 0.45, rot: [0.25, 0, 0] });
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) soft(root, skin2, [0.95 - i * 0.12, 0.17, 0.3], [sx * 0.55, 0.1 - i * 0.4, 0.62 - i * 0.12], { r: 0.07, rot: [0, 0, -sx * 0.22] });
    for (let i = 0; i < 5; i++) block(root, skin2, [0.4, 0.95 - i * 0.08, 0.5], [(i - 2) * 0.62, 1.25 - Math.abs(i - 2) * 0.16, -0.85], { rot: [-0.55, 0, -(i - 2) * 0.2], taper: 0.12, bevel: 0.05 });
    // Head pushed forward: the grin is the whole face
    const head = new THREE.Group();
    head.position.set(0, 1.45, 0.75);
    head.rotation.set(0.05, 0, 0.09);
    head.userData.isHead = true;
    root.add(head);
    soft(head, skin, [2.75, 2.35, 2.0], [0, 0, 0], { r: 0.42 });
    const open = expression === 'shocked' ? 1.15 : expression === 'angry' ? 0.82 : 0.6;
    soft(head, skin, [2.5, 0.5, 1.9], [0, -1.05 - open * 0.42, 0.06], { r: 0.18, rot: [0.1, 0, 0] });
    block(head, makePlasticMat('#220205', { roughness: 0.7, clearcoat: 0, emissive: c.accent, emissiveIntensity: 0.16 }), [2.3, open + 0.45, 0.4], [0, -0.7 - open * 0.25, 0.83], { bevel: 0.05 });
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.255;
      const lift = Math.abs(i - 4) * 0.055;
      const long = i % 2 ? 0.62 : 0.42;
      block(head, bone, [0.235, long * (0.7 + open * 0.4), 0.22], [x, -0.42 + lift, 1.02], { rot: [Math.PI, 0, 0], taper: 0.12, bevel: 0.03 });
      block(head, bone, [0.225, (1.04 - long) * (0.7 + open * 0.35), 0.22], [x + 0.03, -0.92 - open * 0.5 + lift, 1.04], { taper: 0.12, bevel: 0.03 });
    }
    for (const sx of [-1, 1]) {
      // Slanted burning eyes, with a hard white centre
      const big = expression === 'shocked';
      const tilt = expression === 'happy' ? sx * 0.18 : -sx * -0.42;
      plate(head, glow, big ? [[-0.34, -0.3], [0.34, -0.3], [0.34, 0.3], [-0.34, 0.3]] : [[-0.5 * sx, -0.12], [0.38 * sx, -0.24], [0.5 * sx, 0.2], [-0.5 * sx, 0.02]].map(([x, y]) => [x, y * 1.25]), 0.08, [sx * 0.68, 0.42, 1.02], [0, 0, tilt * 0.6], 0.04);
      soft(head, glowMat('#fff2e8', 1.1), [0.17, 0.17, 0.1], [sx * 0.66, 0.42, 1.1], { r: 0.06 });
      // Jagged horns
      block(head, skin2, [0.6, 0.95, 0.6], [sx * 1.0, 1.35, -0.2], { rot: [-0.1, 0, -sx * 0.42], taper: 0.72, bevel: 0.07 });
      block(head, skin2, [0.44, 1.0, 0.44], [sx * 1.2, 2.05, -0.22], { rot: [0.05, 0, sx * 0.25], taper: 0.1, bevel: 0.05 });
      // Long arms, the claws reach the ground in front
      const arm = new THREE.Group();
      arm.position.set(sx * 1.85, 0.75, -0.2);
      arm.rotation.set(-0.35, 0, sx * 0.36);
      root.add(arm);
      soft(arm, skin, [1.05, 1.05, 1.05], [0, 0, 0], { r: 0.3 });
      soft(arm, skin, [0.66, 1.75, 0.7], [0, -0.85, 0], { r: 0.2 });
      const fore = new THREE.Group();
      fore.position.set(0, -1.6, 0);
      fore.rotation.set(-0.55, 0, -sx * 0.55);
      arm.add(fore);
      soft(fore, skin, [0.8, 1.55, 0.82], [0, -0.6, 0], { r: 0.24 });
      block(fore, skin2, [0.26, 0.7, 0.32], [sx * 0.42, 0.05, -0.2], { rot: [-0.5, 0, -sx * 0.7], taper: 0.12, bevel: 0.04 });
      soft(fore, skin, [1.05, 0.6, 0.95], [0, -1.45, 0.05], { r: 0.2 });
      for (let i = 0; i < 4; i++) {
        soft(fore, skin, [0.23, 0.5, 0.26], [(i - 1.5) * 0.29, -1.85, 0.2], { r: 0.08, rot: [-0.3, 0, (i - 1.5) * 0.13] });
        block(fore, bone, [0.19, 0.62, 0.2], [(i - 1.5) * 0.34, -2.28, 0.38], { rot: [Math.PI - 0.45, 0, -(i - 1.5) * 0.12], taper: 0.1, bevel: 0.03 });
      }
      soft(root, skin, [0.82, 1.2, 0.95], [sx * 0.62, -1.75, -0.2], { r: 0.2 });
      soft(root, skin2, [0.98, 0.42, 1.35], [sx * 0.66, -2.28, 0.08], { r: 0.15 });
    }
    return facePlane(head, 2.5, 2.2, 1.18);
  },

  ghost(root, m, c, expression) {
    const sheet = makePlasticMat(c.body, { roughness: 0.38, clearcoat: 0.35, emissive: c.accent, emissiveIntensity: 0.14 });
    const fold = makePlasticMat(shade(c.body, -0.1, 0.05), { roughness: 0.45, clearcoat: 0.2, emissive: c.accent, emissiveIntensity: 0.2 });
    const glow = glowMat(c.accent, 1.2);
    const hollow = makePlasticMat('#04070d', { roughness: 0.9, clearcoat: 0 });
    const head = new THREE.Group();
    head.position.set(0, 1.35, 0.15);
    head.rotation.set(0.1, 0, -0.07);
    head.userData.isHead = true;
    root.add(head);
    soft(head, sheet, [3.4, 2.9, 2.6], [0, 0, 0], { r: 0.62, taper: 0.9 });
    // Torn sheet: long strips of different length, spreading and trailing back
    soft(root, sheet, [3.3, 2.1, 2.35], [0, -0.35, -0.1], { r: 0.4 });
    const strips = [[-1.3, 1.7, 0.2], [-0.72, 2.35, 0.45], [0, 1.75, 0.5], [0.7, 2.6, 0.45], [1.3, 1.6, 0.2], [-1.1, 2.4, -0.7], [0.1, 2.9, -0.8], [1.15, 2.3, -0.7]];
    strips.forEach(([x, len, z], i) => block(root, i % 2 ? fold : sheet, [0.86, len, 0.8], [x * 1.05, -1.0 - len / 2 + 0.55, z], { rot: [Math.PI + 0.12, 0, -x * 0.12], taper: 0.22, bevel: 0.12 }));
    const angry = expression !== 'happy';
    for (const sx of [-1, 1]) {
      // Hollow slanted sockets with a burning point inside
      plate(head, hollow, angry ? [[-0.55 * sx, -0.5], [0.42 * sx, -0.42], [0.58 * sx, 0.55], [-0.5 * sx, 0.12]] : [[-0.42, -0.5], [0.42, -0.5], [0.42, 0.5], [-0.42, 0.5]], 0.06, [sx * 0.72, 0.38, 1.3], [0, 0, 0], 0.08);
      soft(head, glow, [0.26, 0.26, 0.14], [sx * 0.66, 0.25, 1.42], { r: 0.1 });
      // Raised arms with drooping claws
      const arm = new THREE.Group();
      arm.position.set(sx * 1.5, 0.1, 0.3);
      arm.rotation.set(-0.75, 0, sx * 1.05);
      root.add(arm);
      soft(arm, sheet, [0.95, 1.75, 0.95], [0, -0.7, 0], { r: 0.3 });
      block(arm, fold, [0.75, 1.3, 0.3], [0, -0.75, -0.55], { rot: [Math.PI, 0, 0], taper: 0.3, bevel: 0.08 });
      const hand = new THREE.Group();
      hand.position.set(0, -1.6, 0);
      hand.rotation.set(0.35, 0, -sx * 0.5);
      arm.add(hand);
      soft(hand, sheet, [1.05, 0.62, 0.7], [0, -0.1, 0], { r: 0.22 });
      for (let i = 0; i < 3; i++) block(hand, sheet, [0.27, 0.85, 0.28], [(i - 1) * 0.36, -0.7, 0.05], { rot: [Math.PI, 0, -(i - 1) * 0.16], taper: 0.25, bevel: 0.06 });
    }
    // Screaming mouth, taller than wide, with uneven teeth
    const mh = expression === 'happy' ? 0.55 : 1.1;
    soft(head, hollow, [1.3, mh, 0.16], [0, -0.78, 1.3], { r: 0.075 });
    for (let i = 0; i < 4; i++) block(head, sheet, [0.25, 0.26 + (i % 2) * 0.12, 0.12], [(i - 1.5) * 0.3, -0.78 + mh / 2 - 0.12, 1.4], { rot: [Math.PI, 0, 0], taper: 0.15, bevel: 0.03 });
    for (let i = 0; i < 3; i++) block(head, sheet, [0.25, 0.3, 0.12], [(i - 1) * 0.36, -0.78 - mh / 2 + 0.13, 1.4], { taper: 0.15, bevel: 0.03 });
    return facePlane(head, 2.7, 2.4, 1.46);
  },

  robot(root, m, c, expression) {
    const steel = makePlasticMat(c.body, { roughness: 0.3, metalness: 0.45, clearcoat: 0.7 });
    const dark = makePlasticMat('#2a3242', { roughness: 0.35, metalness: 0.5, clearcoat: 0.5 });
    const trim = makePlasticMat(shade(c.body, 0.16), { roughness: 0.25, metalness: 0.5, clearcoat: 0.8 });
    const glow = glowMat(c.accent, 1.05);
    const head = new THREE.Group();
    head.position.set(0, 1.3, 0.2);
    head.userData.isHead = true;
    root.add(head);
    soft(head, steel, [3.5, 2.6, 2.5], [0, 0, 0], { r: 0.36 });
    soft(head, trim, [3.6, 0.36, 2.6], [0, 0.95, 0], { r: 0.14 });
    soft(head, dark, [2.95, 1.85, 0.3], [0, -0.12, 1.2], { r: 0.14 });
    const screen = makePlasticMat('#07121d', { roughness: 0.08, clearcoat: 1, emissive: c.accent, emissiveIntensity: 0.05 });
    soft(head, screen, [2.62, 1.52, 0.2], [0, -0.12, 1.3], { r: 0.09 });
    // Pixel face on the screen
    const px = (x, y, w, h, mat = glow) => block(head, mat, [w, h, 0.06], [x, y - 0.12, 1.42], { bevel: 0.02 });
    for (const sx of [-1, 1]) {
      if (expression === 'angry') {
        px(sx * 0.68, 0.12, 0.56, 0.42);
        block(head, screen, [0.95, 0.34, 0.1], [sx * 0.66, 0.24, 1.44], { rot: [0, 0, sx * 0.42], bevel: 0.02 });
      } else {
        px(sx * 0.68, 0.16, 0.5, expression === 'shocked' ? 0.78 : 0.66);
        px(sx * 0.68 - 0.1, 0.32, 0.15, 0.15, glowMat('#ffffff', 1.1));
      }
      // Ear bolts, antenna, arms, treads
      soft(head, dark, [0.36, 1.05, 1.05], [sx * 1.88, 0, 0], { r: 0.12 });
      soft(head, glow, [0.16, 0.5, 0.5], [sx * 2.06, 0, 0], { r: 0.07 });
      soft(root, dark, [0.7, 0.7, 0.7], [sx * 1.45, -0.6, 0], { r: 0.2 });
      const arm = new THREE.Group();
      arm.position.set(sx * 1.7, -0.7, 0.05);
      arm.rotation.set(-0.55, 0, sx * 0.42);
      root.add(arm);
      soft(arm, dark, [0.36, 0.85, 0.36], [0, -0.35, 0], { r: 0.1 });
      soft(arm, steel, [0.82, 0.85, 0.82], [0, -0.95, 0], { r: 0.2 });
      soft(arm, glow, [0.86, 0.1, 0.86], [0, -0.72, 0], { r: 0.04 });
      for (const q of [-1, 1]) block(arm, trim, [0.26, 0.55, 0.45], [q * 0.27, -1.55, 0], { rot: [0, 0, q * 0.18], bevel: 0.06 });
      soft(root, dark, [0.88, 0.85, 2.5], [sx * 0.95, -2.05, 0], { r: 0.36 });
      for (let i = 0; i < 6; i++) block(root, trim, [0.94, 0.1, 0.22], [sx * 0.95, -1.63, -0.85 + i * 0.34], { bevel: 0.02 });
      for (const z of [-0.7, 0, 0.7]) addMesh(root, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16), trim, [sx * 1.4, -2.05, z], [0, 0, Math.PI / 2]);
    }
    if (expression === 'happy') [[-0.42, -0.4], [-0.21, -0.52], [0, -0.52], [0.21, -0.52], [0.42, -0.4]].forEach(([x, y]) => px(x, y, 0.21, 0.13));
    else if (expression === 'angry') for (let i = 0; i < 5; i++) px((i - 2) * 0.24, -0.45 + (i % 2) * 0.12, 0.22, 0.13);
    else px(0, -0.5, 0.36, 0.3);
    addMesh(head, new THREE.CylinderGeometry(0.07, 0.1, 0.8, 10), dark, [0.65, 1.65, -0.1], [0, 0, -0.18]);
    addMesh(head, new THREE.SphereGeometry(0.25, 18, 14), glow, [0.73, 2.12, -0.1]);
    soft(root, dark, [1.0, 0.5, 1.0], [0, -0.2, 0], { r: 0.1 });
    soft(root, steel, [2.35, 1.5, 1.9], [0, -1.0, 0], { r: 0.3 });
    soft(root, dark, [1.2, 0.85, 0.2], [0, -0.95, 0.93], { r: 0.09 });
    addMesh(root, new THREE.CylinderGeometry(0.27, 0.27, 0.14, 24), glow, [-0.2, -0.95, 1.04], [Math.PI / 2, 0, 0]);
    [m.gold, glow, makePlasticMat('#ff5a4a')].forEach((mat, i) => soft(root, mat, [0.17, 0.17, 0.1], [0.36, -0.72 - i * 0.24, 1.05], { r: 0.04 }));
    return facePlane(head, 2.62, 1.6, 1.5);
  },

  golem(root, m, c, expression) {
    // Light enough to stand out from the dark caves where it lives
    const stone = [0.07, 0.13, 0.03].map((d) => makePlasticMat(liftDarkColor(shade(c.body, d, -0.06), 0.075), { roughness: 0.82, clearcoat: 0.04 }));
    const hot = glowMat(c.accent, 1.15);
    const core = glowMat(shade(c.accent, 0.12), 1.35);
    let n = 0;
    const rock = (parent, size, at, o = {}) => block(parent, stone[n++ % 3], size, at, { bevel: Math.min(...size) * 0.14, taper: 0.9, ...o });
    // Chest: heavy plates around a burning core
    block(root, hot, [2.7, 2.0, 1.5], [0, -0.05, -0.1], { bevel: 0.1 });
    rock(root, [1.75, 1.35, 1.0], [-0.95, 0.5, 0.42], { rot: [0.05, 0.1, 0.06] });
    rock(root, [1.65, 1.2, 1.0], [0.98, 0.56, 0.42], { rot: [0.05, -0.12, -0.08] });
    rock(root, [1.2, 0.85, 0.85], [-0.78, -0.68, 0.42], { rot: [0, 0.1, -0.06] });
    rock(root, [1.25, 0.8, 0.85], [0.75, -0.66, 0.42], { rot: [0, -0.1, 0.08] });
    rock(root, [3.5, 2.1, 1.4], [0, 0.2, -0.75], { rot: [0.12, 0, 0] });
    plate(root, core, [[0, 0.42], [0.34, 0], [0, -0.42], [-0.34, 0]], 0.2, [0, -0.02, 0.88], [0, 0, 0], 0.05);
    rock(root, [1.9, 0.85, 1.3], [0, -1.25, -0.05]);
    for (let i = 0; i < 4; i++) rock(root, [0.65, 1.15 - i * 0.12, 0.65], [(i - 1.5) * 0.95, 1.45 - Math.abs(i - 1.5) * 0.12, -0.95], { rot: [-0.45, i, -(i - 1.5) * 0.25], taper: 0.3 });
    // Small sunken head: that is what makes the body look huge
    const head = new THREE.Group();
    head.position.set(0, 1.5, 0.62);
    head.rotation.set(0.1, 0, 0);
    head.userData.isHead = true;
    root.add(head);
    rock(head, [1.65, 1.35, 1.35], [0, 0, 0]);
    const brow = expression === 'angry' ? 0.3 : expression === 'happy' ? 0.05 : -0.12;
    for (const sx of [-1, 1]) {
      block(head, hot, [0.48, expression === 'shocked' ? 0.4 : 0.25, 0.14], [sx * 0.4, 0.14, 0.68], { bevel: 0.03 });
      block(head, core, [0.2, 0.18, 0.16], [sx * 0.37, 0.14, 0.71], { bevel: 0.03 });
      rock(head, [0.88, 0.34, 0.5], [sx * 0.42, 0.42, 0.62], { rot: [0.1, 0, sx * brow] });
      rock(head, [0.5, 0.8, 0.5], [sx * 0.78, 0.75, -0.1], { rot: [0, 0, -sx * 0.35], taper: 0.3 });
    }
    block(head, hot, [1.0, expression === 'shocked' ? 0.42 : 0.26, 0.12], [0, -0.4, 0.68], { bevel: 0.03 });
    for (let i = 0; i < 4; i++) block(head, stone[1], [0.19, 0.24, 0.16], [(i - 1.5) * 0.26, -0.47, 0.73], { taper: 0.4, bevel: 0.03 });
    rock(head, [1.4, 0.42, 1.0], [0, -0.68, 0.3]);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 2.05, 0.85, 0);
      arm.rotation.set(-0.3, 0, sx * 0.2);
      root.add(arm);
      rock(arm, [1.6, 1.35, 1.6], [0, 0.1, 0], { rot: [0, 0.2, -sx * 0.15] });
      rock(arm, [0.62, 0.8, 0.62], [sx * 0.35, 0.95, -0.1], { rot: [0, 0.5, -sx * 0.35], taper: 0.25 });
      block(arm, hot, [0.72, 1.0, 0.72], [0, -0.85, 0], { bevel: 0.06 });
      rock(arm, [1.05, 0.75, 1.05], [0, -0.95, 0], { rot: [0, 0.3, 0] });
      const fist = new THREE.Group();
      fist.position.set(0, -1.75, 0.25);
      fist.rotation.set(-0.5, 0, -sx * 0.12);
      arm.add(fist);
      block(fist, hot, [1.1, 1.0, 1.1], [0, 0.05, 0], { bevel: 0.08 });
      rock(fist, [1.5, 0.75, 1.45], [0, 0.35, 0], { rot: [0, 0.1, 0] });
      for (let i = 0; i < 3; i++) rock(fist, [0.47, 0.72, 0.62], [(i - 1) * 0.5, -0.38, 0.42], { rot: [0.1, 0, 0] });
      rock(fist, [1.45, 0.7, 0.7], [0, -0.36, -0.35]);
      rock(root, [1.15, 0.95, 1.15], [sx * 0.85, -1.75, 0], { rot: [0, sx * 0.1, 0] });
      rock(root, [1.4, 0.55, 1.6], [sx * 0.9, -2.3, 0.15], { rot: [0, sx * 0.12, 0] });
      block(root, hot, [0.95, 0.3, 0.95], [sx * 0.85, -2.05, 0.05], { bevel: 0.04 });
    }
    return facePlane(head, 1.6, 1.3, 0.85);
  },

  /** A Roblox character that has seen better days: same body as the hero, so the two belong to the same game. */
  zombie(root, m, c, expression) {
    const rig = buildRobloxCharacterRig({
      pose: 'hero-idle',
      joints: { headYaw: 6, headPitch: 2, headRoll: -14, torsoPitch: 14, torsoYaw: -6, torsoRoll: 5, leftArmPitch: -84, leftArmRoll: 12, leftArmYaw: 0, leftElbowBend: 14, rightArmPitch: -70, rightArmRoll: -18, rightArmYaw: 0, rightElbowBend: 30, leftLegPitch: -20, leftKneeBend: 14, rightLegPitch: 18, rightKneeBend: 26 },
      outfit: 'jacket', skinColor: c.body, shirtColor: '#8a4fc0', shirtAccent: '#5a3490', pantsColor: '#5a6b8c', shoeColor: '#2b2522',
      expression: expression === 'happy' ? 'smug' : 'zombie', eyeColor: c.accent, hair: 'none',
    });
    rig.scale.setScalar(0.96);
    rig.position.y -= 0.25;
    root.add(rig);
    const { head, torso, leftShoulder } = rig.userData.bones;
    // Open brain, stitches and torn holes that show the skin
    const brain = makePlasticMat('#ff8fa8', { roughness: 0.25, clearcoat: 0.8 });
    for (const [x, y, z, s] of [[-0.3, 1.56, 0.3, 0.46], [-0.6, 1.44, 0.12, 0.42], [-0.22, 1.6, -0.08, 0.48], [-0.56, 1.48, -0.26, 0.42], [-0.48, 1.36, 0.42, 0.34]]) soft(head, brain, [s, s * 0.8, s], [x, y, z], { r: s * 0.36 });
    for (const [x, y, w, h, rz] of [[0.5, 0.62, 0.34, 0.5, 0.3], [-0.62, 1.2, 0.42, 0.26, -0.2]]) block(torso, m.shade, [w, h, 0.08], [x, y, 0.64], { rot: [0, 0, rz], bevel: 0.03 });
    for (const y of [-0.2, -0.55]) block(leftShoulder, m.shade, [0.88, 0.2, 0.92], [0, y, 0], { rot: [0, 0, 0.1], bevel: 0.03 });
    return rig.userData.face;
  },

  dino(root, m, c, expression) {
    const angry = expression === 'angry';
    const claw = makePlasticMat('#fff4dc', { roughness: 0.3, clearcoat: 0.6 });
    // Heavy trunk leaning forward, legs like pillars, a tail that comes round the side
    soft(root, m.body, [2.5, 2.5, 2.6], [0, -0.75, -0.6], { r: 0.55, rot: [0.3, 0, 0] });
    soft(root, m.accent, [1.7, 2.1, 0.5], [0, -0.75, 0.72], { r: 0.22, rot: [0.16, 0, 0] });
    for (let i = 0; i < 4; i++) soft(root, m.shadeAccent, [1.5, 0.12, 0.2], [0, -0.05 - i * 0.44, 1.02 - i * 0.05], { r: 0.05 });
    soft(root, m.body, [1.8, 1.5, 1.6], [0, 0.55, -0.1], { r: 0.4, rot: [0.4, 0, 0] });
    chain(root, 8, [0.2, -1.15, -1.7], 0.6, (i) => 1.45 - i * 0.16, () => m.body, 0.12, 0.13, -0.8);
    for (const sx of [-1, 1]) {
      soft(root, m.body, [1.15, 1.6, 1.7], [sx * 1.2, -1.35, -0.45], { r: 0.36, rot: [-0.15, 0, 0] });
      soft(root, m.shade, [0.95, 1.0, 0.95], [sx * 1.25, -2.0, -0.3], { r: 0.24 });
      soft(root, m.body, [1.2, 0.48, 1.6], [sx * 1.27, -2.34, 0.2], { r: 0.2 });
      for (const q of [-0.38, 0, 0.38]) block(root, claw, [0.27, 0.3, 0.45], [sx * 1.27 + q, -2.42, 1.08], { taper: [0.7, 0.3], bevel: 0.05 });
      // Tiny arms
      const arm = new THREE.Group();
      arm.position.set(sx * 1.15, 0.05, 0.6);
      arm.rotation.set(-0.9, 0, sx * 0.25);
      root.add(arm);
      soft(arm, m.body, [0.42, 0.85, 0.42], [0, -0.3, 0], { r: 0.15 });
      for (const q of [-0.11, 0.11]) block(arm, claw, [0.14, 0.34, 0.16], [q, -0.85, 0.05], { rot: [Math.PI, 0, 0], taper: 0.2, bevel: 0.03 });
    }
    // Head: a big box with a bigger mouth
    const head = new THREE.Group();
    head.position.set(0, 1.5, 0.55);
    head.rotation.x = 0.12;
    head.userData.isHead = true;
    root.add(head);
    const gape = angry || expression === 'shocked' ? 0.4 : 0.2;
    soft(head, m.body, [2.75, 1.7, 2.2], [0, 0.35, -0.2], { r: 0.42 });
    soft(head, m.body, [2.4, 1.05, 2.0], [0, 0.12, 1.25], { r: 0.34 });
    soft(head, makePlasticMat('#8c1a2e', { roughness: 0.5 }), [1.95, 0.7, 2.2], [0, -0.55, 0.75], { r: 0.14, rot: [gape * 0.5, 0, 0] });
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.62, -0.35);
    jaw.rotation.x = gape;
    head.add(jaw);
    soft(jaw, m.shade, [2.25, 0.6, 2.5], [0, -0.3, 1.2], { r: 0.24 });
    soft(jaw, m.tongue, [1.1, 0.24, 1.7], [0, 0.08, 1.2], { r: 0.1 });
    for (let i = 0; i < 6; i++) block(head, m.white, [0.27, i % 2 ? 0.34 : 0.48, 0.24], [(i - 2.5) * 0.39, -0.48, 2.04 - Math.abs(i - 2.5) * 0.05], { rot: [Math.PI, 0, 0], taper: 0.15, bevel: 0.04 });
    for (let i = 0; i < 5; i++) block(jaw, m.white, [0.25, 0.38, 0.22], [(i - 2) * 0.4, 0.14, 2.24 - Math.abs(i - 2) * 0.05], { taper: 0.15, bevel: 0.04 });
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        block(head, m.white, [0.22, 0.34, 0.26], [sx * 1.08, -0.42, 1.7 - i * 0.42], { rot: [Math.PI, 0, 0], taper: 0.15, bevel: 0.03 });
        block(jaw, m.white, [0.2, 0.3, 0.24], [sx * 1.0, 0.12, 1.9 - i * 0.44], { taper: 0.15, bevel: 0.03 });
      }
      soft(head, m.dark, [0.24, 0.17, 0.12], [sx * 0.5, 0.42, 2.2], { r: 0.05 });
      // Eyes stand on the brow, over the snout
      const eye = new THREE.Group();
      eye.position.set(sx * 0.78, 1.08, 0.78);
      eye.rotation.y = sx * 0.12;
      head.add(eye);
      soft(eye, m.body, [0.98, 0.95, 0.7], [0, 0, -0.22], { r: 0.28 });
      addMesh(eye, new THREE.SphereGeometry(0.4, 26, 20).scale(1, 1.08, 0.55), m.white, [0, 0, 0.12]);
      addMesh(eye, new THREE.SphereGeometry(0.25, 22, 16).scale(1, 1.15, 0.5), glowMat('#ffb21a', 0.75), [-sx * 0.07, -0.02, 0.26]);
      addMesh(eye, new THREE.SphereGeometry(0.15, 18, 14).scale(0.62, 1.4, 0.5), m.dark, [-sx * 0.08, -0.02, 0.36]);
      addMesh(eye, new THREE.SphereGeometry(0.06, 10, 8), glowMat('#ffffff', 1.1), [0.04, 0.13, 0.44]);
      soft(eye, m.shade, [1.12, 0.34, 0.62], [0, angry ? 0.36 : 0.52, 0.16], { r: 0.14, rot: [0.1, 0, angry ? sx * 0.36 : -sx * 0.08] });
    }
    for (let i = 0; i < 4; i++) block(head, m.accent, [0.36, 0.62 - i * 0.05, 0.5], [0, 1.12 - i * 0.08, 0.25 - i * 0.5], { taper: [0.6, 0.15], bevel: 0.05 });
    for (let i = 0; i < 4; i++) block(root, m.accent, [0.36, 0.7, 0.6], [0, 0.85 - i * 0.5, -1.2 - i * 0.28], { rot: [-0.7 - i * 0.12, 0, 0], taper: [0.5, 0.15], bevel: 0.05 });
    return facePlane(head, 2.6, 2.2, 2.3);
  },

  /** Jumps out of the water with its mouth open. */
  shark(root, m, c, expression) {
    const gum = makePlasticMat('#7d1026', { roughness: 0.4, clearcoat: 0.5 });
    const foam = makePlasticMat('#eafaff', { roughness: 0.4, clearcoat: 0.4 });
    const water = makePlasticMat('#2fb6ea', { roughness: 0.1, clearcoat: 1 });
    // Darker than the sea, or it would melt into its own splash
    const skin = makePlasticMat(shade(c.body, -0.12, 0.06), { roughness: 0.3, clearcoat: 0.6 });
    const deep = makePlasticMat(shade(c.body, -0.22, 0.06), { roughness: 0.32, clearcoat: 0.5 });
    const cruel = expression !== 'happy';
    const body = new THREE.Group();
    body.position.set(0, 0.1, -0.2);
    body.rotation.x = -0.12;
    body.userData.isHead = true;
    root.add(body);
    soft(body, skin, [3.3, 4.4, 2.6], [0, -0.55, -0.6], { r: 0.8, taper: 0.9 });
    // Long pointed snout over the open mouth
    soft(body, skin, [3.15, 1.35, 2.5], [0, 1.45, 0.3], { r: 0.5, taper: [0.74, 0.8] });
    soft(body, skin, [2.3, 0.95, 1.5], [0, 1.5, 1.35], { r: 0.4, taper: [0.7, 0.8] });
    for (const sx of [-1, 1]) soft(body, deep, [0.2, 0.14, 0.12], [sx * 0.42, 1.5, 2.06], { r: 0.05 });
    const open = cruel ? 1.6 : 1.25;
    const low = 0.95 - open;
    soft(body, gum, [2.5, open + 0.3, 0.5], [0, 0.98 - open / 2, 0.62], { r: 0.2 });
    // Lower jaw pushed forward: the pale part of the shark, and the only one
    soft(body, m.accent, [2.65, 0.58, 1.5], [0, low - 0.27, 0.85], { r: 0.26, taper: [1.06, 1.08] });
    soft(body, skin, [2.75, 1.6, 1.2], [0, low - 1.15, 0.45], { r: 0.4 });
    soft(body, m.accent, [1.35, 1.4, 0.4], [0, low - 1.1, 0.95], { r: 0.18 });
    soft(body, m.tongue, [1.2, 0.3, 0.9], [0, low + 0.06, 1.0], { r: 0.13 });
    for (let i = 0; i < 7; i++) block(body, m.white, [0.34, i % 2 ? 0.46 : 0.64, 0.24], [(i - 3) * 0.33, i % 2 ? 0.74 : 0.66, 1.78 - Math.abs(i - 3) * 0.17], { rot: [Math.PI, 0, 0], taper: 0.08, bevel: 0.03 });
    for (let i = 0; i < 6; i++) block(body, m.white, [0.34, i % 2 ? 0.52 : 0.4, 0.22], [(i - 2.5) * 0.4, low + 0.2, 1.46 - Math.abs(i - 2.5) * 0.07], { taper: 0.08, bevel: 0.03 });
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 2; i++) block(body, m.white, [0.22, 0.46, 0.32], [sx * 1.22, 0.74, 1.05 - i * 0.4], { rot: [Math.PI, 0, 0], taper: 0.08, bevel: 0.03 });
      // Eyes on the front of the head, under a heavy brow
      const eye = new THREE.Group();
      eye.position.set(sx * 1.06, 1.62, 1.42);
      eye.rotation.y = sx * 0.4;
      eye.scale.setScalar(0.88);
      body.add(eye);
      addMesh(eye, new THREE.SphereGeometry(0.42, 24, 18).scale(1, 1, 0.6), m.white);
      addMesh(eye, new THREE.SphereGeometry(0.24, 20, 14).scale(1, 1.1, 0.6), m.dark, [-sx * 0.08, -0.05, 0.16]);
      addMesh(eye, new THREE.SphereGeometry(0.075, 10, 8), glowMat('#ffffff', 1.1), [0.03, 0.05, 0.31]);
      soft(eye, skin, [1.05, 1.0, 0.7], [0, 0.02, -0.3], { r: 0.28 });
      soft(eye, deep, [1.05, 0.36, 0.66], [0, cruel ? 0.27 : 0.46, 0.06], { r: 0.14, rot: [0, 0, cruel ? sx * 0.34 : 0] });
      for (let i = 0; i < 3; i++) soft(body, deep, [0.14, 1.0, 0.18], [sx * 1.62, -0.5, 0.35 - i * 0.36], { r: 0.05, rot: [0.2, 0, 0] });
      plate(body, skin, [[0, 0.6], [1.0 * sx, 0.5], [2.0 * sx, -0.35], [1.75 * sx, -0.6], [0, -0.6]], 0.3, [sx * 1.35, -0.55, 0], [0, -sx * 0.3, sx * 0.12], 0.12);
    }
    // Back fin, turned a little so that it shows from the front too
    plate(body, deep, [[-1.0, 0], [0.8, 0], [-0.35, 1.9], [-0.85, 2.15]], 0.32, [-0.1, 1.35, -0.95], [0, Math.PI / 2 - 0.65, 0], 0.12);
    const sea = makePlasticMat('#1b8fdc', { roughness: 0.1, clearcoat: 1 });
    // It carries its own sea: a disc of water, a crown of splashes, drops
    soft(root, water, [6.2, 0.5, 5.0], [0, -2.55, 0.1], { r: 0.24 });
    soft(root, foam, [5.2, 0.4, 4.1], [0, -2.3, 0.1], { r: 0.19 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const tall = 0.85 + ((i * 7) % 5) * 0.2;
      const [px, pz] = [Math.sin(a), Math.cos(a)];
      block(root, i % 3 === 1 ? foam : sea, [0.85, tall, 0.7], [px * 2.45, -2.3 + tall / 2, pz * 1.95 + 0.1], { rot: [pz * 0.38, 0, -px * 0.38], taper: 0.35, bevel: 0.14 });
      const s = 0.62 + ((i * 5) % 4) * 0.1;
      soft(root, foam, [s * 1.3, s, s], [Math.sin(a + 0.17) * 2.7, -2.18, Math.cos(a + 0.17) * 2.2 + 0.1], { r: s * 0.36 });
      if (i % 2 && pz < 0.4) soft(root, i % 4 === 1 ? water : foam, [0.28, 0.34, 0.28], [px * 3.0, -0.95 + ((i * 3) % 4) * 0.3, pz * 2.2], { r: 0.12 });
    }
    return facePlane(body, 2.6, 2.4, 1.36);
  },

  /** Sports car seen from the front: `body` is the paint, `accent` the stripes. */
  car(root, m, c) {
    const paint = makePlasticMat(c.body, { roughness: 0.14, clearcoat: 1 });
    const stripe = makePlasticMat(c.accent, { roughness: 0.16, clearcoat: 1 });
    const glass = makePlasticMat('#16203a', { roughness: 0.05, metalness: 0.5, clearcoat: 1 });
    const dark = makePlasticMat('#171a24', { roughness: 0.4, clearcoat: 0.4 });
    const steel = makePlasticMat('#dfe6f0', { roughness: 0.18, metalness: 0.7, clearcoat: 0.8 });
    const car = new THREE.Group();
    car.scale.setScalar(1.16);
    car.position.y = -0.35;
    car.userData.isHead = true;
    root.add(car);
    soft(car, paint, [3.5, 0.85, 6.4], [0, -0.85, 0], { r: 0.34 });
    soft(car, paint, [3.3, 0.6, 2.7], [0, -0.42, 1.75], { r: 0.26, taper: [0.9, 0.78], rot: [0.09, 0, 0] });
    soft(car, paint, [3.35, 0.6, 1.7], [0, -0.32, -2.1], { r: 0.26 });
    // Cabin
    soft(car, glass, [2.75, 1.05, 2.9], [0, 0.3, -0.45], { r: 0.3, taper: [0.74, 0.6] });
    soft(car, paint, [2.0, 0.2, 1.65], [0, 0.82, -0.5], { r: 0.08 });
    for (const x of [-0.3, 0.3]) {
      soft(car, stripe, [0.34, 0.06, 2.5], [x, -0.1, 1.75], { r: 0.02, rot: [0.14, 0, 0] });
      soft(car, stripe, [0.34, 0.06, 1.6], [x, 0.93, -0.5], { r: 0.02 });
      soft(car, stripe, [0.34, 0.5, 0.06], [x, -0.62, 3.16], { r: 0.02 });
    }
    // Nose: air intake, splitter, lights
    soft(car, dark, [2.1, 0.42, 0.3], [0, -0.95, 3.12], { r: 0.1 });
    for (let i = 0; i < 5; i++) block(car, steel, [0.06, 0.34, 0.1], [(i - 2) * 0.38, -0.95, 3.27], { bevel: 0.01 });
    soft(car, dark, [3.6, 0.16, 0.9], [0, -1.28, 2.95], { r: 0.07 });
    for (const sx of [-1, 1]) {
      soft(car, dark, [0.92, 0.42, 0.4], [sx * 1.16, -0.52, 2.98], { r: 0.12, rot: [-0.1, sx * 0.2, -sx * 0.12] });
      soft(car, glowMat('#fff8e0', 1.35), [0.74, 0.24, 0.34], [sx * 1.16, -0.5, 3.08], { r: 0.09, rot: [-0.1, sx * 0.2, -sx * 0.12] });
      soft(car, glowMat('#ff3040', 1), [0.9, 0.2, 0.1], [sx * 1.05, -0.5, -3.18], { r: 0.04 });
      soft(car, paint, [0.42, 0.26, 0.3], [sx * 1.72, 0.14, 0.75], { r: 0.1 });
      soft(car, dark, [0.16, 0.24, 2.6], [sx * 1.74, -1.12, 0], { r: 0.06 });
      block(car, dark, [0.16, 0.62, 0.3], [sx * 1.1, 0.16, -2.65], { bevel: 0.04 });
      for (const z of [1.95, -1.95]) {
        soft(car, paint, [0.5, 0.72, 1.85], [sx * 1.6, -0.6, z], { r: 0.24 });
        const wheel = new THREE.Group();
        wheel.position.set(sx * 1.6, -1.12, z);
        wheel.rotation.z = Math.PI / 2;
        car.add(wheel);
        addMesh(wheel, new THREE.CylinderGeometry(0.72, 0.72, 0.62, 30), dark);
        addMesh(wheel, new THREE.CylinderGeometry(0.46, 0.46, 0.66, 24), steel);
        addMesh(wheel, new THREE.CylinderGeometry(0.36, 0.36, 0.68, 24), dark);
        for (let i = 0; i < 5; i++) block(wheel, steel, [0.14, 0.7, 0.82], [0, 0, 0], { rot: [0, (i / 5) * Math.PI, 0], bevel: 0.03 });
      }
    }
    soft(car, stripe, [3.5, 0.14, 0.8], [0, 0.52, -2.75], { r: 0.05, rot: [-0.14, 0, 0] });
    return facePlane(car, 3, 1.5, 3.32);
  },
};

/** Builds the creature described by a `creature3d` layer. */
export function buildCreature(layer) {
  const kind = CREATURE_TYPES.find((k) => k.id === layer.creature) || CREATURE_TYPES[0];
  const colors = { body: layer.bodyColor || kind.body, accent: layer.accentColor || kind.accent };
  const mats = {
    body: makePlasticMat(liftDarkColor(colors.body), { roughness: 0.36, clearcoat: 0.32 }),
    accent: makePlasticMat(colors.accent, { roughness: 0.36, clearcoat: 0.32 }),
    shade: makePlasticMat(shade(colors.body, -0.13, 0.02, -0.015), { roughness: 0.38, clearcoat: 0.3 }),
    shadeAccent: makePlasticMat(shade(colors.accent, -0.12), { roughness: 0.36, clearcoat: 0.3 }),
    gloss: makePlasticMat(colors.body, { roughness: 0.1, clearcoat: 1 }),
    muzzle: makePlasticMat(shade(colors.accent, 0.16), { roughness: 0.4, clearcoat: 0.25 }),
    pink: makePlasticMat('#ff8fa8', { roughness: 0.35, clearcoat: 0.4 }),
    tongue: makePlasticMat('#ff6f86', { roughness: 0.25, clearcoat: 0.7 }),
    dark: makePlasticMat('#1a1a22', { roughness: 0.2, clearcoat: 0.8 }),
    white: makePlasticMat('#fffdf8', { roughness: 0.3, clearcoat: 0.5 }),
    gold: makePlasticMat('#ffc62e', { roughness: 0.2, metalness: 0.65, clearcoat: 0.8 }),
    collar: makePlasticMat('#e23b3b', { roughness: 0.3, clearcoat: 0.5 }),
  };
  const root = new THREE.Group();
  root.position.y = 0.2;
  root.userData.face = SPECIES[kind.id](root, mats, colors, ['happy', 'angry', 'shocked'].includes(layer.expression) ? layer.expression : 'happy');
  return root;
}
