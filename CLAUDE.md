# CLAUDE.md — BloxThumb Studio v7.1 AI Agent Instructions

See `AGENTS.md` and `.claude/skills/bloxthumb/SKILL.md` for the complete orientation playbook.

## Fast Start for Claude Code
1. Connect via `.mcp.json` (already included in repo root) or run `node cli.js guide`.
2. **Always orient first**: call `bloxthumb_get_guide` or `bloxthumb_get_scene` to check live browser renderer connection, canvas size, and existing layers.
3. **Stage visuals & poseable 3D characters**:
   - Add & pose articulated 3D Roblox characters (`rig3d`): `bloxthumb_add_character` & `bloxthumb_pose_character` (12 poses, per-joint angles, expressions, outfits, hats, props, live Roblox username color sync).
   - Load local screenshots/AI renders (`bloxthumb_add_image_file`), external `.GLB`/`.OBJ` models (`bloxthumb_add_model_file`), official Roblox avatars/assets (`bloxthumb_fetch_roblox_avatar` / `bloxthumb_fetch_roblox_asset`), or custom SVG/HTML (`code` layer).
   - Compose Pro 3D extruded typography, badges, readability fade frames (always behind text!), 22 VFX, and 12 color grades via `bloxthumb_compose_scene` or `bloxthumb_batch_edit`.
4. **Inspect real pixel `visualBounds` + guided vision**: call `bloxthumb_audit_scene` (includes 16×9 ASCII `visualGrid` and real pixel bounds) + `bloxthumb_render_preview({ withGuides: true })` to see tight solid boxes around visible ink, pixel rulers, and Roblox Discover safe zones.
5. **Refine surgically & export**: align elements by real visible pixel edges using `bloxthumb_align_layer({ id, relativeTo, relation, gap })`, run `bloxthumb_autofix_scene`, verify clean artwork (`withGuides: false`), and export full-res PNG/JPG via `bloxthumb_export_thumbnail`.
