#!/usr/bin/env node
/**
 * BloxThumb Studio — Official MCP Server (stdio)
 *
 * Lets any MCP-compatible AI Agent (Claude Code, Codex, Antigravity, Cursor, etc.)
 * directly inspect, design, modify, preview (with vision!), and export Roblox thumbnails
 * live in BloxThumb Studio.
 *
 * Usage:
 *   node server/mcp.js
 * Env:
 *   BLOXTHUMB_BRIDGE_URL (default: http://127.0.0.1:3847)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import {
  FONTS,
  FRAME_TYPES,
  POPULAR_AVATARS,
  PRESETS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  THREE_SCENE_PRESETS,
  VFX_TYPES,
  createDefaultLayer,
  createEmptyScene,
  normalizeScene,
  reflowSceneToSize,
} from '../shared/sceneCore.js';
import { TEMPLATES } from '../shared/templates.js';
import { getRobloxAvatarUrl } from './roblox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ACTIVE_SCENE_FILE = path.join(ROOT_DIR, 'thumbnails', 'active.scene.json');
const BRIDGE_URL = (process.env.BLOXTHUMB_BRIDGE_URL || 'http://127.0.0.1:3847').replace(/\/$/, '');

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

// Local disk fallback when Bridge isn't running yet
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

const TOOLS = [
  {
    name: 'bloxthumb_list_catalog',
    description:
      'List all available BloxThumb Studio 3D worlds, VFX types, GFX shapes, cinematic frames, fonts, 3D text style presets, canvas aspect presets, and starter templates. Call this first to know what you can build.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_get_scene',
    description:
      'Read the current active Roblox thumbnail scene (canvas size, background, and every layer with its exact id, type, position, size, and properties) plus whether a live browser renderer is connected.',
    inputSchema: {
      type: 'object',
      properties: {
        summaryOnly: {
          type: 'boolean',
          description: 'If true, return only the compact layer summary instead of full scene JSON.',
        },
      },
    },
  },
  {
    name: 'bloxthumb_set_scene',
    description:
      'Replace the entire thumbnail scene with a complete Scene v2 JSON object. Immediately updates thumbnails/active.scene.json and hot-reloads the live BloxThumb Studio canvas in the browser.',
    inputSchema: {
      type: 'object',
      required: ['scene'],
      properties: {
        scene: {
          type: 'object',
          description: 'Complete Scene v2 object ({ version: 2, name, width, height, background, layers: [...] }).',
        },
      },
    },
  },
  {
    name: 'bloxthumb_clear_scene',
    description:
      'Reset the canvas to a clean blank canvas (0 layers), optionally setting a preset (thumb-16-9, icon-1-1, banner-hd, vertical-9-16) or custom width/height.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: {
          type: 'string',
          enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'],
        },
        width: { type: 'number' },
        height: { type: 'number' },
        name: { type: 'string' },
      },
    },
  },
  {
    name: 'bloxthumb_apply_template',
    description:
      'Load one of the built-in 3D Roblox Studio starter templates (e.g., cyber-blade-clash, sky-island-simulator, volcano-boss-raid, mega-vault-tycoon, square-game-icon, haunted-doors-horror, moonlit-anime-dojo, rainbow-tower-obby).',
    inputSchema: {
      type: 'object',
      required: ['templateId'],
      properties: {
        templateId: { type: 'string', description: 'Template ID from bloxthumb_list_catalog' },
      },
    },
  },
  {
    name: 'bloxthumb_set_format',
    description:
      'Switch canvas resolution/aspect ratio (thumb-16-9 = 1920x1080, icon-1-1 = 512x512, banner-hd = 1280x720, vertical-9-16 = 1080x1920, or custom width/height) with automatic smart reflow so layers stay balanced and in-bounds.',
    inputSchema: {
      type: 'object',
      properties: {
        preset: {
          type: 'string',
          enum: ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'],
          description: 'Standard Roblox format preset.',
        },
        width: { type: 'number', description: 'Custom width in pixels (256..3840).' },
        height: { type: 'number', description: 'Custom height in pixels (256..3840).' },
        reflow: {
          type: 'boolean',
          default: true,
          description: 'Intelligently scale & reposition all layers for the new aspect ratio (default true).',
        },
      },
    },
  },
  {
    name: 'bloxthumb_add_layer',
    description:
      'Add a single layer to the active thumbnail scene (types: three3d, image, text, badge, shape, frame, vfx, code). Returns the created layer including its new id.',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: {
          type: 'string',
          enum: ['three3d', 'image', 'text', 'badge', 'shape', 'frame', 'vfx', 'code'],
        },
        props: {
          type: 'object',
          description: 'Layer properties (name, x, y, width, height, text, fontSize, scenePreset, robloxUser, fxType, shapeType, frameType, colors, etc.).',
        },
        index: {
          type: 'number',
          description: 'Optional z-order index (0 = bottom). Defaults to top (or bottom for three3d).',
        },
      },
    },
  },
  {
    name: 'bloxthumb_update_layer',
    description:
      'Surgically patch properties on an existing layer by id (position, size, text, colors, camera angle, VFX intensity, visibility, etc.) without rewriting the whole scene.',
    inputSchema: {
      type: 'object',
      required: ['id', 'patch'],
      properties: {
        id: { type: 'string', description: 'Target layer id from bloxthumb_get_scene.' },
        patch: { type: 'object', description: 'Partial object of fields to update on the layer.' },
      },
    },
  },
  {
    name: 'bloxthumb_remove_layer',
    description: 'Delete a layer from the active scene by id.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Layer id to remove.' },
      },
    },
  },
  {
    name: 'bloxthumb_reorder_layer',
    description: 'Change a layer z-order (move to top, bottom, up, down, or exact index).',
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
    name: 'bloxthumb_fetch_roblox_avatar',
    description:
      'Resolve any real Roblox username or UserId into an official 720x720 3D avatar render, and optionally add it directly as a rim-lit image layer on the canvas.',
    inputSchema: {
      type: 'object',
      required: ['user'],
      properties: {
        user: { type: 'string', description: 'Roblox username or numeric UserId (e.g. TanqR, Builderman, KreekCraft).' },
        type: { type: 'string', enum: ['full', 'bust', 'headshot'], default: 'full' },
        addToScene: { type: 'boolean', default: true, description: 'If true, adds the avatar layer onto the active canvas.' },
        layerProps: { type: 'object', description: 'Optional x, y, width, height, rimLightColor, flipX, etc.' },
      },
    },
  },
  {
    name: 'bloxthumb_render_preview',
    description:
      'Capture a live visual screenshot of the current WebGL + DOM thumbnail canvas from the connected BloxThumb Studio browser tab. Returns BOTH the saved PNG path AND the actual image so you can inspect your design visually and refine it.',
    inputSchema: {
      type: 'object',
      properties: {
        pixelRatio: {
          type: 'number',
          default: 0.6,
          description: 'Scale ratio (0.4..1.0). Default 0.6 is fast and crystal clear for visual inspection.',
        },
        format: { type: 'string', enum: ['png', 'jpg'], default: 'png' },
      },
    },
  },
  {
    name: 'bloxthumb_export_thumbnail',
    description:
      'Render and save the final full-resolution PNG or JPG thumbnail directly into the workspace exports/ directory via the connected live renderer.',
    inputSchema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional output filename (without extension).' },
        format: { type: 'string', enum: ['png', 'jpg'], default: 'png' },
      },
    },
  },
];

const server = new Server(
  { name: 'bloxthumb-studio', version: '3.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  const agentName = 'MCP Agent';

  try {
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
                  fonts: FONTS,
                  threeScenePresets: THREE_SCENE_PRESETS,
                  vfxTypes: VFX_TYPES,
                  shapeTypes: SHAPE_TYPES,
                  frameTypes: FRAME_TYPES,
                  textStylePresets: TEXT_STYLE_PRESETS,
                  popularAvatars: POPULAR_AVATARS,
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
              text: JSON.stringify({ bridgeOffline: true, scene }, null, 2),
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
        return { content: [{ type: 'text', text: JSON.stringify(data.summary, null, 2) }] };
      } catch {
        const saved = writeSceneDisk(args.scene);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ savedToDisk: true, name: saved.name, layers: saved.layers.length }, null, 2),
            },
          ],
        };
      }
    }

    if (name === 'bloxthumb_clear_scene') {
      try {
        const data = await bridgeRequest('/api/agent/clear', {
          method: 'POST',
          body: {
            preset: args.preset,
            width: args.width,
            height: args.height,
            name: args.name,
            agentName,
          },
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
          body: {
            preset: args.preset,
            width: args.width,
            height: args.height,
            reflow: args.reflow ?? true,
            agentName,
          },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data.summary, null, 2) }] };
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
          body: { type: args.type, props: args.props || {}, index: args.index, agentName },
        });
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch {
        const scene = readSceneDisk();
        const created = createDefaultLayer(args.type, args.props || {});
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

    if (name === 'bloxthumb_fetch_roblox_avatar') {
      try {
        const data = await bridgeRequest('/api/agent/avatar', {
          method: 'POST',
          body: {
            user: args.user,
            type: args.type || 'full',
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

    if (name === 'bloxthumb_render_preview') {
      const data = await bridgeRequest('/api/agent/render', {
        method: 'POST',
        body: {
          format: args.format || 'png',
          pixelRatio: args.pixelRatio ?? 0.6,
          agentName,
        },
      });
      return {
        content: [
          {
            type: 'text',
            text: `Rendered live canvas preview (${data.width}×${data.height}, ${Math.round(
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
