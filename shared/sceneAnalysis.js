/**
 * BloxThumb Studio v7 — Real-Pixel Spatial Layout Analyzer
 *
 * The score measures LAYOUT DEFECTS (cut or hidden subjects, unreadable or colliding text, clutter).
 * It is not a prediction of the click-through rate: 100 means "no known defect", not "great art".
 *
 * Uses REAL tight `visualBounds` (pixel-alpha bounds measured by the live browser renderer,
 * with exact mathematical fallback estimation when headless) instead of oversized transparent
 * container boxes! This gives both external AI agents (MCP/CLI) and human creators
 * pixel-accurate positioning, collision checks, safe-zone checks, and relative alignment.
 */

import { isBackdropLayer, isLabelLayer, isSubjectLayer, LABEL_SHAPES, PARTICLE_VFX, moveBelow } from './layerOrder.js';
import { resolveLayerVisualBounds } from './visualBoundsEstimator.js';
import { CREATURE_TYPES } from './worldCatalog.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rectIntersect(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  return (x2 - x1) * (y2 - y1);
}

function classifyZone(cxNorm, cyNorm, isFullBleed) {
  if (isFullBleed) return 'full-bleed';
  const horiz = cxNorm < 0.36 ? 'left' : cxNorm > 0.64 ? 'right' : 'center';
  const vert = cyNorm < 0.33 ? 'top' : cyNorm > 0.67 ? 'bottom' : 'middle';
  return `${vert}-${horiz}`;
}

function isFullBleedBackdropImage(layer, sceneW, sceneH) {
  return layer.type !== 'code' && isBackdropLayer(layer, sceneW, sceneH);
}

function luminance(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full = clean.length === 3 ? [...clean].map((c) => c + c).join('') : clean.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA, hexB) {
  const a = luminance(hexA);
  const b = luminance(hexB);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Fill against outline: the outline is what separates a letter from any background. */
function textFillContrast(layer) {
  if (Number(layer.strokeWidth ?? 18) < 4) return null;
  const stroke = layer.strokeColor || '#070912';
  const tones = [layer.fillStart || '#fff8c5', layer.fillMid || '#ffcb2b', layer.fillEnd || '#ff6b00'];
  const ratios = tones.map((t) => contrastRatio(t, stroke)).filter((r) => r !== null);
  return ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null;
}

/** Where each visible side of a subject leaves the canvas, as a fraction of its own size. */
function subjectOverflow(vb, W, H) {
  return {
    left: Math.max(0, -vb.x) / vb.width,
    right: Math.max(0, vb.right - W) / vb.width,
    top: Math.max(0, -vb.y) / vb.height,
    bottom: Math.max(0, vb.bottom - H) / vb.height,
  };
}

function classifyRole(layer, sceneW, sceneH) {
  const fullBleedVfx = layer.type === 'vfx' && layer.width >= sceneW * 0.7 && layer.height >= sceneH * 0.7;
  if (isFullBleedBackdropImage(layer, sceneW, sceneH)) return 'backdrop-image';
  if (layer.type === 'world3d') return 'backdrop-image';
  if (layer.type === 'rig3d') return 'character-3d';
  if (layer.type === 'creature3d') return 'creature-3d';
  if (layer.type === 'model3d') return 'model-3d';
  if (layer.type === 'frame') return 'readability-frame';
  if (layer.type === 'vfx') return fullBleedVfx ? 'atmosphere-vfx' : 'focal-vfx';
  if (layer.type === 'image') return 'subject-hero';
  if (layer.type === 'text') return 'headline-text';
  if (layer.type === 'badge') return 'callout-badge';
  if (layer.type === 'shape') return 'graphic-callout';
  return 'custom-visual';
}

function buildVisualAsciiGrid(visibleEntries, W, H, cols = 16, rows = 9) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));
  for (let r = 0; r < rows; r++) {
    const cy = ((r + 0.5) / rows) * H;
    if (cy >= H * 0.84) {
      for (let c = 0; c < cols; c++) {
        const cx = ((c + 0.5) / cols) * W;
        if (cx <= W * 0.2 || cx >= W * 0.78) grid[r][c] = 'r';
      }
    }
  }

  const symbolFor = (entry) => {
    if (entry.role === 'backdrop-image' || entry.role === 'readability-frame' || entry.role === 'atmosphere-vfx') return null;
    if (entry.layer.type === 'text') return 'T';
    if (entry.layer.type === 'badge') return 'B';
    if (['image', 'rig3d', 'creature3d'].includes(entry.layer.type)) return 'H';
    if (entry.layer.type === 'model3d') return 'M';
    if (entry.layer.type === 'shape') return 'S';
    if (entry.layer.type === 'code') return 'C';
    return null;
  };

  for (const entry of visibleEntries) {
    const sym = symbolFor(entry);
    if (!sym) continue;
    const vb = entry.vb;
    for (let r = 0; r < rows; r++) {
      const cy = ((r + 0.5) / rows) * H;
      if (cy < vb.y || cy > vb.bottom) continue;
      for (let c = 0; c < cols; c++) {
        const cx = ((c + 0.5) / cols) * W;
        if (cx < vb.x || cx > vb.right) continue;
        const cur = grid[r][c];
        if (cur === '.' || cur === 'r') {
          grid[r][c] = cur === 'r' && (sym === 'T' || sym === 'B') ? '!' : sym;
        } else if ((cur === 'T' || cur === 'B') && (sym === 'T' || sym === 'B')) {
          grid[r][c] = '!';
        } else if (sym === 'T' || sym === 'B') {
          grid[r][c] = cur === 'H' || cur === 'M' ? '*' : sym;
        }
      }
    }
  }

  return {
    legend: '. = backdrop, T = title (ink), B = badge, H = hero/image (ink), M = .GLB/.OBJ 3D, S = shape, C = custom SVG/HTML, r = Roblox UI corner, * = text over subject, ! = collision/danger',
    rows: grid.map((row) => row.join('')),
  };
}

