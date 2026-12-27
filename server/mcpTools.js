/** What agents can call. The handlers are in mcp.js, the edits in shared/. */
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HAIR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  COLOR_GRADE_PRESETS,
  CREATURE_TYPES,
  FONTS,
  LAYER_FIELD_GUIDE,
  SEMANTIC_SLOTS,
  TEXT_STYLE_PRESETS,
  VFX_TYPES,
  WORLD_TIMES,
  WORLD_TYPES,
} from '../shared/sceneCore.js';

const ids = (list) => list.map((item) => item.id);
const FORMATS = ['thumb-16-9', 'icon-1-1', 'banner-hd', 'vertical-9-16'];
const LOOK = {
  pose: { type: 'string', enum: ids(CHARACTER_POSE_PRESETS) },
  expression: { type: 'string', enum: ids(CHARACTER_EXPRESSIONS) },
  outfit: { type: 'string', enum: ids(CHARACTER_OUTFITS) },
  hair: { type: 'string', enum: ids(CHARACTER_HAIR) },
  hat: { type: 'string', enum: ids(CHARACTER_HATS) },
  eyewear: { type: 'string', enum: ids(CHARACTER_EYEWEAR) },
  rightProp: { type: 'string', enum: ids(CHARACTER_PROPS), description: 'What the right hand holds.' },
  leftProp: { type: 'string', enum: ids(CHARACTER_PROPS) },
};
const COLOR = { type: 'string', description: 'Hex color, e.g. #ff3347' };

export const TOOLS = [
  {
    name: 'bloxthumb_create_cover',
    description:
      'START HERE for a new thumbnail or icon. Builds a finished cover in one call: a 3D world behind, a posed Roblox hero, creatures, a big two-line title, badge, effects and color grade. Returns a picture, the layer ids and any defect found. Only title and concept are required: whatever you leave out is chosen from the words of the concept. Replaces the current canvas (undo with bloxthumb_snapshot).',
    inputSchema: {
      type: 'object',
      required: ['title', 'concept'],
      properties: {
        title: { type: 'string', description: 'Headline, 2-3 short words. Put [brackets] around a word to give it the accent color.' },
        concept: { type: 'string', description: 'One sentence: what the player does, where, against whom. Example: "escape a haunted school chased by a monster".' },
        format: { type: 'string', enum: FORMATS, description: 'thumb-16-9 (default), icon-1-1 for the game icon.' },
        world: { type: 'string', enum: ids(WORLD_TYPES), description: 'Scenery behind the hero.' },
        time: { type: 'string', enum: WORLD_TIMES },
        hero: {
          type: 'object',
          description: 'Only what you want to decide about the main character.',
          properties: { ...LOOK, skinColor: COLOR, hairColor: COLOR, eyeColor: COLOR, shirtColor: COLOR, shirtAccent: COLOR, pantsColor: COLOR, hatColor: COLOR, propColor: COLOR },
        },
        heroSide: { type: 'string', enum: ['right', 'left'], description: 'The title goes on the other side.' },
        creatures: { type: 'array', maxItems: 3, items: { type: 'string', enum: ids(CREATURE_TYPES) }, description: 'Pets next to the hero, or a monster looming behind. [] for none.' },
        creatureColor: { ...COLOR, description: 'Body color of the first creature, when it matters (e.g. a red dragon: #dc2626).' },
        textStyle: { type: 'string', enum: ids(TEXT_STYLE_PRESETS) },
        titleColor: { ...COLOR, description: 'Whole title in this color. Leave out to use the two colors of textStyle.' },
        badge: { type: 'string', description: 'Short label above the title, e.g. "UPDATE 2" or "NEW". Leave out if there is nothing true to say.' },
        badgeColor: COLOR,
        tagline: { type: 'string', description: 'Optional small line under the title. Most covers are better without.' },
        vfx: { type: 'array', maxItems: 2, items: { type: 'string', enum: ids(VFX_TYPES) } },
        robloxUser: { type: 'string', description: 'Roblox username: the hero takes its skin, shirt and pants colors.' },
        backgroundImage: { type: 'string', description: 'Path of a real screenshot to use instead of a generated world.' },
        heroImage: { type: 'string', description: 'Path of a transparent PNG to use instead of the 3D character.' },
        seed: { type: 'number', description: 'Another number gives another arrangement of the same world.' },
      },
    },
  },
  {
    name: 'bloxthumb_get_guide',
    description:
      'The short manual: how to work, what makes a good cover, units, and how to fix each defect. Read it once.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_list_catalog',
    description:
      'Every valid name: worlds, creatures, poses, outfits, hats, props, expressions, text styles, fonts, effects, shapes, frames, color grades, slots, and the properties of each layer type.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'bloxthumb_get_scene',
    description:
      'Read the active thumbnail scene (canvas size, colorGrade, every layer) plus live renderer status and layout audit with REAL tight pixel visualBounds.',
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
      'Find layout defects (cut or hidden subject, covered text or prop, particles over the title, low contrast, Roblox UI corners) using REAL tight pixel visualBounds (measured from live canvas alpha channel when browser is connected). Returns score (0-100), 16x9 ASCII visualGrid, exact visualBounds vs outer box for every layer, and actionable overlap/clipping warnings.',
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
      'Older layout scaffold around an official avatar picture on a plain gradient, with no scenery. For a new cover use bloxthumb_create_cover instead.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        format: { type: 'string', enum: FORMATS, default: 'thumb-16-9' },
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
        preset: { type: 'string', enum: FORMATS },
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
        preset: { type: 'string', enum: FORMATS },
        width: { type: 'number' },
        height: { type: 'number' },
        reflow: { type: 'boolean', default: true },
      },
    },
  },
  {
    name: 'bloxthumb_add_layer',
    description:
      'Add one layer. world3d = generated 3D scenery {world, time, seed}; creature3d = 3D pet or monster {creature}; rig3d = Roblox character; text, badge, image, model3d, shape, frame, vfx, code (SVG/HTML). Property names per type: bloxthumb_list_catalog. New layers go to the right depth by themselves.',
    inputSchema: {
      type: 'object',
      required: ['type'],
      properties: {
        type: { type: 'string', enum: Object.keys(LAYER_FIELD_GUIDE) },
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
        layerProps: { type: 'object', description: 'Optional overrides (skinColor, shirtColor, shirtAccent, pantsColor, hatColor, propColor, yaw in radians -0.6..0.6, zoom, strokeWidth, rimLightColor, x, y, width, height).' },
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
        yaw: { type: 'number', description: 'Radians: 0 faces the viewer, good values are -0.6..0.6.' },
        pitch: { type: 'number' },
        roll: { type: 'number' },
        zoom: { type: 'number' },
      },
    },
  },
  {
    name: 'bloxthumb_update_layer',
    description: 'Change some properties of one layer, e.g. {"id":"title","patch":{"text":"PET\\n[WORLD]","fontSize":220}}. Answers with notes when a name or a value was wrong.',
    inputSchema: {
      type: 'object',
      required: ['id', 'patch'],
      properties: {
        id: { type: 'string' },
        patch: { type: 'object', description: 'Only the properties to change. yaw/pitch/roll are radians, 0 faces the viewer.' },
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
      'Take a picture of the canvas and look at it. withGuides:false shows the clean cover, as players see it; the default draws boxes around the real pixels, rulers and the Roblox safe zones. Opens a hidden browser when no studio tab is open.',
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
