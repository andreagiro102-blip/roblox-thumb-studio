/**
 * Everything an agent can do to the scene. Routes only translate HTTP: the edits live in shared/sceneOps.js,
 * the choice of a whole cover in shared/coverDirector.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { directCover } from '../shared/coverDirector.js';
import { cleanLayerProps } from '../shared/layerInput.js';
import { analyzeSceneLayout, autoFixSceneIssues } from '../shared/sceneAnalysis.js';
import { autoPolishScene, composeRobloxScene } from '../shared/sceneComposer.js';
import {
  CHARACTER_POSE_PRESETS,
  DEFAULT_RIG_JOINTS,
  ICONIC_ROBLOX_ASSETS,
  LAYER_FIELD_GUIDE,
  PRESETS,
  createEmptyScene,
  reflowSceneToSize,
  resolveCharacterPoseJoints,
} from '../shared/sceneCore.js';
import { addLayer, alignLayer, applyOp, removeLayer, reorderLayer, updateLayer } from '../shared/sceneOps.js';
import { ASSETS_DIR, detectImageExtension, localPath } from './paths.js';
import { getRobloxAssetThumbnailUrl, getRobloxAvatarColors, getRobloxAvatarUrl, getRobloxGameIconUrl } from './roblox.js';

const MODEL_EXTENSIONS = ['.glb', '.gltf', '.obj'];

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

const safeFileName = (name) => name.replace(/[^a-zA-Z0-9._-]+/g, '-');

/** Copies an image the user has on disk into the folder served to the canvas. */
function importImage(filePath) {
  const resolved = localPath(filePath);
  if (!fs.existsSync(resolved)) throw fail(404, `Image file not found: ${resolved}`);
  const ext = fs.statSync(resolved).isFile() ? detectImageExtension(resolved) : '';
  if (!ext) throw fail(400, `Not an image (PNG, JPG, WebP, GIF, AVIF, BMP or SVG): ${resolved}`);
  const name = path.basename(resolved, path.extname(resolved));
  const stored = `${Date.now()}-${safeFileName(name)}${ext}`;
  fs.copyFileSync(resolved, path.join(ASSETS_DIR, stored));
  return { name, src: `/api/agent/files/${encodeURIComponent(stored)}` };
}

function importModel(filePath) {
  const resolved = localPath(filePath);
  if (!fs.existsSync(resolved)) throw fail(404, `3D model file not found: ${resolved}`);
  const ext = path.extname(resolved).toLowerCase();
  if (!MODEL_EXTENSIONS.includes(ext)) throw fail(400, `Unsupported 3D format "${ext}". Use .glb, .gltf, or .obj.`);
  const stored = `${Date.now()}-${safeFileName(path.basename(resolved))}`;
  fs.copyFileSync(resolved, path.join(ASSETS_DIR, stored));
  return { name: path.basename(resolved, ext), modelFormat: ext.slice(1), modelUrl: `/api/agent/files/${encodeURIComponent(stored)}` };
}

const BACKDROP_IMAGE = { objectFit: 'cover', locked: true, shadow: { enabled: false, color: 'rgba(0,0,0,0.6)', blur: 0, offsetX: 0, offsetY: 0 } };
const CUTOUT_IMAGE = { objectFit: 'contain', shadow: { enabled: true, color: 'rgba(0,0,0,0.72)', blur: 32, offsetX: 0, offsetY: 18 } };

/** Head, torso and legs in the colours of a real account; an unknown user or no network keeps the defaults. */
async function avatarColors(user) {
  if (!user) return {};
  try {
    const { user: found, colors } = await getRobloxAvatarColors(user);
    return { robloxUser: found?.name || user, skinColor: colors?.head, shirtColor: colors?.torso, pantsColor: colors?.leftLeg };
  } catch {
    return { robloxUser: user };
  }
}

function findPreset(preset) {
  const wanted = String(preset).toLowerCase();
  const found = PRESETS.find((p) => p.id === wanted || p.shortLabel.toLowerCase() === wanted || p.label.toLowerCase().includes(wanted));
  if (!found) throw fail(400, `Unknown preset "${preset}". Valid: ${PRESETS.map((p) => p.id).join(', ')}`);
  return found;
}

function mirrorJoints(j) {
  const out = { ...j };
  for (const key of ['headYaw', 'headRoll', 'torsoYaw', 'torsoRoll']) out[key] = -(j[key] || 0);
  for (const key of ['ArmPitch', 'ElbowBend', 'LegPitch', 'KneeBend']) {
    out[`left${key}`] = j[`right${key}`] || 0;
    out[`right${key}`] = j[`left${key}`] || 0;
  }
  for (const key of ['ArmRoll', 'ArmYaw', 'LegRoll']) {
    out[`left${key}`] = -(j[`right${key}`] || 0);
    out[`right${key}`] = -(j[`left${key}`] || 0);
  }
  return out;
}

