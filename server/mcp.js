#!/usr/bin/env node
/**
 * BloxThumb Studio — Official Agent-First MCP Server v7.0 (stdio)
 *
 * Zero pre-made 3D procedural models or templates!
 * Built specifically for external AI agents (Antigravity, Claude Code, Codex, Cursor):
 * - Real tight pixel `visualBounds` (never fooled by oversized transparent text/cutout boxes!)
 * - Relative pixel-accurate alignment (`relativeTo` + `below|above|left-of|right-of|align-*` + `gap`)
 * - Direct local asset loading (`bloxthumb_add_image_file`, `bloxthumb_add_model_file` for .GLB/.OBJ)
 * - Optional AI image generation (`bloxthumb_generate_image`) + custom SVG/HTML `code` layers
 * - Official Roblox 3D Avatars, Catalog UGC Items & Game Icons
 * - Pro 3D Extruded Roblox Typography ("le scritte"), Badges, HUD shapes, 2D VFX & Color Grading
 * - Guided Agent Vision (`bloxthumb_render_preview`) drawing SOLID tight pixel boxes + exact visualBounds!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  COLOR_GRADE_PRESETS,
  FONTS,
  FRAME_TYPES,
  ICONIC_ROBLOX_ASSETS,
  LAYOUT_ARCHETYPES,
  LAYER_FIELD_GUIDE,
  POPULAR_AVATARS,
  PRESETS,
  SEMANTIC_SLOTS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  VFX_TYPES,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
} from '../shared/sceneCore.js';
import { analyzeSceneLayout, autoFixSceneIssues } from '../shared/sceneAnalysis.js';
import { insertLayer } from '../shared/layerOrder.js';
import { composeRobloxScene, resolveSlotBox } from '../shared/sceneComposer.js';
import { getRobloxAssetThumbnailUrl, getRobloxAvatarUrl, getRobloxGameIconUrl } from './roblox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ACTIVE_SCENE_FILE = path.join(ROOT_DIR, 'thumbnails', 'active.scene.json');
const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || 'http://127.0.0.1:3847').replace(/\/$/, '');

const SERVER_INSTRUCTIONS = `BloxThumb Studio v7.1 is an Agent-First Roblox Thumbnail & Game Icon Studio.
Combine real visuals (screenshots, AI renders, .GLB/.OBJ models, official Roblox avatars/assets, custom SVG/HTML) with our Articulated 3D Poseable Roblox Character Rig (rig3d), Pro 3D Extruded Roblox Typography, 22 VFX, and Color Grading — aligned by REAL pixel visualBounds!

QUICK ORIENTATION (READ BEFORE ACTING):
1. REAL VISUAL BOUNDS (CRITICAL!):
   - Resizable container boxes (x, y, width, height) around text, cutouts, and 3D rigs contain transparent padding.
   - ALWAYS inspect \`visualBounds\` (actual non-transparent rendered pixels!) in \`bloxthumb_audit_scene\`, \`bloxthumb_get_scene\`, and \`bloxthumb_render_preview\`.
   - Use \`bloxthumb_align_layer\` with \`relativeTo\`, \`relation\` ("below"|"above"|"left-of"|"right-of"|"align-left"|"align-right"|"align-center-x"|"align-top"|"align-bottom"|"align-center-y"), and \`gap\` (px) to position elements by their TRUE visible pixel edges!
2. VISUAL SOURCES & POSEABLE 3D RIG:
   - Articulated 3D Poseable Roblox Character (rig3d): \`bloxthumb_add_character\` & \`bloxthumb_pose_character\` (12 action poses, per-joint degree control, 7 expressions, 6 outfits, 7 hats, eyewear, 8 hand props, live Roblox username color sync).
   - Local screenshots / AI-generated PNGs from disk: \`bloxthumb_add_image_file\` (set \`asBackdrop: true\` for full-bleed background).
   - Optional built-in AI image gen (if GEMINI_API_KEY/OPENAI_API_KEY configured): \`bloxthumb_generate_image\`.
   - External 3D models from Roblox Studio / Blender (.GLB/.GLTF/.OBJ): \`bloxthumb_add_model_file\`.
   - Official Roblox 3D Avatars, Catalog UGC Items, Game Icons: \`bloxthumb_fetch_roblox_avatar\`, \`bloxthumb_fetch_roblox_asset\`, \`bloxthumb_fetch_roblox_game\`.
   - Custom bespoke illustrations / backdrops / UI: \`bloxthumb_add_layer({ type: "code", props: { html: "<svg ...>...</svg>" } })\`.
   - Pro 3D Extruded Roblox Typography ("le scritte"), Badges, HUD callouts, 2D VFX, Readability Fades, Color Grading: \`bloxthumb_add_layer\` / \`bloxthumb_batch_edit\` / \`bloxthumb_compose_scene\`.
3. VISUAL VERIFICATION LOOP:
   - Call \`bloxthumb_audit_scene\` + \`bloxthumb_render_preview({ withGuides: true })\` — guided vision draws SOLID tight boxes around REAL visible pixels and returns exact \`visualBounds\`.
   - Refine surgically with \`bloxthumb_align_layer\` / \`bloxthumb_pose_character\` / \`bloxthumb_batch_edit\`, verify clean preview (\`withGuides: false\`), then export via \`bloxthumb_export_thumbnail\`.`;

async function bridgeRequest(endpoint, { method = 'GET', body } = {}) {
  const res = await fetch(`${BRIDGE_URL}${endpoint}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Bridge HTTP ${res.status}`);
  }
  return data;
}

function readSceneDisk() {
  if (fs.existsSync(ACTIVE_SCENE_FILE)) {
    try {
      const parsed = normalizeScene(JSON.parse(fs.readFileSync(ACTIVE_SCENE_FILE, 'utf8')));
      if (parsed) return parsed;
    } catch {}
  }
  return createEmptyScene();
}

function writeSceneDisk(scene) {
  const normalized = normalizeScene(scene);
  fs.mkdirSync(path.dirname(ACTIVE_SCENE_FILE), { recursive: true });
  fs.writeFileSync(ACTIVE_SCENE_FILE, JSON.stringify(normalized, null, 2), 'utf8');
  return normalized;
}

function buildMarkdownGuide(liveGuide) {
  return `# BloxThumb Studio v7 — Agent-First Orientation Guide

## Live Studio State
- Bridge URL: \`${BRIDGE_URL}\`
- Live Browser Renderer Connected: **${liveGuide?.liveState?.rendererConnected ? 'YES (Live pixel visualBounds + Vision & Export ready)' : 'NO (Open http://127.0.0.1:3847 in browser for live pixel visualBounds & Vision)'}**
- Bounds Mode: \`${liveGuide?.liveState?.boundsMode || 'estimated-ink'}\`
- Current Canvas: \`${liveGuide?.liveState?.canvas || '1920x1080'}\` (${liveGuide?.liveState?.layerCount ?? 0} layers, CTR Score: ${liveGuide?.liveState?.ctrScore ?? 0}/100)

## Real Visual Bounds Rule (CRITICAL)
- Text, image cutouts, and 3D models have manually resizable outer boxes (\`box\`) that include transparent padding.
- **ALWAYS read \`visualBounds\`** (real non-transparent pixel bounds) rather than raw \`box\`.
- Use \`bloxthumb_align_layer({ id, relativeTo, relation, gap })\` to stack titles, badges, and subjects cleanly by their real visible pixel edges!

## Visual Sources & Poseable 3D Character Rig
- **Poseable 3D Roblox Character (\`rig3d\`)**: \`bloxthumb_add_character\` + \`bloxthumb_pose_character\` (12 action poses, per-joint angles, 7 expressions, 6 outfits, 7 hats, eyewear, 8 hand props, live Roblox username color sync)
- **Local PNG / Screenshot / AI Render**: \`bloxthumb_add_image_file\` (with \`asBackdrop: true\` for full-bleed background)
- **Built-in AI Image Gen (Optional)**: \`bloxthumb_generate_image\` (uses \`GEMINI_API_KEY\` or \`OPENAI_API_KEY\` if set)
- **External 3D Models (.GLB / .GLTF / .OBJ)**: \`bloxthumb_add_model_file\` (from Roblox Studio / Blender)
- **Official Roblox Assets**: \`bloxthumb_fetch_roblox_avatar\`, \`bloxthumb_fetch_roblox_asset\`, \`bloxthumb_fetch_roblox_game\`
- **Custom Bespoke SVG/HTML Artwork**: \`bloxthumb_add_layer({ type: "code", props: { html: "<svg ...>..." } })\`
- **Pro 3D Roblox Typography & GFX**: \`text\`, \`badge\`, \`shape\`, \`frame\`, \`vfx\`, \`colorGrade\`

## Semantic Slots
\`${SEMANTIC_SLOTS.join('`, `')}\`

## Verified Iconic Roblox Catalog / UGC Assets (\`robloxAssetId\`)
${ICONIC_ROBLOX_ASSETS.map((a) => `- \`${a.slug}\` (ID \`${a.id}\`): ${a.label}`).join('\n')}

## Text Style Presets
\`${TEXT_STYLE_PRESETS.map((t) => t.id).join('`, `')}\`

## Color Grades
\`${COLOR_GRADE_PRESETS.map((c) => c.id).join('`, `')}\`

## Layer Types
${Object.entries(LAYER_FIELD_GUIDE)
  .map(([t, info]) => `- **${t}**: ${info.purpose}\n  Props: \`${info.keyProps.join('`, `')}\``)
  .join('\n')}
`;
}

const TOOLS = [
  {
    name: 'bloxthumb_get_guide',
    description:
      'START HERE. Returns the Agent-First orientation manual: real pixel visualBounds rules, visual sources (screenshots, AI renders, .GLB/.OBJ, official Roblox assets, custom SVG/HTML, Pro 3D typography), semantic slots, valid enums, and live renderer status.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_list_catalog',
    description:
      'List all Pro 3D text style presets, fonts, 2D VFX effects, HUD/callout shapes, readability frames, color grades, iconic Roblox UGC items, layout archetypes, and semantic slots.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_get_scene',
    description:
      'Read the active thumbnail scene (canvas size, colorGrade, every layer) plus live renderer status and spatial CTR audit with REAL tight pixel visualBounds.',
    inputSchema: {
      type: 'object',
      properties: {
        summaryOnly: { type: 'boolean', description: 'Return compact layer summary + real visualBounds audit instead of full JSON.' },
      },
    },
  },
  {
    name: 'bloxthumb_audit_scene',
    description:
      'Run a deterministic spatial & Roblox CTR audit using REAL tight pixel visualBounds (measured from live canvas alpha channel when browser is connected). Returns score (0-100), 16x9 ASCII visualGrid, exact visualBounds vs outer box for every layer, and actionable overlap/clipping warnings.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_autofix_scene',
    description:
      'Automatically fix deterministic layout errors using REAL visualBounds: moves backdrop images to z:0, places readability frames behind text, shifts clipped visible pixels into Roblox safe bounds, and separates colliding text/badges.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_add_image_file',
    description:
      'Load ANY local PNG/JPG/WebP image from disk (e.g. Roblox Studio screenshot, AI-generated artwork from your own image tool, or PNG cutout) directly onto the live canvas.',
    inputSchema: {
      type: 'object',
      required: ['filePath'],
      properties: {
        filePath: { type: 'string', description: 'Absolute or workspace-relative path to a local PNG/JPG/WebP file.' },
        asBackdrop: { type: 'boolean', default: false, description: 'If true, places full-bleed at z:0 with objectFit:"cover".' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, description: 'Optional semantic placement slot (ignored if asBackdrop:true).' },
        name: { type: 'string', description: 'Optional display name for the layer.' },
        layerProps: { type: 'object', description: 'Optional overrides (rimLightColor, rimLightSize, opacity, x, y, width, height, etc.).' },
      },
    },
  },
  {
    name: 'bloxthumb_add_model_file',
    description:
      'Load an external 3D model (.GLB, .GLTF, or .OBJ exported from Roblox Studio or Blender) from disk onto the live canvas with 4-point HDR studio lighting & transparent background.',
    inputSchema: {
      type: 'object',
      required: ['filePath'],
      properties: {
        filePath: { type: 'string', description: 'Absolute or workspace-relative path to a .glb, .gltf, or .obj file.' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        yaw: { type: 'number', description: 'Horizontal 3D rotation in radians (-3.14..3.14).' },
        pitch: { type: 'number', description: 'Vertical tilt in radians (-1.2..1.2).' },
        roll: { type: 'number' },
        zoom: { type: 'number', description: 'Camera zoom (0.5..2.2).' },
        name: { type: 'string' },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_generate_image',
    description:
      'Optional AI image generation (Gemini Imagen 3 or OpenAI gpt-image-1 if GEMINI_API_KEY / OPENAI_API_KEY is configured). Generates a custom backdrop or subject PNG and places it directly onto the canvas.',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        prompt: { type: 'string', description: 'Detailed visual prompt (avoid text in image — use Pro 3D text layers for crisp typography!).' },
        provider: { type: 'string', enum: ['auto', 'gemini', 'openai'], default: 'auto' },
        aspectRatio: { type: 'string', enum: ['16:9', '1:1', '9:16'], default: '16:9' },
        asBackdrop: { type: 'boolean', default: true },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'full-bleed' },
        name: { type: 'string' },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_compose_scene',
    description:
      'Build a clean, balanced typography + asset layout scaffold in 1 call (NO pre-made procedural 3D models!). Combine a gradient or backdrop image, optional official Roblox avatar/UGC asset or custom image/GLB, readability fade, Pro 3D extruded title + badge, 2D VFX, and color grade.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        format: { type: 'string', enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'], default: 'thumb-16-9' },
        layout: { type: 'string', enum: ['hero-right', 'hero-left', 'versus-split', 'center-icon', 'top-headline', 'vertical-poster'] },
        title: { type: 'string', description: 'Short punchy 2-4 word headline (supports [ACCENT] word highlighting).' },
        subtitle: { type: 'string' },
        badge: { type: 'string' },
        badgeColor: { type: 'string' },
        heroUser: { type: 'string', description: 'Optional official Roblox username/UserId for 3D avatar render.' },
        heroType: { type: 'string', enum: ['full', 'bust', 'headshot'], default: 'full' },
        rivalUser: { type: 'string' },
        robloxAssetId: { type: 'string' },
        backgroundColor: { type: 'string' },
        accentColor: { type: 'string' },
        secondaryColor: { type: 'string' },
        textStyle: { type: 'string', enum: TEXT_STYLE_PRESETS.map((t) => t.id) },
        fontFamily: { type: 'string', enum: FONTS },
        vfx: { type: 'array', items: { type: 'string' } },
        colorGrade: { type: 'string', enum: COLOR_GRADE_PRESETS.map((g) => g.id) },
      },
    },
  },
  {
    name: 'bloxthumb_set_scene',
    description:
      'Replace the entire thumbnail scene with a complete Scene v2 JSON object. Immediately hot-reloads the live browser canvas and returns compact summary + real visualBounds audit.',
    inputSchema: {
      type: 'object',
      required: ['scene'],
      properties: { scene: { type: 'object' } },
    },
  },
  {
    name: 'bloxthumb_clear_scene',
    description: 'Reset canvas to a clean blank canvas (0 layers), optionally setting a format preset or custom width/height.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: { type: 'string', enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'] },
        width: { type: 'number' },
        height: { type: 'number' },
        name: { type: 'string' },
      },
    },
  },
  {
    name: 'bloxthumb_set_format',
    description: 'Switch canvas resolution/aspect ratio (thumb-16-9, icon-1-1, banner-hd, vertical-9-16, or custom width/height) with smart reflow.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: { type: 'string', enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'] },
        width: { type: 'number' },
        height: { type: 'number' },
        reflow: { type: 'boolean', default: true },
      },
    },
  },
  {
    name: 'bloxthumb_add_layer',
    description:
      'Add a single layer (rig3d, image, model3d, text, badge, shape, frame, vfx, code). Supports semantic `slot` positioning.',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: { type: 'string', enum: ['rig3d', 'image', 'model3d', 'text', 'badge', 'shape', 'frame', 'vfx', 'code'] },
        slot: { type: 'string', enum: SEMANTIC_SLOTS },
        props: { type: 'object' },
        index: { type: 'number', description: 'Optional z-order index (0 = bottom).' },
      },
    },
  },
  {
    name: 'bloxthumb_add_character',
    description:
      'Add an articulated 3D Poseable Roblox Character (rig3d) with selectable action pose preset, per-joint limb angles (head, torso, arms, elbows, legs, knees), facial expression, 3D outfit, hat, eyewear, hand props, and optional live Roblox username color sync.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        pose: { type: 'string', enum: CHARACTER_POSE_PRESETS.map((p) => p.id), default: 'hero-idle' },
        joints: { type: 'object', description: 'Optional degree overrides: headYaw, headPitch, headRoll, torsoPitch, torsoYaw, torsoRoll, leftArmPitch, leftArmRoll, leftArmYaw, leftElbowBend, rightArmPitch, rightArmRoll, rightArmYaw, rightElbowBend, leftLegPitch, leftLegRoll, leftKneeBend, rightLegPitch, rightLegRoll, rightKneeBend, bodyY.' },
        expression: { type: 'string', enum: CHARACTER_EXPRESSIONS.map((e) => e.id), default: 'happy' },
        outfit: { type: 'string', enum: CHARACTER_OUTFITS.map((o) => o.id), default: 'jacket' },
        hat: { type: 'string', enum: CHARACTER_HATS.map((h) => h.id), default: 'none' },
        eyewear: { type: 'string', enum: CHARACTER_EYEWEAR.map((e) => e.id), default: 'none' },
        rightProp: { type: 'string', enum: CHARACTER_PROPS.map((p) => p.id), default: 'none' },
        leftProp: { type: 'string', enum: CHARACTER_PROPS.map((p) => p.id), default: 'none' },
        robloxUser: { type: 'string', description: 'Optional Roblox username to sync authentic skin/shirt/pants colors.' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        layerProps: { type: 'object', description: 'Optional overrides (skinColor, shirtColor, shirtAccent, pantsColor, hatColor, propColor, yaw, pitch, zoom, strokeWidth, rimLightColor, x, y, width, height).' },
      },
    },
  },
  {
    name: 'bloxthumb_pose_character',
    description:
      'Repose an existing articulated 3D character (rig3d) by switching pose preset, tweaking individual limb/head/torso joints in degrees, mirroring the pose left-to-right, or changing expression/hat/eyewear/hand props.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Layer ID of the rig3d character.' },
        pose: { type: 'string', enum: CHARACTER_POSE_PRESETS.map((p) => p.id) },
        joints: { type: 'object', description: 'Individual joint overrides in degrees (headYaw, rightArmPitch, rightElbowBend, leftLegPitch, bodyY, etc.).' },
        mirror: { type: 'boolean', default: false, description: 'Mirror pose & yaw left-to-right.' },
        reset: { type: 'boolean', default: false },
        expression: { type: 'string', enum: CHARACTER_EXPRESSIONS.map((e) => e.id) },
        outfit: { type: 'string', enum: CHARACTER_OUTFITS.map((o) => o.id) },
        hat: { type: 'string', enum: CHARACTER_HATS.map((h) => h.id) },
        eyewear: { type: 'string', enum: CHARACTER_EYEWEAR.map((e) => e.id) },
        rightProp: { type: 'string', enum: CHARACTER_PROPS.map((p) => p.id) },
        leftProp: { type: 'string', enum: CHARACTER_PROPS.map((p) => p.id) },
        yaw: { type: 'number' },
        pitch: { type: 'number' },
        roll: { type: 'number' },
        zoom: { type: 'number' },
      },
    },
  },
  {
    name: 'bloxthumb_update_layer',
    description: 'Surgically patch properties on an existing layer by id without rewriting the whole scene.',
    inputSchema: {
      type: 'object',
      required: ['id', 'patch'],
      properties: {
        id: { type: 'string' },
        patch: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_align_layer',
    description:
      'Align an existing layer using its REAL tight pixel visualBounds! Supports semantic slots, canvas edge/center alignment, OR exact relative placement to another layer (e.g. place subtitle 14px "below" title + "align-left") with zero empty-box math errors.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS },
        align: { type: 'string', enum: ['center', 'center-x', 'center-y', 'left', 'right', 'top', 'bottom', 'full-bleed'] },
        relativeTo: { type: 'string', description: 'Target layer ID to align against using real visualBounds.' },
        relation: {
          type: 'string',
          enum: ['below', 'above', 'left-of', 'right-of', 'align-left', 'align-right', 'align-center-x', 'align-top', 'align-bottom', 'align-center-y'],
          description: 'Spatial relation between this layer visualBounds and targetLayer visualBounds.',
        },
        gap: { type: 'number', default: 16, description: 'Exact pixel gap between visible ink edges (for below/above/left-of/right-of).' },
      },
    },
  },
  {
    name: 'bloxthumb_remove_layer',
    description: 'Delete a layer from the active scene by id.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
    },
  },
  {
    name: 'bloxthumb_reorder_layer',
    description: 'Change layer z-order (top, bottom, up, down, or exact index).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        position: { type: 'string', enum: ['top', 'bottom', 'up', 'down'] },
        index: { type: 'number' },
      },
    },
  },
  {
    name: 'bloxthumb_batch_edit',
    description:
      'Execute multiple layer edits (add, update, align [supports relativeTo/relation/gap!], remove, reorder, colorGrade) atomically in 1 turn.',
    inputSchema: {
      type: 'object',
      required: ['ops'],
      properties: {
        ops: {
          type: 'array',
          description:
            'Operations: { op: "add", type, slot?, props?, index? } | { op: "update", id, patch } | { op: "align", id, slot?, align?, relativeTo?, relation?, gap? } | { op: "remove", id } | { op: "reorder", id, position?, index? } | { op: "colorGrade", preset?, patch? }.',
          items: { type: 'object' },
        },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_avatar',
    description: 'Fetch an official 720x720 3D Roblox avatar render by username or UserId and optionally place it in a slot.',
    inputSchema: {
      type: 'object',
      required: ['user'],
      properties: {
        user: { type: 'string' },
        type: { type: 'string', enum: ['full', 'bust', 'headshot'], default: 'full' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_asset',
    description: 'Fetch an official Roblox Catalog / UGC item thumbnail by numeric Asset ID or iconic slug (dominus, valkyrie, darkheart, illumina, ban-hammer, bloxy-cola).',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug'],
      properties: {
        idOrSlug: { type: 'string' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'prop-corner' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_game',
    description: 'Fetch an official Roblox Game Icon by Universe ID or Place ID and optionally add it to the canvas.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_snapshot',
    description: 'Save/list/load/delete named A/B thumbnail variants, or undo/redo recent changes.',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'save', 'load', 'delete', 'undo', 'redo'] },
        name: { type: 'string' },
        id: { type: 'string' },
      },
    },
  },
  {
    name: 'bloxthumb_render_preview',
    description:
      'Capture a live visual screenshot of the thumbnail canvas from the connected browser tab AND return exact measured pixel visualBounds. Defaults to `withGuides: true` (draws SOLID tight boxes around REAL visible pixels, pixel rulers, and Roblox safe zones). Pass `withGuides: false` for final clean inspection.',
    inputSchema: {
      type: 'object',
      properties: {
        withGuides: { type: 'boolean', default: true },
        pixelRatio: { type: 'number', default: 0.6 },
        format: { type: 'string', enum: ['png', 'jpg'], default: 'png' },
      },
    },
  },
  {
    name: 'bloxthumb_export_thumbnail',
    description: 'Render and save the final full-resolution PNG or JPG thumbnail into exports/.',
    inputSchema: {
      type: 'object',
      properties: {
        filename: { type: 'string' },
        format: { type: 'string', enum: ['png', 'jpg'], default: 'png' },
      },
    },
  },
];

const RESOURCES = [
  {
    uri: 'bloxthumb://guide',
    name: 'BloxThumb v7 Agent-First Orientation Guide',
    description: 'Real visualBounds rules, visual sources, semantic slots, and Agent-First workflow.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'bloxthumb://scene',
    name: 'Active Thumbnail Scene + Real Visual Bounds Audit',
    description: 'Live active Scene v2 JSON with tight pixel visualBounds audit.',
    mimeType: 'application/json',
  },
  {
    uri: 'bloxthumb://catalog',
    name: 'BloxThumb Typography & GFX Catalog',
    description: 'Fonts, 3D text styles, VFX, shapes, frames, color grades, and iconic Roblox UGC assets.',
    mimeType: 'application/json',
  },
];

const PROMPTS = [
  {
    name: 'design-roblox-thumbnail',
    description: 'Agent-First workflow to design, visually inspect with tight pixel guides, align, and export a high-CTR Roblox thumbnail.',
    arguments: [
      { name: 'game_concept', description: 'Roblox game genre/theme (e.g. Data Center Tycoon, Anime Katana PvP)', required: true },
      { name: 'title', description: 'Short 2-3 word headline text', required: true },
      { name: 'avatar_user', description: 'Optional Roblox username for hero avatar', required: false },
      { name: 'format', description: 'thumb-16-9 (default) | icon-1-1 | vertical-9-16', required: false },
    ],
  },
  {
    name: 'critique-and-polish',
    description: 'Audit the current thumbnail using real pixel visualBounds, inspect visually with tight guides, and fix all readability/alignment issues.',
    arguments: [],
  },
];

const server = new Server(
  { name: 'bloxthumb-studio', version: '7.1.0' },
  {
    capabilities: { tools: {}, resources: {}, prompts: {} },
    instructions: SERVER_INSTRUCTIONS,
  }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources: RESOURCES }));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  if (uri === 'bloxthumb://guide') {
    let liveGuide = null;
    try {
      liveGuide = await bridgeRequest('/api/agent/guide');
    } catch {}
    return {
      contents: [{ uri, mimeType: 'text/markdown', text: buildMarkdownGuide(liveGuide) }],
    };
  }
  if (uri === 'bloxthumb://scene') {
    let payload;
    try {
      payload = await bridgeRequest('/api/agent/scene');
    } catch {
      const scene = readSceneDisk();
      payload = { bridgeOffline: true, scene, audit: analyzeSceneLayout(scene) };
    }
    return {
      contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(payload, null, 2) }],
    };
  }
  if (uri === 'bloxthumb://catalog') {
    let payload;
    try {
      payload = await bridgeRequest('/api/agent/catalog');
    } catch {
      payload = {
        presets: PRESETS,
        layoutArchetypes: LAYOUT_ARCHETYPES,
        semanticSlots: SEMANTIC_SLOTS,
        colorGradePresets: COLOR_GRADE_PRESETS,
        fonts: FONTS,
        vfxTypes: VFX_TYPES,
        shapeTypes: SHAPE_TYPES,
        frameTypes: FRAME_TYPES,
        characterPoses: CHARACTER_POSE_PRESETS,
        characterExpressions: CHARACTER_EXPRESSIONS,
        characterOutfits: CHARACTER_OUTFITS,
        characterHats: CHARACTER_HATS,
        characterEyewear: CHARACTER_EYEWEAR,
        characterProps: CHARACTER_PROPS,
        textStylePresets: TEXT_STYLE_PRESETS,
        popularAvatars: POPULAR_AVATARS,
        iconicRobloxAssets: ICONIC_ROBLOX_ASSETS,
        layerSchemas: LAYER_FIELD_GUIDE,
      };
    }
    return {
      contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(payload, null, 2) }],
    };
  }
  throw new Error(`Unknown resource URI: ${uri}`);
});

server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts: PROMPTS }));

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  if (name === 'design-roblox-thumbnail') {
    return {
      description: 'Design a front-page Roblox thumbnail (Agent-First, no pre-made procedural models)',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Design a high-CTR Roblox thumbnail in BloxThumb Studio for "${args.game_concept || 'Roblox Game'}" with headline "${args.title || 'MEGA UPDATE'}"${args.avatar_user ? ` featuring Roblox avatar "${args.avatar_user}"` : ''} (format: ${args.format || 'thumb-16-9'}).

Follow this Agent-First workflow:
1. Call \`bloxthumb_get_scene\` to check if the user already pasted a Roblox Studio screenshot or .GLB/.OBJ model.
2. Stage authentic visuals: if no backdrop exists, generate or load a bespoke background image (\`bloxthumb_add_image_file\` / \`bloxthumb_generate_image\`) or author a crisp custom SVG backdrop (\`code\` layer), plus official Roblox avatar/assets if appropriate.
3. Add Pro 3D extruded typography, readability fade behind text, badge, and subtle 2D VFX + color grade.
4. Call \`bloxthumb_audit_scene\` + \`bloxthumb_render_preview({ withGuides: true })\` to inspect REAL tight pixel visualBounds.
5. Align text/badges precisely with \`bloxthumb_align_layer({ id, relativeTo, relation, gap })\`, verify clean preview (\`withGuides: false\`), and export when ready.`,
          },
        },
      ],
    };
  }
  if (name === 'critique-and-polish') {
    return {
      description: 'Critique and polish the active thumbnail using real visualBounds',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Inspect the active BloxThumb Studio canvas:
1. Call \`bloxthumb_audit_scene\` and \`bloxthumb_render_preview({ withGuides: true })\` to inspect real pixel visualBounds, overlaps, and Roblox Discover safe corners.
2. Fix alignment cleanly with \`bloxthumb_align_layer\` (using \`relativeTo\` + \`gap\`), \`bloxthumb_autofix_scene\`, and \`bloxthumb_batch_edit\`.
3. Verify the clean artwork with \`bloxthumb_render_preview({ withGuides: false })\` and summarize changes.`,
          },
        },
      ],
    };
  }
  throw new Error(`Unknown prompt: ${name}`);
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  const agentName = 'MCP Agent';

  try {
    if (name === 'bloxthumb_get_guide') {
      try {
        const data = await bridgeRequest('/api/agent/guide');
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  bridgeOffline: true,
                  note: `Start BloxThumb Studio (npm start) for live pixel visualBounds & Vision at ${BRIDGE_URL}.`,
                  instructions: SERVER_INSTRUCTIONS,
                  layoutArchetypes: LAYOUT_ARCHETYPES,
                  semanticSlots: SEMANTIC_SLOTS,
                  layerSchemas: LAYER_FIELD_GUIDE,
                  currentAudit: analyzeSceneLayout(scene),
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_list_catalog') {
      try {
        const data = await bridgeRequest('/api/agent/catalog');
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  presets: PRESETS,
                  layoutArchetypes: LAYOUT_ARCHETYPES,
                  semanticSlots: SEMANTIC_SLOTS,
                  colorGradePresets: COLOR_GRADE_PRESETS,
                  fonts: FONTS,
                  vfxTypes: VFX_TYPES,
                  shapeTypes: SHAPE_TYPES,
                  frameTypes: FRAME_TYPES,
                  textStylePresets: TEXT_STYLE_PRESETS,
                  popularAvatars: POPULAR_AVATARS,
                  iconicRobloxAssets: ICONIC_ROBLOX_ASSETS,
                  layerSchemas: LAYER_FIELD_GUIDE,
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_add_image_file') {
      const data = await bridgeRequest('/api/agent/image-file', {
        method: 'POST',
        body: { ...args, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_add_model_file') {
      const data = await bridgeRequest('/api/agent/model-file', {
        method: 'POST',
        body: { ...args, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_generate_image') {
      const data = await bridgeRequest('/api/agent/generate-image', {
        method: 'POST',
        body: { ...args, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_compose_scene') {
      try {
        const data = await bridgeRequest('/api/agent/compose', {
          method: 'POST',
          body: { ...args, agentName },
        });
        return {
          content: [{ type: 'text', text: JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2) }],
        };
      } catch {
        const composed = writeSceneDisk(composeRobloxScene(args));
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { savedToDisk: true, name: composed.name, layers: composed.layers.length, audit: analyzeSceneLayout(composed) },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_audit_scene') {
      try {
        const data = await bridgeRequest('/api/agent/audit');
        return { content: [{ type: 'text', text: JSON.stringify(data.audit, null, 2) }] };
      } catch {
        return { content: [{ type: 'text', text: JSON.stringify(analyzeSceneLayout(readSceneDisk()), null, 2) }] };
      }
    }

    if (name === 'bloxthumb_autofix_scene') {
      try {
        const data = await bridgeRequest('/api/agent/autofix', { method: 'POST', body: { agentName } });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const { scene: fixed, fixes } = autoFixSceneIssues(readSceneDisk());
        if (fixes.length) writeSceneDisk(fixed);
        return {
          content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, fixes, audit: analyzeSceneLayout(fixed) }, null, 2) }],
        };
      }
    }

    if (name === 'bloxthumb_get_scene') {
      try {
        const status = await bridgeRequest('/api/agent/status');
        if (args.summaryOnly) {
          return { content: [{ type: 'text', text: JSON.stringify(status, null, 2) }] };
        }
        const data = await bridgeRequest('/api/agent/scene');
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  rendererConnected: status.rendererConnected,
                  audit: data.audit,
                  summary: data.summary,
                  scene: data.scene,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch {
        const scene = readSceneDisk();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ bridgeOffline: true, audit: analyzeSceneLayout(scene), scene }, null, 2),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_set_scene') {
      try {
        const data = await bridgeRequest('/api/agent/scene', {
          method: 'PUT',
          body: { scene: args.scene, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2) }] };
      } catch {
        const saved = writeSceneDisk(args.scene);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ savedToDisk: true, name: saved.name, layers: saved.layers.length, audit: analyzeSceneLayout(saved) }, null, 2),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_clear_scene') {
      try {
        const data = await bridgeRequest('/api/agent/clear', {
          method: 'POST',
          body: { preset: args.preset, width: args.width, height: args.height, name: args.name, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data.summary, null, 2) }] };
      } catch {
        const found = args.preset ? PRESETS.find((p) => p.id === args.preset) : null;
        const w = found ? found.width : Number(args.width) || 1920;
        const h = found ? found.height : Number(args.height) || 1080;
        const saved = writeSceneDisk(createEmptyScene(w, h, args.name || 'Nuova Thumbnail'));
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, width: saved.width, height: saved.height, layers: 0 }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_set_format') {
      try {
        const data = await bridgeRequest('/api/agent/format', {
          method: 'POST',
          body: { preset: args.preset, width: args.width, height: args.height, reflow: args.reflow ?? true, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        const found = args.preset ? PRESETS.find((p) => p.id === args.preset) : null;
        const w = found ? found.width : Number(args.width) || scene.width;
        const h = found ? found.height : Number(args.height) || scene.height;
        const next = (args.reflow ?? true) ? reflowSceneToSize(scene, w, h) : { ...scene, width: w, height: h };
        const saved = writeSceneDisk(next);
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, width: saved.width, height: saved.height }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_add_character') {
      const data = await bridgeRequest('/api/agent/character', {
        method: 'POST',
        body: { ...args, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_pose_character') {
      const { id, ...rest } = args;
      const data = await bridgeRequest(`/api/agent/character/${encodeURIComponent(id)}/pose`, {
        method: 'POST',
        body: { ...rest, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_add_layer') {
      try {
        const data = await bridgeRequest('/api/agent/layers', {
          method: 'POST',
          body: { type: args.type, slot: args.slot, props: args.props || {}, index: args.index, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        const slotBox = args.slot ? resolveSlotBox(args.slot, scene.width, scene.height) : null;
        const created = createDefaultLayer(args.type, { ...(slotBox || {}), ...(args.props || {}) });
        if (Number.isFinite(args.index)) scene.layers.splice(Math.max(0, Math.round(args.index)), 0, created);
        else scene.layers = insertLayer(scene.layers, created, scene.width, scene.height);
        writeSceneDisk(scene);
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, layer: created }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_update_layer') {
      try {
        const data = await bridgeRequest(`/api/agent/layers/${encodeURIComponent(args.id)}`, {
          method: 'PATCH',
          body: { patch: args.patch || {}, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        const idx = scene.layers.findIndex((l) => l.id === args.id);
        if (idx === -1) throw new Error(`Layer "${args.id}" not found`);
        scene.layers[idx] = { ...scene.layers[idx], ...(args.patch || {}), id: args.id };
        writeSceneDisk(scene);
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, layer: scene.layers[idx] }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_align_layer') {
      const data = await bridgeRequest(`/api/agent/layers/${encodeURIComponent(args.id)}/align`, {
        method: 'POST',
        body: {
          slot: args.slot,
          align: args.align,
          relativeTo: args.relativeTo,
          relation: args.relation,
          gap: args.gap,
          agentName,
        },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_remove_layer') {
      try {
        const data = await bridgeRequest(
          `/api/agent/layers/${encodeURIComponent(args.id)}?agentName=${encodeURIComponent(agentName)}`,
          { method: 'DELETE' }
        );
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        scene.layers = scene.layers.filter((l) => l.id !== args.id);
        writeSceneDisk(scene);
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, removedId: args.id }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_reorder_layer') {
      const data = await bridgeRequest(`/api/agent/layers/${encodeURIComponent(args.id)}/reorder`, {
        method: 'POST',
        body: { position: args.position, index: args.index, agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_batch_edit') {
      const data = await bridgeRequest('/api/agent/batch', {
        method: 'POST',
        body: { ops: args.ops || [], agentName },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'bloxthumb_fetch_roblox_avatar') {
      try {
        const data = await bridgeRequest('/api/agent/avatar', {
          method: 'POST',
          body: {
            user: args.user,
            type: args.type || 'full',
            slot: args.slot || 'hero-right',
            addToScene: args.addToScene ?? true,
            layerProps: args.layerProps || {},
            agentName,
          },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const info = await getRobloxAvatarUrl(args.user, { type: args.type || 'full', size: 720 });
        return { content: [{ type: 'text', text: JSON.stringify({ avatar: info }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_fetch_roblox_game') {
      try {
        const data = await bridgeRequest('/api/agent/game', {
          method: 'POST',
          body: {
            id: args.id,
            slot: args.slot || 'hero-right',
            addToScene: args.addToScene ?? true,
            layerProps: args.layerProps || {},
            agentName,
          },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const info = await getRobloxGameIconUrl(args.id, 512);
        return { content: [{ type: 'text', text: JSON.stringify({ game: info }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_fetch_roblox_asset') {
      try {
        const data = await bridgeRequest('/api/agent/asset', {
          method: 'POST',
          body: {
            idOrSlug: args.idOrSlug,
            slot: args.slot || 'prop-corner',
            addToScene: args.addToScene ?? true,
            layerProps: args.layerProps || {},
            agentName,
          },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const preset = ICONIC_ROBLOX_ASSETS.find((a) => a.slug === String(args.idOrSlug).toLowerCase());
        const info = await getRobloxAssetThumbnailUrl(preset ? preset.id : args.idOrSlug, 420);
        return { content: [{ type: 'text', text: JSON.stringify({ asset: info }, null, 2) }] };
      }
    }

    if (name === 'bloxthumb_snapshot') {
      const act = args.action;
      if (act === 'undo') {
        const data = await bridgeRequest('/api/agent/undo', { method: 'POST', body: { agentName } });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      }
      if (act === 'redo') {
        const data = await bridgeRequest('/api/agent/redo', { method: 'POST', body: { agentName } });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      }
      if (act === 'list') {
        const data = await bridgeRequest('/api/projects');
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      }
      if (act === 'save') {
        const data = await bridgeRequest('/api/projects', {
          method: 'POST',
          body: { id: args.id, name: args.name, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data.project, null, 2) }] };
      }
      if (act === 'load') {
        if (!args.id) throw new Error('id is required for load');
        const data = await bridgeRequest(`/api/projects/${encodeURIComponent(args.id)}/load`, {
          method: 'POST',
          body: { agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify({ id: data.id, summary: data.summary, audit: data.audit }, null, 2) }] };
      }
      if (act === 'delete') {
        if (!args.id) throw new Error('id is required for delete');
        const data = await bridgeRequest(`/api/projects/${encodeURIComponent(args.id)}`, { method: 'DELETE' });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      }
      throw new Error(`Unknown snapshot action: ${act}`);
    }

    if (name === 'bloxthumb_render_preview') {
      const withGuides = args.withGuides !== undefined ? Boolean(args.withGuides) : true;
      const data = await bridgeRequest('/api/agent/render', {
        method: 'POST',
        body: {
          format: args.format || 'png',
          pixelRatio: args.pixelRatio ?? 0.6,
          withGuides,
          agentName,
        },
      });
      return {
        content: [
          {
            type: 'text',
            text:
              `Rendered live canvas preview${data.withGuides ? ' WITH tight real-pixel visualBounds guides' : ''} (${data.width}×${data.height}, ${Math.round(
                data.bytes / 1024
              )} KB) saved to ${data.relativePath}\n\nMeasured pixel visualBounds:\n${JSON.stringify(data.visualBounds || {}, null, 2)}`,
          },
          {
            type: 'image',
            data: data.base64,
            mimeType: data.mimeType || 'image/png',
          },
        ],
      };
    }

    if (name === 'bloxthumb_export_thumbnail') {
      const data = await bridgeRequest('/api/agent/export', {
        method: 'POST',
        body: {
          format: args.format || 'png',
          filename: args.filename || '',
          agentName,
        },
      });
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    throw new Error(`Unknown tool: ${name}`);
  } catch (err) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Error: ${err.message}` }],
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
