/**
 * BloxThumb Studio v7 — Deterministic Tight Visual Bounds Estimator
 *
 * Mirrors ProTextEngine.js's exact layout math (padding, auto-fit scaling,
 * alignment, line height, stroke, extrusion, warp, skew) so that even headless
 * (server/CLI/MCP when browser live metrics aren't synced yet) the system knows
 * the REAL tight visible ink rectangle inside every layer's outer resizable box.
 */

const CHAR_WIDTH_FACTOR = {
  'Lilita One': 0.58,
  'Titan One': 0.66,
  Fredoka: 0.56,
  Bangers: 0.45,
  'Luckiest Guy': 0.62,
  Bungee: 0.68,
  Montserrat: 0.62,
  Rubik: 0.59,
  Oswald: 0.47,
};

function stripBrackets(raw) {
  return String(raw || '').replace(/\[([^\]]+)\]/g, '$1');
}

function estimateTextLineWidth(line, fontSize, fontFamily, letterSpacing) {
  const baseFactor = CHAR_WIDTH_FACTOR[fontFamily] || 0.58;
  let total = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    let f = baseFactor;
    if (ch === ' ') f = baseFactor * 0.48;
    else if ('I1!|.,:;\'"'.includes(ch)) f = baseFactor * 0.46;
    else if ('MW@#%'.includes(ch)) f = baseFactor * 1.28;
    else if ('FJLT'.includes(ch)) f = baseFactor * 0.86;
    total += fontSize * f + letterSpacing;
  }
  return Math.max(0, total - letterSpacing);
}

/**
 * Estimates the exact visual ink rectangle in canvas-space for a layer when
 * browser pixel measurements are unavailable.
 */
export function estimateLayerVisualBounds(layer) {
  const bounds = estimateInk(layer);
  // Without a browser nobody has seen the face, but a character turned more than a quarter shows its back
  const turned = ['rig3d', 'creature3d'].includes(layer?.type) && Math.cos(Number(layer.yaw) || 0) < -0.1;
  return turned ? { ...bounds, faceVisible: 0 } : bounds;
}

function estimateInk(layer) {
  const boxX = Math.round(Number(layer?.x) || 0);
  const boxY = Math.round(Number(layer?.y) || 0);
  const boxW = Math.max(1, Math.round(Number(layer?.width) || 100));
  const boxH = Math.max(1, Math.round(Number(layer?.height) || 100));

  const fallback = {
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    right: boxX + boxW,
    bottom: boxY + boxH,
    cx: Math.round(boxX + boxW * 0.5),
    cy: Math.round(boxY + boxH * 0.5),
    padding: { left: 0, top: 0, right: 0, bottom: 0 },
    wastedPaddingPct: 0,
    source: 'box',
  };

  if (!layer) return fallback;

  if (layer.type === 'text') {
    const raw = stripBrackets(layer.uppercase !== false ? String(layer.text || '').toUpperCase() : String(layer.text || ''));
    const lines = raw.split(/\r?\n/);
    if (!raw.trim()) return fallback;

    const fontFamily = layer.fontFamily || 'Lilita One';
    let fontSize = Math.max(18, Number(layer.fontSize || 150));
    const letterSpacing = Number(layer.letterSpacing ?? 2);
    const lineHeightRatio = Number(layer.lineHeight ?? 0.94);
    const align = layer.align || 'left';
    const strokeW = Math.max(0, Number(layer.strokeWidth ?? 18));
    const outerStrokeW = Math.max(0, Number(layer.outerStrokeWidth ?? 0));
    const extrudeDepth = Math.max(0, Math.min(34, Math.round(Number(layer.extrudeDepth ?? 14))));
    const extrudeRad = ((Number(layer.extrudeAngle ?? 78)) * Math.PI) / 180;
    const exDx = Math.cos(extrudeRad) * extrudeDepth;
    const exDy = Math.sin(extrudeRad) * extrudeDepth;

    const padX = Math.max(24, strokeW + outerStrokeW + extrudeDepth + 14);
    const padY = Math.max(22, strokeW + outerStrokeW + extrudeDepth + 16);
    const maxAvailW = Math.max(80, boxW - padX * 2);
    const maxAvailH = Math.max(48, boxH - padY * 2);

    let widest = 0;
    for (const ln of lines) {
      widest = Math.max(widest, estimateTextLineWidth(ln, fontSize, fontFamily, letterSpacing));
    }
    const blockH = lines.length * fontSize * lineHeightRatio;
    const fitScale = Math.min(
      1,
      widest > maxAvailW ? maxAvailW / widest : 1,
      blockH > maxAvailH ? maxAvailH / blockH : 1
    );
    fontSize = Math.max(18, Math.round(fontSize * fitScale));

    widest = 0;
    for (const ln of lines) {
      widest = Math.max(widest, estimateTextLineWidth(ln, fontSize, fontFamily, letterSpacing));
    }

    const lineH = fontSize * lineHeightRatio;
    const inkHalfStroke = strokeW * 0.5 + outerStrokeW;
    const warpExtraY =
      layer.warpType && layer.warpType !== 'none'
        ? Math.round(fontSize * Number(layer.warpAmount ?? 0.28) * 0.45)
        : 0;
    const skewExtraX = Math.round(Math.abs(Math.tan(((Number(layer.skewX ?? -6)) * Math.PI) / 180)) * fontSize * 0.35);

    const localLeftBase =
      align === 'center'
        ? (boxW - widest) * 0.5
        : align === 'right'
        ? boxW - padX - widest
        : padX;

    const localLeft = Math.max(0, Math.floor(localLeftBase - inkHalfStroke - skewExtraX + Math.min(0, exDx)));
    const localRight = Math.min(boxW, Math.ceil(localLeftBase + widest + inkHalfStroke + skewExtraX + Math.max(0, exDx)));

    const totalGlyphH = (lines.length - 1) * lineH + fontSize * 0.82;
    const localTopBase = boxH * 0.5 - totalGlyphH * 0.5;
    const localTop = Math.max(0, Math.floor(localTopBase - inkHalfStroke - warpExtraY + Math.min(0, exDy)));
    const localBottom = Math.min(boxH, Math.ceil(localTopBase + totalGlyphH + inkHalfStroke + warpExtraY + Math.max(0, exDy)));

    const visW = Math.max(8, localRight - localLeft);
    const visH = Math.max(8, localBottom - localTop);
    const x = Math.round(boxX + localLeft);
    const y = Math.round(boxY + localTop);
    const boxArea = Math.max(1, boxW * boxH);
    const visArea = visW * visH;

    return {
      x,
      y,
      width: visW,
      height: visH,
      right: x + visW,
      bottom: y + visH,
      cx: Math.round(x + visW * 0.5),
      cy: Math.round(y + visH * 0.5),
      padding: {
        left: Math.round(localLeft),
        top: Math.round(localTop),
        right: Math.round(Math.max(0, boxW - localRight)),
        bottom: Math.round(Math.max(0, boxH - localBottom)),
      },
      wastedPaddingPct: Math.max(0, Math.min(99, Math.round((1 - visArea / boxArea) * 100))),
      source: 'estimated',
    };
  }

  return fallback;
}