export function registerAgentRoutes(app, studio) {
  const { readScene, saveEdit, summarize, audit, bounds, settled, undoStack, redoStack } = studio;

  const route = (method, url, handler) =>
    app[method](url, async (req, res) => {
      try {
        const body = req.body || {};
        res.json({ ok: true, ...(await handler({ body, params: req.params, agentName: body.agentName || req.query.agentName || 'External AI Agent' })) });
      } catch (err) {
        res.status(err.status || 400).json({ ok: false, error: err.message, ...(err.details || {}) });
      }
    });

  /** Reads the scene, lets `edit` change it, saves it as one undo step and answers with a fresh audit. */
  const change = async (agentName, action, edit) => {
    const scene = readScene();
    const { detail, ...result } = edit(scene);
    return { ...result, ...(await saveEdit(scene, { agentName, action, detail })) };
  };

  // ---- Whole cover ----
  route('post', '/api/agent/cover', async ({ body, agentName }) => {
    const { agentName: _agent, ...spec } = body;
    if (!spec.title && !spec.concept) throw fail(400, 'Give at least a title or a concept (what the game is about).');
    if (spec.backgroundImage) spec.backgroundImage = importImage(spec.backgroundImage).src;
    if (spec.heroImage) spec.heroImage = importImage(spec.heroImage).src;
    if (spec.robloxUser) spec.hero = { ...(await avatarColors(spec.robloxUser)), ...(spec.hero || {}) };
    const { scene, choices, notes } = directCover(spec);
    const saved = await saveEdit(scene, { agentName, action: 'create_cover', detail: `${scene.name} (${choices.world})` });
    return { choices, notes, layerIds: scene.layers.map((l) => l.id), ...saved };
  });

  route('post', '/api/agent/compose', async ({ body, agentName }) => {
    const { agentName: _agent, ...spec } = body;
    const scene = composeRobloxScene(spec);
    const saved = await saveEdit(scene, { agentName, action: 'compose_scene', detail: `${scene.name} (${spec.layout || 'auto'})` });
    return { scene: readScene(), ...saved };
  });

  route('put', '/api/agent/scene', async ({ body, agentName }) => {
    const target = body.scene || body;
    if (!Array.isArray(target.layers)) throw fail(400, 'Valid scene object with layers[] is required');
    const notes = [];
    const layers = target.layers.map((layer) => {
      if (!LAYER_FIELD_GUIDE[layer?.type] && layer?.type !== 'prop3d') {
        throw fail(400, `Unknown layer type "${layer?.type}" (${layer?.id || 'no id'}). Valid: ${Object.keys(LAYER_FIELD_GUIDE).join(', ')}`);
      }
      const cleaned = cleanLayerProps(layer.type, layer);
      notes.push(...cleaned.notes.map((n) => `${layer.id || layer.type}: ${n}`));
      return { ...cleaned.props, type: layer.type };
    });
    const saved = await saveEdit({ ...target, layers }, { agentName, action: 'set_scene', detail: `${target.name || ''} (${layers.length} layers)` });
    return { scene: readScene(), notes, ...saved };
  });

  route('post', '/api/agent/format', async ({ body, agentName }) => {
    const { preset, width, height, reflow = true } = body;
    const scene = readScene();
    const size = preset ? findPreset(preset) : { width: Number(width) || scene.width, height: Number(height) || scene.height };
    const next = reflow ? reflowSceneToSize(scene, size.width, size.height) : { ...scene, width: size.width, height: size.height };
    const saved = await saveEdit(next, { agentName, action: 'set_format', detail: `${size.width}×${size.height}${reflow ? ' (smart reflow)' : ''}` });
    return { scene: readScene(), ...saved };
  });

  route('post', '/api/agent/clear', async ({ body, agentName }) => {
    const current = readScene();
    const size = body.preset ? findPreset(body.preset) : { width: Number(body.width) || current.width, height: Number(body.height) || current.height };
    const blank = createEmptyScene(size.width, size.height, body.name || 'Nuova Thumbnail');
    const saved = await saveEdit(blank, { agentName, action: 'clear_scene', detail: `Canvas vuoto (${size.width}×${size.height})` });
    return { scene: readScene(), ...saved };
  });

  // ---- Layers ----
  route('post', '/api/agent/layers', ({ body, agentName }) => {
    const { layer, type, slot, props = {}, index } = body;
    const { type: layerType = type || 'text', ...layerProps } = layer || { type, ...props };
    return change(agentName, 'add_layer', (scene) => {
      const added = addLayer(scene, { type: layerType, slot, props: layerProps, index });
      return { layer: added.layer, notes: added.notes, detail: `${added.layer.name} (${added.layer.type}${slot ? `, ${slot}` : ''})` };
    });
  });

  route('patch', '/api/agent/layers/:id', ({ body, params, agentName }) => {
    const { patch, agentName: _agent, ...rest } = body;
    const updates = patch || rest;
    return change(agentName, 'update_layer', (scene) => {
      const { layer, notes } = updateLayer(scene, params.id, updates);
      return { layer, notes, detail: `${layer.name} (${Object.keys(updates).join(', ')})` };
    });
  });

  route('post', '/api/agent/layers/:id/align', async ({ body, params, agentName }) => {
    await settled();
    return change(agentName, 'align_layer', (scene) => {
      const { layer, notes } = alignLayer(scene, params.id, body, bounds());
      const where = body.relativeTo ? `${body.relation} ${body.relativeTo} (gap ${body.gap ?? 16}px)` : body.slot || body.align;
      return { layer, notes, detail: `${layer.name} → ${where}` };
    });
  });

  route('post', '/api/agent/layers/:id/reorder', ({ body, params, agentName }) =>
    change(agentName, 'reorder_layer', (scene) => {
      const { layer, index } = reorderLayer(scene, params.id, body);
      return { index, detail: `${layer.name} → z:${index}` };
    })
  );

  route('delete', '/api/agent/layers/:id', ({ params, agentName }) =>
    change(agentName, 'remove_layer', (scene) => ({ removedId: params.id, detail: removeLayer(scene, params.id).layer.name }))
  );

  route('post', '/api/agent/batch', async ({ body, agentName }) => {
    const ops = Array.isArray(body.ops) ? body.ops : [];
    if (ops.length === 0) throw fail(400, 'ops[] array is required');
    if (ops.some((o) => o?.op === 'align')) await settled();
    const scene = readScene();
    const results = ops.map((item) => {
      try {
        const { layer: _layer, ...done } = applyOp(scene, item, bounds());
        return { op: item.op, ok: true, ...done };
      } catch (err) {
        return { op: item?.op, ok: false, id: item?.id, error: err.message };
      }
    });
    if (results.every((r) => !r.ok)) {
      throw Object.assign(fail(400, `No operation was applied. ${results.map((r) => r.error).join(' | ')}`), { details: { results } });
    }
    return { results, ...(await saveEdit(scene, { agentName, action: 'batch_edit', detail: `${ops.length} operazioni` })) };
  });

  // ---- Characters ----
  route('post', '/api/agent/character', async ({ body, agentName }) => {
    const { name, slot = 'hero-right', robloxUser, layerProps = {}, agentName: _agent, ...look } = body;
    const colors = await avatarColors(robloxUser);
    return change(agentName, 'add_character', (scene) => {
      const { layer, notes } = addLayer(scene, { type: 'rig3d', slot, props: { pose: 'hero-idle', ...colors, ...look, ...layerProps } });
      const preset = CHARACTER_POSE_PRESETS.find((p) => p.id === layer.pose);
      layer.joints = resolveCharacterPoseJoints(layer.pose, look.joints || layerProps.joints ? layer.joints : undefined);
      layer.name = name || `${colors.robloxUser || 'Personaggio 3D'} (${preset?.label || layer.pose})`;
      return { layer, notes, detail: `${layer.name} [${layer.pose}]` };
    });
  });

  route('post', '/api/agent/character/:id/pose', ({ body, params, agentName }) => {
    const { mirror = false, reset = false, joints, agentName: _agent, ...look } = body;
    return change(agentName, 'pose_character', (scene) => {
      const current = scene.layers.find((l) => l.id === params.id);
      if (current && current.type !== 'rig3d') throw fail(400, `Layer "${params.id}" is type "${current.type}", expected "rig3d"`);
      if (reset && current) current.joints = { ...DEFAULT_RIG_JOINTS };
      const { layer, notes } = updateLayer(scene, params.id, { ...look, ...(joints ? { joints } : {}) });
      if (mirror) {
        layer.yaw = -(Number(layer.yaw) || 0);
        layer.joints = mirrorJoints(resolveCharacterPoseJoints(layer.pose, layer.joints));
      }
      return { layer, notes, detail: `${layer.name} → ${layer.pose}${mirror ? ' (mirrored)' : ''}` };
    });
  });

  // ---- Files and Roblox pictures ----
  const addPicture = (agentName, action, { slot, asBackdrop, props, detail }) =>
    change(agentName, action, (scene) => {
      const backdrop = Boolean(asBackdrop || slot === 'full-bleed');
      const { layer, notes } = addLayer(scene, {
        type: 'image',
        slot: backdrop ? 'full-bleed' : slot || 'hero-right',
        props: { ...(backdrop ? BACKDROP_IMAGE : CUTOUT_IMAGE), ...props },
      });
      return { layer, notes, detail: detail || `${layer.name} (${backdrop ? 'backdrop' : slot || 'hero-right'})` };
    });

  route('post', '/api/agent/image-file', ({ body, agentName }) => {
    if (!body.filePath) throw fail(400, 'filePath is required');
    const { name, src } = importImage(body.filePath);
    return addPicture(agentName, 'add_image_file', { ...body, props: { name: body.name || name, src, ...(body.layerProps || {}) } });
  });

  route('post', '/api/agent/model-file', ({ body, agentName }) => {
    const { filePath, modelUrl, slot = 'hero-right', yaw, pitch, roll, zoom, name, layerProps = {} } = body;
    if (!filePath && !modelUrl) throw fail(400, 'filePath or modelUrl (.glb/.gltf/.obj) is required');
    const model = filePath ? importModel(filePath) : { name: '3D Model', modelUrl, modelFormat: /\.obj$/i.test(modelUrl) ? 'obj' : 'glb' };
    const view = Object.fromEntries(Object.entries({ yaw, pitch, roll, zoom }).filter(([, v]) => typeof v === 'number'));
    return change(agentName, 'add_model_file', (scene) => {
      const { layer, notes } = addLayer(scene, { type: 'model3d', slot, props: { ...model, ...(name ? { name } : {}), ...view, ...layerProps } });
      return { layer, notes, detail: `${layer.name} (.${layer.modelFormat}, ${slot})` };
    });
  });

  route('post', '/api/agent/avatar', async ({ body, agentName }) => {
    const { user, type = 'full', slot = 'hero-right', addToScene = false, layerProps = {} } = body;
    if (!user) throw fail(400, 'user (username or UserId) is required');
    const avatar = await getRobloxAvatarUrl(user, { type, size: 720 });
    if (!addToScene) return { avatar, addedLayer: null, summary: null, audit: null };
    const props = { name: `Avatar (${avatar.name})`, robloxUser: avatar.name, robloxType: type, src: '', ...layerProps };
    const { layer, ...rest } = await addPicture(agentName, 'add_avatar', { slot, props, detail: `${avatar.name} (${type})` });
    return { avatar, addedLayer: layer, ...rest };
  });

  route('post', '/api/agent/game', async ({ body, agentName }) => {
    const { id, slot = 'hero-right', addToScene = false, layerProps = {} } = body;
    if (!id) throw fail(400, 'id (Universe ID or Place ID) is required');
    const game = await getRobloxGameIconUrl(id, 512);
    if (!addToScene) return { game, addedLayer: null, summary: null, audit: null };
    const universe = String(game.universeId || id);
    const { width, height } = readScene();
    const side = Math.round(Math.min(width, height) * 0.54);
    const props = { name: `Game Icon (${universe})`, robloxGameId: universe, robloxUser: '', src: '', width: side, height: side, borderRadius: 28, rimLightSize: 18, ...layerProps };
    const { layer, ...rest } = await addPicture(agentName, 'add_game_icon', { slot, props, detail: `Universe ${universe}` });
    return { game, addedLayer: layer, ...rest };
  });

  route('post', '/api/agent/asset', async ({ body, agentName }) => {
    const { idOrSlug, slot = 'prop-corner', addToScene = true, layerProps = {} } = body;
    if (!idOrSlug) throw fail(400, `idOrSlug required (numeric Asset ID or curated slug: ${ICONIC_ROBLOX_ASSETS.map((a) => a.slug).join(', ')})`);
    const wanted = String(idOrSlug);
    const known = ICONIC_ROBLOX_ASSETS.find((a) => a.slug === wanted.toLowerCase() || a.id === wanted);
    const assetId = known ? known.id : wanted.replace(/\D/g, '');
    const asset = await getRobloxAssetThumbnailUrl(assetId, 420);
    if (!addToScene) return { asset, addedLayer: null, summary: null, audit: null };
    const name = known?.label || asset.name || `Roblox Item #${assetId}`;
    const props = { name, robloxAssetId: assetId, robloxUser: '', robloxGameId: '', src: '', rimLightColor: '#facc15', rimLightSize: 22, ...layerProps };
    const { layer, ...rest } = await addPicture(agentName, 'add_roblox_asset', { slot, props, detail: `${name} (#${assetId})` });
    return { asset, addedLayer: layer, ...rest };
  });

  route('post', '/api/agent/generate-image', async ({ body, agentName }) => {
    const { prompt, provider = 'auto', apiKey = '', aspectRatio = '16:9', slot = 'full-bleed', asBackdrop = true, name = 'AI Generated Artwork', layerProps = {} } = body;
    if (!String(prompt || '').trim()) throw fail(400, 'prompt is required');
    const { image, usedProvider } = await generateImage({ prompt, provider, apiKey, aspectRatio });
    const fileName = `gen-${Date.now()}.png`;
    const filePath = path.join(ASSETS_DIR, fileName);
    fs.writeFileSync(filePath, image);
    const added = await addPicture(agentName, 'generate_image', {
      slot,
      asBackdrop,
      props: { name, src: `/api/agent/files/${encodeURIComponent(fileName)}`, ...layerProps },
      detail: `${usedProvider} · ${name}`,
    });
    return { provider: usedProvider, filePath, ...added };
  });

  // ---- Review and history ----
  route('get', '/api/agent/audit', async () => {
    await settled({ wait: true });
    return { audit: analyzeSceneLayout(readScene(), bounds()) };
  });

  route('post', '/api/agent/autofix', async ({ agentName }) => {
    await settled({ wait: true });
    const { scene, fixes } = autoFixSceneIssues(readScene(), bounds());
    if (fixes.length) await saveEdit(scene, { agentName, action: 'autofix_scene', detail: `${fixes.length} fix applicati` });
    const saved = readScene();
    return { fixes, summary: summarize(saved), audit: analyzeSceneLayout(saved, bounds()) };
  });

  route('post', '/api/agent/polish', async ({ agentName }) => {
    const { scene, changes } = autoPolishScene(readScene());
    return { changes, ...(await saveEdit(scene, { agentName, action: 'auto_polish', detail: `${changes.length} improvements` })) };
  });

  const travel = (from, to, action, empty) => async ({ agentName }) => {
    if (from.length === 0) throw fail(400, empty);
    to.push(structuredClone(readScene()));
    const scene = from.pop();
    return saveEdit(scene, { agentName, action, detail: `${scene.name} (${scene.layers.length} layers)`, recordUndo: false });
  };
  route('post', '/api/agent/undo', travel(undoStack, redoStack, 'undo', 'Nothing to undo'));
  route('post', '/api/agent/redo', travel(redoStack, undoStack, 'redo', 'Nothing to redo'));

  app.get('/api/agent/scene', (_req, res) => {
    const scene = readScene();
    res.json({ ok: true, scene, summary: summarize(scene), audit: audit(scene) });
  });
}

