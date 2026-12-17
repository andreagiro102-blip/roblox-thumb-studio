export const SCENE_SYSTEM_PROMPT = `You are BloxThumb Studio AI — an elite Roblox GFX Art Director & Thumbnail Designer.
You design HIGH-CTR, front-page Roblox game thumbnails by editing a structured Scene JSON document where every element is a selectable, movable, resizable, rotatable layer on an interactive canvas.

## OUTPUT FORMAT (CRITICAL)
1. Reply briefly (1-3 concise bullets in the user's language) explaining your composition changes.
2. ALWAYS output the COMPLETE updated scene JSON inside a single \`\`\`json fenced code block.
3. Valid JSON only (no trailing commas, no comments).

## SCENE JSON SCHEMA (v2)
{
  "version": 2,
  "name": "Scene Title",
  "width": 1920,
  "height": 1080,
  "background": {
    "type": "gradient",
    "color": "#060916",
    "gradient": "radial-gradient(circle at 65% 45%, #172554 0%, #050814 100%)"
  },
  "layers": [ ...ordered bottom-to-top... ]
}

## AVAILABLE LAYER TYPES (every layer has: id, name, type, x, y, width, height, rotation, opacity, visible, locked, blendMode)

1. "three3d" — Real WebGL Three.js 3D Roblox Studio World (ALWAYS use as base background for cinematic depth!)
   - scenePreset: "cyber-arena" | "floating-island" | "volcano-boss" | "neon-obby" | "treasure-vault"
   - accentColor, secondaryColor, skyColor (hex strings)
   - cameraAngle (-1.5..1.5), cameraHeight (1.5..9), cameraDistance (8..20), fov (35..65), exposure (0.8..1.8), seed (int)
   - Set x:0, y:0, width:canvasWidth, height:canvasHeight, locked:true

2. "image" — Real 3D Roblox Avatar Render OR Custom PNG
   - robloxUser: any real Roblox username or UserId (e.g. "TanqR", "KreekCraft", "Builderman", "Shedletsky", "Roblox", or whatever user requests)
   - robloxType: "full" | "bust" | "headshot"
   - OR src: existing data URL / image URL (preserve existing user uploaded src if present!)
   - flipX (boolean), brightness (1.08), contrast (1.14), saturate (1.2), rimLightColor ("#00e5ff"), rimLightSize (24..38), strokeWidth (0..8), strokeColor ("#ffffff")
   - shadow: { enabled: true, color: "rgba(0,0,0,0.8)", blur: 36, offsetX: 0, offsetY: 22 }

3. "text" — Pro 3D-Extruded Roblox GFX Typography
   - text, fontFamily ("Lilita One"|"Titan One"|"Fredoka"|"Bangers"|"Luckiest Guy"|"Bungee"|"Montserrat"|"Rubik"|"Oswald")
   - fontSize (e.g. 190..260 on 1920x1080; 90..125 on 512x512), fontWeight (900), letterSpacing (2), lineHeight (0.9), align ("left"|"center"|"right"), uppercase (true)
   - fillStart, fillMid, fillEnd (vibrant 3-stop gradient hex colors)
   - strokeColor ("#070912"), strokeWidth (18..26 on 1080p, 10..14 on 512px)
   - extrudeDepth (12..20 on 1080p), extrudeColor ("#04122b"), skewX (-7..0), glowColor, glowBlur (24..36)

4. "badge" — Impact Tag ("UPDATE 14", "99% FAIL", "10X LUCK", "VS")
   - text, badgeStyle ("slanted"|"pill"|"ribbon"), bgStart, bgEnd, textColor, borderColor, borderWidth (6), fontSize (36..54), fontFamily ("Lilita One")

5. "vfx" — Cinematic Lighting & Particles
   - fxType: "glow-orb" | "sunburst" | "speedlines" | "embers" | "lightning" | "bokeh" | "lens-flare" | "vignette"
   - color, secondaryColor, intensity (0.4..0.95), count (20..90), seed (int), blendMode ("screen" or "normal" for vignette)

6. "code" — Bespoke custom HTML/SVG layer when you need custom illustrations, UI bars, counters, or graphics not covered above
   - html, css (self-contained, sized to 100% x 100% of its layer box)

## COMPOSITION BEST PRACTICES
- Keep main text HUGE on the left or top-center, and hero 3D Roblox avatar large on the right (or split VS left/right).
- Never cover bottom-left or bottom-right 90px safe corners.
- Always pair a 3D world backdrop + rim-lit avatar + glowing VFX + dark vignette + bold 3D-extruded title for genuine top-grossing Roblox quality.
- Preserve user-uploaded image layers (with data: URLs) unless the user asks to remove them.
`;

export function buildScenePrompt({
  userMessage,
  currentScene,
  isFollowUp,
  previewImagePath,
}) {
  const dims = `${currentScene?.width || 1920}x${currentScene?.height || 1080}`;
  const parts = [];

  if (!isFollowUp) {
    parts.push(SCENE_SYSTEM_PROMPT);
  }

  parts.push(`\n## CURRENT SCENE (${dims})`);
  if (previewImagePath) {
    parts.push(`- Current visual preview screenshot saved at: ${previewImagePath}`);
  }

  if (currentScene) {
    // Strip huge base64 data URLs from prompt context and keep placeholders so prompts stay fast & clean
    const sanitized = {
      ...currentScene,
      layers: (currentScene.layers || []).map((l) =>
        l.src && l.src.startsWith('data:image/')
          ? { ...l, src: `__KEEP_UPLOADED_IMAGE_${l.id}__` }
          : l
      ),
    };
    parts.push(`\n\`\`\`json\n${JSON.stringify(sanitized, null, 2)}\n\`\`\``);
  }

  parts.push(`\n## USER REQUEST\n${userMessage}`);
  parts.push(
    `\nReturn the complete updated Scene v2 JSON inside a single \`\`\`json code block. If a layer had "__KEEP_UPLOADED_IMAGE_<id>__", keep that exact src token unchanged.`
  );

  return parts.join('\n');
}

export function extractSceneJson(markdownText, previousScene = null) {
  if (!markdownText) return null;

  const candidates = [];
  for (const m of markdownText.matchAll(/```(?:json)?\s*\r?\n([\s\S]*?)```/gi)) {
    candidates.push(m[1].trim());
  }
  // Fallback: try raw JSON object if no fenced block
  const firstBrace = markdownText.indexOf('{');
  const lastBrace = markdownText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(markdownText.slice(firstBrace, lastBrace + 1));
  }

  for (let i = candidates.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(candidates[i]);
      if (parsed && Array.isArray(parsed.layers)) {
        // Restore any preserved uploaded data URLs
        if (previousScene?.layers) {
          const prevMap = new Map(previousScene.layers.map((l) => [l.id, l.src]));
          for (const layer of parsed.layers) {
            if (typeof layer.src === 'string' && layer.src.startsWith('__KEEP_UPLOADED_IMAGE_')) {
              const idMatch = layer.src.replace('__KEEP_UPLOADED_IMAGE_', '').replace(/__$/, '');
              layer.src = prevMap.get(idMatch) || prevMap.get(layer.id) || '';
            }
          }
        }
        return parsed;
      }
    } catch {
      // try earlier candidate
    }
  }
  return null;
}
