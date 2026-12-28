/**
 * Face of the character, drawn on a square canvas that wraps around the front of the head.
 *
 * A cover is seen 300 pixels wide: the eyes take a third of the face and every expression is told three times, by the
 * lids, the brows and the mouth.
 */
import * as THREE from 'three';

const S = 1024;
const INK = '#17111a';

const EXPRESSIONS = {
  happy: { open: 1, iris: 0.72, brow: [0, 0, 0], mouth: 'smile' },
  excited: { open: 1.12, iris: 0.78, brow: [-34, 0, -10], mouth: 'laugh', stars: true },
  shocked: { open: 1.26, iris: 0.42, brow: [-62, 0, 14], mouth: 'scream' },
  nervous: { open: 1.12, iris: 0.5, brow: [-30, -26, 22], mouth: 'wobble', sweat: true },
  angry: { open: 0.92, iris: 0.62, brow: [38, 34, -30], lid: 0.3, mouth: 'grit' },
  smug: { open: 0.92, iris: 0.68, brow: [4, 6, -18], lid: 0.3, raise: true, mouth: 'smirk' },
  // Not in the list of a hero: it belongs to the zombie creature
  zombie: { open: 0.98, iris: 0.4, brow: [26, 26, -20], lid: 0.2, mouth: 'groan' },
  cool: { open: 0.95, iris: 0.7, brow: [2, 12, -8], lid: 0.16, mouth: 'grin' },
};

