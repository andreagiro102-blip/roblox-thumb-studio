#!/usr/bin/env node
/**
 * BloxThumb Studio — MCP server (stdio)
 *
 * A thin layer over the bridge, which owns the scene: it starts the bridge if needed, forwards the call and
 * shortens the answer. Mistakes come back as errors; nothing is written behind the bridge's back.
 */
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
import { AGENT_GUIDE, SERVER_INSTRUCTIONS, compactCatalog } from './agentGuide.js';
import { bridgeRequest } from './bridgeClient.js';
import { TOOLS } from './mcpTools.js';
import { VERSION } from './paths.js';

const agentName = 'MCP Agent';
const post = (endpoint, body = {}) => bridgeRequest(endpoint, { method: 'POST', body: { ...body, agentName } });
const layerUrl = (id, action = '') => {
  if (!id) throw new Error('id is required. bloxthumb_get_scene lists the layers.');
  return `/api/agent/layers/${encodeURIComponent(id)}${action}`;
};

// ---- Short answers: an agent pays for every character, at every later step ----
const rect = (b) => b && [b.x, b.y, b.width, b.height].map(Math.round);

function briefAudit(audit) {
  if (!audit) return {};
  return {
    score: audit.score,
    issues: audit.issues.map(({ code, severity, message, suggestion }) => ({ code, severity, message, fix: suggestion })),
    ...(audit.boundsMode && !/live|pixel|real/i.test(audit.boundsMode) ? { bounds: 'estimated, no browser is drawing' } : {}),
  };
}

function briefLayers(summary) {
  return summary?.layers.map(({ id, type, name, box, visualBounds, visible, text }) => ({
    id,
    type,
    name,
    box: rect(box),
    ink: rect(visualBounds),
    ...(text ? { text } : {}),
    ...(visible === false ? { hidden: true } : {}),
  }));
}

/** The answer to an edit: what was touched, what was wrong in the request, what is wrong in the picture. */
function briefEdit({ layer, addedLayer, notes, results, audit, summary, choices, changes, fixes, removedId, index }) {
  const touched = layer || addedLayer;
  return {
    ...(choices ? { choices } : {}),
    ...(touched ? { layer: { id: touched.id, type: touched.type, name: touched.name, box: rect(touched) } } : {}),
    ...(removedId ? { removedId } : {}),
    ...(index !== undefined ? { index } : {}),
    ...(results ? { results } : {}),
    ...(notes?.length ? { notes } : {}),
    ...(changes ? { changes } : {}),
    ...(fixes ? { fixes } : {}),
    ...(summary ? { canvas: `${summary.width}x${summary.height}`, order: summary.layers.map((l) => l.id) } : {}),
    ...briefAudit(audit),
  };
}

const text = (value) => ({ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) });
const picture = (data) => ({ type: 'image', data: data.base64, mimeType: data.mimeType || 'image/png' });
const edit = (endpoint) => async (args) => briefEdit(await post(endpoint, args));

/** Without the preview pictures: hundreds of thousands of characters each. */
const briefProjects = ({ projects }) => projects.map(({ id, name, width, height, layerCount }) => ({ id, name, size: `${width}x${height}`, layers: layerCount }));

const SNAPSHOT = {
  undo: async () => briefEdit(await post('/api/agent/undo')),
  redo: async () => briefEdit(await post('/api/agent/redo')),
  list: async () => briefProjects(await bridgeRequest('/api/projects')),
  save: async ({ id, name }) => briefProjects({ projects: [(await post('/api/projects', { id, name })).project] })[0],
  load: async ({ id }) => briefEdit(await post(`/api/projects/${encodeURIComponent(id)}/load`)),
  delete: async ({ id }) => briefProjects(await bridgeRequest(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })),
};

