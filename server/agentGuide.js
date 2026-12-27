/** The manual for agents. Short on purpose: a small model reads all of it, or none. */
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
  FRAME_TYPES,
  ICONIC_ROBLOX_ASSETS,
  LAYER_FIELD_GUIDE,
  PRESETS,
  SEMANTIC_SLOTS,
  SHAPE_TYPES,
  TEXT_STYLE_PRESETS,
  VFX_TYPES,
  WORLD_TIMES,
  WORLD_TYPES,
} from '../shared/sceneCore.js';

export const SERVER_INSTRUCTIONS = `BloxThumb Studio makes Roblox thumbnails and game icons.
New cover: call bloxthumb_create_cover with a title and one sentence about the game. It returns a picture. LOOK at it, change what is wrong with bloxthumb_update_layer / bloxthumb_pose_character / bloxthumb_batch_edit, look again with bloxthumb_render_preview {"withGuides":false}, then bloxthumb_export_thumbnail.
Do not draw the background or the characters yourself with SVG: the 3D world, hero and creatures look better.
If the user has a real screenshot of the game, pass its path as backgroundImage.`;

export const AGENT_GUIDE = `# BloxThumb: how to make a good cover

1. bloxthumb_create_cover {"title":"VOLCANO ESCAPE","concept":"obby where you run from rising lava"}
   Everything else is optional. Decide what matters (world, hero pose and hat, creatures) and leave the rest out.
2. Look at the returned picture and read "issues". Fix only what is wrong:
   - text: bloxthumb_update_layer {"id":"title","patch":{"text":"VOLCANO\\n[ESCAPE]","fontSize":240}}
   - hero: bloxthumb_pose_character {"id":"hero","pose":"running","expression":"shocked"}
   - other scenery: bloxthumb_update_layer {"id":"world","patch":{"world":"jungle","time":"sunset","seed":12}}
   - several things at once: bloxthumb_batch_edit
3. bloxthumb_render_preview {"withGuides":false}: look again. One or two rounds are enough.
4. bloxthumb_export_thumbnail {"filename":"volcano-escape"}. For the game icon, bloxthumb_set_format {"preset":"icon-1-1"} first.

What works at the size players see it (about 300 px wide):
- one subject, large (75-100% of the height), face visible, on the side opposite to the title
- title of 2-3 words on two lines, 40-50% of the width, with a color that is not in the background
- a badge only when it says something true. No fake numbers, prices or "FREE ROBUX"
- hero and background in different colors
- light, shadows and edges come from the world: leave strokeWidth and rimLightSize at 0, thick outlines look cheap
- a pose that tells the action: running, reach (hand towards the viewer), hero-slash, flying-kick, power-up, victory-jump

Units and rules:
- Canvas pixels, origin top left. layers[0] is the back, the last one is the front. New layers find their own depth.
- yaw, pitch, roll are RADIANS; yaw 0 faces the viewer, keep it in -0.6..0.6. Joints are degrees.
- x, y, width, height describe a box with empty margins; visualBounds are the pixels really drawn. To place things next to each other use bloxthumb_align_layer with relativeTo, relation, gap.
- Line break in a text: \\n. Accent color for a word: [WORD].
- "notes" in an answer means that a name or a value was corrected or ignored: read it.
- Keep the bottom corners free: Roblox puts its own labels there.
- Undo: bloxthumb_snapshot {"action":"undo"}.
All valid names: bloxthumb_list_catalog.`;

const named = (list) => Object.fromEntries(list.map((item) => [item.id, item.label]));
const ids = (list) => list.map((item) => item.id);

/** Names only: the full catalog, with the colors and joints of every preset, costs a small model 6000 tokens. */
export function compactCatalog() {
  return {
    worlds: named(WORLD_TYPES),
    times: WORLD_TIMES,
    creatures: named(CREATURE_TYPES),
    poses: named(CHARACTER_POSE_PRESETS),
    expressions: ids(CHARACTER_EXPRESSIONS),
    outfits: ids(CHARACTER_OUTFITS),
    hair: ids(CHARACTER_HAIR),
    hats: ids(CHARACTER_HATS),
    eyewear: ids(CHARACTER_EYEWEAR),
    props: ids(CHARACTER_PROPS),
    textStyles: ids(TEXT_STYLE_PRESETS),
    fonts: FONTS,
    vfx: ids(VFX_TYPES),
    shapes: ids(SHAPE_TYPES),
    frames: ids(FRAME_TYPES),
    colorGrades: ids(COLOR_GRADE_PRESETS),
    slots: SEMANTIC_SLOTS,
    formats: Object.fromEntries(PRESETS.map((p) => [p.id, `${p.width}x${p.height}`])),
    robloxItems: Object.fromEntries(ICONIC_ROBLOX_ASSETS.map((a) => [a.slug, a.label])),
    layerTypes: Object.fromEntries(Object.entries(LAYER_FIELD_GUIDE).map(([type, info]) => [type, { purpose: info.purpose, props: info.keyProps }])),
  };
}
