# BloxThumb Studio v7.1 — Agent-First Playbook

BloxThumb Studio is an **Agent-First** Roblox Thumbnail & Game Icon Studio.
Combine real visuals (Roblox Studio screenshots, AI-generated renders, custom SVG/HTML artwork, official Roblox avatars/assets, or external `.GLB`/`.OBJ` models) with our **Articulated 3D Poseable Roblox Character Rig (`rig3d`)**, **Pro 3D Extruded Roblox Typography**, **22 2D VFX**, and **12 Color Grading LUTs** — all aligned using **REAL pixel `visualBounds`**.

---

## 1. Real Visual Bounds Rule (CRITICAL!)

- Text layers, image cutouts, `rig3d` characters, and `.GLB`/`.OBJ` models live inside manually resizable outer boxes (`x, y, width, height`) that contain transparent padding.
- **NEVER judge spacing or alignment by the raw outer `box`!**
- Always read **`visualBounds`** (measured directly from the live canvas alpha channel!) returned by `bloxthumb_audit_scene`, `bloxthumb_get_scene`, and `bloxthumb_render_preview`.
- Use **`bloxthumb_align_layer`** with `relativeTo`, `relation` (`below | above | left-of | right-of | align-left | align-right | align-center-x | align-top | align-bottom | align-center-y`), and `gap` (px) to align elements by their **TRUE visible pixel edges**!

---

## 2. Recommended Agent-First Workflow

1. **Orient** — Call `bloxthumb_get_guide` or `bloxthumb_get_scene` to check `rendererConnected`, canvas size, existing user screenshots/layers, and current `visualBounds`.
2. **Stage Visuals & Poseable 3D Characters**:
   - Articulated 3D Poseable Roblox Character (`rig3d`): `bloxthumb_add_character` & `bloxthumb_pose_character` (12 dynamic poses, per-joint degree overrides, 7 facial expressions, 6 outfits, 7 hats, eyewear, 8 hand props, live Roblox username color sync!)
   - Local screenshot / PNG / AI-generated render from disk: `bloxthumb_add_image_file({ filePath, asBackdrop: true })`
   - Built-in optional AI Image Gen (if `GEMINI_API_KEY` or `OPENAI_API_KEY` set): `bloxthumb_generate_image({ prompt, asBackdrop: true })`
   - External `.GLB`/`.GLTF`/`.OBJ` from Roblox Studio or Blender: `bloxthumb_add_model_file({ filePath, slot })`
   - Official Roblox Assets: `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_fetch_roblox_game`
   - Bespoke custom illustrations / themed backdrops: `bloxthumb_add_layer({ type: "code", props: { html: "<svg ...>...</svg>" } })`
3. **Add Typography & GFX** — Add Pro 3D extruded `text` ("le scritte" with warps, metallic/gold/lava/ice fills, sparkles, `[ACCENT]` highlighting), `badge`, readability `frame` (ALWAYS behind text!), HUD `shape`, 2D `vfx`, and `colorGrade` via `bloxthumb_batch_edit` or `bloxthumb_compose_scene`.
4. **Inspect Real Pixels & Align** — Call `bloxthumb_audit_scene` + `bloxthumb_render_preview({ withGuides: true })`. Guided screenshots draw **SOLID tight boxes around actual visible pixels** and return the exact `visualBounds` map. Stack titles/badges cleanly with `bloxthumb_align_layer({ id, relativeTo, relation, gap })`.
5. **Clean Verification & Export** — Inspect clean artwork with `bloxthumb_render_preview({ withGuides: false })`, save variants with `bloxthumb_snapshot`, and export full-res PNG/JPG with `bloxthumb_export_thumbnail`.

---

## 3. MCP Tools — 26 Tools (Server: `node server/mcp.js`)

- **Orientation & Real-Pixel Audit (5)**: `bloxthumb_get_guide`, `bloxthumb_list_catalog`, `bloxthumb_get_scene`, `bloxthumb_audit_scene`, `bloxthumb_autofix_scene`
- **Poseable 3D Character Rig (2)**: `bloxthumb_add_character`, `bloxthumb_pose_character`
- **Visual Sources (6)**: `bloxthumb_add_image_file`, `bloxthumb_add_model_file`, `bloxthumb_generate_image`, `bloxthumb_fetch_roblox_avatar`, `bloxthumb_fetch_roblox_asset`, `bloxthumb_fetch_roblox_game`
- **Composition & Precision Edits (10)**: `bloxthumb_compose_scene`, `bloxthumb_batch_edit`, `bloxthumb_add_layer`, `bloxthumb_update_layer`, `bloxthumb_align_layer` (supports `relativeTo`/`relation`/`gap` on real `visualBounds`!), `bloxthumb_remove_layer`, `bloxthumb_reorder_layer`, `bloxthumb_clear_scene`, `bloxthumb_set_scene`, `bloxthumb_set_format`
- **Variants, Guided Vision & Export (3)**: `bloxthumb_snapshot`, `bloxthumb_render_preview`, `bloxthumb_export_thumbnail`

---

## 4. Shell Agent CLI (`node cli.js`)

```bash
node cli.js guide
node cli.js image ./screenshot.png --backdrop
node cli.js character --pose victory-jump --expression excited --hat crown --prop sword --user TanqR --slot hero-right
node cli.js pose rig3d_id --pose hero-slash --mirror
node cli.js model ./asset.glb --slot hero-right
node cli.js avatar TanqR --slot hero-right --add
node cli.js layer align subtitle-id --rel title-id --relation below --gap 14
node cli.js audit
node cli.js render --guides --out .bloxthumb/guided.png
node cli.js export --name final-thumb --format png
```

## Reading the audit
The score starts at 100 and loses points for each known layout defect. It says the layout has no known defect, NOT that the cover is good or will be clicked: always look at the render too.

| Code | What to do |
| --- | --- |
| `SUBJECT_CLIPPED`, `LAYER_CONTENT_CUT` | Move the subject inside, or lower `zoom` / enlarge its box |
| `FACE_HIDDEN`, `PROP_COVERED` | Change pose or hand; move the label to a free corner |
| `TEXT_OVERLAPS_SUBJECT`, `TEXT_COLLISION` | `bloxthumb_align_layer` with `relation` and `gap` |
| `TEXT_COVERED` | The subject hides the letters: reorder it below them. New big subjects already land there unless you pass `index` |
| `VFX_OVER_TEXT`, `VFX_OVER_SUBJECT` | Reorder the effect below. New particle layers already land there unless you pass `index` |
| `LOW_TEXT_CONTRAST`, `TOO_MANY_WORDS` | Light fill + dark stroke; 2-4 words |

`bloxthumb_autofix_scene` keeps its changes only when the score does not drop.
