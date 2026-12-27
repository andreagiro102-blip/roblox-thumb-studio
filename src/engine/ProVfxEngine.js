/**
 * BloxThumb Studio v6 — Pro Studio VFX Canvas Engine (22 Procedural GFX Effects)
 *
 * All 22 effects render deterministically onto high-resolution Canvas 2D surfaces
 * so live preview AND native 1080p/4K export match 100% pixel-for-pixel with true
 * screen/overlay/lighter blending.
 *
 * Upgraded Classics (12):
 *   glow-orb, sunburst, speedlines, embers, lightning (fractal branching), bokeh,
 *   lens-flare (anamorphic + hex ghosts), vignette, anime-impact, confetti, snow-mist, halftone
 *
 * Brand-New Front-Page Roblox VFX (10):
 *   energy-slash, anime-aura, shockwave-ring, god-rays, ground-fog, money-rain,
 *   magic-runes, fire-flames, comic-burst, star-sparkles
 */

function seededRand(seed = 101) {
  let s = Math.abs(Math.floor(seed)) || 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawFractalBolt(ctx, x1, y1, x2, y2, displace, depth, rand, color, lineW, alpha) {
  if (depth <= 0 || displace < 4) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = lineW * 4;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.shadowBlur = lineW;
    ctx.lineWidth = Math.max(1.2, lineW * 0.34);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const mx = (x1 + x2) * 0.5 + (rand() - 0.5) * displace;
  const my = (y1 + y2) * 0.5 + (rand() - 0.5) * displace;

  drawFractalBolt(ctx, x1, y1, mx, my, displace * 0.55, depth - 1, rand, color, lineW, alpha);
  drawFractalBolt(ctx, mx, my, x2, y2, displace * 0.55, depth - 1, rand, color, lineW, alpha);

  // Forked sub-branch
  if (depth >= 2 && rand() > 0.45) {
    const angle = Math.atan2(y2 - y1, x2 - x1) + (rand() > 0.5 ? 0.55 : -0.55);
    const len = Math.hypot(x2 - x1, y2 - y1) * (0.38 + rand() * 0.25);
    drawFractalBolt(
      ctx,
      mx,
      my,
      mx + Math.cos(angle) * len,
      my + Math.sin(angle) * len,
      displace * 0.4,
      depth - 2,
      rand,
      color,
      Math.max(1.6, lineW * 0.55),
      alpha * 0.72
    );
  }
}

function drawHexagon(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawFourPointStar(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.18;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderProVfxToCanvas(canvas, layer) {
  if (!canvas || !layer) return;
  const w = Math.max(64, Math.round(layer.width || 1920));
  const h = Math.max(64, Math.round(layer.height || 1080));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  const fx = layer.fxType || 'embers';
  const rand = seededRand(layer.seed || 101);
  const c1 = layer.color || '#38e8ff';
  const c2 = layer.secondaryColor || '#ff3b8d';
  const intensity = Math.max(0.05, Math.min(1.5, Number(layer.intensity ?? 0.8)));
  const count = Math.max(4, Math.min(220, Number(layer.count || 56)));

  /* ---- 1. GLOW ORB ---- */
  if (fx === 'glow-orb') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.48;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.18, c1);
    grad.addColorStop(0.54, c2 === 'transparent' ? 'rgba(0,0,0,0)' : `${c2}99`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = Math.min(1, intensity);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  /* ---- 2. SUNBURST / RADIAL GOD RAYS ---- */
  if (fx === 'sunburst') {
    const cx = w * 0.55;
    const cy = h * 0.48;
    const maxR = Math.hypot(w, h) * 0.85;
    const rays = Math.max(12, Math.min(36, Math.round(count * 0.5)));
    ctx.save();
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const spread = (Math.PI / rays) * (0.45 + rand() * 0.35);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      grad.addColorStop(0, i % 2 === 0 ? c1 : c2);
      grad.addColorStop(0.6, `${i % 2 === 0 ? c1 : c2}33`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (0.28 + rand() * 0.32) * intensity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, a0, a0 + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 3. SPEEDLINES (Sharp Tapered Action Lines) ---- */
  if (fx === 'speedlines') {
    const cx = w * 0.58;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.9;
    const lines = Math.max(36, Math.min(160, count * 2));
    ctx.save();
    for (let i = 0; i < lines; i++) {
      const a = (i / lines) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      const innerR = (0.3 + rand() * 0.28) * Math.min(w, h);
      const thick = 0.004 + rand() * 0.011;
      ctx.globalAlpha = (0.25 + rand() * 0.65) * intensity;
      ctx.fillStyle = i % 5 === 0 ? c2 : c1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a - thick) * maxR, cy + Math.sin(a - thick) * maxR);
      ctx.lineTo(cx + Math.cos(a + thick) * maxR, cy + Math.sin(a + thick) * maxR);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 4. CINEMATIC EMBERS / VELOCITY SPARKS ---- */
  if (fx === 'embers') {
    // Sparks: many small ones, few near the lens, soft because out of focus
    const k = w / 1920;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count * 2; i++) {
      const x = rand() * w;
      const y = h * (1 - Math.pow(rand(), 1.4));
      const depth = Math.pow(rand(), 3.2);
      const r = (2 + depth * 13) * k;
      const col = rand() > 0.3 ? c1 : c2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-1.1 + (rand() - 0.5) * 0.8);
      ctx.scale(1 + rand() * (depth > 0.35 ? 0.3 : 1.6), 1);
      ctx.globalAlpha = Math.min(1, (depth > 0.35 ? 0.4 : 0.95) * (0.6 + rand() * 0.6) * (0.4 + intensity));
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3);
      g.addColorStop(0, depth > 0.35 ? col : '#fff3c8');
      g.addColorStop(depth > 0.35 ? 0.3 : 0.16, col);
      g.addColorStop(0.4, `${col}40`);
      g.addColorStop(1, `${col}00`);
      ctx.fillStyle = g;
      ctx.fillRect(-r * 3, -r * 3, r * 6, r * 6);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  /* ---- 5. FRACTAL BRANCHING LIGHTNING ---- */
  if (fx === 'lightning') {
    const bolts = Math.min(10, Math.max(2, Math.round(count / 7)));
    for (let b = 0; b < bolts; b++) {
      const col = b % 2 === 0 ? c1 : c2;
      const x1 = w * (0.1 + rand() * 0.8);
      const y1 = rand() * h * 0.18;
      const x2 = x1 + (rand() - 0.5) * w * 0.42;
      const y2 = h * (0.65 + rand() * 0.35);
      drawFractalBolt(ctx, x1, y1, x2, y2, Math.min(w, h) * 0.22, 4, rand, col, 4 + rand() * 5, (0.65 + rand() * 0.35) * intensity);
    }
    return;
  }

  /* ---- 6. DEPTH BOKEH PARTICLES (Hexagonal + Soft Circular) ---- */
  if (fx === 'bokeh') {
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = (12 + rand() * 72) * (w / 1600);
      const col = rand() > 0.42 ? c1 : c2;
      ctx.save();
      ctx.globalAlpha = (0.12 + rand() * 0.34) * intensity;
      if (i % 3 === 0) {
        drawHexagon(ctx, x, y, r);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else {
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, col);
        grad.addColorStop(0.85, `${col}44`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return;
  }

  /* ---- 7. ANAMORPHIC LENS FLARE + HEXAGONAL APERTURE GHOSTS ---- */
  if (fx === 'lens-flare') {
    const cx = w * 0.64;
    const cy = h * 0.32;

    // Horizontal anamorphic streak
    const streak = ctx.createLinearGradient(0, cy, w, cy);
    streak.addColorStop(0, 'rgba(0,0,0,0)');
    streak.addColorStop(0.35, c1);
    streak.addColorStop(0.64, '#ffffff');
    streak.addColorStop(0.85, c2);
    streak.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.78 * intensity;
    ctx.fillStyle = streak;
    ctx.fillRect(0, cy - 10, w, 20);
    ctx.globalAlpha = 0.35 * intensity;
    ctx.fillRect(0, cy - 34, w, 68);

    // Brilliant Core Starburst
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.22);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.18, c1);
    core.addColorStop(0.45, `${c2}55`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.9 * intensity;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal Hexagonal Aperture Lens Ghosts across frame
    const dx = w * 0.5 - cx;
    const dy = h * 0.5 - cy;
    const ghostFactors = [-0.5, 0.55, 1.15, 1.75, 2.35];
    ghostFactors.forEach((f, idx) => {
      const gx = cx + dx * f;
      const gy = cy + dy * f;
      const gr = (22 + idx * 14) * (w / 1600);
      ctx.globalAlpha = (0.24 - idx * 0.03) * intensity;
      ctx.fillStyle = idx % 2 === 0 ? c1 : c2;
      drawHexagon(ctx, gx, gy, gr);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  /* ---- 8. CINEMATIC VIGNETTE ---- */
  if (fx === 'vignette') {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.56);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, c1.startsWith('rgb') ? c1 : 'rgba(4,6,14,0.88)');
    ctx.save();
    ctx.globalAlpha = Math.min(1, intensity);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  /* ---- 9. ANIME IMPACT BURST ---- */
  if (fx === 'anime-impact') {
    const cx = w * 0.62;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.88;
    const spikes = Math.max(28, Math.min(120, count));
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      const innerR = (0.22 + rand() * 0.22) * Math.min(w, h);
      const spread = 0.008 + rand() * 0.02;
      ctx.save();
      ctx.globalAlpha = (0.3 + rand() * 0.6) * intensity;
      ctx.fillStyle = i % 3 === 0 ? c2 : c1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a - spread) * maxR, cy + Math.sin(a - spread) * maxR);
      ctx.lineTo(cx + Math.cos(a + spread) * maxR, cy + Math.sin(a + spread) * maxR);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  /* ---- 10. CELEBRATION CONFETTI ---- */
  if (fx === 'confetti') {
    const palette = [c1, c2, '#facc15', '#4ade80', '#ffffff', '#38bdf8', '#f472b6'];
    for (let i = 0; i < count * 1.5; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const cw = (12 + rand() * 24) * (w / 1600);
      const ch = (6 + rand() * 14) * (w / 1600);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI * 2);
      ctx.globalAlpha = (0.6 + rand() * 0.4) * intensity;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
    return;
  }

  /* ---- 11. FROST / SNOW MIST ---- */
  if (fx === 'snow-mist') {
    const fog = ctx.createLinearGradient(0, h * 0.45, 0, h);
    fog.addColorStop(0, 'rgba(0,0,0,0)');
    fog.addColorStop(1, c1);
    ctx.save();
    ctx.globalAlpha = 0.36 * intensity;
    ctx.fillStyle = fog;
    ctx.fillRect(0, h * 0.45, w, h * 0.55);
    ctx.restore();

    for (let i = 0; i < count * 1.4; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = (2 + rand() * 9) * (w / 1600);
      ctx.save();
      ctx.globalAlpha = (0.28 + rand() * 0.68) * intensity;
      ctx.fillStyle = rand() > 0.25 ? '#ffffff' : c2;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  /* ---- 12. COMIC HALFTONE DOTS ---- */
  if (fx === 'halftone') {
    const spacing = Math.max(18, Math.round(w / 62));
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxD = Math.hypot(cx, cy);
    ctx.save();
    ctx.fillStyle = c1;
    for (let y = 0; y < h; y += spacing) {
      for (let x = 0; x < w; x += spacing) {
        const d = Math.hypot(x - cx, y - cy) / maxD;
        if (d < 0.32) continue;
        const r = Math.max(1.5, (d - 0.3) * spacing * 0.55);
        ctx.globalAlpha = (d - 0.28) * 0.72 * intensity;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  /* ============================================================================
   * NEW FRONT-PAGE ROBLOX VFX (13..22)
   * ============================================================================ */

  /* ---- 13. NEW! ANIME ENERGY SWORD SLASH ARC ---- */
  if (fx === 'energy-slash') {
    ctx.save();
    const cx = w * 0.52;
    const cy = h * 0.54;
    const rx = w * 0.42;
    const ry = h * 0.36;

    // Outer blazing crescent
    ctx.translate(cx, cy);
    ctx.rotate(-0.32);

    const drawCrescent = (outerScale, innerScale, fillStyle, blur, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha * intensity;
      ctx.fillStyle = fillStyle;
      ctx.shadowColor = c1;
      ctx.shadowBlur = blur;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * outerScale, ry * outerScale, 0, -Math.PI * 0.78, Math.PI * 0.22);
      ctx.ellipse(-rx * 0.08, ry * 0.09, rx * innerScale, ry * innerScale, 0, Math.PI * 0.22, -Math.PI * 0.78, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawCrescent(1.06, 0.72, c2, 42, 0.55);
    drawCrescent(1.0, 0.8, c1, 28, 0.9);
    drawCrescent(0.96, 0.88, '#ffffff', 12, 0.95);

    // Motion sparks flying off blade arc
    for (let i = 0; i < Math.min(48, count); i++) {
      const a = -Math.PI * 0.75 + rand() * Math.PI * 0.95;
      const dist = 0.82 + rand() * 0.34;
      const sx = Math.cos(a) * rx * dist;
      const sy = Math.sin(a) * ry * dist;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.globalAlpha = (0.4 + rand() * 0.6) * intensity;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : c1;
      ctx.fillRect(-16, -2.5, 32 * rand(), 5);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  /* ---- 14. NEW! ANIME RISING ENERGY AURA (Super Saiyan / Blox Fruits Awakening) ---- */
  if (fx === 'anime-aura') {
    const cx = w * 0.5;
    const baseY = h * 0.94;
    // Ambient glowing base core
    const bg = ctx.createRadialGradient(cx, h * 0.56, 10, cx, h * 0.56, Math.min(w, h) * 0.48);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.24, c1);
    bg.addColorStop(0.62, `${c2}66`);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.58 * intensity;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Layered jagged rising flame-aura tongues
    const tongues = Math.max(18, Math.min(42, Math.round(count * 0.6)));
    for (let i = 0; i < tongues; i++) {
      const offset = (rand() - 0.5) * w * 0.62;
      const bx = cx + offset;
      const height = h * (0.42 + (1 - Math.abs(offset) / (w * 0.38)) * 0.46) * (0.7 + rand() * 0.35);
      const halfW = (24 + rand() * 58) * (w / 900);
      const sway = (rand() - 0.5) * 90;

      const tg = ctx.createLinearGradient(bx, baseY, bx + sway, baseY - height);
      tg.addColorStop(0, i % 2 === 0 ? c1 : c2);
      tg.addColorStop(0.55, '#ffffff');
      tg.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.globalAlpha = (0.3 + rand() * 0.48) * intensity;
      ctx.fillStyle = tg;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.moveTo(bx - halfW, baseY);
      ctx.quadraticCurveTo(bx - halfW * 0.4 + sway * 0.4, baseY - height * 0.5, bx + sway, baseY - height);
      ctx.quadraticCurveTo(bx + halfW * 0.4 + sway * 0.4, baseY - height * 0.5, bx + halfW, baseY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 15. NEW! SHOCKWAVE GROUND IMPACT RING ---- */
  if (fx === 'shockwave-ring') {
    const cx = w * 0.5;
    const cy = h * 0.58;
    const rx = w * 0.44;
    const ry = h * 0.24;

    ctx.save();
    for (let r = 0; r < 3; r++) {
      const s = 1 - r * 0.22;
      ctx.globalAlpha = (0.85 - r * 0.22) * intensity;
      ctx.strokeStyle = r === 0 ? c1 : r === 1 ? '#ffffff' : c2;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 28;
      ctx.lineWidth = (18 - r * 5) * (w / 1400);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial impact shock debris spikes
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (rand() - 0.5) * 0.1;
      const x1 = cx + Math.cos(a) * rx * 0.72;
      const y1 = cy + Math.sin(a) * ry * 0.72;
      const x2 = cx + Math.cos(a) * rx * (1.1 + rand() * 0.22);
      const y2 = cy + Math.sin(a) * ry * (1.1 + rand() * 0.22);
      ctx.globalAlpha = (0.4 + rand() * 0.5) * intensity;
      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : c2;
      ctx.lineWidth = 3 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  /* ---- 16. NEW! VOLUMETRIC DIAGONAL GOD-RAYS ---- */
  if (fx === 'god-rays') {
    const shafts = Math.max(5, Math.min(14, Math.round(count / 6)));
    ctx.save();
    for (let i = 0; i < shafts; i++) {
      const xTop = w * (0.12 + (i / shafts) * 0.85 + (rand() - 0.5) * 0.08);
      const topW = w * (0.04 + rand() * 0.08);
      const botOffset = -w * 0.26;
      const botW = topW * 2.4;

      const grad = ctx.createLinearGradient(xTop, 0, xTop + botOffset, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.55, `${c2}44`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.globalAlpha = (0.14 + rand() * 0.22) * intensity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xTop - topW * 0.5, 0);
      ctx.lineTo(xTop + topW * 0.5, 0);
      ctx.lineTo(xTop + botOffset + botW * 0.5, h);
      ctx.lineTo(xTop + botOffset - botW * 0.5, h);
      ctx.closePath();
      ctx.fill();
    }

    // Illuminated floating dust motes inside beams
    for (let i = 0; i < 45; i++) {
      const dx = rand() * w;
      const dy = rand() * h * 0.85;
      const dr = 2 + rand() * 5;
      ctx.globalAlpha = (0.25 + rand() * 0.55) * intensity;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 17. NEW! GROUND FOG / CINEMATIC SMOKE CLOUDS ---- */
  if (fx === 'ground-fog') {
    ctx.save();
    const puffs = Math.max(16, Math.min(48, Math.round(count * 0.7)));
    for (let i = 0; i < puffs; i++) {
      const x = (i / puffs) * w * 1.15 - w * 0.07 + (rand() - 0.5) * 90;
      const y = h * (0.72 + rand() * 0.34);
      const rx = w * (0.12 + rand() * 0.18);
      const ry = h * (0.1 + rand() * 0.16);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, i % 3 === 0 ? c2 : c1);
      g.addColorStop(0.55, `${c1}44`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (0.18 + rand() * 0.25) * intensity;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 18. NEW! TYCOON MONEY & GOLD COINS RAIN ---- */
  if (fx === 'money-rain') {
    const items = Math.max(14, Math.min(72, count));
    for (let i = 0; i < items; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const sc = (0.55 + rand() * 0.85) * (w / 1500);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 1.8);
      ctx.scale(sc, sc);
      ctx.globalAlpha = (0.62 + rand() * 0.38) * intensity;

      if (i % 3 === 0) {
        // Spinning Gold Coin
        ctx.fillStyle = c2 || '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 26 * (0.55 + rand() * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.font = '900 26px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 2);
      } else {
        // Stylized Flying Cash Bill
        ctx.fillStyle = c1 || '#22c55e';
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-42, -22, 84, 44, 6);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#bbf7d0';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-34, -15, 68, 30);
        ctx.fillStyle = '#dcfce7';
        ctx.font = '900 24px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 1);
      }
      ctx.restore();
    }
    return;
  }

  /* ---- 19. NEW! ARCANE MAGIC SUMMONING RUNES CIRCLE ---- */
  if (fx === 'magic-runes') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.43;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = c1;
    ctx.shadowColor = c1;
    ctx.shadowBlur = 24;
    ctx.globalAlpha = 0.88 * intensity;

    // Concentric arcane circles
    ctx.lineWidth = Math.max(4, r * 0.025);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(2.5, r * 0.014);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    // Inscribed hexagram star
    ctx.strokeStyle = c2;
    ctx.shadowColor = c2;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i / 3) * Math.PI * 2 + (t === 1 ? Math.PI : 0) - Math.PI / 2;
        const px = Math.cos(a) * r * 0.84;
        const py = Math.sin(a) * r * 0.84;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Glowing rune nodes around outer ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const nx = Math.cos(a) * r * 0.92;
      const ny = Math.sin(a) * r * 0.92;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(4, r * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 20. NEW! STYLIZED COMIC / ANIME FIRE FLAMES ---- */
  if (fx === 'fire-flames') {
    const flames = Math.max(12, Math.min(36, Math.round(count * 0.6)));
    ctx.save();
    for (let i = 0; i < flames; i++) {
      const bx = (i / flames) * w + (rand() - 0.5) * (w / flames);
      const fh = h * (0.24 + rand() * 0.45);
      const fw = (45 + rand() * 90) * (w / 1600);
      const sway = (rand() - 0.5) * 70;

      const grad = ctx.createLinearGradient(bx, h, bx + sway, h - fh);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, c2 || '#facc15');
      grad.addColorStop(0.68, c1 || '#ff4500');
      grad.addColorStop(1, 'rgba(255,40,0,0)');

      ctx.globalAlpha = (0.45 + rand() * 0.45) * intensity;
      ctx.fillStyle = grad;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(bx - fw, h + 10);
      ctx.bezierCurveTo(bx - fw * 0.8, h - fh * 0.45, bx + sway - fw * 0.25, h - fh * 0.78, bx + sway, h - fh);
      ctx.bezierCurveTo(bx + sway + fw * 0.25, h - fh * 0.78, bx + fw * 0.8, h - fh * 0.45, bx + fw, h + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 21. NEW! MANGA COMIC ACTION BURST ---- */
  if (fx === 'comic-burst') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.75;
    const rays = Math.max(24, Math.min(80, count));
    ctx.save();
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const inR = (0.28 + rand() * 0.26) * Math.min(w, h);
      const wAng = 0.012 + rand() * 0.024;
      ctx.globalAlpha = (0.45 + rand() * 0.5) * intensity;
      ctx.fillStyle = i % 2 === 0 ? c1 : '#090b12';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inR, cy + Math.sin(a) * inR);
      ctx.lineTo(cx + Math.cos(a - wAng) * maxR, cy + Math.sin(a - wAng) * maxR);
      ctx.lineTo(cx + Math.cos(a + wAng) * maxR, cy + Math.sin(a + wAng) * maxR);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  /* ---- 22. NEW! ANIME 4-POINT STAR SPARKLES ---- */
  if (fx === 'star-sparkles') {
    const stars = Math.max(8, Math.min(60, Math.round(count * 0.45)));
    ctx.save();
    for (let i = 0; i < stars; i++) {
      const sx = rand() * w;
      const sy = rand() * h;
      const r = (7 + Math.pow(rand(), 2.5) * 34) * (w / 1600);
      const col = i % 3 === 0 ? c2 : i % 2 === 0 ? c1 : '#ffffff';
      ctx.globalAlpha = (0.5 + rand() * 0.5) * intensity;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = r * 0.9;
      drawFourPointStar(ctx, sx, sy, r, (rand() - 0.5) * 0.35);
      ctx.fillStyle = '#ffffff';
      drawFourPointStar(ctx, sx, sy, r * 0.52, 0);
    }
    ctx.restore();
  }
}