function drawEye(ctx, x, y, side, e, { iris, skinShade }) {
  const rx = 98;
  const ry = 128 * e.open;
  const raised = e.raise && side > 0;
  const lid = raised ? (e.lid || 0) * 0.3 : e.lid || 0;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  // The upper lid leaves a shadow on the eyeball: without it the eye looks like a sticker
  const shade = ctx.createLinearGradient(0, y - ry, 0, y);
  shade.addColorStop(0, 'rgba(60,50,110,0.55)');
  shade.addColorStop(1, 'rgba(60,50,110,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);

  const ix = x - side * 8;
  const iy = y + (e.lid ? 14 : 4);
  const irx = rx * e.iris;
  const iry = irx * 1.24;
  const g = ctx.createLinearGradient(0, iy - iry, 0, iy + iry);
  const c = new THREE.Color(iris);
  const css = (k) => `#${c.clone().multiplyScalar(k).getHexString()}`;
  g.addColorStop(0, css(0.18));
  g.addColorStop(0.45, css(0.75));
  g.addColorStop(1, css(1.7));
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx * 0.88, iry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0710';
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx * 0.46, iry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Two lights on the same side in both eyes, as from one lamp
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(ix + irx * 0.34, iy - iry * 0.42, irx * 0.34, iry * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ix - irx * 0.36, iy + iry * 0.42, irx * 0.17, iry * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lid > 0) {
    ctx.fillStyle = skinShade;
    const tilt = e.brow[1] * 0.9;
    ctx.beginPath();
    ctx.moveTo(x - rx - 10, y - ry - 10);
    ctx.lineTo(x + rx + 10, y - ry - 10);
    ctx.lineTo(x + rx + 10, y - ry + lid * ry * 2 - side * tilt);
    ctx.lineTo(x - rx - 10, y - ry + lid * ry * 2 + side * tilt);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(x - rx - 10, y - ry + lid * ry * 2 + side * tilt);
    ctx.lineTo(x + rx + 10, y - ry + lid * ry * 2 - side * tilt);
    ctx.stroke();
  }
  ctx.restore();
  // Thick upper lash line, thin lower one
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (!lid) {
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // Brow: [height, tilt towards the nose, lift of the outer end]
  const by = y - ry - 46 + e.brow[0] * (e.brow[0] > 0 ? 1 : 0.8) - (raised ? 52 : 0);
  ctx.strokeStyle = e.browColor;
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(x - side * rx * 0.86, by + (raised ? 0 : e.brow[1]));
  ctx.quadraticCurveTo(x + side * rx * 0.2, by - 24 + (e.brow[1] > 0 ? 6 : 0), x + side * rx * 1.02, by + e.brow[2] * (raised ? 0.2 : 1) + 6);
  ctx.stroke();
}

const MOUTH_TOP = 690;
function openMouth(ctx, path, { teeth = 0, lower = false, tongue = 0 }) {
  ctx.save();
  const g = ctx.createLinearGradient(0, MOUTH_TOP - 20, 0, MOUTH_TOP + 190);
  g.addColorStop(0, '#3a0713');
  g.addColorStop(1, '#8c1a2e');
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.clip(path);
  if (tongue) {
    ctx.fillStyle = '#ff6f86';
    ctx.beginPath();
    ctx.ellipse(512, MOUTH_TOP + tongue, 92, 66, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  if (teeth) ctx.fillRect(300, MOUTH_TOP - 60, 424, 60 + teeth);
  if (lower) ctx.fillRect(300, MOUTH_TOP + 138, 424, 90);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 17;
  ctx.stroke(path);
}

const MOUTHS = {
  smile(ctx) {
    openMouth(ctx, new Path2D(`M 392 ${MOUTH_TOP} Q 512 ${MOUTH_TOP + 26} 632 ${MOUTH_TOP} Q 606 ${MOUTH_TOP + 128} 512 ${MOUTH_TOP + 128} Q 418 ${MOUTH_TOP + 128} 392 ${MOUTH_TOP} Z`), { teeth: 38, tongue: 122 });
  },
  laugh(ctx) {
    openMouth(ctx, new Path2D(`M 356 ${MOUTH_TOP - 14} Q 512 ${MOUTH_TOP + 22} 668 ${MOUTH_TOP - 14} Q 652 ${MOUTH_TOP + 188} 512 ${MOUTH_TOP + 188} Q 372 ${MOUTH_TOP + 188} 356 ${MOUTH_TOP - 14} Z`), { teeth: 44, tongue: 168 });
  },
  scream(ctx) {
    openMouth(ctx, new Path2D(`M 512 ${MOUTH_TOP - 34} C 620 ${MOUTH_TOP - 34} 628 ${MOUTH_TOP + 190} 512 ${MOUTH_TOP + 190} C 396 ${MOUTH_TOP + 190} 404 ${MOUTH_TOP - 34} 512 ${MOUTH_TOP - 34} Z`), { teeth: 6, tongue: 178 });
  },
  grit(ctx) {
    const path = new Path2D(`M 376 ${MOUTH_TOP + 104} Q 372 ${MOUTH_TOP + 10} 512 ${MOUTH_TOP + 2} Q 652 ${MOUTH_TOP + 10} 648 ${MOUTH_TOP + 104} Q 512 ${MOUTH_TOP + 68} 376 ${MOUTH_TOP + 104} Z`);
    openMouth(ctx, path, { teeth: 110 });
    ctx.save();
    ctx.clip(path);
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (const x of [424, 468, 512, 556, 600]) { ctx.moveTo(x, MOUTH_TOP); ctx.lineTo(x, MOUTH_TOP + 110); }
    ctx.stroke();
    ctx.restore();
  },
  grin(ctx) {
    openMouth(ctx, new Path2D(`M 376 ${MOUTH_TOP + 10} Q 512 ${MOUTH_TOP + 40} 660 ${MOUTH_TOP - 24} Q 636 ${MOUTH_TOP + 108} 520 ${MOUTH_TOP + 110} Q 412 ${MOUTH_TOP + 106} 376 ${MOUTH_TOP + 10} Z`), { teeth: 140 });
  },
  smirk(ctx) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(404, MOUTH_TOP + 50);
    ctx.quadraticCurveTo(548, MOUTH_TOP + 92, 648, MOUTH_TOP - 18);
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(626, MOUTH_TOP - 40);
    ctx.quadraticCurveTo(664, MOUTH_TOP - 22, 668, MOUTH_TOP + 8);
    ctx.stroke();
  },
  groan(ctx) {
    const path = new Path2D(`M 352 ${MOUTH_TOP + 24} Q 430 ${MOUTH_TOP - 30} 520 ${MOUTH_TOP - 8} T 676 ${MOUTH_TOP + 4} Q 690 ${MOUTH_TOP + 170} 540 ${MOUTH_TOP + 182} Q 360 ${MOUTH_TOP + 190} 352 ${MOUTH_TOP + 24} Z`);
    openMouth(ctx, path, { tongue: 176 });
    // Few teeth, none of them straight
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = '#f3e7b8';
    ctx.lineWidth = 9;
    for (const [x, y, w, h, tilt] of [[392, -30, 58, 92, 0.1], [468, -34, 50, 74, -0.08], [586, -30, 60, 98, 0.06], [646, -20, 46, 66, -0.1], [430, 118, 54, 90, -0.1], [560, 126, 58, 90, 0.1]]) {
      ctx.save();
      ctx.translate(x, MOUTH_TOP + y);
      ctx.rotate(tilt);
      ctx.fillRect(0, 0, w, h);
      ctx.strokeRect(0, 0, w, h);
      ctx.restore();
    }
    ctx.restore();
  },
  wobble(ctx) {
    const path = new Path2D(`M 388 ${MOUTH_TOP + 26} Q 432 ${MOUTH_TOP - 14} 470 ${MOUTH_TOP + 12} T 554 ${MOUTH_TOP + 12} T 636 ${MOUTH_TOP + 26} Q 640 ${MOUTH_TOP + 108} 594 ${MOUTH_TOP + 88} T 512 ${MOUTH_TOP + 94} T 430 ${MOUTH_TOP + 88} T 388 ${MOUTH_TOP + 26} Z`);
    openMouth(ctx, path, { teeth: 130 });
    ctx.save();
    ctx.clip(path);
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(380, MOUTH_TOP + 54);
    ctx.lineTo(650, MOUTH_TOP + 54);
    for (const x of [430, 471, 512, 553, 594]) { ctx.moveTo(x, MOUTH_TOP - 20); ctx.lineTo(x, MOUTH_TOP + 130); }
    ctx.stroke();
    ctx.restore();
  },
};

export function makeFaceTexture(expression = 'happy', { eyeColor = '#2f8fe0', browColor = '#3a2418', skinColor = '#f2bd94' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const e = { ...(EXPRESSIONS[expression] || EXPRESSIONS.happy), browColor };
  const skin = new THREE.Color(skinColor);
  const skinShade = `#${skin.clone().multiplyScalar(0.8).getHexString()}`;
  const blush = skin.clone().lerp(new THREE.Color('#ff3b4e'), 0.5).getHexString();
  for (const x of [262, 762]) {
    const g = ctx.createRadialGradient(x, 640, 4, x, 640, 96);
    g.addColorStop(0, `#${blush}88`);
    g.addColorStop(1, `#${blush}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 100, 540, 200, 200);
  }
  drawEye(ctx, 352, 470, -1, e, { iris: eyeColor, skinShade });
  drawEye(ctx, 672, 470, 1, e, { iris: eyeColor, skinShade });
  ctx.lineCap = 'round';
  MOUTHS[e.mouth](ctx);
  if (e.sweat) {
    ctx.fillStyle = '#58c8ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    for (const [x, y, k] of [[884, 330, 1], [150, 420, 0.7]]) {
      const drop = new Path2D(`M ${x} ${y - 70 * k} Q ${x + 52 * k} ${y + 16 * k} ${x} ${y + 40 * k} Q ${x - 52 * k} ${y + 16 * k} ${x} ${y - 70 * k} Z`);
      ctx.fill(drop);
      ctx.stroke(drop);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
