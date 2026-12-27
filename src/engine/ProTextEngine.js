/**
 * BloxThumb Studio v6 — Pro Canvas 2D Roblox GFX Typography Engine
 *
 * Replaces artifact-prone CSS WebkitTextStroke with a studio-grade Canvas 2D renderer:
 * - Artifact-free round-join multi-pass outlines (Primary Stroke + Outer Pop-Stroke)
 * - True directional 3D extrusion with shaded side faces & cast drop shadow
 * - Parametric per-glyph text warping (Arch, Dip, Wave, Bulge, Slant-Up)
 * - Rich procedural surface fills (3-Stop Gradient, Metallic Chrome, Gold Foil,
 *   Lava Cracks, Ice Crystal, Comic Halftone, Neon Stripes)
 * - Studio glossy curved specular highlight + 4-point diamond sparkle glints
 * - Inline [ACCENT] word highlighting (e.g. "NEW [MYTHIC] UPDATE")
 */
import { layoutLines } from '../../shared/textLayout.js';
import { computeBleed, NO_BLEED, setCanvasBleed, shadowReach } from '../../shared/layerBleed.js';


function seededRand(seed = 77) {
  let s = Math.abs(Math.floor(seed)) || 77;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function parseHexToRgb(hex) {
  const clean = String(hex || '#ffffff').replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return [255, 255, 255];
}

function mixHex(hexA, hexB, t) {
  const [r1, g1, b1] = parseHexToRgb(hexA);
  const [r2, g2, b2] = parseHexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

/**
 * Parses lines with optional [BRACKETED] emphasis tokens for multi-color Roblox headlines.
 */
function parseStyledLines(rawText, uppercase = true) {
  const text = uppercase ? String(rawText || '').toUpperCase() : String(rawText || '');
  const lines = text.split('\n');
  return lines.map((line) => {
    const tokens = [];
    const regex = /\[([^\]]+)\]/g;
    let last = 0;
    let m;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > last) {
        tokens.push({ text: line.slice(last, m.index), accent: false });
      }
      tokens.push({ text: m[1], accent: true });
      last = regex.lastIndex;
    }
    if (last < line.length) {
      tokens.push({ text: line.slice(last), accent: false });
    }
    if (tokens.length === 0) tokens.push({ text: '', accent: false });
    return tokens;
  });
}

/**
 * Creates rich procedural surface fill patterns (Metallic Chrome, Gold Foil, Lava, Ice, Halftone, Neon)
 */
