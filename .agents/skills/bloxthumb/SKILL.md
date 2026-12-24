---
name: bloxthumb
description: Make, edit, review or export Roblox thumbnails and game icons with BloxThumb Studio (MCP tools bloxthumb_* or node cli.js). Use for any request about a Roblox cover, thumbnail or icon.
---

# Roblox covers with BloxThumb

1. New cover: `bloxthumb_create_cover { title, concept }`. The title is 2-3 words; the concept says what the player does and where. Add `world`, `hero`, `creatures`, `badge` only when you want to decide them. With a real screenshot, pass `backgroundImage`.
   If the canvas already holds the user's work (`bloxthumb_get_scene`), edit that instead of replacing it.
2. Look at the picture that comes back. Ask yourself: at 300 px wide, is it clear in one second what the game is? Is the face visible? Is the title readable?
3. Fix with `bloxthumb_update_layer`, `bloxthumb_pose_character`, `bloxthumb_batch_edit`. Read `notes` and `issues` in every answer. Angles `yaw/pitch/roll` are radians.
4. `bloxthumb_render_preview { "withGuides": false }`, then `bloxthumb_export_thumbnail`.

No MCP? `node cli.js cover "TITLE" --concept "..." --export name`.
Audit codes, units and layer names: `AGENTS.md` in the repository.
