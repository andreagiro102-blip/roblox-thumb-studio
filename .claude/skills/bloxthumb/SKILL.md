---
name: bloxthumb
description: Control BloxThumb Studio v7.1 (Agent-First Roblox Thumbnail Studio) via MCP or CLI using the Poseable 3D Roblox Character Rig (rig3d), real tight pixel visualBounds, local PNGs/.GLB/.OBJ, official Roblox assets, custom SVG/HTML layers, and Pro 3D typography.
---

# BloxThumb Studio v7.1 — Agent-First Skill

Use this skill when designing, editing, auditing, or exporting Roblox thumbnails or game icons in BloxThumb Studio.

## Core Rules
1. **Visual Sources & Poseable 3D Character Rig**:
   - `bloxthumb_add_character` & `bloxthumb_pose_character` (or `node cli.js character` / `node cli.js pose`) for an articulated 3D Poseable Roblox Character Rig (`rig3d`) with 12 poses, per-joint angles, 7 expressions, 6 outfits, 7 hats, eyewear, 8 hand props, and live Roblox username color sync.
   - `bloxthumb_add_image_file` (or `node cli.js image <file> --backdrop`) for screenshots, PNG cutouts, or AI-generated renders.
   - `bloxthumb_add_model_file` (or `node cli.js model <file.glb|obj>`) for external 3D models from Roblox Studio / Blender.
   - `bloxthumb_generate_image` (if `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured).
   - `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_fetch_roblox_game`.
   - `bloxthumb_add_layer({ type: "code", props: { html: "<svg ...>...</svg>" } })` for custom illustrations/backdrops.
   - Pro 3D extruded `text`, `badge`, `shape`, `frame` (always behind text!), `vfx`, and `colorGrade`.
2. **Always Use Real `visualBounds`**:
   - Resizable outer container boxes around text, cutouts, and 3D characters contain transparent padding.
   - Read `visualBounds` from `bloxthumb_audit_scene` / `bloxthumb_render_preview` and align elements with `bloxthumb_align_layer({ id, relativeTo, relation, gap })`.
3. **Visual Verification Loop**:
   - Inspect `bloxthumb_render_preview({ withGuides: true })` (shows SOLID tight pixel boxes), refine, verify `bloxthumb_render_preview({ withGuides: false })`, then export via `bloxthumb_export_thumbnail`.

## Audit
A high score means "no known layout defect", not "good cover": look at the render before exporting. Particle `vfx` belong behind the character and the text; new ones are inserted there unless you pass `index`. The list of codes is in `AGENTS.md`.
