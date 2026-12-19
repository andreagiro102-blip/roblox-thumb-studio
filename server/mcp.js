#!/usr/bin/env node
/**
 * BloxThumb Studio — Official MCP Server v5.0 (stdio)
 *
 * Designed specifically for effortless AI-Agent orientation & creative control:
 * - Built-in MCP `instructions`, MCP Resources (`bloxthumb://guide`, `bloxthumb://scene`, `bloxthumb://catalog`),
 *   and MCP Prompts (`design-roblox-thumbnail`, `critique-and-polish`, `create-ab-variants`).
 * - High-level 1-call `bloxthumb_compose_scene` + semantic `slot` layout positioning.
 * - Deterministic spatial auditing (`bloxthumb_audit_scene` + `bloxthumb_autofix_scene`).
 * - Visual Agent Vision with optional coordinate/ID/bounding-box guides (`bloxthumb_render_preview({ withGuides: true })`).
 * - Atomic batch edits, A/B snapshots, undo/redo, and full-res PNG/JPG export.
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
  COLOR_GRADE_PRESETS,
  FONTS,
  FRAME_TYPES,
  ICONIC_ROBLOX_ASSETS,
  LAYOUT_ARCHETYPES,
  LAYER_FIELD_GUIDE,
  POPULAR_AVATARS,
  PRESETS,
  PROP_3D_PRESETS,
  SEMANTIC_SLOTS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  THREE_SCENE_PRESETS,
  VFX_TYPES,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
} from '../shared/sceneCore.js';
import { analyzeSceneLayout, autoFixSceneIssues } from '../shared/sceneAnalysis.js';
import { composeRobloxScene, resolveSlotBox } from '../shared/sceneComposer.js';
import { TEMPLATES } from '../shared/templates.js';
import { getRobloxAssetThumbnailUrl, getRobloxAvatarUrl, getRobloxGameIconUrl } from './roblox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ACTIVE_SCENE_FILE = path.join(ROOT_DIR, 'thumbnails', 'active.scene.json');
const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || 'http://127.0.0.1:3847').replace(/\/$/, '');

const SERVER_INSTRUCTIONS = `BloxThumb Studio v5 is an AI-First Roblox Thumbnail & Game Icon Studio with PBR Three.js 3D worlds, 10 standalone 3D PBR Roblox Props (+ custom .GLB/.OBJ), official Roblox Avatars & Catalog UGC Items, ASCII Spatial Occupancy Grids, and Guided Vision.

QUICK ORIENTATION (READ BEFORE ACTING):
1. Coordinate system: Origin (0,0) is top-left in native canvas pixels (default 1920x1080 or 512x512).
2. Z-order: layers[0] is BOTTOM (3D world backdrop), layers[last] is TOP (3D headline text & badges). Always place readability fade frames BEHIND text layers.
3. Fastest way to create a high-CTR thumbnail:
   - Call bloxthumb_get_guide for full enum & slot reference.
   - Call bloxthumb_compose_scene with layout ('hero-right'|'hero-left'|'versus-split'|'center-icon'|'top-headline'|'vertical-poster'), world (12 PBR Three.js worlds), title, badge, heroUser, and optional prop3d ('mythic-sword'|'pet-egg'|'pet-dragon'|'pet-cat'|'treasure-chest'|'dominus-crown'|'gem-cluster'|'mystery-crate'|'trophy-cup') or robloxAssetId -> builds a balanced, safe-zone-compliant scene in ONE call!
   - Refine surgically using bloxthumb_batch_edit, bloxthumb_add_3d_prop, bloxthumb_fetch_roblox_asset, bloxthumb_add_layer (accepts semantic slot!), bloxthumb_update_layer, or bloxthumb_align_layer.
4. Spatial & Visual verification loop (CRITICAL):
   - Call bloxthumb_audit_scene to get deterministic bounding-box zones, a 16x9 ASCII visualGrid occupancy map, CTR score (0-100), and overlap/clipping warnings.
   - Call bloxthumb_render_preview({ withGuides: true }) to visually inspect the real WebGL+DOM render WITH pixel rulers, safe zones, and layer ID bounding boxes drawn on top so you can nudge exact layer IDs!
   - Fix issues (or call bloxthumb_autofix_scene), verify clean preview ({ withGuides: false }), then export with bloxthumb_export_thumbnail.`;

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
  return `# BloxThumb Studio — AI Agent Orientation Guide

## Live Studio State
- Bridge URL: \`${BRIDGE_URL}\`
- Live Browser Renderer Connected: **${liveGuide?.liveState?.rendererConnected ? 'YES (Vision & Export ready)' : 'NO (Open http://127.0.0.1:3847 in browser for visual screenshots)'}**
- Current Canvas: \`${liveGuide?.liveState?.canvas || '1920x1080'}\` (${liveGuide?.liveState?.layerCount ?? 0} layers, CTR Score: ${liveGuide?.liveState?.ctrScore ?? 0}/100)

## Coordinate System & Stack Order
- Origin \`(0, 0)\` is top-left in native canvas pixels.
- \`layers[0]\` = bottom background (\`three3d\`). \`layers[last]\` = frontmost foreground (\`text\`, \`badge\`).
- Keep text/badges inside 4% horizontal & 5% vertical margin, and avoid bottom-left/bottom-right 16% height corners (Roblox Discover UI overlays).
- Always place darkening readability \`frame\` (\`side-fade-left\` / \`bottom-fade\`) **below** text layers.

## Recommended 5-Step Workflow
1. **Orient**: \`bloxthumb_get_guide\` or \`bloxthumb_get_scene\`.
2. **Compose in 1 Call**: \`bloxthumb_compose_scene\` (pick layout archetype, 3D world, title, badge, heroUser).
3. **Refine**: \`bloxthumb_batch_edit\`, \`bloxthumb_add_layer\` (with \`slot\`), \`bloxthumb_update_layer\`, \`bloxthumb_align_layer\`.
4. **Verify**: \`bloxthumb_audit_scene\` + \`bloxthumb_render_preview({ withGuides: true })\` to inspect exact bounding boxes, layer IDs, and contrast visually.
5. **Polish & Export**: \`bloxthumb_autofix_scene\` (if needed), save A/B variants via \`bloxthumb_snapshot\`, then \`bloxthumb_export_thumbnail\`.

## Layout Archetypes
${LAYOUT_ARCHETYPES.map((a) => `- \`${a.id}\`: ${a.label} — ${a.bestFor}`).join('\n')}

## Semantic Slots (for add_layer & align_layer)
\`${SEMANTIC_SLOTS.join('`, `')}\`

## 12 Three.js 3D Worlds (PBR RoomEnvironment + Volumetric Atmosphere)
${THREE_SCENE_PRESETS.map((w) => `- \`${w.id}\` (${w.genre}): ${w.label}`).join('\n')}

## 10 Standalone PBR 3D Roblox Hero Props (\`prop3d\`)
${PROP_3D_PRESETS.map((p) => `- \`${p.id}\` (${p.genre}): ${p.label}`).join('\n')}

## Verified Iconic Roblox Catalog / UGC Assets (\`robloxAssetId\`)
${ICONIC_ROBLOX_ASSETS.map((a) => `- \`${a.slug}\` (ID \`${a.id}\`): ${a.label}`).join('\n')}

## Color Grades
\`${COLOR_GRADE_PRESETS.map((c) => c.id).join('`, `')}\`

## Layer Type Key Props
${Object.entries(LAYER_FIELD_GUIDE)
  .map(([t, info]) => `- **${t}**: ${info.purpose}\n  Props: \`${info.keyProps.join('`, `')}\``)
  .join('\n')}
`;
}

const TOOLS = [
  {
    name: 'bloxthumb_get_guide',
    description:
      'START HERE if you are new to the session. Returns the complete AI orientation manual: coordinate system, z-order rules, Roblox Discover safe zones, layout archetypes, semantic slots, exact field schemas for all 8 layer types, all 12 3D worlds, live browser renderer status, and current canvas CTR score.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_list_catalog',
    description:
      'List all 12 Three.js 3D worlds, 12 VFX effects, 7 GFX shapes, 5 frames, 9 fonts, 7 text style presets, 6 color grades, 6 layout archetypes, 18 semantic slots, and 8 starter templates.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_compose_scene',
    description:
      'FASTEST WAY TO CREATE A THUMBNAIL: Build a complete, balanced, safe-zone-compliant Roblox 3D thumbnail in a SINGLE call from a high-level creative brief. Automatically chooses cohesive colors, rim-lit Roblox 3D avatar(s), readability fade behind text, atmospheric VFX, and 3D extruded typography — ready for visual inspection and surgical refinement.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Scene/project title.' },
        format: {
          type: 'string',
          enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'],
          default: 'thumb-16-9',
        },
        layout: {
          type: 'string',
          enum: ['hero-right', 'hero-left', 'versus-split', 'center-icon', 'top-headline', 'vertical-poster'],
          description: 'Composition archetype. Auto-selected from format if omitted.',
        },
        world: {
          type: 'string',
          enum: [...THREE_SCENE_PRESETS.map((w) => w.id), 'none'],
          description: 'Three.js 3D world preset.',
        },
        title: { type: 'string', description: 'Short punchy 2-4 word headline (e.g. "INFERNO BOSS", "SHADOW BLADE").' },
        subtitle: { type: 'string', description: 'Optional secondary title line.' },
        badge: { type: 'string', description: 'Optional top impact tag (e.g. "UPDATE 15", "99% FAIL").' },
        badgeColor: { type: 'string', description: 'Optional hex color for badge.' },
        heroUser: {
          type: 'string',
          description: 'Roblox username or UserId for main 3D avatar (e.g. TanqR, Builderman, KreekCraft, Shedletsky, mrflimflam), or "none" to omit.',
        },
        heroType: { type: 'string', enum: ['full', 'bust', 'headshot'], default: 'full' },
        rivalUser: { type: 'string', description: 'Second Roblox username/UserId (used in versus-split layout).' },
        prop3d: {
          description: 'Optional PBR 3D Roblox Prop string (e.g. "pet-dragon", "mythic-sword", "treasure-chest", "pet-egg", "dominus-crown") or object { propType, slot?, primaryColor?, accentColor? }.',
        },
        robloxAssetId: {
          type: 'string',
          description: 'Optional Roblox Catalog/UGC Asset ID (e.g. "21070012" Dominus Empyreus, "1365767" Valkyrie Helm).',
        },
        textStyle: {
          type: 'string',
          enum: TEXT_STYLE_PRESETS.map((t) => t.id),
          description: '3D typography gradient preset.',
        },
        fontFamily: { type: 'string', enum: FONTS },
        accentColor: { type: 'string', description: 'Optional primary neon/light hex color.' },
        secondaryColor: { type: 'string', description: 'Optional secondary accent hex color.' },
        skyColor: { type: 'string', description: 'Optional 3D sky/atmosphere hex color.' },
        callout: {
          type: 'object',
          description: 'Optional GFX callout shape ({ type: "arrow-curve"|"starburst"|"circle-ring", label?, color? }).',
        },
        vfx: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional 1-2 VFX types (e.g. ["speedlines", "embers"]). Auto-matched to world if omitted.',
        },
        colorGrade: {
          type: 'string',
          enum: COLOR_GRADE_PRESETS.map((g) => g.id),
          description: 'Final stage color grading look.',
        },
      },
    },
  },
  {
    name: 'bloxthumb_get_scene',
    description:
      'Read the active thumbnail scene (canvas size, colorGrade, every layer with exact id/x/y/width/height/props) plus live renderer connection status and spatial CTR audit summary.',
    inputSchema: {
      type: 'object',
      properties: {
        summaryOnly: { type: 'boolean', description: 'Return compact layer summary + audit instead of full JSON.' },
      },
    },
  },
  {
    name: 'bloxthumb_audit_scene',
    description:
      'Run a deterministic spatial & Roblox CTR audit on the active canvas. Returns score (0-100), grade (S/A/B/C/D), layer spatial quadrant map (with exact bounding boxes), and actionable warnings for text-vs-avatar overlap, edge clipping, z-order mistakes, Roblox Discover corner collisions, and tiny text.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_autofix_scene',
    description:
      'Automatically fix deterministic layout errors: moves 3D worlds to z:0, places darkening readability frames behind text layers, clamps clipped text/badges into Roblox safe bounds, and separates colliding text layers.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_set_scene',
    description:
      'Replace the entire thumbnail scene with a complete Scene v2 JSON object. Immediately hot-reloads the live browser canvas and returns compact summary + spatial audit.',
    inputSchema: {
      type: 'object',
      required: ['scene'],
      properties: {
        scene: {
          type: 'object',
          description: 'Complete Scene v2 object ({ version: 2, name, width, height, background, colorGrade?, layers: [...] }).',
        },
      },
    },
  },
  {
    name: 'bloxthumb_clear_scene',
    description:
      'Reset canvas to a clean blank canvas (0 layers), optionally setting a format preset or custom width/height.',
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
    name: 'bloxthumb_apply_template',
    description: 'Load one of the 8 built-in studio 3D starter templates onto the canvas.',
    inputSchema: {
      type: 'object',
      required: ['templateId'],
      properties: {
        templateId: { type: 'string', description: 'Template ID from bloxthumb_list_catalog.' },
      },
    },
  },
  {
    name: 'bloxthumb_set_format',
    description:
      'Switch canvas resolution/aspect ratio (thumb-16-9, icon-1-1, banner-hd, vertical-9-16, or custom width/height) with automatic smart reflow.',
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
      'Add a single layer (three3d, image, text, badge, shape, frame, vfx, code). Supports semantic `slot` positioning (e.g. "title-left", "hero-right", "badge-top-left", "callout-arrow") so you do not have to guess pixel coordinates!',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: { type: 'string', enum: ['three3d', 'prop3d', 'image', 'text', 'badge', 'shape', 'frame', 'vfx', 'code'] },
        slot: {
          type: 'string',
          enum: SEMANTIC_SLOTS,
          description: 'Optional semantic layout slot that auto-computes safe x, y, width, height for the active format.',
        },
        props: { type: 'object', description: 'Layer properties (overrides slot bounds if x/y/width/height provided).' },
        index: { type: 'number', description: 'Optional z-order index (0 = bottom).' },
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
      'Snap an existing layer cleanly to a semantic layout slot (e.g. title-left, hero-right, badge-top-left) or alignment (center, center-x, center-y, left, right, top, bottom, full-bleed).',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS },
        align: { type: 'string', enum: ['center', 'center-x', 'center-y', 'left', 'right', 'top', 'bottom', 'full-bleed'] },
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
      'Execute multiple layer edits (add, update, align, remove, reorder, colorGrade) atomically in a single turn with one undo step and one live canvas update. Much faster than calling single-layer tools repeatedly.',
    inputSchema: {
      type: 'object',
      required: ['ops'],
      properties: {
        ops: {
          type: 'array',
          description:
            'List of operations: { op: "add", type, slot?, props?, index? } | { op: "update", id, patch } | { op: "align", id, slot?, align? } | { op: "remove", id } | { op: "reorder", id, position?, index? } | { op: "colorGrade", preset?, patch? }.',
          items: { type: 'object' },
        },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_avatar',
    description:
      'Resolve any real Roblox username or UserId into an official 720x720 3D avatar render, optionally placing it in a semantic slot on the canvas.',
    inputSchema: {
      type: 'object',
      required: ['user'],
      properties: {
        user: { type: 'string', description: 'Roblox username or numeric UserId.' },
        type: { type: 'string', enum: ['full', 'bust', 'headshot'], default: 'full' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_game',
    description:
      'Resolve any official Roblox Universe ID or Place ID into its 512x512 official game icon and optionally add it onto the canvas.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Numeric Roblox Universe ID or Place ID.' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'hero-right' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_add_3d_prop',
    description:
      'Add a transparent-background Three.js PBR 3D Roblox Hero Prop (mythic-sword, pet-egg, pet-dragon, pet-cat, treasure-chest, dominus-crown, gem-cluster, mystery-crate, trophy-cup, or custom .GLB/.OBJ) directly into a semantic slot.',
    inputSchema: {
      type: 'object',
      required: ['propType'],
      properties: {
        propType: { type: 'string', enum: PROP_3D_PRESETS.map((p) => p.id) },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'prop-corner' },
        primaryColor: { type: 'string' },
        accentColor: { type: 'string' },
        secondaryColor: { type: 'string' },
        yaw: { type: 'number' },
        pitch: { type: 'number' },
        zoom: { type: 'number' },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_fetch_roblox_asset',
    description:
      'Fetch any official Roblox Catalog / UGC item thumbnail by numeric Asset ID or iconic slug (dominus, dominus-gold, valkyrie, darkheart, illumina, domino-crown, ban-hammer, bloxy-cola) and drop it cleanly onto the canvas.',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug'],
      properties: {
        idOrSlug: { type: 'string', description: 'Numeric Roblox Asset ID or slug (e.g. "dominus", "valkyrie", "21070012").' },
        slot: { type: 'string', enum: SEMANTIC_SLOTS, default: 'prop-corner' },
        addToScene: { type: 'boolean', default: true },
        layerProps: { type: 'object' },
      },
    },
  },
  {
    name: 'bloxthumb_snapshot',
    description:
      'Save/list/load/delete named A/B thumbnail variants & projects, or undo/redo recent agent changes.',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'save', 'load', 'delete', 'undo', 'redo'] },
        name: { type: 'string', description: 'Variant name (for save).' },
        id: { type: 'string', description: 'Snapshot/project ID (for load, delete, or overwrite save).' },
      },
    },
  },
  {
    name: 'bloxthumb_render_preview',
    description:
      'Capture a live visual screenshot of the WebGL + DOM thumbnail canvas from the connected browser tab. Set `withGuides: true` to draw pixel coordinate rulers, safe-zone markers, and layer ID + bounding-box labels directly onto the screenshot for razor-sharp spatial orientation!',
    inputSchema: {
      type: 'object',
      properties: {
        withGuides: {
          type: 'boolean',
          default: false,
          description: 'If true, overlays rule-of-thirds grid, pixel coordinates, Roblox safe zones, and layer IDs on the preview image.',
        },
        pixelRatio: { type: 'number', default: 0.6, description: 'Scale ratio (0.35..1.0).' },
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
    name: 'BloxThumb AI Agent Orientation Guide',
    description: 'Coordinate system, z-order rules, safe zones, semantic slots, layout archetypes, and workflow.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'bloxthumb://scene',
    name: 'Active Thumbnail Scene + Spatial Audit',
    description: 'Live active Scene v2 JSON with bounding-box audit.',
    mimeType: 'application/json',
  },
  {
    uri: 'bloxthumb://catalog',
    name: 'BloxThumb Visual Asset Catalog',
    description: 'All 12 Three.js 3D worlds, VFX, shapes, frames, fonts, text styles, color grades, and templates.',
    mimeType: 'application/json',
  },
];

const PROMPTS = [
  {
    name: 'design-roblox-thumbnail',
    description: 'End-to-end AI-First workflow to design, visually inspect with spatial guides, polish, and export a high-CTR Roblox thumbnail.',
    arguments: [
      { name: 'game_concept', description: 'Roblox game genre/theme (e.g. Volcano Boss Raid, Anime Katana PvP)', required: true },
      { name: 'title', description: 'Short 2-3 word headline text', required: true },
      { name: 'avatar_user', description: 'Optional Roblox username for hero avatar', required: false },
      { name: 'format', description: 'thumb-16-9 (default) | icon-1-1 | vertical-9-16', required: false },
    ],
  },
  {
    name: 'critique-and-polish',
    description: 'Audit the current thumbnail for Roblox Discover CTR, inspect visually with coordinate guides, and fix all readability/overlap issues.',
    arguments: [],
  },
  {
    name: 'create-ab-variants',
    description: 'Create two distinct high-CTR thumbnail concepts (Variant A and Variant B), save both as snapshots, and compare.',
    arguments: [
      { name: 'game_concept', description: 'Game concept to design A/B variants for', required: true },
      { name: 'title', description: 'Main title text', required: true },
    ],
  },
];

const server = new Server(
  { name: 'bloxthumb-studio', version: '5.0.0' },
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
        threeScenePresets: THREE_SCENE_PRESETS,
        vfxTypes: VFX_TYPES,
        shapeTypes: SHAPE_TYPES,
        frameTypes: FRAME_TYPES,
        textStylePresets: TEXT_STYLE_PRESETS,
        popularAvatars: POPULAR_AVATARS,
        layerSchemas: LAYER_FIELD_GUIDE,
        templates: TEMPLATES.map((t) => ({ id: t.id, name: t.name, category: t.category })),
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
      description: 'Design a front-page Roblox thumbnail step-by-step',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Design a high-CTR Roblox thumbnail in BloxThumb Studio for "${args.game_concept || 'Roblox Action Game'}" with headline "${args.title || 'MEGA UPDATE'}"${args.avatar_user ? ` featuring Roblox avatar "${args.avatar_user}"` : ''} (format: ${args.format || 'thumb-16-9'}).

Follow this exact workflow:
1. Call \`bloxthumb_get_guide\` if needed, then call \`bloxthumb_compose_scene\` to build a balanced base composition matching the theme.
2. Call \`bloxthumb_audit_scene\` and \`bloxthumb_render_preview({ withGuides: true })\` to inspect layer positions, safe zones, and contrast visually.
3. Use \`bloxthumb_batch_edit\` or \`bloxthumb_update_layer\` to refine typography, camera angle, rim lighting, callout arrows, and color grading until the thumbnail looks front-page Roblox quality.
4. Capture a final clean \`bloxthumb_render_preview({ withGuides: false })\` and verify CTR score >= 90 before exporting or handing over to the human.`,
          },
        },
      ],
    };
  }
  if (name === 'critique-and-polish') {
    return {
      description: 'Critique and polish the active thumbnail',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Inspect the active BloxThumb Studio canvas:
1. Call \`bloxthumb_audit_scene\` to check spatial overlaps, z-order, clipping, and Roblox Discover safe corners.
2. Call \`bloxthumb_render_preview({ withGuides: true })\` to visually critique lighting, contrast, focal hierarchy, and typography legibility.
3. Apply targeted improvements using \`bloxthumb_autofix_scene\` and \`bloxthumb_batch_edit\`.
4. Confirm the improved result with \`bloxthumb_render_preview({ withGuides: false })\` and summarize what changed.`,
          },
        },
      ],
    };
  }
  if (name === 'create-ab-variants') {
    return {
      description: 'Generate and save Variant A and Variant B snapshots',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Create two distinct high-CTR Roblox thumbnail concepts for "${args.game_concept || 'Roblox Game'}" ("${args.title || 'NEW UPDATE'}"):
1. Compose Variant A (e.g. \`hero-right\` layout + dramatic lighting), visually verify with \`bloxthumb_render_preview\`, and save it via \`bloxthumb_snapshot({ action: "save", name: "Variant A" })\`.
2. Compose Variant B with a genuinely different angle/archetype (e.g. \`versus-split\` or \`hero-left\` with contrasting palette/callout), visually verify, and save via \`bloxthumb_snapshot({ action: "save", name: "Variant B" })\`.
3. Summarize the CTR strengths of each variant so the user can switch between them in the Projects panel.`,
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
                  note: `Start BloxThumb Studio (npm start) for live WebGL preview & browser sync at ${BRIDGE_URL}.`,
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
                  threeScenePresets: THREE_SCENE_PRESETS,
                  vfxTypes: VFX_TYPES,
                  shapeTypes: SHAPE_TYPES,
                  frameTypes: FRAME_TYPES,
                  textStylePresets: TEXT_STYLE_PRESETS,
                  popularAvatars: POPULAR_AVATARS,
                  layerSchemas: LAYER_FIELD_GUIDE,
                  templates: TEMPLATES.map((t) => ({ id: t.id, name: t.name, category: t.category })),
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_compose_scene') {
      try {
        const data = await bridgeRequest('/api/agent/compose', {
          method: 'POST',
          body: { ...args, agentName },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ summary: data.summary, audit: data.audit }, null, 2),
            },
          ],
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
        const data = await bridgeRequest('/api/agent/autofix', {
          method: 'POST',
          body: { agentName },
        });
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

    if (name === 'bloxthumb_apply_template') {
      try {
        const data = await bridgeRequest('/api/agent/template', {
          method: 'POST',
          body: { id: args.templateId, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data.summary, null, 2) }] };
      } catch {
        const tpl = TEMPLATES.find((t) => t.id === args.templateId);
        if (!tpl) throw new Error(`Template "${args.templateId}" not found`);
        const saved = writeSceneDisk(structuredClone(tpl.scene));
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, template: tpl.id, layers: saved.layers.length }, null, 2) }] };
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
        scene.layers.push(created);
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
        body: { slot: args.slot, align: args.align, agentName },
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

    if (name === 'bloxthumb_add_3d_prop') {
      try {
        const data = await bridgeRequest('/api/agent/prop3d', {
          method: 'POST',
          body: { ...args, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        const box = resolveSlotBox(args.slot || 'prop-corner', scene.width, scene.height);
        const created = createDefaultLayer('prop3d', {
          name: `3D ${args.propType || 'prop'}`,
          propType: args.propType || 'pet-dragon',
          ...(box || {}),
          ...(args.layerProps || {}),
        });
        scene.layers.push(created);
        writeSceneDisk(scene);
        return { content: [{ type: 'text', text: JSON.stringify({ savedToDisk: true, layer: created }, null, 2) }] };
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
      const data = await bridgeRequest('/api/agent/render', {
        method: 'POST',
        body: {
          format: args.format || 'png',
          pixelRatio: args.pixelRatio ?? 0.6,
          withGuides: Boolean(args.withGuides),
          agentName,
        },
      });
      return {
        content: [
          {
            type: 'text',
            text: `Rendered live canvas preview${data.withGuides ? ' WITH spatial coordinate & layer ID guides' : ''} (${data.width}×${data.height}, ${Math.round(
              data.bytes / 1024
            )} KB) saved to ${data.relativePath}`,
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