/**
 * Resolves the active tight visual bounds for a layer, preferring real pixel
 * measurements reported by the live browser renderer when available & fresh.
 */
export function resolveLayerVisualBounds(layer, liveVisualBoundsMap = null) {
  if (!layer) return estimateLayerVisualBounds(layer);
  const live = liveVisualBoundsMap?.[layer.id];
  if (
    live &&
    Number.isFinite(live.x) &&
    Number.isFinite(live.y) &&
    Number.isFinite(live.width) &&
    Number.isFinite(live.height) &&
    live.width >= 4 &&
    live.height >= 4
  ) {
    // Check if layer box changed drastically since live measurement — if only translated, shift live bounds by delta!
    const boxX = Math.round(Number(layer.x) || 0);
    const boxY = Math.round(Number(layer.y) || 0);
    const boxW = Math.max(1, Math.round(Number(layer.width) || 100));
    const boxH = Math.max(1, Math.round(Number(layer.height) || 100));

    if (
      live.box &&
      Math.abs(live.box.width - boxW) <= 2 &&
      Math.abs(live.box.height - boxH) <= 2 &&
      Math.abs((live.box.rotation || 0) - (Number(layer.rotation) || 0)) <= 0.5
    ) {
      const dx = boxX - live.box.x;
      const dy = boxY - live.box.y;
      const x = Math.round(live.x + dx);
      const y = Math.round(live.y + dy);
      const width = Math.round(live.width);
      const height = Math.round(live.height);
      return {
        x,
        y,
        width,
        height,
        right: x + width,
        bottom: y + height,
        cx: Math.round(x + width * 0.5),
        cy: Math.round(y + height * 0.5),
        padding: live.padding || {
          left: Math.max(0, x - boxX),
          top: Math.max(0, y - boxY),
          right: Math.max(0, boxX + boxW - (x + width)),
          bottom: Math.max(0, boxY + boxH - (y + height)),
        },
        wastedPaddingPct: live.wastedPaddingPct ?? Math.max(0, Math.min(99, Math.round((1 - (width * height) / Math.max(1, boxW * boxH)) * 100))),
        source: 'pixel',
        cutSides: Array.isArray(live.cutSides) ? live.cutSides : [],
        ...(Number.isFinite(live.faceVisible) ? { faceVisible: live.faceVisible } : {}),
        ...(live.face ? { face: { ...live.face, x: Math.round(live.face.x + dx), y: Math.round(live.face.y + dy) } } : {}),
        ...(live.props ? { props: live.props.map((ends) => ends.map((p) => ({ x: Math.round(p.x + dx), y: Math.round(p.y + dy) }))) } : {}),
      };
    }
  }
  return estimateLayerVisualBounds(layer);
}
