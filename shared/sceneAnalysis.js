/**
 * BloxThumb Studio v7 — Real-Pixel Spatial Layout Analyzer & Roblox CTR Auditor
 *
 * Uses REAL tight `visualBounds` (pixel-alpha bounds measured by the live browser renderer,
 * with exact mathematical fallback estimation when headless) instead of oversized transparent
 * container boxes! This gives both external AI agents (MCP/CLI) and human creators
 * pixel-accurate positioning, collision checks, safe-zone checks, and relative alignment.
 */

import { resolveLayerVisualBounds } from './visualBoundsEstimator.js';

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
  if (layer.type !== 'image') return false;
  return (
    (layer.objectFit === 'cover' || (!layer.robloxUser && !layer.robloxAssetId && !layer.robloxGameId)) &&
    Number(layer.width) >= sceneW * 0.85 &&
    Number(layer.height) >= sceneH * 0.85
  );
}

function classifyRole(layer, sceneW, sceneH) {
  const fullBleedVfx = layer.type === 'vfx' && layer.width >= sceneW * 0.7 && layer.height >= sceneH * 0.7;
  if (isFullBleedBackdropImage(layer, sceneW, sceneH)) return 'backdrop-image';
  if (layer.type === 'rig3d') return 'character-3d';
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
    if (entry.layer.type === 'image' || entry.layer.type === 'rig3d') return 'H';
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
    visibleEntries.some((e) => e.role === 'backdrop-image' || (e.layer.type === 'code' && e.box.width >= W * 0.7 && e.box.height >= H * 0.7)) ||
    Boolean(scene.background?.type === 'gradient' && scene.background?.gradient);
  const hasHeroSubject = visibleEntries.some(
    (e) => e.role === 'subject-hero' || e.role === 'character-3d' || e.role === 'model-3d' || e.role === 'custom-visual'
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
      const fontSize = Number(l.fontSize) || 120;
      const minReadable = Math.round(Math.min(W, H) * 0.065);
      if (fontSize < minReadable && rawText.length > 0) {
        score -= 8;
        issues.push({
          code: 'TEXT_TOO_SMALL',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}) fontSize ${fontSize}px may be hard to read on mobile Discover cards.`,
          layerIds: [l.id],
          suggestion: `Increase fontSize to at least ${Math.round(minReadable * 1.4)}px or shorten the copy.`,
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
  const textAndBadge = visibleEntries.filter((e) => e.layer.type === 'text' || e.layer.type === 'badge');
  const heroSubjects = visibleEntries.filter((e) => e.role === 'subject-hero' || e.role === 'model-3d' || e.role === 'character-3d');

  for (const t of textAndBadge) {
    const tArea = Math.max(1, t.vb.width * t.vb.height);
    for (const hero of heroSubjects) {
      const upperHero = {
        x: hero.vb.x + hero.vb.width * 0.1,
        y: hero.vb.y + hero.vb.height * 0.04,
        width: hero.vb.width * 0.8,
        height: hero.vb.height * 0.56,
      };
      const inter = rectIntersect(t.vb, upperHero);
      const overlapRatio = inter / Math.min(tArea, Math.max(1, upperHero.width * upperHero.height));
      if (overlapRatio > 0.25) {
        score -= 12;
        issues.push({
          code: 'TEXT_OVERLAPS_SUBJECT',
          severity: 'warning',
          message: `"${t.layer.name}" (${t.layer.id}) overlaps the focal subject "${hero.layer.name}" (${hero.layer.id}) by ${Math.round(overlapRatio * 100)}% (measured on real visible pixels).`,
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

  // 3. Clamp clipped text/badge/shape layers into safe bounds based on REAL visualBounds!
  for (const l of next.layers) {
    if (l.visible === false || l.locked) continue;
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
    (l) => l.visible !== false && !l.locked && (l.type === 'text' || l.type === 'badge')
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