async function generateImage({ prompt, provider, apiKey, aspectRatio }) {
  const geminiKey = provider === 'openai' ? '' : apiKey || process.env.GEMINI_API_KEY;
  const openaiKey = provider === 'openai' ? apiKey || process.env.OPENAI_API_KEY : provider === 'auto' ? process.env.OPENAI_API_KEY : '';

  if (geminiKey) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict', {
      method: 'POST',
      // In a header, not in the URL: addresses end up in logs
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
      body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio } }),
    });
    const data = await r.json().catch(() => ({}));
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    if (!r.ok || !b64) throw new Error(data?.error?.message || `Gemini Imagen failed (HTTP ${r.status})`);
    return { image: Buffer.from(b64, 'base64'), usedProvider: 'gemini-imagen' };
  }
  if (openaiKey) {
    const size = { '1:1': '1024x1024', '9:16': '1024x1536' }[aspectRatio] || '1536x1024';
    const r = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model: 'gpt-image-1', prompt, size, n: 1 }),
    });
    const data = await r.json().catch(() => ({}));
    const b64 = data?.data?.[0]?.b64_json;
    if (!r.ok || !b64) throw new Error(data?.error?.message || `OpenAI image generation failed (HTTP ${r.status})`);
    return { image: Buffer.from(b64, 'base64'), usedProvider: 'openai-image' };
  }
  throw new Error(
    'No image generation API key configured (set GEMINI_API_KEY or OPENAI_API_KEY, or generate an image with your external agent and load it via bloxthumb_add_image_file).'
  );
}