/**
 * Computes new (x, y) for `layer` so its REAL `visualBounds` align cleanly
 * relative to `targetLayer`'s REAL `visualBounds` with exact pixel `gap`.
 */
export function computeRelativeAlignment(layer, targetLayer, relation, gap = 16, liveVisualBounds = null) {
  const vb = resolveLayerVisualBounds(layer, liveVisualBounds);
  const tb = resolveLayerVisualBounds(targetLayer, liveVisualBounds);
  const g = Number(gap) || 0;

  let dx = 0;
  let dy = 0;

  switch (relation) {
    case 'below':
      dy = tb.bottom + g - vb.y;
      break;
    case 'above':
      dy = tb.y - g - vb.bottom;
      break;
    case 'right-of':
      dx = tb.right + g - vb.x;
      break;
    case 'left-of':
      dx = tb.x - g - vb.right;
      break;
    case 'align-left':
      dx = tb.x - vb.x;
      break;
    case 'align-right':
      dx = tb.right - vb.right;
      break;
    case 'align-center-x':
      dx = tb.cx - vb.cx;
      break;
    case 'align-top':
      dy = tb.y - vb.y;
      break;
    case 'align-bottom':
      dy = tb.bottom - vb.bottom;
      break;
    case 'align-center-y':
      dy = tb.cy - vb.cy;
      break;
    default:
      break;
  }

  return {
    x: Math.round((Number(layer.x) || 0) + dx),
    y: Math.round((Number(layer.y) || 0) + dy),
    dx: Math.round(dx),
    dy: Math.round(dy),
  };
}

