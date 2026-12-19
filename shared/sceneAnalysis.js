/**
 * BloxThumb Studio — Spatial Layout Analyzer & Roblox CTR Auditor
 *
 * Gives both AI Agents (MCP/CLI/Chat) and human creators deterministic spatial
 * awareness: bounding-box quadrant mapping, overlap detection, Roblox Discover
 * UI safe-zone checks, text readability estimation, z-order linting, and 1-click auto-fix.
 */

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

function classifyRole(layer, sceneW, sceneH) {
  const fullBleed =
    layer.type === 'three3d' ||
    layer.type === 'frame' ||
    (layer.type === 'vfx' && layer.width >= sceneW * 0.7 && layer.height >= sceneH * 0.7);
  if (layer.type === 'three3d') return 'backdrop-3d';
  if (layer.type === 'prop3d') return 'hero-prop-3d';
  if (layer.type === 'frame') return 'readability-frame';
  if (layer.type === 'vfx') return fullBleed ? 'atmosphere-vfx' : 'focal-vfx';
  if (layer.type === 'image') return 'subject-hero';
  if (layer.type === 'text') return 'headline-text';
  if (layer.type === 'badge') return 'callout-badge';
  if (layer.type === 'shape') return 'graphic-callout';
  return 'custom-code';
}

function buildVisualAsciiGrid(visibleLayers, W, H, cols = 16, rows = 9) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));
  // Mark Roblox Discover UI bottom danger corners with 'r'
  for (let r = 0; r < rows; r++) {
    const cy = ((r + 0.5) / rows) * H;
    if (cy >= H * 0.84) {
      for (let c = 0; c < cols; c++) {
        const cx = ((c + 0.5) / cols) * W;
        if (cx <= W * 0.2 || cx >= W * 0.78) grid[r][c] = 'r';
      }
    }
  }

  const symbolFor = (type) => {
    if (type === 'text') return 'T';
    if (type === 'badge') return 'B';
    if (type === 'image') return 'H';
    if (type === 'prop3d') return 'P';
    if (type === 'shape') return 'S';
    if (type === 'code') return 'C';
    return null;
  };

  for (const l of visibleLayers) {
    const sym = symbolFor(l.type);
    if (!sym) continue;
    for (let r = 0; r < rows; r++) {
      const cy = ((r + 0.5) / rows) * H;
      if (cy < l.y || cy > l.y + l.height) continue;
      for (let c = 0; c < cols; c++) {
        const cx = ((c + 0.5) / cols) * W;
        if (cx < l.x || cx > l.x + l.width) continue;
        const cur = grid[r][c];
        if (cur === '.' || cur === 'r') {
          grid[r][c] = cur === 'r' && (sym === 'T' || sym === 'B') ? '!' : sym;
        } else if ((cur === 'T' || cur === 'B') && (sym === 'T' || sym === 'B')) {
          grid[r][c] = '!';
        } else if (sym === 'T' || sym === 'B') {
          grid[r][c] = cur === 'H' ? '*' : sym;
        }
      }
    }
  }

  return {
    legend: '. = backdrop, T = title, B = badge, H = hero/avatar, P = 3D prop, S = shape, r = Roblox UI corner, * = text over hero, ! = collision/danger',
    rows: grid.map((row) => row.join('')),
  };
}

