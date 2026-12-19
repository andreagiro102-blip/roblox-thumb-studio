# CLAUDE.md — BloxThumb Studio AI Agent Instructions

See `AGENTS.md` and `.claude/skills/bloxthumb/SKILL.md` for the complete orientation playbook.

## Fast Start for Claude Code
1. Connect via `.mcp.json` (already included in repo root) or run `node cli.js guide`.
2. **Always orient first**: call `bloxthumb_get_guide` (or `bloxthumb_get_scene`) to check live browser renderer connection & canvas size.
3. **Build in 1 call**: call `bloxthumb_compose_scene` (`layout`, `world`, `title`, `badge`, `heroUser`, `prop3d`, `robloxAssetId`, `colorGrade`) instead of manually computing raw coordinates from scratch.
4. **Inspect visually with ASCII grid + spatial guides**: call `bloxthumb_audit_scene` (includes 16×9 ASCII `visualGrid`) + `bloxthumb_render_preview({ withGuides: true })` to see pixel rulers, safe zones, and `[z:N] layer-id (x,y WxH)` bounding boxes right on the real Three.js render.
5. **Refine atomically**: use `bloxthumb_batch_edit`, `bloxthumb_add_3d_prop`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_align_layer` (with semantic `slot`), or `bloxthumb_autofix_scene`, then verify clean preview (`withGuides: false`) and export via `bloxthumb_export_thumbnail`.
