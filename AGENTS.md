# BloxThumb Studio v2 — AI Agent Instructions

This repository is an interactive, layer-based **Roblox Thumbnail & GFX Studio** built on Three.js WebGL 3D scenes, real 3D Roblox Avatar renders, 3D-extruded typography, and cinematic VFX.

## Live Editing Workflow (Hot-Reload)
When asked to design or modify a Roblox thumbnail:
1. Edit **`thumbnails/active.scene.json`** directly.
2. When BloxThumb Studio is running (`npm run dev` or `npm start`), saving `thumbnails/active.scene.json` hot-reloads the interactive canvas immediately via SSE (`/api/workspace/watch`).
3. Every layer you create is automatically selectable, draggable, resizable, rotatable, and editable by the user on the canvas.

## Scene v2 Schema (`thumbnails/active.scene.json`)
```json
{
  "version": 2,
  "name": "Cyber Blade Battlegrounds",
  "width": 1920,
  "height": 1080,
  "background": { "type": "gradient", "color": "#060916", "gradient": "..." },
  "layers": [ ...bottom to top... ]
}
```

### Layer Types
- `three3d`: Real WebGL 3D Roblox studio environment (`scenePreset`: `"cyber-arena" | "floating-island" | "volcano-boss" | "neon-obby" | "treasure-vault"`, `accentColor`, `secondaryColor`, `skyColor`, `cameraAngle`, `cameraHeight`, `cameraDistance`, `fov`, `exposure`, `seed`).
- `image`: Real 3D Roblox Avatar (`robloxUser`, `robloxType`: `"full" | "bust" | "headshot"`) OR custom PNG (`src`), plus `rimLightColor`, `rimLightSize`, `brightness`, `contrast`, `saturate`, `strokeWidth`, `flipX`.
- `text`: Multi-layer 3D-extruded GFX typography (`text`, `fontFamily`, `fontSize`, `fillStart`, `fillMid`, `fillEnd`, `strokeColor`, `strokeWidth`, `extrudeDepth`, `extrudeColor`, `skewX`, `glowColor`, `glowBlur`).
- `badge`: Stylized pill/slanted/ribbon badge (`text`, `badgeStyle`, `bgStart`, `bgEnd`, `textColor`, `borderColor`, `borderWidth`, `fontSize`).
- `vfx`: Procedural FX (`fxType`: `"glow-orb" | "sunburst" | "speedlines" | "embers" | "lightning" | "bokeh" | "lens-flare" | "vignette"`, `color`, `secondaryColor`, `intensity`, `count`, `seed`, `blendMode`).
- `code`: Custom bespoke HTML/CSS layer (`html`, `css`) positioned as a normal resizable/draggable layer.