export function analyzeSceneLayout(scene) {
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

  // Roblox Discover bottom-left (players/rating) & bottom-right (badge/icon) danger corners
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

  const layerMap = layers.map((l, idx) => {
    const x = Math.round(Number(l.x) || 0);
    const y = Math.round(Number(l.y) || 0);
    const width = Math.max(1, Math.round(Number(l.width) || 100));
    const height = Math.max(1, Math.round(Number(l.height) || 100));
    const cx = Math.round(x + width / 2);
    const cy = Math.round(y + height / 2);
    const role = classifyRole(l, W, H);
    const isFullBleed =
      role === 'backdrop-3d' || role === 'readability-frame' || role === 'atmosphere-vfx';
    const visibleArea = rectIntersect({ x, y, width, height }, { x: 0, y: 0, width: W, height: H });
    return {
      index: idx,
      id: l.id,
      name: l.name,
      type: l.type,
      visible: l.visible !== false,
      locked: Boolean(l.locked),
      role,
      zone: classifyZone(cx / W, cy / H, isFullBleed),
      bounds: { x, y, width, height, right: x + width, bottom: y + height, cx, cy },
      coveragePct: Math.round((visibleArea / (W * H)) * 100),
      ...(l.type === 'text' || l.type === 'badge' ? { text: l.text } : {}),
      ...(l.type === 'three3d' ? { scenePreset: l.scenePreset } : {}),
      ...(l.type === 'prop3d' ? { propType: l.propType } : {}),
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
            'Use bloxthumb_compose_scene (fastest), bloxthumb_apply_template, or add a three3d world + hero image + 3D text.',
        },
      ],
      checklist: {
        has3dWorld: false,
        hasHeroSubject: false,
        hasHeadline: false,
        hasVfx: false,
        hasReadabilityFrame: false,
        hasColorGrade: scene.colorGrade?.preset && scene.colorGrade.preset !== 'none',
      },
    };
  }

  const has3dWorld = visibleLayers.some((l) => l.type === 'three3d');
  const hasHeroSubject = visibleLayers.some((l) => l.type === 'image' || l.type === 'prop3d' || l.type === 'code');
  const hasHeadline = visibleLayers.some((l) => l.type === 'text' && (l.text || '').trim().length > 0);
  const hasVfx = visibleLayers.some((l) => l.type === 'vfx');
  const hasReadabilityFrame = visibleLayers.some(
    (l) => l.type === 'frame' && ['side-fade-left', 'bottom-fade', 'spotlight'].includes(l.frameType)
  );
  const hasColorGrade = Boolean(scene.colorGrade?.preset && scene.colorGrade.preset !== 'none');

  if (!has3dWorld) {
    score -= 8;
    issues.push({
      code: 'NO_3D_WORLD',
      severity: 'tip',
      message: 'No Three.js 3D world backdrop detected.',
      layerIds: [],
      suggestion: 'Add a three3d layer at z:0 for studio depth and lighting instead of a flat background.',
    });
  }
  if (!hasHeroSubject) {
    score -= 10;
    issues.push({
      code: 'NO_HERO_SUBJECT',
      severity: 'warning',
      message: 'No focal subject (Roblox 3D Avatar, Game Icon, or PNG render) found.',
      layerIds: [],
      suggestion: 'Add a Roblox avatar with bloxthumb_fetch_roblox_avatar or import a PNG render.',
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
  if (has3dWorld && hasHeadline && !hasReadabilityFrame) {
    score -= 5;
    issues.push({
      code: 'NO_READABILITY_FADE',
      severity: 'tip',
      message: 'Bright 3D background behind headline has no readability fade frame.',
      layerIds: [],
      suggestion:
        'Add a frame layer (side-fade-left or bottom-fade) directly behind your text layer so typography pops at small Discover card size.',
    });
  }

  // Z-order checks
  const firstTextIdx = layers.findIndex((l) => l.visible !== false && (l.type === 'text' || l.type === 'badge'));
  const firstHeroIdx = layers.findIndex((l) => l.visible !== false && l.type === 'image');

  layers.forEach((l, idx) => {
    if (l.visible === false) return;

    if (l.type === 'three3d' && idx > 0) {
      const belowNonBg = layers.slice(0, idx).some((b) => b.visible !== false && b.type !== 'three3d');
      if (belowNonBg) {
        score -= 22;
        issues.push({
          code: 'WORLD_NOT_AT_BOTTOM',
          severity: 'error',
          message: `3D World "${l.name}" (z:${idx}) is covering layers beneath it.`,
          layerIds: [l.id],
          suggestion: `Reorder "${l.id}" to bottom (z:0) so avatars, VFX, and text render on top.`,
        });
      }
    }

    if (
      l.type === 'frame' &&
      ['side-fade-left', 'bottom-fade', 'spotlight'].includes(l.frameType) &&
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

    // Bounds & edge clipping check for readable elements
    if (l.type === 'text' || l.type === 'badge' || l.type === 'shape') {
      const clippedLeft = l.x < -Math.round(W * 0.01);
      const clippedTop = l.y < -Math.round(H * 0.01);
      const clippedRight = l.x + l.width > W + Math.round(W * 0.01);
      const clippedBottom = l.y + l.height > H + Math.round(H * 0.01);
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
          message: `${l.type} "${l.name}" (${l.id}) clips past the ${sides.join('/')} canvas edge.`,
          layerIds: [l.id],
          suggestion: `Move/shrink "${l.id}" inside safe margins (x: ${safeMarginX}..${W - safeMarginX}, y: ${safeMarginY}..${H - safeMarginY}).`,
        });
      }

      // Roblox Discover UI corner danger zone check
      const box = { x: l.x, y: l.y, width: l.width, height: l.height };
      const area = Math.max(1, l.width * l.height);
      const blHit = rectIntersect(box, dangerBottomLeft) / area;
      const brHit = rectIntersect(box, dangerBottomRight) / area;
      if (blHit > 0.12 || brHit > 0.12) {
        score -= 8;
        issues.push({
          code: 'ROBLOX_UI_CORNER_OVERLAP',
          severity: 'warning',
          message: `"${l.name}" (${l.id}) sits in a Roblox Discover UI corner (${blHit > brHit ? 'bottom-left' : 'bottom-right'}), where Roblox overlays icons/ratings.`,
          layerIds: [l.id],
          suggestion: `Shift "${l.id}" upward so bottom <= ${Math.round(H * 0.84)}.`,
        });
      }
    }

    // Text size & fit estimation
    if (l.type === 'text') {
      const rawText = (l.text || '').trim();
      const lines = rawText.split(/\r?\n/).filter(Boolean);
      const longestLine = lines.reduce((m, s) => Math.max(m, s.length), 0);
      const fontSize = Number(l.fontSize) || 120;
      const minReadable = Math.round(Math.min(W, H) * 0.065);

      if (fontSize < minReadable && rawText.length > 0) {
        score -= 8;
        issues.push({
          code: 'TEXT_TOO_SMALL',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}) fontSize ${fontSize}px may be hard to read on mobile Roblox Discover cards.`,
          layerIds: [l.id],
          suggestion: `Increase fontSize to at least ${Math.round(minReadable * 1.4)}px or shorten the copy.`,
        });
      }

      const estLineWidth = longestLine * fontSize * 0.56;
      const estLinesWrapped = Math.max(lines.length, Math.ceil(estLineWidth / Math.max(1, l.width)));
      const estTotalH = estLinesWrapped * fontSize * (l.lineHeight || 0.92);
      if (estTotalH > l.height * 1.28) {
        score -= 10;
        issues.push({
          code: 'TEXT_BOX_TIGHT',
          severity: 'warning',
          message: `Text "${l.name}" (${l.id}, "${rawText.slice(0, 24)}") likely overflows its ${l.width}×${l.height} box at ${fontSize}px.`,
          layerIds: [l.id],
          suggestion: `Increase width/height to ~${Math.min(W - safeMarginX * 2, Math.round(Math.max(l.width, estLineWidth * 1.06)))}×${Math.round(estTotalH * 1.1)} or reduce fontSize to ~${Math.round(fontSize * 0.82)}.`,
        });
      }
    }

    // Empty image layer warning
    if (l.type === 'image' && !l.src && !l.robloxUser && !l.robloxGameId && !l.robloxAssetId) {
      score -= 10;
      issues.push({
        code: 'EMPTY_IMAGE_LAYER',
        severity: 'warning',
        message: `Image layer "${l.name}" (${l.id}) has no robloxUser, robloxAssetId, robloxGameId, or src.`,
        layerIds: [l.id],
        suggestion: `Set robloxUser (e.g. "TanqR"), robloxAssetId (e.g. "21070012"), robloxGameId, or remove "${l.id}".`,
      });
    }
  });

  // Check severe overlaps between Text/Badge layers and Hero Image layers (face/body occlusion)
  const textAndBadge = visibleLayers.filter((l) => l.type === 'text' || l.type === 'badge');
  const heroImages = visibleLayers.filter((l) => l.type === 'image');

  for (const t of textAndBadge) {
    const tBox = { x: t.x, y: t.y, width: t.width, height: t.height };
    const tArea = Math.max(1, t.width * t.height);

    for (const img of heroImages) {
      // Focus on upper 55% of hero avatar (head/torso) where overlap hurts most
      const upperHero = {
        x: img.x + img.width * 0.14,
        y: img.y + img.height * 0.04,
        width: img.width * 0.72,
        height: img.height * 0.56,
      };
      const inter = rectIntersect(tBox, upperHero);
      const overlapRatio = inter / Math.min(tArea, Math.max(1, upperHero.width * upperHero.height));
      if (overlapRatio > 0.28) {
        score -= 12;
        issues.push({
          code: 'TEXT_OVERLAPS_AVATAR_HEAD',
          severity: 'warning',
          message: `"${t.name}" (${t.id}) heavily overlaps the upper body/head of "${img.name}" (${img.id}) (${Math.round(overlapRatio * 100)}%).`,
          layerIds: [t.id, img.id],
          suggestion: `Separate horizontally (e.g. title on left x <= ${Math.round(W * 0.06)}, hero on right x >= ${Math.round(W * 0.52)}) or move text to bottom-center on 1:1 icons.`,
        });
      }
    }
  }

  // Check text-on-text collisions
  for (let i = 0; i < textAndBadge.length; i++) {
    for (let j = i + 1; j < textAndBadge.length; j++) {
      const a = textAndBadge[i];
      const b = textAndBadge[j];
      const inter = rectIntersect(
        { x: a.x, y: a.y, width: a.width, height: a.height },
        { x: b.x, y: b.y, width: b.width, height: b.height }
      );
      const minArea = Math.max(1, Math.min(a.width * a.height, b.width * b.height));
      if (inter / minArea > 0.22) {
        score -= 14;
        issues.push({
          code: 'TEXT_COLLISION',
          severity: 'error',
          message: `"${a.name}" (${a.id}) and "${b.name}" (${b.id}) collide (${Math.round((inter / minArea) * 100)}% overlap).`,
          layerIds: [a.id, b.id],
          suggestion: `Adjust y positions so "${b.id}" starts below "${a.id}" (y >= ${a.y + a.height + 16}).`,
        });
      }
    }
  }

  // Bonus check: if avatar exists below 3D world (caught above, double check)
  if (firstHeroIdx !== -1 && firstTextIdx !== -1 && layers.length > 0) {
    // all good
  }

  score = clamp(Math.round(score), 0, 100);
  const grade = score >= 92 ? 'S' : score >= 82 ? 'A' : score >= 68 ? 'B' : score >= 50 ? 'C' : 'D';
  const hasBlockingError = issues.some((i) => i.severity === 'error');

  return {
    score,
    grade,
    readyForExport: !hasBlockingError && score >= 75,
    canvas: {
      width: W,
      height: H,
      aspect,
      safeMarginX,
      safeMarginY,
      dangerZones: { bottomLeft: dangerBottomLeft, bottomRight: dangerBottomRight },
    },
    checklist: {
      has3dWorld,
      hasHeroSubject,
      hasHeadline,
      hasVfx,
      hasReadabilityFrame,
      hasColorGrade,
    },
    layerMap,
    visualGrid: buildVisualAsciiGrid(visibleLayers, W, H),
    issues,
  };
}

/**
 * Deterministic mechanical Auto-Fixer for common layout/z-order errors:
 * - Moves 3D worlds to z:0
 * - Moves darkening readability frames directly behind text layers
 * - Clamps clipped text/badge/shape layers inside safe canvas bounds
 * - Nudges colliding stacked text/badge layers apart cleanly
 */
export function autoFixSceneIssues(scene) {
  if (!scene || !Array.isArray(scene.layers)) return { scene, fixes: [] };
  const next = structuredClone(scene);
  const W = next.width || 1920;
  const H = next.height || 1080;
  const padX = Math.round(W * 0.035);
  const padY = Math.round(H * 0.04);
  const fixes = [];

  // 1. Ensure three3d layers are at bottom
  const worlds = next.layers.filter((l) => l.type === 'three3d');
  if (worlds.length > 0 && next.layers[0]?.type !== 'three3d') {
    const others = next.layers.filter((l) => l.type !== 'three3d');
    next.layers = [...worlds, ...others];
    fixes.push('Moved 3D world layer(s) to bottom (z:0)');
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
        ['side-fade-left', 'bottom-fade', 'spotlight'].includes(l.frameType)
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

  // 3. Clamp clipped text/badge/shape layers into safe bounds & avoid Roblox bottom UI corners
  for (const l of next.layers) {
    if (l.visible === false || l.locked) continue;
    if (l.type === 'text' || l.type === 'badge' || l.type === 'shape') {
      const origX = l.x;
      const origY = l.y;
      const origW = l.width;
      const origH = l.height;

      if (l.width > W - padX * 2) l.width = W - padX * 2;
      if (l.height > H - padY * 2) l.height = H - padY * 2;
      l.x = clamp(l.x, padX, Math.max(padX, W - l.width - padX));
      l.y = clamp(l.y, padY, Math.max(padY, H - l.height - padY));

      // Keep text/badge out of bottom-left/right Roblox Discover corner overlays
      if ((l.type === 'text' || l.type === 'badge') && l.y + l.height > H * 0.86) {
        const hitsCorner = l.x < W * 0.2 || l.x + l.width > W * 0.78;
        if (hitsCorner) {
          l.y = Math.max(padY, Math.round(H * 0.84 - l.height));
        }
      }

      if (l.x !== origX || l.y !== origY || l.width !== origW || l.height !== origH) {
        fixes.push(`Clamped "${l.name}" inside Roblox safe bounds`);
      }
    }
  }

  // 4. Separate colliding text/badge layers vertically
  const textLayers = next.layers.filter(
    (l) => l.visible !== false && !l.locked && (l.type === 'text' || l.type === 'badge')
  );
  textLayers.sort((a, b) => a.y - b.y);
  for (let i = 1; i < textLayers.length; i++) {
    const prev = textLayers[i - 1];
    const cur = textLayers[i];
    const inter = rectIntersect(
      { x: prev.x, y: prev.y, width: prev.width, height: prev.height },
      { x: cur.x, y: cur.y, width: cur.width, height: cur.height }
    );
    const minArea = Math.max(1, Math.min(prev.width * prev.height, cur.width * cur.height));
    if (inter / minArea > 0.22) {
      const desiredY = Math.min(H - padY - cur.height, prev.y + prev.height + Math.round(H * 0.02));
      if (desiredY > cur.y) {
        cur.y = desiredY;
        fixes.push(`Separated colliding layer "${cur.name}" below "${prev.name}"`);
      }
    }
  }

  return { scene: next, fixes };
}
