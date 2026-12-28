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

const idsOf = (list) => list.map((item) => item.id).join(', ');

export const SERVER_INSTRUCTIONS = `BloxThumb Studio makes Roblox thumbnails and game icons.
New cover: call bloxthumb_create_cover with a title and one sentence about the game. It returns a picture. LOOK at it, change only what is wrong with bloxthumb_update_layer / bloxthumb_pose_character / bloxthumb_batch_edit, look again with bloxthumb_render_preview {"withGuides":false}, then bloxthumb_export_thumbnail.
Do not draw the background or the characters yourself with SVG: the 3D world, hero and creatures look better.
If the user has a real screenshot of the game, pass its path as backgroundImage.`;

export const AGENT_GUIDE = `# BloxThumb: how to make a good cover

1. bloxthumb_create_cover {"title":"VOLCANO ESCAPE","concept":"obby where you run from rising lava"}
   The concept says who the hero is, what they do, where and against whom: its words choose world, clothes, pose and creatures.
   Everything else is optional: add world, hero or creatures only when the user asked for something precise.
2. Look at the picture. Read "choices", "notes" and "issues". If it is good, go to 4. Fix only what you see:
   - wrong place (do this first): bloxthumb_create_cover again with "world":"jungle". Clothes, colors and lettering follow the place
   - too dark, or things in the way: bloxthumb_update_layer {"id":"world","patch":{"time":"day"}} or {"seed":12}
   - wrong action or clothes: bloxthumb_pose_character {"id":"hero","pose":"running","outfit":"armor","hat":"none","rightProp":"sword"}
   - face hidden or turned away: bloxthumb_pose_character {"id":"hero","pose":"wave","yaw":0}
   - hero the same color as the background: bloxthumb_update_layer {"id":"hero","patch":{"shirtColor":"#ff3d5e"}}
   - wrong creature: bloxthumb_update_layer {"id":"creature-1","patch":{"creature":"dino"}}, or bloxthumb_remove_layer {"id":"creature-1"}
   - title long or hard to read: bloxthumb_update_layer {"id":"title","patch":{"text":"VOLCANO\\n[ESCAPE]","textStyle":"comic-yellow"}}
   - several of these: one bloxthumb_batch_edit
   - almost everything is wrong: bloxthumb_create_cover again, with world, hero and creatures written out
3. bloxthumb_render_preview {"withGuides":false}: look again. One or two rounds are enough.
4. bloxthumb_export_thumbnail {"filename":"volcano-escape"}. For the game icon, bloxthumb_set_format {"preset":"icon-1-1"} first.

What works at the size players see it (about 300 px wide):
- one subject, large (75-100% of the height), face visible, on the side opposite to the title
- title of 2-3 words on two lines, 40-50% of the width, with a color that is not in the background
- a badge only when it says something true. No fake numbers, prices or "FREE ROBUX"
- hero and background in different colors
- light, shadows and edges come from the world: leave strokeWidth and rimLightSize at 0, thick outlines look cheap
- a pose that tells the action: running, reach (hand towards the viewer), hero-slash, aim, power-kick, power-up, victory-jump

Units and rules:
- Canvas pixels, origin top left. layers[0] is the back, the last one is the front. New layers find their own depth.
- yaw, pitch, roll are RADIANS; yaw 0 faces the viewer, keep it in -0.6..0.6. Joints are degrees.
- x, y, width, height describe a box with empty margins; visualBounds are the pixels really drawn. To place things next to each other use bloxthumb_align_layer with relativeTo, relation, gap.
- Line break in a text: \\n. Accent color for a word: [WORD].
- "notes" in an answer means that a name or a value was corrected or ignored: read it.
- Keep the bottom corners free: Roblox puts its own labels there.
- Undo: bloxthumb_snapshot {"action":"undo"}.

Names (a wrong one is corrected or ignored, and "notes" lists the valid ones):
- world: ${idsOf(WORLD_TYPES)}
- creature: ${idsOf(CREATURE_TYPES)}
- pose: ${idsOf(CHARACTER_POSE_PRESETS)}
- expression: ${idsOf(CHARACTER_EXPRESSIONS)}
- outfit: ${idsOf(CHARACTER_OUTFITS)}
- hat: ${idsOf(CHARACTER_HATS)}
- hair: ${idsOf(CHARACTER_HAIR)}
- rightProp, leftProp: ${idsOf(CHARACTER_PROPS)}
- textStyle: ${idsOf(TEXT_STYLE_PRESETS)}
Everything else: bloxthumb_list_catalog.`;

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
