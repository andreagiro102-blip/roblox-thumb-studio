# BloxThumb Studio: playbook for agents

Makes Roblox thumbnails and game icons. Work through the MCP server (`node server/mcp.js`, 27 tools) or the CLI (`node cli.js help`).
Both start the studio by themselves if it is not running, and draw in a hidden Chrome when no tab is open.

## The short way

1. `bloxthumb_create_cover { "title": "VOLCANO ESCAPE", "concept": "obby where you run from rising lava" }`
   builds the whole cover and returns a picture. The concept says who the hero is, what they do, where and against whom: its words choose world, clothes, pose and creatures. **Start with only these two**: the program knows which place, clothes and enemies go together, and a `world` or `pose` chosen by hand often breaks the match. Add options for what the user asked for, or to fix what you saw: `world`, `time`, `hero { pose, expression, outfit, hair, hat, eyewear, rightProp, leftProp, skinColor, hairColor, shirtColor, pantsColor }`, `creatures`, `creatureColor`, `textStyle`, `titleColor`, `badge`, `format`, `heroSide`, `robloxUser`, `backgroundImage`, `seed`.
2. **Look at the picture.** If it is good, export it. Otherwise fix only what is wrong (table below). The layers are called `world`, `fade`, `fx-1`, `creature-1`, `hero`, `badge`, `title`, `tagline`.
3. `bloxthumb_render_preview { "withGuides": false }`, look again. One or two rounds are enough.
4. `bloxthumb_export_thumbnail`. For the icon, call `bloxthumb_set_format { "preset": "icon-1-1" }` first.

If the user already put something on the canvas (`bloxthumb_get_scene`), build around it instead: `create_cover` replaces the scene (`bloxthumb_snapshot { "action": "undo" }` brings it back).
A real screenshot of the game beats any generated world: pass its path as `backgroundImage`.

| You see | Do |
| --- | --- |
| Wrong place | `create_cover` again with `"world": "jungle"`: clothes, colors and lettering follow the place. Do this first |
| Too dark, or something in the way | `update_layer` on `world`: `"time": "day"` or another `"seed"` |
| Wrong action or clothes | `pose_character { "id": "hero", "pose": "running", "outfit": "armor", "hat": "none", "rightProp": "sword" }` |
| Face hidden or turned away | `pose_character { "id": "hero", "pose": "wave", "yaw": 0 }` |
| Hero the same color as the background | `update_layer` on `hero`: `"shirtColor": "#ff3d5e"` |
| Wrong or useless creature | `update_layer` on `creature-1`: `"creature": "dino"`, or `remove_layer` |
| Title long or hard to read | `update_layer` on `title`: shorter `"text": "RUN\n[NOW]"`, or `"textStyle": "comic-yellow"` |
| Creature in the way | Leave its place to the program: another `"creature"`, or `remove_layer`. If you do shrink it, keep `y + height` the same, or it floats in the air |
| Almost everything wrong | `create_cover` again, with `world`, `hero` and `creatures` written out |

## Names
A wrong name is corrected or ignored, and `notes` lists the valid ones. Everything else: `bloxthumb_list_catalog`.
- `world`: volcano, meadow, candy, haunted-hall, city-night, jungle, island, space, vault, dojo, arena, factory, shop-street, snow, sky-obby, racetrack, stadium, runway, farm, prison, wasteland, arcane
  (`wasteland` is the ruined city of the zombies, `city-night` the neon city of heists and superheroes, `haunted-hall` the horror place, `arcane` the school of magic)
- `creatures`: cat, dog, bunny, dragon, unicorn, slime, monster, ghost, robot, golem, zombie, dino, shark, car
- `pose`: hero-idle, point-left, point-right, shocked-omg, victory-jump, running, flex-rich, hero-slash, shrug, holding-two-hands, thinking, wave, reach, power-up, flying-kick, power-kick, aim, glam
- `expression`: happy, shocked, smug, cool, angry, excited, nervous
- `outfit`: jacket, hoodie, suit, engineer, armor, classic, apron, racer, jersey, overalls, prisoner, tactical, superhero, dress
- `hair`: none, messy, spiky, long, ponytail, bob
- `hat`: none, hard-hat, crown, headphones, cap, visor, ninja-mask, chef-hat, witch-hat, pirate-hat, straw-hat, police-cap, helmet
- `rightProp`: none, cash-stack, wrench, server-blade, sword, tablet, hammer, trophy, katana, pizza, flashlight, pickaxe, carrot, football, blaster, fishing-rod, fish, staff, microphone
- `textStyle`: gold-mythic, cyber-ice, lava-boss, emerald-cash, royal-anime, horror-blood, clean-white, bubblegum-pet, diamond-frost, toxic-slime, comic-yellow, pirate-sunset, obsidian-chrome, neon-vapor, tactical-steel, blood-moon