/** Each handler returns a value to print, or a ready list of content blocks. */
const HANDLERS = {
  async create_cover(args) {
    const data = await post('/api/agent/cover', args);
    const { choices, notes } = briefEdit(data);
    const describe = ({ summary, audit }) => ({ choices, notes, canvas: `${summary.width}x${summary.height}`, ...briefAudit(audit), layers: briefLayers(summary) });
    try {
      const render = await post('/api/agent/render', { format: 'jpg', pixelRatio: 0.5 });
      // Read again: only now have the pixels been measured
      return [text(describe(await bridgeRequest('/api/agent/scene'))), picture(render)];
    } catch (err) {
      return [text({ ...describe(data), picture: `not available: ${err.message}` })];
    }
  },
  async get_guide() {
    const { liveState } = await bridgeRequest('/api/agent/guide');
    return `${AGENT_GUIDE}\n\nNow: ${JSON.stringify(liveState)}`;
  },
  list_catalog: () => compactCatalog(),
  async get_scene({ summaryOnly }) {
    const { scene, summary, audit } = await bridgeRequest('/api/agent/scene');
    return { canvas: `${scene.width}x${scene.height}`, ...briefAudit(audit), layers: briefLayers(summary), ...(summaryOnly ? {} : { scene }) };
  },
  async audit_scene() {
    const { audit } = await bridgeRequest('/api/agent/audit');
    return {
      ...briefAudit(audit),
      readyForExport: audit.readyForExport,
      visualGrid: audit.visualGrid,
      layers: audit.layerMap.map((m) => ({ id: m.id, role: m.role, zone: m.zone, box: rect(m.box), ink: rect(m.visualBounds) })),
    };
  },
  autofix_scene: edit('/api/agent/autofix'),
  compose_scene: edit('/api/agent/compose'),
  async set_scene({ scene }) {
    return briefEdit(await bridgeRequest('/api/agent/scene', { method: 'PUT', body: { scene, agentName } }));
  },
  clear_scene: edit('/api/agent/clear'),
  set_format: edit('/api/agent/format'),
  add_layer: edit('/api/agent/layers'),
  add_character: edit('/api/agent/character'),
  pose_character: async ({ id, ...look }) => {
    layerUrl(id);
    return briefEdit(await post(`/api/agent/character/${encodeURIComponent(id)}/pose`, look));
  },
  async update_layer({ id, patch, ...rest }) {
    // Small models often forget the "patch" wrapper
    return briefEdit(await bridgeRequest(layerUrl(id), { method: 'PATCH', body: { patch: patch || rest, agentName } }));
  },
  align_layer: async ({ id, ...where }) => briefEdit(await post(layerUrl(id, '/align'), where)),
  remove_layer: async ({ id }) => briefEdit(await bridgeRequest(`${layerUrl(id)}?agentName=${encodeURIComponent(agentName)}`, { method: 'DELETE' })),
  reorder_layer: async ({ id, ...where }) => briefEdit(await post(layerUrl(id, '/reorder'), where)),
  batch_edit: edit('/api/agent/batch'),
  add_image_file: edit('/api/agent/image-file'),
  add_model_file: edit('/api/agent/model-file'),
  generate_image: edit('/api/agent/generate-image'),
  fetch_roblox_avatar: async (args) => fetched('avatar', await post('/api/agent/avatar', { addToScene: true, ...args })),
  fetch_roblox_asset: async (args) => fetched('asset', await post('/api/agent/asset', args)),
  fetch_roblox_game: async (args) => fetched('game', await post('/api/agent/game', { addToScene: true, ...args })),
  async snapshot({ action, ...args }) {
    const run = SNAPSHOT[action];
    if (!run) throw new Error(`Unknown snapshot action "${action}". Valid: ${Object.keys(SNAPSHOT).join(', ')}`);
    if (['load', 'delete'].includes(action) && !args.id) throw new Error(`id is required for ${action}`);
    return run(args);
  },
  async render_preview({ withGuides = true, pixelRatio = 0.6, format = 'png' }) {
    const data = await post('/api/agent/render', { withGuides: Boolean(withGuides), pixelRatio, format });
    const ink = Object.fromEntries(Object.entries(data.visualBounds || {}).map(([id, b]) => [id, rect(b)]));
    return [
      text({ size: `${data.width}x${data.height}`, guides: data.withGuides, saved: data.relativePath, ...(data.withGuides ? { inkXYWH: ink } : {}) }),
      picture(data),
    ];
  },
  async export_thumbnail({ filename = '', format = 'png' }) {
    const { path, width, height, bytes } = await post('/api/agent/export', { filename, format });
    return { path, width, height, bytes };
  },
};

function fetched(kind, data) {
  return { [kind]: data[kind], ...briefEdit(data) };
}

