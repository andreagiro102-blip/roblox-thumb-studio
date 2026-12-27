# BloxThumb Studio: playbook for agents

Makes Roblox thumbnails and game icons. Work through the MCP server (`node server/mcp.js`, 27 tools) or the CLI (`node cli.js help`).
Both start the studio by themselves if it is not running, and draw in a hidden Chrome when no tab is open.

## The short way

1. `bloxthumb_create_cover { "title": "VOLCANO ESCAPE", "concept": "obby where you run from rising lava" }`
   builds the whole cover and returns a picture. Everything else is optional: `world`, `time`, `hero { pose, expression, outfit, hair, hat, rightProp, skinColor, hairColor, shirtColor, pantsColor }`, `creatures`, `creatureColor`, `textStyle`, `titleColor`, `badge`, `format`, `heroSide`, `robloxUser`, `backgroundImage`, `seed`.
2. **Look at the picture.** Fix only what is wrong with `bloxthumb_update_layer`, `bloxthumb_pose_character` or `bloxthumb_batch_edit`. The layers are called `world`, `fade`, `fx-1`, `creature-1`, `hero`, `badge`, `title`, `tagline`.
3. `bloxthumb_render_preview { "withGuides": false }`, look again. One or two rounds are enough.
4. `bloxthumb_export_thumbnail`. For the icon, call `bloxthumb_set_format { "preset": "icon-1-1" }` first.

If the user already put something on the canvas (`bloxthumb_get_scene`), build around it instead: `create_cover` replaces the scene (`bloxthumb_snapshot { "action": "undo" }` brings it back).
A real screenshot of the game beats any generated world: pass its path as `backgroundImage`.

## What makes a cover work
Players see it about 300 px wide, among many others.
- One subject, large (75-100% of the height), face visible, opposite the title.
- 2-3 words on two lines, 40-50% of the width.
- Hero, background and title in different colors.
- Light, shadows and bright edges on the hero come from the world. Leave `strokeWidth` and `rimLightSize` at 0: thick outlines and glows look cheap.
- A pose that shows the action: `running`, `reach` (hand towards the viewer), `hero-slash`, `flying-kick`, `power-up`, `victory-jump`.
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
- `npm test` (10 s, or 90 s without a graphics card), `npm run build`. Tests use their own data folder and never touch your scenes.