function buildSurfaceFill(ctx, layer, yTop, yBot, isAccent) {
  const start = isAccent ? mixHex(layer.accentColor || '#38e8ff', '#ffffff', 0.62) : layer.fillStart || '#fff8c5';
  const mid = isAccent ? layer.accentColor || '#38e8ff' : layer.fillMid || '#ffcb2b';
  // Shade the accent with a darker version of ITSELF: mixing in a fixed blue turned gold words green
  const end = isAccent ? mixHex(layer.accentColor || '#00d8ff', '#000000', 0.38) : layer.fillEnd || '#ff6b00';

  const patType = layer.fillPattern || 'gradient';

  if (patType === 'metallic-chrome') {
    const g = ctx.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.24, start);
    g.addColorStop(0.46, mid);
    g.addColorStop(0.5, '#0f172a');
    g.addColorStop(0.56, end);
    g.addColorStop(0.82, start);
    g.addColorStop(1, end);
    return g;
  }

  if (patType === 'gold-foil') {
    const g = ctx.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, '#fffef0');
    g.addColorStop(0.18, '#fef08a');
    g.addColorStop(0.42, '#f59e0b');
    g.addColorStop(0.55, '#b45309');
    g.addColorStop(0.75, '#fde047');
    g.addColorStop(1, '#92400e');
    return g;
  }

  if (patType === 'lava-cracks' || patType === 'ice-crystal' || patType === 'halftone-comic' || patType === 'neon-stripe') {
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const tctx = tile.getContext('2d');
    const bg = tctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, start);
    bg.addColorStop(0.5, mid);
    bg.addColorStop(1, end);
    tctx.fillStyle = bg;
    tctx.fillRect(0, 0, 256, 256);

    const rand = seededRand(123);
    if (patType === 'lava-cracks') {
      tctx.strokeStyle = 'rgba(255,255,220,0.65)';
      tctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) {
        let x = rand() * 256;
        let y = rand() * 256;
        tctx.beginPath();
        tctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (rand() - 0.5) * 70;
          y += (rand() - 0.5) * 70;
          tctx.lineTo(x, y);
        }
        tctx.stroke();
      }
    } else if (patType === 'ice-crystal') {
      for (let i = 0; i < 18; i++) {
        tctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(6,80,150,0.18)';
        tctx.beginPath();
        const cx = rand() * 256;
        const cy = rand() * 256;
        tctx.moveTo(cx, cy - 30);
        tctx.lineTo(cx + 26, cy + 12);
        tctx.lineTo(cx - 22, cy + 24);
        tctx.closePath();
        tctx.fill();
      }
    } else if (patType === 'halftone-comic') {
      tctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 12; y < 256; y += 22) {
        const radius = 2 + (y / 256) * 5.5;
        for (let x = 12; x < 256; x += 22) {
          tctx.beginPath();
          tctx.arc(x + ((y / 22) % 2) * 10, y, radius, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    } else if (patType === 'neon-stripe') {
      tctx.fillStyle = 'rgba(255,255,255,0.24)';
      for (let i = -256; i < 512; i += 34) {
        tctx.beginPath();
        tctx.moveTo(i, 0);
        tctx.lineTo(i + 14, 0);
        tctx.lineTo(i - 90, 256);
        tctx.lineTo(i - 104, 256);
        tctx.closePath();
        tctx.fill();
      }
    }
    // Stretch one tile over the glyph height. An untransformed pattern starts at the glyph centre, so
    // every letter showed the lower half of the tile on top and a hard colour seam in the middle.
    const pattern = ctx.createPattern(tile, 'repeat');
    const k = (yBot - yTop) / 256;
    pattern.setTransform(new DOMMatrix([k, 0, 0, k, -128 * k, yTop]));
    return pattern;
  }

  // Classic crisp 3-stop Roblox GFX gradient
  const grad = ctx.createLinearGradient(0, yTop, 0, yBot);
  grad.addColorStop(0, start);
  grad.addColorStop(0.48, mid);
  grad.addColorStop(1, end);
  return grad;
}

function drawSparkleStar(ctx, x, y, r, color = '#ffffff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = r * 0.85;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.22;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function textBleed(w, h, shadow, glowBlur, skew) {
  const reach = shadowReach(shadow.blur);
  const glow = shadowReach(glowBlur);
  const lean = Math.ceil(Math.abs(skew) * h * 0.5);
  const at = (offset) => Math.max(glow, reach + offset);
  return computeBleed({ left: 0, top: 0, right: w, bottom: h }, w, h, {
    left: at(-shadow.x) + lean,
    right: at(shadow.x) + lean,
    top: at(-shadow.y),
    bottom: at(shadow.y),
  });
}

/**
 * Renders a Pro Roblox GFX Text layer directly onto `canvas` with zero stroke artifacts,
 * true 3D shaded extrusion, parametric warping, glossy studio bevel, and optional sparkles.
 */