const RESOURCES = {
  'bloxthumb://guide': {
    name: 'How to make a good cover',
    description: 'The short manual for agents.',
    mimeType: 'text/markdown',
    read: async () => AGENT_GUIDE,
  },
  'bloxthumb://scene': {
    name: 'Current scene',
    description: 'The scene on the canvas as JSON, with its audit.',
    mimeType: 'application/json',
    read: async () => JSON.stringify(await bridgeRequest('/api/agent/scene')),
  },
  'bloxthumb://catalog': {
    name: 'Valid names',
    description: 'Worlds, creatures, poses, outfits, text styles, effects and layer properties.',
    mimeType: 'application/json',
    read: async () => JSON.stringify(compactCatalog()),
  },
};

const PROMPTS = {
  'design-roblox-thumbnail': {
    description: 'Make a Roblox cover from a concept, look at it, fix it, export it.',
    arguments: [
      { name: 'game_concept', description: 'What the player does and where (e.g. "obby where you escape rising lava")', required: true },
      { name: 'title', description: 'Headline of 2-3 words', required: true },
      { name: 'avatar_user', description: 'Roblox username whose colors the hero takes', required: false },
      { name: 'format', description: 'thumb-16-9 (default) | icon-1-1 | vertical-9-16', required: false },
    ],
    text: (args) => `Make a Roblox cover in BloxThumb Studio.
Concept: ${args.game_concept || 'Roblox game'}
Title: ${args.title || 'MEGA UPDATE'}
Format: ${args.format || 'thumb-16-9'}${args.avatar_user ? `\nHero colors from the Roblox user: ${args.avatar_user}` : ''}

1. If the canvas already holds a screenshot of the user (bloxthumb_get_scene), keep it: build around it with bloxthumb_batch_edit. Otherwise call bloxthumb_create_cover.
2. Look at the picture. Would you understand the game in one second, at 300 px wide? Fix what is wrong, at most two rounds.
3. Check the clean picture with bloxthumb_render_preview {"withGuides":false}, then bloxthumb_export_thumbnail.`,
  },
  'critique-and-polish': {
    description: 'Review the cover on the canvas and fix its defects.',
    arguments: [],
    text: () => `Review the cover on the BloxThumb canvas.
1. bloxthumb_audit_scene and bloxthumb_render_preview {"withGuides":false}: look at it as a player would, at 300 px wide.
2. Fix the issues with bloxthumb_autofix_scene, bloxthumb_align_layer and bloxthumb_batch_edit.
3. Look again and tell the user what changed.`,
  },
};

const server = new Server({ name: 'bloxthumb-studio', version: VERSION }, { capabilities: { tools: {}, resources: {}, prompts: {} }, instructions: SERVER_INSTRUCTIONS });

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async ({ params: { name, arguments: args = {} } }) => {
  try {
    const handler = HANDLERS[name.replace(/^bloxthumb_/, '')];
    if (!handler) throw new Error(`Unknown tool: ${name}`);
    const answer = await handler(args);
    return { content: Array.isArray(answer) ? answer : [text(answer)] };
  } catch (err) {
    return { isError: true, content: [text(`Error: ${err.message}`)] };
  }
});

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: Object.entries(RESOURCES).map(([uri, { read: _read, ...info }]) => ({ uri, ...info })),
}));

server.setRequestHandler(ReadResourceRequestSchema, async ({ params: { uri } }) => {
  const resource = RESOURCES[uri];
  if (!resource) throw new Error(`Unknown resource URI: ${uri}`);
  return { contents: [{ uri, mimeType: resource.mimeType, text: await resource.read() }] };
});

server.setRequestHandler(ListPromptsRequestSchema, async () => ({
  prompts: Object.entries(PROMPTS).map(([name, { text: _text, ...info }]) => ({ name, ...info })),
}));

server.setRequestHandler(GetPromptRequestSchema, async ({ params: { name, arguments: args = {} } }) => {
  const prompt = PROMPTS[name];
  if (!prompt) throw new Error(`Unknown prompt: ${name}`);
  return { description: prompt.description, messages: [{ role: 'user', content: { type: 'text', text: prompt.text(args) } }] };
});

await server.connect(new StdioServerTransport());
