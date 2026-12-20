---
name: bloxthumb
description: Control BloxThumb Studio v7 (Agent-First Roblox Thumbnail Studio) via MCP or CLI using real tight pixel visualBounds, local PNGs/.GLB/.OBJ, official Roblox assets, custom SVG/HTML layers, and Pro 3D typography.
---

# BloxThumb Studio v7 — Agent-First Skill

Use this skill when designing, editing, auditing, or exporting Roblox thumbnails or game icons in BloxThumb Studio.

## Core Rules
1. **No Pre-Made 3D Procedural Models**: Never assume built-in 3D worlds, props, or rigged avatars exist. Use:
   - `bloxthumb_add_image_file` (or `node cli.js image <file> --backdrop`) for screenshots, PNG cutouts, or AI-generated renders.
   - `bloxthumb_add_model_file` (or `node cli.js model <file.glb|obj>`) for external 3D models from Roblox Studio / Blender.
   - `bloxthumb_generate_image` (if `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured).
   - `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_fetch_roblox_game`.
   - `bloxthumb_add_layer({ type: "code", props: { html: "<svg ...>...</svg>" } })` for custom illustrations/backdrops.
   - Pro 3D extruded `text`, `badge`, `shape`, `frame`, `vfx`, and `colorGrade`.
2. **Always Use Real `visualBounds`**:
   - Resizable outer container boxes around text and cutouts contain transparent padding.
   - Read `visualBounds` from `bloxthumb_audit_scene` / `bloxthumb_render_preview` and align elements with `bloxthumb_align_layer({ id, relativeTo, relation, gap })`.
3. **Visual Verification Loop**:
   - Inspect `bloxthumb_render_preview({ withGuides: true })` (shows SOLID tight pixel boxes), refine, verify `bloxthumb_render_preview({ withGuides: false })`, then export via `bloxthumb_export_thumbnail`.