export function renderProTextToCanvas(canvas, layer) {
  if (!canvas || !layer) return;
  const w = Math.max(64, Math.round(layer.width || 900));
  const h = Math.max(48, Math.round(layer.height || 260));

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rawText = layer.text || '';
  if (!rawText.trim()) {
    canvas.width = w;
    canvas.height = h;
    setCanvasBleed(canvas, NO_BLEED);
    return;
  }

  const fontFamily = `'${layer.fontFamily || 'Lilita One'}', Impact, sans-serif`;
  const fontWeight = layer.fontWeight || 900;
  let fontSize = Math.max(18, Number(layer.fontSize || 150));
  const letterSpacing = Number(layer.letterSpacing ?? 2);
  const lineHeightRatio = Number(layer.lineHeight ?? 0.94);
  const align = layer.align || 'left';
  const strokeW = Math.max(0, Number(layer.strokeWidth ?? 18));
  const outerStrokeW = Math.max(0, Number(layer.outerStrokeWidth ?? 0));
  const extrudeDepth = Math.max(0, Math.min(34, Math.round(Number(layer.extrudeDepth ?? 14))));
  const extrudeAngleDeg = Number(layer.extrudeAngle ?? 78);
  const extrudeRad = (extrudeAngleDeg * Math.PI) / 180;
  const exDx = Math.cos(extrudeRad);
  const exDy = Math.sin(extrudeRad);

  const warpType = layer.warpType || 'none'; // 'none' | 'arch' | 'dip' | 'wave' | 'bulge' | 'slant-up'
  const warpAmt = Number(layer.warpAmount ?? (warpType === 'none' ? 0 : 0.28));

  const styledLines = parseStyledLines(rawText, layer.uppercase !== false);

  // Measure lines & auto-fit slightly if wider than canvas width (prevents ugly text clipping!)
  const measureLineWidth = (tokens, fSize, spacing = letterSpacing) => {
    ctx.font = `${fontWeight} ${fSize}px ${fontFamily}`;
    let total = 0;
    for (const tok of tokens) {
      for (let i = 0; i < tok.text.length; i++) {
        total += ctx.measureText(tok.text[i]).width + spacing;
      }
    }
    return Math.max(0, total - spacing);
  };

  const padX = Math.max(24, strokeW + outerStrokeW + extrudeDepth + 14);
  const padY = Math.max(22, strokeW + outerStrokeW + extrudeDepth + 16);
  const maxAvailW = Math.max(80, w - padX * 2);
  const maxAvailH = Math.max(48, h - padY * 2);

  const natural = styledLines.map((line) => measureLineWidth(line, 100, 0));
  const letters = styledLines.map((line) => line.reduce((n, tok) => n + tok.text.length, 0));
  const sizes = layoutLines(natural, letters, { fontSize, letterSpacing, lineHeight: lineHeightRatio, width: maxAvailW, height: maxAvailH, justify: Boolean(layer.justify) });
  fontSize = Math.max(...sizes);

  // The letters are laid out inside the box; their shadow and glow get extra canvas around it
  const groundShadow = {
    blur: Math.max(18, Math.round(fontSize * 0.22)),
    x: Math.round(exDx * (extrudeDepth + 6)),
    y: Math.round(exDy * (extrudeDepth + 12)),
  };
  const skew = Math.tan((Number(layer.skewX ?? -6) * Math.PI) / 180);
  const bleed = textBleed(w, h, groundShadow, layer.glowColor ? Number(layer.glowBlur || 0) : 0, skew);
  // Assigning the size also clears the canvas and resets its state
  canvas.width = w + bleed.left + bleed.right;
  canvas.height = h + bleed.top + bleed.bottom;
  setCanvasBleed(canvas, bleed);
  ctx.translate(bleed.left, bleed.top);

  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.miterLimit = 2;

  // Build glyph layout list with exact positions & warp transforms
  let lineTop = h * 0.5 - sizes.reduce((sum, size) => sum + size * lineHeightRatio, 0) * 0.5;
  const glyphs = [];

  styledLines.forEach((tokens, lineIdx) => {
    const fontSize = sizes[lineIdx];
    const lineW = measureLineWidth(tokens, fontSize);
    const baseY = lineTop + fontSize * lineHeightRatio * 0.5;
    lineTop += fontSize * lineHeightRatio;
    let cursorX =
      align === 'center'
        ? (w - lineW) * 0.5
        : align === 'right'
        ? w - padX - lineW
        : padX;

    // Flatten tokens to chars
    const chars = [];
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    for (const tok of tokens) {
      for (let i = 0; i < tok.text.length; i++) {
        const ch = tok.text[i];
        const cw = ctx.measureText(ch).width;
        chars.push({ ch, cw, accent: tok.accent });
      }
    }

    const totalC = Math.max(1, chars.length);
    chars.forEach((item, idx) => {
      const gx = cursorX + item.cw * 0.5;
      cursorX += item.cw + letterSpacing;
      if (item.ch === ' ') return;

      // Normalized position along line (-1 .. +1)
      const u = totalC > 1 ? (idx / (totalC - 1)) * 2 - 1 : 0;
      let dy = 0;
      let rot = 0;
      let scaleY = 1;

      if (warpType === 'arch') {
        dy = (u * u - 0.35) * fontSize * warpAmt * 1.45;
        rot = u * warpAmt * 0.42;
      } else if (warpType === 'dip') {
        dy = -(u * u - 0.35) * fontSize * warpAmt * 1.45;
        rot = -u * warpAmt * 0.42;
      } else if (warpType === 'wave') {
        dy = Math.sin(u * Math.PI) * fontSize * warpAmt * 0.55;
        rot = Math.cos(u * Math.PI) * warpAmt * 0.22;
      } else if (warpType === 'bulge') {
        scaleY = 1 + (1 - u * u) * warpAmt * 0.65;
      } else if (warpType === 'slant-up') {
        dy = -u * fontSize * warpAmt * 0.45;
        rot = -warpAmt * 0.16;
      }

      glyphs.push({
        ch: item.ch,
        width: item.cw + letterSpacing,
        x: gx,
        y: baseY + dy,
        rot,
        scaleY,
        accent: item.accent,
        fontSize,
      });
    });
  });

  // Apply skewX / perspective tilt cleanly around canvas center
  ctx.save();
  if (Math.abs(skew) > 0.002) {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.transform(1, 0, skew, 1, 0, 0);
    ctx.translate(-w * 0.5, -h * 0.5);
  }

  const drawGlyphsPass = (drawFn, target = ctx) => {
    for (const g of glyphs) {
      target.save();
      target.translate(g.x, g.y);
      if (g.rot) target.rotate(g.rot);
      if (g.scaleY !== 1) target.scale(1, g.scaleY);
      target.font = `${fontWeight} ${g.fontSize}px ${fontFamily}`;
      drawFn(g, target);
      target.restore();
    }
  };

  const primaryStrokeColor = layer.strokeColor || '#070912';
  const outerStrokeColor = layer.outerStrokeColor || '#ffffff';

  // ---- PASS 1: Ambient Glow & Soft Ground Drop Shadow ----
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.78)';
  ctx.shadowBlur = groundShadow.blur;
  ctx.shadowOffsetX = groundShadow.x;
  ctx.shadowOffsetY = groundShadow.y;
  ctx.fillStyle = primaryStrokeColor;
  ctx.strokeStyle = primaryStrokeColor;
  ctx.lineWidth = strokeW + outerStrokeW * 2;
  drawGlyphsPass((g) => {
    if (ctx.lineWidth > 0) ctx.strokeText(g.ch, 0, 0);
    ctx.fillText(g.ch, 0, 0);
  });
  ctx.restore();

  if (layer.glowColor && Number(layer.glowBlur || 0) > 0) {
    ctx.save();
    ctx.shadowColor = layer.glowColor;
    ctx.shadowBlur = Number(layer.glowBlur);
    ctx.strokeStyle = layer.glowColor;
    ctx.lineWidth = Math.max(4, strokeW * 0.8);
    drawGlyphsPass((g) => ctx.strokeText(g.ch, 0, 0));
    ctx.restore();
  }

  // Everything below repeats the outline of the letters along the direction of the extrusion
  const sweep = (width, color, from = extrudeDepth) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    for (let step = from; step >= 0; step -= step > 2 ? 2 : 1) drawGlyphsPass((g) => { ctx.strokeText(g.ch, exDx * step, exDy * step); });
    ctx.restore();
  };

  // ---- PASS 2: Outer border, then the dark outline around face and sides ----
  if (outerStrokeW > 0) sweep(strokeW + outerStrokeW * 2, outerStrokeColor);
  if (strokeW > 0) sweep(strokeW, primaryStrokeColor);

  // ---- PASS 3: Sides of the letters, in a deep shade of their own colour ----
  // Drawn a little fatter than the glyph: the face gets a rim and the letters look carved from one block
  const rimW = Math.min(strokeW * 0.34, Math.min(...sizes) * 0.02);
  if (extrudeDepth > 0) {
    const side = { main: mixHex(layer.fillEnd || '#ff6b00', layer.extrudeColor || '#2d1202', 0.45), accent: mixHex(layer.accentColor || '#38e8ff', '#000000', 0.55) };
    for (let step = extrudeDepth; step >= 1; step--) {
      const shade = (step / extrudeDepth) * 0.45;
      const colors = { main: mixHex(side.main, '#000000', shade), accent: mixHex(side.accent, '#000000', shade) };
      ctx.lineWidth = rimW;
      drawGlyphsPass((g) => {
        ctx.fillStyle = ctx.strokeStyle = g.accent ? colors.accent : colors.main;
        if (rimW > 0) ctx.strokeText(g.ch, exDx * step, exDy * step);
        ctx.fillText(g.ch, exDx * step, exDy * step);
      });
    }
  }

  // ---- PASS 4: Face, with a bright edge where the light hits and a dark one below ----
  const layerCanvas = () => {
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const t = c.getContext('2d');
    t.setTransform(ctx.getTransform());
    t.textBaseline = 'middle';
    t.textAlign = 'center';
    t.lineJoin = 'round';
    t.miterLimit = 2;
    return [c, t];
  };
  const [face, faceCtx] = layerCanvas();
  const fills = new Map();
  const fillFor = (g) => {
    const key = `${g.fontSize}|${g.accent}`;
    if (!fills.has(key)) fills.set(key, buildSurfaceFill(ctx, layer, -g.fontSize * 0.42, g.fontSize * 0.42, g.accent));
    return fills.get(key);
  };
  drawGlyphsPass((g, t) => {
    t.fillStyle = t.strokeStyle = fillFor(g);
    t.lineWidth = rimW;
    if (rimW > 0) t.strokeText(g.ch, 0, 0);
    t.fillText(g.ch, 0, 0);
  }, faceCtx);

  const paste = (source, target, dx = 0, dy = 0) => {
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.drawImage(source, dx, dy);
    target.restore();
  };
  if (layer.glossy !== false) {
    // Reflection of a softbox: covers the upper half and ends on a clean curve
    faceCtx.save();
    faceCtx.globalCompositeOperation = 'source-atop';
    for (const g of glyphs) {
      const top = g.y - g.fontSize * 0.5;
      const grad = faceCtx.createLinearGradient(0, top, 0, g.y);
      grad.addColorStop(0, 'rgba(255,255,255,0.5)');
      grad.addColorStop(1, 'rgba(255,255,255,0.1)');
      faceCtx.fillStyle = grad;
      faceCtx.beginPath();
      faceCtx.ellipse(g.x, top, g.fontSize * 0.62, g.fontSize * 0.47, g.rot || 0, 0, Math.PI * 2);
      faceCtx.save();
      faceCtx.clip();
      // Neighbours overlap: each letter keeps to its own column
      faceCtx.fillRect(g.x - g.width * 0.5, top - 4, g.width, g.fontSize);
      faceCtx.restore();
    }
    faceCtx.restore();
  }
  if (layer.innerBevel !== false) {
    const edge = Math.max(2, fontSize * 0.022);
    for (const [shift, color] of [[edge, 'rgba(255,255,255,0.85)'], [-edge * 1.3, 'rgba(20,0,30,0.3)']]) {
      const [rim, rimCtx] = layerCanvas();
      paste(face, rimCtx);
      rimCtx.globalCompositeOperation = 'destination-out';
      paste(face, rimCtx, shift * 0.25, shift);
      rimCtx.globalCompositeOperation = 'source-in';
      rimCtx.setTransform(1, 0, 0, 1, 0, 0);
      rimCtx.fillStyle = color;
      rimCtx.fillRect(0, 0, rim.width, rim.height);
      faceCtx.save();
      faceCtx.globalCompositeOperation = 'source-atop';
      paste(rim, faceCtx);
      faceCtx.restore();
    }
  }
  paste(face, ctx);

  // ---- PASS 8: Optional Anime/Gold 4-Point Diamond Sparkle Glints ----
  if (layer.sparkles) {
    const rand = seededRand(rawText.length * 31 + 7);
    const count = Math.min(6, Math.max(2, Math.floor(glyphs.length / 3)));
    for (let i = 0; i < count; i++) {
      const target = glyphs[Math.floor((i / count) * glyphs.length)];
      if (!target) continue;
      const sx = target.x + (rand() - 0.5) * fontSize * 0.35;
      const sy = target.y - fontSize * (0.28 + rand() * 0.16);
      drawSparkleStar(ctx, sx, sy, Math.max(10, fontSize * (0.14 + rand() * 0.08)), '#ffffff');
    }
  }

  ctx.restore();
}