export function analyzeSceneLayout(scene, liveVisualBounds = null) {
  if (!scene || typeof scene !== 'object') {
    return {
      score: 0,
      grade: 'D',
      readyForExport: false,
      canvas: { width: 1920, height: 1080, aspect: '16:9' },
      layerMap: [],
      issues: [
        {
          code: 'INVALID_SCENE',
          severity: 'error',
          message: 'Scene is missing or invalid.',
          layerIds: [],
          suggestion: 'Create or compose a valid Scene v2 object.',
        },
      ],
      checklist: {},
    };
  }

  const W = Math.max(1, Number(scene.width) || 1920);
  const H = Math.max(1, Number(scene.height) || 1080);
  const layers = Array.isArray(scene.layers) ? scene.layers : [];
  const visibleLayers = layers.filter((l) => l.visible !== false);

  const safeMarginX = Math.round(W * 0.04);
  const safeMarginY = Math.round(H * 0.05);

  const dangerBottomLeft = {
    x: 0,
    y: Math.round(H * 0.84),
    width: Math.round(W * 0.2),
    height: Math.round(H * 0.16),
  };
  const dangerBottomRight = {
    x: Math.round(W * 0.78),
    y: Math.round(H * 0.84),
    width: Math.round(W * 0.22),
    height: Math.round(H * 0.16),
  };

  const ratio = W / H;
  const aspect =
    Math.abs(ratio - 16 / 9) < 0.08
      ? '16:9'
      : Math.abs(ratio - 1) < 0.08
      ? '1:1'
      : Math.abs(ratio - 9 / 16) < 0.08
      ? '9:16'
      : `${W}:${H}`;

  const entries = layers.map((l, idx) => {
    const x = Math.round(Number(l.x) || 0);
    const y = Math.round(Number(l.y) || 0);
    const width = Math.max(1, Math.round(Number(l.width) || 100));
    const height = Math.max(1, Math.round(Number(l.height) || 100));
    const role = classifyRole(l, W, H);
    const isFullBleed =
      role === 'backdrop-image' || role === 'readability-frame' || role === 'atmosphere-vfx';
    const vb = isFullBleed
      ? {
          x,
          y,
          width,
          height,
          right: x + width,
          bottom: y + height,
          cx: Math.round(x + width * 0.5),
          cy: Math.round(y + height * 0.5),
          padding: { left: 0, top: 0, right: 0, bottom: 0 },
          wastedPaddingPct: 0,
          source: 'box',
        }
      : resolveLayerVisualBounds(l, liveVisualBounds);

    return { layer: l, idx, role, isFullBleed, box: { x, y, width, height, right: x + width, bottom: y + height }, vb };
  });

  const visibleEntries = entries.filter((e) => e.layer.visible !== false);

  const layerMap = entries.map(({ layer: l, idx, role, isFullBleed, box, vb }) => {
    const visibleArea = rectIntersect(vb, { x: 0, y: 0, width: W, height: H });
    return {
      index: idx,
      id: l.id,
      name: l.name,
      type: l.type,
      visible: l.visible !== false,
      locked: Boolean(l.locked),
      role,
      zone: classifyZone(vb.cx / W, vb.cy / H, isFullBleed),
      // Primary spatial bounds = REAL tight visible pixels (NOT bloated empty container box!)
      visualBounds: {
        x: vb.x,
        y: vb.y,
        width: vb.width,
        height: vb.height,
        right: vb.right,
        bottom: vb.bottom,
        cx: vb.cx,
        cy: vb.cy,
        source: vb.source,
      },
      bounds: {
        x: vb.x,
        y: vb.y,
        width: vb.width,
        height: vb.height,
        right: vb.right,
        bottom: vb.bottom,
        cx: vb.cx,
        cy: vb.cy,
      },
      box,
      padding: vb.padding,
      wastedPaddingPct: vb.wastedPaddingPct,
      coveragePct: Math.round((visibleArea / (W * H)) * 100),
      ...(l.type === 'text' || l.type === 'badge' ? { text: l.text } : {}),
      ...(l.type === 'model3d' ? { modelFormat: l.modelFormat, hasModel: Boolean(l.modelUrl) } : {}),
      ...(l.type === 'rig3d' ? { pose: l.pose, expression: l.expression, hat: l.hat, rightProp: l.rightProp, robloxUser: l.robloxUser } : {}),
      ...(l.type === 'image' ? { robloxUser: l.robloxUser, robloxGameId: l.robloxGameId, robloxAssetId: l.robloxAssetId } : {}),
    };
  });

  const issues = [];
  let score = 100;

  if (visibleLayers.length === 0) {
    return {
      score: 0,
      grade: 'D',
      readyForExport: false,
      canvas: {
        width: W,
        height: H,
        aspect,
        safeMarginX,
        safeMarginY,
        dangerZones: { bottomLeft: dangerBottomLeft, bottomRight: dangerBottomRight },
      },
      layerMap,
      issues: [
        {
          code: 'EMPTY_CANVAS',
          severity: 'error',
          message: 'Canvas is blank (0 visible layers).',
          layerIds: [],
          suggestion:
            'Add a backdrop screenshot/image (bloxthumb_add_image_file / bloxthumb_generate_image / code SVG), a Roblox avatar or .GLB/.OBJ model, and a bold 3D title.',
        },
      ],
      checklist: {
        hasBackdrop: false,
        hasHeroSubject: false,
        hasHeadline: false,
        hasVfx: false,
        hasReadabilityFrame: false,
        hasColorGrade: Boolean(scene.colorGrade?.preset && scene.colorGrade.preset !== 'none'),
      },
    };
  }

  const hasBackdrop =
    visibleEntries.some((e) => e.role === 'backdrop-image' || (e.layer.type === 'code' && e.box.width >= W * 0.7 && e.box.height >= H * 0.7));
  const hasHeroSubject = visibleEntries.some(
    (e) => ['subject-hero', 'character-3d', 'creature-3d', 'model-3d'].includes(e.role) || (e.role === 'custom-visual' && !isBackdropLayer(e.layer, W, H))
  );
  const hasHeadline = visibleLayers.some((l) => l.type === 'text' && (l.text || '').trim().length > 0);
  const hasVfx = visibleLayers.some((l) => l.type === 'vfx');
  const hasReadabilityFrame = visibleLayers.some(
    (l) => l.type === 'frame' && ['side-fade-left', 'side-fade-right', 'bottom-fade', 'spotlight'].includes(l.frameType)
  );
  const hasColorGrade = Boolean(scene.colorGrade?.preset && scene.colorGrade.preset !== 'none');

  if (!hasHeroSubject) {
    score -= 10;
    issues.push({
      code: 'NO_HERO_SUBJECT',
      severity: 'warning',
      message: 'No focal subject (Roblox avatar, PNG/screenshot cutout, .GLB/.OBJ model, or custom SVG) found.',
      layerIds: [],
      suggestion: 'Add a poseable 3D Roblox character (bloxthumb_add_character), import a Roblox avatar (bloxthumb_fetch_roblox_avatar), local image (bloxthumb_add_image_file), .GLB/.OBJ model, or bespoke SVG code layer.',
    });
  }
  if (!hasBackdrop) {
    score -= 12;
    issues.push({
      code: 'NO_BACKDROP',
      severity: 'warning',
      message: 'Nothing is behind the subject except a plain gradient.',
      layerIds: [],
      suggestion: 'Add a generated 3D world (bloxthumb_add_layer type "world3d"), a screenshot (bloxthumb_add_image_file asBackdrop:true), or start over with bloxthumb_create_cover.',
    });
  }
  if (!hasHeadline) {
    score -= 10;
    issues.push({
      code: 'NO_HEADLINE',
      severity: 'warning',
      message: 'No 3D headline text layer found.',
      layerIds: [],
      suggestion: 'Add a bold 2-4 word 3D text title so the thumbnail communicates the hook at Discover size.',
    });
  }

  // On a Discover card the cover is about 300px wide: a small title or a small hero is simply not seen
  const headline = visibleEntries.filter((e) => e.layer.type === 'text' && (e.layer.text || '').trim()).sort((a, b) => b.vb.width * b.vb.height - a.vb.width * a.vb.height);
  const lettersArea = headline.reduce((sum, e) => sum + rectIntersect(e.vb, { x: 0, y: 0, width: W, height: H }), 0) / (W * H);
  if (headline.length > 0 && aspect === '16:9' && lettersArea < 0.06) {
    score -= 8;
    issues.push({
      code: 'TITLE_TOO_SMALL',
      severity: 'warning',
      message: `The lettering covers only ${Math.round(lettersArea * 100)}% of the cover: it disappears on a Discover card.`,
      layerIds: [headline[0].layer.id],
      suggestion: `Make "${headline[0].layer.id}" about ${Math.round(W * 0.46)}px wide and ${Math.round(H * 0.4)}px high, with a fontSize large enough to fill that box.`,
    });
  }
  const people = visibleEntries.filter((e) => ['character-3d', 'subject-hero', 'model-3d', 'creature-3d'].includes(e.role));
  const tallest = people.reduce((best, e) => {
    const height = (Math.min(H, e.vb.bottom) - Math.max(0, e.vb.y)) / H;
    return !best || height > best.height ? { height, layer: e.layer } : best;
  }, null);
  if (tallest && tallest.height < (aspect === '16:9' ? 0.62 : 0.34)) {
    score -= 8;
    issues.push({
      code: 'SUBJECT_TOO_SMALL',
      severity: 'warning',
      message: `The biggest subject, "${tallest.layer.name}" (${tallest.layer.id}), is only ${Math.round(tallest.height * 100)}% of the canvas height.`,
      layerIds: [tallest.layer.id],
      suggestion: `Scale "${tallest.layer.id}" up to 75-100% of the canvas height; its feet may leave the bottom edge.`,
    });
  }

  const firstTextIdx = layers.findIndex((l) => l.visible !== false && (l.type === 'text' || l.type === 'badge'));

  for (const entry of visibleEntries) {
    const { layer: l, idx, vb, role } = entry;

    // Backdrop image should sit at z:0
    if (role === 'backdrop-image' && idx > 0) {
      const belowNonBg = visibleEntries.some((other) => other.idx < idx && other.role !== 'backdrop-image');
      if (belowNonBg) {
        score -= 20;
        issues.push({
          code: 'BACKDROP_NOT_AT_BOTTOM',
          severity: 'error',
          message: `Backdrop image "${l.name}" (z:${idx}) sits above other layers and covers them.`,
          layerIds: [l.id],
          suggestion: `Reorder "${l.id}" to bottom (z:0).`,
        });
      }
    }

    if (
      l.type === 'frame' &&
      ['side-fade-left', 'side-fade-right', 'bottom-fade', 'spotlight'].includes(l.frameType) &&
      firstTextIdx !== -1 &&
      idx > firstTextIdx
    ) {
      score -= 12;
      issues.push({
        code: 'FRAME_ABOVE_TEXT',
        severity: 'warning',
        message: `Darkening frame "${l.name}" (z:${idx}) sits ABOVE headline text (z:${firstTextIdx}), dimming text contrast.`,
        layerIds: [l.id],
        suggestion: `Move "${l.id}" below the text layer (z:${firstTextIdx}).`,
      });
    }

    // Bounds & edge clipping check using REAL tight visualBounds!
    if (l.type === 'text' || l.type === 'badge' || l.type === 'shape') {
      const clippedLeft = vb.x < -Math.round(W * 0.01);
      const clippedTop = vb.y < -Math.round(H * 0.01);
      const clippedRight = vb.right > W + Math.round(W * 0.01);
      const clippedBottom = vb.bottom > H + Math.round(H * 0.01);
      if (clippedLeft || clippedTop || clippedRight || clippedBottom) {
        score -= 14;
        const sides = [
          clippedLeft && 'left',
          clippedTop && 'top',
          clippedRight && 'right',
          clippedBottom && 'bottom',
        ].filter(Boolean);
        issues.push({
          code: 'ELEMENT_CLIPPED',
          severity: 'error',
          message: `${l.type} "${l.name}" (${l.id}) visible pixels clip past the ${sides.join('/')} canvas edge (visualBounds: ${vb.x},${vb.y} ${vb.width}×${vb.height}).`,
          layerIds: [l.id],
          suggestion: `Shift "${l.id}" so its visualBounds sit inside x:${safeMarginX}..${W - safeMarginX}, y:${safeMarginY}..${H - safeMarginY}.`,
        });
      }

      const area = Math.max(1, vb.width * vb.height);
      const blHit = rectIntersect(vb, dangerBottomLeft) / area;
      const brHit = rectIntersect(vb, dangerBottomRight) / area;
      if (blHit > 0.12 || brHit > 0.12) {
        score -= 8;
        issues.push({
          code: 'ROBLOX_UI_CORNER_OVERLAP',
          severity: 'warning',
          message: `"${l.name}" (${l.id}) visible ink sits in a Roblox Discover UI corner (${blHit > brHit ? 'bottom-left' : 'bottom-right'}).`,
          layerIds: [l.id],
          suggestion: `Shift "${l.id}" upward so visualBounds.bottom <= ${Math.round(H * 0.84)}.`,
        });
      }
    }

    if (l.type === 'text') {
      const rawText = (l.text || '').trim();
      const lineCount = Math.max(1, rawText.split(/\r?\n/).length);
      // Text auto-fits its box, so the requested fontSize can be much larger than what is really drawn
      const fontSize = Math.min(Number(l.fontSize) || 120, Math.round(vb.height / (lineCount * 0.86)));
      const minReadable = Math.round(Math.min(W, H) * 0.065);
      if (fontSize < minReadable && rawText.length > 0) {
        score -= 8;
        issues.push({
          code: 'TEXT_TOO_SMALL',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}) is drawn about ${fontSize}px tall and may be hard to read on mobile Discover cards.`,
          layerIds: [l.id],
          suggestion: `Increase fontSize to at least ${Math.round(minReadable * 1.4)}px (and enlarge the box if the text is auto-shrunk) or shorten the copy.`,
        });
      }
      const contrast = textFillContrast(l);
      if (rawText.length > 0 && contrast !== null && contrast < 3) {
        score -= 10;
        issues.push({
          code: 'LOW_TEXT_CONTRAST',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}) fill and outline are too similar (contrast ${contrast.toFixed(1)}:1, needs 3:1).`,
          layerIds: [l.id],
          suggestion: 'Use a lighter fill with a dark strokeColor, or a dark fill with a light strokeColor.',
        });
      }
      const words = rawText.replace(/[[\]]/g, '').split(/\s+/).filter(Boolean).length;
      if (words > 7) {
        score -= 6;
        issues.push({
          code: 'TOO_MANY_WORDS',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}) has ${words} words: nobody reads them on a Discover card.`,
          layerIds: [l.id],
          suggestion: 'Keep the headline to 2-4 words and move the rest to the game description.',
        });
      }
    }

    if (Array.isArray(vb.cutSides) && vb.cutSides.length > 0 && ['text', 'rig3d', 'creature3d', 'model3d'].includes(l.type)) {
      score -= 14;
      issues.push({
        code: 'LAYER_CONTENT_CUT',
        severity: 'error',
        message: `"${l.name}" (${l.id}) is sliced by its own layer box on the ${vb.cutSides.join('/')} side: the drawing continues past the box.`,
        layerIds: [l.id],
        suggestion: `Enlarge the width/height of "${l.id}" or lower its zoom/fontSize until no solid pixel touches the box edge.`,
      });
    }

    if (['subject-hero', 'character-3d', 'creature-3d', 'model-3d'].includes(role)) {
      const over = subjectOverflow(vb, W, H);
      // Half-length framing (cut at the bottom) is a normal choice; a sliced head, arm or prop is not
      const sides = [
        over.left > 0.04 && 'left',
        over.right > 0.04 && 'right',
        over.top > 0.02 && 'top',
        over.bottom > 0.5 && 'bottom',
      ].filter(Boolean);
      if (sides.length > 0) {
        const severe = Math.max(over.left, over.right, over.top) > 0.18;
        score -= severe ? 14 : 8;
        issues.push({
          code: 'SUBJECT_CLIPPED',
          severity: severe ? 'error' : 'warning',
          message: `Subject "${l.name}" (${l.id}) leaves the canvas on the ${sides.join('/')} side (visualBounds: ${vb.x},${vb.y} ${vb.width}×${vb.height}).`,
          layerIds: [l.id],
          suggestion: `Move "${l.id}" inside the frame, lower its zoom, or pick a pose/prop that fits.`,
        });
      }
    }

    if (['rig3d', 'creature3d'].includes(l.type) && Number.isFinite(vb.faceVisible) && vb.faceVisible < 0.12) {
      score -= 30;
      issues.push({
        code: 'BACK_TO_VIEWER',
        severity: 'error',
        message: `"${l.name}" (${l.id}) turns its back or fully hides its face (yaw ${Number(l.yaw ?? 0).toFixed(2)} rad).`,
        layerIds: [l.id],
        suggestion: `Set yaw between -0.6 and 0.6 on "${l.id}" (radians, 0 = facing the viewer) and headYaw near 0.`,
      });
    } else if (l.type === 'rig3d' && Number.isFinite(vb.faceVisible) && vb.faceVisible < 0.5) {
      score -= 10;
      issues.push({
        code: 'FACE_HIDDEN',
        severity: 'warning',
        message: `Only ${Math.round(vb.faceVisible * 100)}% of the face of "${l.name}" (${l.id}) is visible: an arm, a prop or the head angle hides it.`,
        layerIds: [l.id],
        suggestion: 'Change pose, move the prop to the other hand, or turn headYaw/yaw towards the camera.',
      });
    }

    for (const [from, to] of vb.props || []) {
      const samples = Array.from({ length: 11 }, (_, i) => ({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 }));
      const label = visibleEntries.find(
        (e) =>
          e.idx > idx &&
          isLabelLayer(e.layer) &&
          samples.filter((s) => s.x >= e.vb.x && s.x <= e.vb.right && s.y >= e.vb.y && s.y <= e.vb.bottom).length >= 5
      );
      if (!label) continue;
      score -= 5;
      issues.push({
        code: 'PROP_COVERED',
        severity: 'info',
        message: `"${label.layer.name}" (${label.layer.id}) covers part of the object held by "${l.name}" (${l.id}).`,
        layerIds: [label.layer.id, l.id],
        suggestion: `Move "${label.layer.id}" to a free corner, or change the pose of "${l.id}".`,
      });
    }

    if (role === 'atmosphere-vfx' && PARTICLE_VFX.has(l.fxType) && Number(l.intensity ?? 0.8) * Number(l.opacity ?? 1) > 0.3) {
      const covered = visibleEntries.filter((e) => e.idx < idx && isLabelLayer(e.layer));
      const subjects = visibleEntries.filter((e) => e.idx < idx && isSubjectLayer(e.layer) && e.role !== 'backdrop');
      if (subjects.length > 0) {
        score -= 5;
        issues.push({
          code: 'VFX_OVER_SUBJECT',
          severity: 'info',
          message: `Full-frame effect "${l.name}" (${l.fxType}, z:${idx}) is drawn over the subject "${subjects[0].layer.name}".`,
          layerIds: [l.id, ...subjects.map((e) => e.layer.id)],
          suggestion: `Move "${l.id}" below "${subjects[0].layer.id}" (z:${subjects[0].idx}) or lower its intensity.`,
        });
      }
      if (covered.length > 0) {
        score -= 8;
        issues.push({
          code: 'VFX_OVER_TEXT',
          severity: 'warning',
          message: `Full-frame effect "${l.name}" (${l.fxType}, z:${idx}) is drawn over ${covered.length} text layer(s) and dirties the letters.`,
          layerIds: [l.id, ...covered.map((e) => e.layer.id)],
          suggestion: `Move "${l.id}" below "${covered[0].layer.id}" (z:${covered[0].idx}).`,
        });
      }
    }

    if (l.type === 'image' && !l.src && !l.robloxUser && !l.robloxGameId && !l.robloxAssetId) {
      score -= 10;
      issues.push({
        code: 'EMPTY_IMAGE_LAYER',
        severity: 'warning',
        message: `Image layer "${l.name}" (${l.id}) has no src, robloxUser, robloxAssetId, or robloxGameId.`,
        layerIds: [l.id],
        suggestion: `Load an image via bloxthumb_add_image_file / bloxthumb_fetch_roblox_avatar or remove "${l.id}".`,
      });
    }

    if (l.type === 'model3d' && !l.modelUrl) {
      score -= 10;
      issues.push({
        code: 'EMPTY_MODEL3D_LAYER',
        severity: 'warning',
        message: `3D Model layer "${l.name}" (${l.id}) has no .GLB/.OBJ file loaded.`,
        layerIds: [l.id],
        suggestion: `Load a .GLB/.OBJ via bloxthumb_add_model_file or remove "${l.id}".`,
      });
    }
  }

  // Overlap checks using REAL tight visualBounds!
  const textAndBadge = visibleEntries.filter(
    (e) => e.layer.type === 'text' || e.layer.type === 'badge' || (e.layer.type === 'shape' && LABEL_SHAPES.has(e.layer.shapeType))
  );
  const heroSubjects = visibleEntries.filter((e) => ['subject-hero', 'model-3d', 'character-3d', 'creature-3d'].includes(e.role));

  for (const t of textAndBadge) {
    const tArea = Math.max(1, t.vb.width * t.vb.height);
    for (const hero of heroSubjects) {
      // Subject in front of the letters. The sides of its rectangle are mostly empty: ignore them.
      if (hero.idx > t.idx) {
        const body = { x: hero.vb.x + hero.vb.width * 0.15, y: hero.vb.y, width: hero.vb.width * 0.7, height: hero.vb.height };
        const hidden = rectIntersect(t.vb, body) / tArea;
        if (hidden > 0.25) {
          score -= 12;
          issues.push({
            code: 'TEXT_COVERED',
            severity: 'warning',
            message: `"${hero.layer.name}" (${hero.layer.id}) stands in front of "${t.layer.name}" (${t.layer.id}) and hides about ${Math.round(hidden * 100)}% of it.`,
            layerIds: [t.layer.id, hero.layer.id],
            suggestion: `Move "${hero.layer.id}" below "${t.layer.id}" (bloxthumb_reorder_layer or bloxthumb_autofix_scene), or move them apart.`,
          });
          continue;
        }
      }
      // Letters over legs or torso are normal, over the face they are not. The 3D rig tells where the
      // face is; for images the upper part of the subject is the best guess.
      // A car has no face: a title on its bonnet is fine as long as most of it stays in sight.
      const faceless = !hero.vb.face && CREATURE_TYPES.find((c) => c.id === hero.layer.creature)?.vehicle;
      if (faceless && rectIntersect(t.vb, hero.vb) < hero.vb.width * hero.vb.height * 0.6) continue;
      // Before the first drawing the face of a 3D character is in the upper quarter, around the middle.
      const guess = hero.layer.type === 'rig3d' && { x: hero.vb.x + hero.vb.width * 0.28, y: hero.vb.y + hero.vb.height * 0.04, width: hero.vb.width * 0.44, height: hero.vb.height * 0.23 };
      const face = hero.vb.face || guess;
      const upperHero = face || {
        x: hero.vb.x + hero.vb.width * 0.1,
        y: hero.vb.y + hero.vb.height * 0.04,
        width: hero.vb.width * 0.8,
        height: hero.vb.height * 0.56,
      };
      const inter = rectIntersect(t.vb, upperHero);
      const heroArea = Math.max(1, upperHero.width * upperHero.height);
      const overlapRatio = inter / (face ? heroArea : Math.min(tArea, heroArea));
      if (overlapRatio > 0.25) {
        score -= 12;
        issues.push({
          code: 'TEXT_OVERLAPS_SUBJECT',
          severity: 'warning',
          message: `"${t.layer.name}" (${t.layer.id}) overlaps the focal subject "${hero.layer.name}" (${hero.layer.id}) by ${Math.round(overlapRatio * 100)}%.`,
          layerIds: [t.layer.id, hero.layer.id],
          suggestion: `Use bloxthumb_align_layer with relativeTo="${hero.layer.id}" (left-of/right-of) or nudge x/y.`,
        });
      }
    }
  }

  // Real pixel text-on-text collision check!
  for (let i = 0; i < textAndBadge.length; i++) {
    for (let j = i + 1; j < textAndBadge.length; j++) {
      const a = textAndBadge[i];
      const b = textAndBadge[j];
      const inter = rectIntersect(a.vb, b.vb);
      const minArea = Math.max(1, Math.min(a.vb.width * a.vb.height, b.vb.width * b.vb.height));
      if (inter / minArea > 0.14) {
        score -= 14;
        issues.push({
          code: 'TEXT_COLLISION',
          severity: 'error',
          message: `"${a.layer.name}" (${a.layer.id}) and "${b.layer.name}" (${b.layer.id}) visible pixels collide (${Math.round((inter / minArea) * 100)}% overlap).`,
          layerIds: [a.layer.id, b.layer.id],
          suggestion: `Align "${b.layer.id}" relativeTo="${a.layer.id}" relation="below" gap=16.`,
        });
      }
    }
  }

  score = clamp(Math.round(score), 0, 100);
  const grade = score >= 92 ? 'S' : score >= 82 ? 'A' : score >= 68 ? 'B' : score >= 50 ? 'C' : 'D';
  const hasBlockingError = issues.some((i) => i.severity === 'error');

  return {
    score,
    grade,
    readyForExport: !hasBlockingError && score >= 75,
    boundsMode: visibleEntries.some((e) => e.vb.source === 'pixel') ? 'live-pixel-alpha' : 'estimated-ink',
    canvas: {
      width: W,
      height: H,
      aspect,
      safeMarginX,
      safeMarginY,
      dangerZones: { bottomLeft: dangerBottomLeft, bottomRight: dangerBottomRight },
    },
    checklist: {
      hasBackdrop,
      hasHeroSubject,
      hasHeadline,
      hasVfx,
      hasReadabilityFrame,
      hasColorGrade,
    },
    layerMap,
    visualGrid: buildVisualAsciiGrid(visibleEntries, W, H),
    issues,
  };
}

/**
 * Deterministic mechanical Auto-Fixer operating on REAL tight `visualBounds`:
 * - Moves full-bleed backdrop images to z:0
 * - Moves darkening readability frames behind text layers
 * - Shifts clipped text/badge/shape layers using visualBounds delta (not oversized box!)
 * - Separates colliding text/badge layers using visualBounds bottom + gap!
 */
export function autoFixSceneIssues(scene, liveVisualBounds = null) {
  if (!scene || !Array.isArray(scene.layers)) return { scene, fixes: [] };
  const before = analyzeSceneLayout(scene, liveVisualBounds);
  const result = applyMechanicalFixes(scene, liveVisualBounds, before);
  // A fix must never trade one defect for a worse one (e.g. leaving a corner but landing on the title)
  if (result.fixes.length > 0 && analyzeSceneLayout(result.scene, liveVisualBounds).score < before.score) {
    return { scene: structuredClone(scene), fixes: [] };
  }
  return result;
}

function applyMechanicalFixes(scene, liveVisualBounds, audit) {
  const misplaced = new Set(
    audit.issues.filter((i) => i.code === 'ELEMENT_CLIPPED' || i.code === 'ROBLOX_UI_CORNER_OVERLAP').flatMap((i) => i.layerIds)
  );
  const next = structuredClone(scene);
  const W = next.width || 1920;
  const H = next.height || 1080;
  const padX = Math.round(W * 0.038);
  const padY = Math.round(H * 0.045);
  const fixes = [];

  // 1. Ensure full-bleed backdrop images are at bottom (z:0)
  const backdrops = next.layers.filter((l) => isFullBleedBackdropImage(l, W, H));
  if (backdrops.length > 0 && !isFullBleedBackdropImage(next.layers[0], W, H)) {
    const others = next.layers.filter((l) => !isFullBleedBackdropImage(l, W, H));
    next.layers = [...backdrops, ...others];
    fixes.push('Moved backdrop image(s) to bottom (z:0)');
  }

  // 2. Ensure darkening readability frames sit below the first text/badge layer
  const firstTextIdx = next.layers.findIndex((l) => l.visible !== false && (l.type === 'text' || l.type === 'badge'));
  if (firstTextIdx > 0) {
    const misorderedFrames = [];
    const remaining = [];
    next.layers.forEach((l, idx) => {
      if (
        idx > firstTextIdx &&
        l.type === 'frame' &&
        ['side-fade-left', 'side-fade-right', 'bottom-fade', 'spotlight'].includes(l.frameType)
      ) {
        misorderedFrames.push(l);
      } else {
        remaining.push(l);
      }
    });
    if (misorderedFrames.length > 0) {
      const insertAt = remaining.findIndex((l) => l.visible !== false && (l.type === 'text' || l.type === 'badge'));
      remaining.splice(Math.max(0, insertAt), 0, ...misorderedFrames);
      next.layers = remaining;
      fixes.push(`Moved ${misorderedFrames.length} readability frame(s) behind text layers`);
    }
  }

  // 2b. Full-frame particles go between the backdrop and the first subject or text
  const particles = next.layers.filter(
    (l) =>
      l.visible !== false && !l.locked && l.type === 'vfx' && PARTICLE_VFX.has(l.fxType) && classifyRole(l, W, H) === 'atmosphere-vfx' &&
      Number(l.intensity ?? 0.8) * Number(l.opacity ?? 1) > 0.3
  );
  const isFront = (l) => l.visible !== false && (isLabelLayer(l) || (isSubjectLayer(l) && !isFullBleedBackdropImage(l, W, H)));
  const firstFront = next.layers.findIndex(isFront);
  const above = particles.filter((l) => firstFront !== -1 && next.layers.indexOf(l) > firstFront);
  if (above.length > 0) {
    const rest = next.layers.filter((l) => !above.includes(l));
    rest.splice(rest.findIndex(isFront), 0, ...above);
    next.layers = rest;
    fixes.push(`Moved ${above.length} particle effect(s) behind the subject and text`);
  }

  // 2b-bis. A subject standing in front of the lettering goes below it
  for (const issue of audit.issues.filter((i) => i.code === 'TEXT_COVERED')) {
    const [labelId, heroId] = issue.layerIds;
    const hero = next.layers.find((l) => l.id === heroId);
    const reordered = hero.locked ? next.layers : moveBelow(next.layers, heroId, [labelId]);
    if (reordered !== next.layers) {
      next.layers = reordered;
      const done = `Moved subject "${hero.name}" behind the text`;
      if (!fixes.includes(done)) fixes.push(done);
    }
  }

  // 2c. Bring a sliced subject back into the frame when it fits
  for (const l of next.layers) {
    if (l.visible === false || l.locked || !['rig3d', 'creature3d', 'model3d', 'image'].includes(l.type) || isFullBleedBackdropImage(l, W, H)) continue;
    const vb = resolveLayerVisualBounds(l, liveVisualBounds);
    if (vb.source !== 'pixel') continue;
    const over = subjectOverflow(vb, W, H);
    const dx = vb.width > W ? 0 : over.left > 0.04 ? -vb.x : over.right > 0.04 ? W - vb.right : 0;
    const dy = over.top > 0.02 ? -vb.y : 0;
    if (dx || dy) {
      l.x = Math.round((Number(l.x) || 0) + dx);
      l.y = Math.round((Number(l.y) || 0) + dy);
      fixes.push(`Moved subject "${l.name}" back inside the canvas (${Math.round(dx)}, ${Math.round(dy)})`);
    }
  }

  // 3. Clamp clipped text/badge/shape layers into safe bounds based on REAL visualBounds!
  for (const l of next.layers) {
    if (l.visible === false || l.locked || !misplaced.has(l.id)) continue;
    if (l.type === 'text' || l.type === 'badge' || l.type === 'shape') {
      const vb = resolveLayerVisualBounds(l, liveVisualBounds);
      let dx = 0;
      let dy = 0;

      if (vb.x < padX) dx = padX - vb.x;
      else if (vb.right > W - padX) dx = W - padX - vb.right;

      if (vb.y < padY) dy = padY - vb.y;
      else if (vb.bottom > H - padY) dy = H - padY - vb.bottom;

      // Avoid Roblox Discover bottom danger corners on visual ink
      const nextVisX = vb.x + dx;
      const nextVisRight = vb.right + dx;
      const nextVisBottom = vb.bottom + dy;
      if ((l.type === 'text' || l.type === 'badge') && nextVisBottom > H * 0.85) {
        const hitsCorner = nextVisX < W * 0.2 || nextVisRight > W * 0.78;
        if (hitsCorner) {
          dy += Math.round(H * 0.835 - nextVisBottom);
        }
      }

      if (dx !== 0 || dy !== 0) {
        l.x = Math.round((Number(l.x) || 0) + dx);
        l.y = Math.round((Number(l.y) || 0) + dy);
        fixes.push(`Shifted "${l.name}" visual bounds into Roblox safe zone (${dx >= 0 ? '+' : ''}${Math.round(dx)}, ${dy >= 0 ? '+' : ''}${Math.round(dy)})`);
      }
    }
  }

  // 4. Separate colliding text/badge layers vertically using REAL visualBounds!
  const textLayers = next.layers.filter(
    (l) => l.visible !== false && !l.locked && isLabelLayer(l)
  );
  textLayers.sort((a, b) => resolveLayerVisualBounds(a, liveVisualBounds).y - resolveLayerVisualBounds(b, liveVisualBounds).y);
  for (let i = 1; i < textLayers.length; i++) {
    const prev = textLayers[i - 1];
    const cur = textLayers[i];
    const prevVb = resolveLayerVisualBounds(prev, liveVisualBounds);
    const curVb = resolveLayerVisualBounds(cur, liveVisualBounds);
    const inter = rectIntersect(prevVb, curVb);
    const minArea = Math.max(1, Math.min(prevVb.width * prevVb.height, curVb.width * curVb.height));
    if (inter / minArea > 0.14) {
      const gap = Math.round(H * 0.018);
      const desiredVisY = Math.min(H - padY - curVb.height, prevVb.bottom + gap);
      const dy = Math.round(desiredVisY - curVb.y);
      if (dy > 0) {
        cur.y = Math.round((Number(cur.y) || 0) + dy);
        fixes.push(`Separated colliding "${cur.name}" ${gap}px below "${prev.name}" (visual bounds)`);
      }
    }
  }

  return { scene: next, fixes };
}