## What makes a cover work
Players see it about 300 px wide, among many others.
- One subject, large (75-100% of the height), face visible, opposite the title.
- 2-3 words on two lines, 40-50% of the width.
- Hero, background and title in different colors.
- Light, shadows and bright edges on the hero come from the world. Leave `strokeWidth` and `rimLightSize` at 0: thick outlines and glows look cheap.
- A pose that shows the action: `running`, `reach` (hand towards the viewer), `hero-slash`, `flying-kick`, `aim`, `power-kick`, `power-up`, `victory-jump`.
- Do not draw backgrounds or characters as SVG in a `code` layer: they look flat next to the 3D ones.
- Claim only what is true: no invented player counts, prices or free Robux.

## Units and traps
- `yaw`, `pitch`, `roll` are **radians**: 0 faces the viewer, stay within -0.6..0.6. `joints` are degrees.
- `x, y, width, height` are a box with empty margins. `visualBounds` (`ink` in MCP answers) are the pixels really drawn: align with `bloxthumb_align_layer { id, relativeTo, relation, gap }`, not by arithmetic on boxes.
- `layers[0]` is the back. New layers find their own depth unless you pass `index`.
- `notes` in an answer means a name, a unit or a value was corrected or ignored. Read it.
- `\n` breaks a line, `[WORD]` gives it the accent color.

## Tools
- **Whole cover**: `create_cover` · older scaffold without scenery: `compose_scene`
- **Look**: `render_preview`, `audit_scene`, `get_scene`, `autofix_scene`
- **Change**: `update_layer`, `pose_character`, `batch_edit`, `align_layer`, `reorder_layer`, `remove_layer`, `set_format`, `set_scene`, `clear_scene`
- **Add**: `add_layer` (`world3d`, `creature3d`, `text`, `badge`, `shape`, `frame`, `vfx`, `code`), `add_character`, `add_image_file`, `add_model_file`, `generate_image` (needs an API key), `fetch_roblox_avatar`, `fetch_roblox_asset`, `fetch_roblox_game`
- **Finish**: `export_thumbnail`, `snapshot` (save, load, undo, redo)
- **Names**: `get_guide`, `list_catalog`

All names start with `bloxthumb_`.

```bash
node cli.js cover "VOLCANO ESCAPE" --concept "obby where you run from lava" --export volcano
node cli.js pose hero --pose victory-jump --expression excited
node cli.js layer patch title --json '{"text":"VOLCANO\n[RUN]"}'
node cli.js render --out .bloxthumb/look.png
node cli.js audit
```

## Reading the audit
The score starts at 100 and loses points for each known defect. **It does not say that the cover is good**: look at the picture.

| Code | What to do |
| --- | --- |
| `BACK_TO_VIEWER`, `FACE_HIDDEN` | `yaw` near 0, or another pose |
| `TITLE_TOO_SMALL`, `SUBJECT_TOO_SMALL` | Enlarge: the title 40-50% of the width, the hero 75-100% of the height |
| `NO_BACKDROP` | Add a `world3d` layer or a screenshot |
| `SUBJECT_CLIPPED`, `LAYER_CONTENT_CUT` | Move the subject inside, or lower `zoom` / enlarge its box |
| `PROP_COVERED` | Change hand or pose; move the label to a free corner |
| `TEXT_OVERLAPS_SUBJECT`, `TEXT_COLLISION` | `align_layer` with `relation` and `gap` |
| `TEXT_COVERED` | The subject hides the letters: reorder it below them |
| `VFX_OVER_TEXT`, `VFX_OVER_SUBJECT` | Reorder the effect below |
| `LOW_TEXT_CONTRAST`, `TOO_MANY_WORDS` | Light fill and dark stroke; 2-4 words |

`bloxthumb_autofix_scene` keeps its changes only when the score does not drop.

## Working on this repository
- `shared/` is used by browser, server and tests: no DOM, no Node modules. Scene format and names: `sceneCore.js`, `worldCatalog.js`. Edits: `sceneOps.js`. Cleaning of wrong input: `layerInput.js`. Choices of a cover: `coverDirector.js`. Defects: `sceneAnalysis.js`.
- `server/` is the local bridge: `agentRoutes.js` (HTTP), `mcp.js` + `mcpTools.js` (MCP), `headless.js` (hidden Chrome).
- `src/engine/` draws: every layer type has one drawing function used both on screen and in exports.
- 3D is an average of many passes with moving lights and lens (`AccumulationPass.js`): soft shadows, depth of field and clean edges come from there. The world lights the subjects (`characterCanvas.js`) and takes their shadows (`stage.js`). While something is dragged `renderQueue.js` shows a draft.
- `node tests/browser/bench.mjs <folder> <briefs.json>` draws many covers at once: the quickest way to judge a change of look.
- `npm test` (about 10 s, or 2 minutes without a graphics card), `npm run build`. Tests use their own data folder and never touch your scenes.
