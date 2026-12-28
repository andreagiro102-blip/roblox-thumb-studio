---
name: bloxthumb
description: Make, edit, review or export Roblox thumbnails and game icons with BloxThumb Studio (MCP tools bloxthumb_* or node cli.js). Use for any request about a Roblox cover, thumbnail or icon.
---

# Roblox covers with BloxThumb

1. **Create**: `bloxthumb_create_cover { title, concept }`. The title is 2-3 words. The concept says who the hero is, what they do, where and against whom: its words choose world, clothes, pose and creatures. **Pass only these two the first time**: the program knows which place, clothes and enemies go together. Add `world`, `hero`, `creatures`, `badge` only when the user asked for something precise, or to fix what you saw. With a real screenshot, pass `backgroundImage`.
   If the canvas already holds the user's work (`bloxthumb_get_scene`), edit that instead of replacing it.
2. **Look** at the picture that comes back, as if it were 300 px wide. Is it clear in one second what the game is? Is the face visible? Is the title readable? If yes, go to 4.
3. **Fix only what you see**, then `bloxthumb_render_preview { "withGuides": false }` and look again. At most two rounds.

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

4. **Export**: `bloxthumb_export_thumbnail`. For the icon, `bloxthumb_set_format { "preset": "icon-1-1" }` first, and look again.

All tool names start with `bloxthumb_`. Valid names: `bloxthumb_get_guide`. Read `notes` and `issues` in every answer. `yaw/pitch/roll` are radians.
No MCP? The same with `node cli.js`: `cover "TITLE" --concept "..." --export name`, `layer patch hero --json '{"yaw":0}'` (update), `layer delete creature-1` (remove), `pose hero --pose wave`, `render --out look.png`, `format icon-1-1`, `export --name icon`. Names and options: `node cli.js help`.
Audit codes, units and layer names: `AGENTS.md` in the repository.
