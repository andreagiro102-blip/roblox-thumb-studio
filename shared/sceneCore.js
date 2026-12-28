import { planSquareIcon } from './iconReflow.js';
import { isSubjectLayer, moveBelow } from './layerOrder.js';
import { CREATURE_TYPES, WORLD_TIMES, WORLD_TYPES } from './worldCatalog.js';

export { CREATURE_TYPES, WORLD_TIMES, WORLD_TYPES };

export const PRESETS = [
  { id: 'thumb-16-9', label: 'Thumbnail 16:9', shortLabel: '1920×1080', width: 1920, height: 1080 },
  { id: 'icon-1-1', label: 'Game Icon 1:1', shortLabel: '512×512', width: 512, height: 512 },
  { id: 'banner-hd', label: 'Promo HD 16:9', shortLabel: '1280×720', width: 1280, height: 720 },
  { id: 'vertical-9-16', label: 'Vertical 9:16', shortLabel: '1080×1920', width: 1080, height: 1920 },
  { id: 'badge-150', label: 'Roblox Badge 1:1', shortLabel: '512×512', width: 512, height: 512 },
];

export const FONTS = [
  'Lilita One',
  'Titan One',
  'Fredoka',
  'Bangers',
  'Luckiest Guy',
  'Bungee',
  'Montserrat',
  'Rubik',
  'Oswald',
  'Creepster',
  'Russo One',
];

export const COLOR_GRADE_PRESETS = [
  { id: 'none', label: 'Naturale', contrast: 1, saturate: 1, vibrance: 0, brightness: 1, warmth: 0, vignette: 0, bloom: 0, chromatic: 0, grain: 0, shadowTint: '', highlightTint: '' },
  { id: 'vibrant-roblox', label: 'Roblox Front-Page', contrast: 1.09, saturate: 1.2, vibrance: 0.16, brightness: 1.03, warmth: 4, vignette: 0.18, bloom: 0.22, chromatic: 0, grain: 0, shadowTint: '#162044', highlightTint: '#fff5d6' },
  { id: 'anime-pop', label: 'Anime HDR Impact', contrast: 1.15, saturate: 1.28, vibrance: 0.22, brightness: 1.04, warmth: -2, vignette: 0.24, bloom: 0.34, chromatic: 0.28, grain: 0, shadowTint: '#231047', highlightTint: '#ffd6f5' },
  { id: 'cinematic-teal', label: 'Teal & Orange Pro', contrast: 1.13, saturate: 1.12, vibrance: 0.14, brightness: 1.0, warmth: 4, vignette: 0.3, bloom: 0.2, chromatic: 0.15, grain: 0.08, shadowTint: '#0c3547', highlightTint: '#ffb870' },
  { id: 'golden-hour', label: 'Golden Tycoon Glow', contrast: 1.08, saturate: 1.22, vibrance: 0.15, brightness: 1.05, warmth: 16, vignette: 0.18, bloom: 0.3, chromatic: 0, grain: 0, shadowTint: '#2b1a06', highlightTint: '#ffe88a' },
  { id: 'horror-cold', label: 'Horror Noir Cold', contrast: 1.22, saturate: 0.76, vibrance: -0.05, brightness: 0.92, warmth: -18, vignette: 0.52, bloom: 0.18, chromatic: 0.32, grain: 0.24, shadowTint: '#091529', highlightTint: '#94a3b8' },
  { id: 'cyber-neon', label: 'Cyber Neon Glow', contrast: 1.16, saturate: 1.3, vibrance: 0.2, brightness: 1.02, warmth: -10, vignette: 0.26, bloom: 0.38, chromatic: 0.35, grain: 0.05, shadowTint: '#0b183d', highlightTint: '#67e8f9' },
  { id: 'lava-inferno', label: 'Lava Boss Inferno', contrast: 1.18, saturate: 1.26, vibrance: 0.18, brightness: 1.01, warmth: 18, vignette: 0.32, bloom: 0.36, chromatic: 0.22, grain: 0.1, shadowTint: '#2d060a', highlightTint: '#fde047' },
  { id: 'pet-candy', label: 'Pet Sim Candy Pop', contrast: 1.06, saturate: 1.32, vibrance: 0.24, brightness: 1.07, warmth: 6, vignette: 0.1, bloom: 0.24, chromatic: 0, grain: 0, shadowTint: '#3b1554', highlightTint: '#fff5fb' },
  { id: 'frost-crystal', label: 'Glacial Frost Crisp', contrast: 1.12, saturate: 1.1, vibrance: 0.16, brightness: 1.04, warmth: -16, vignette: 0.24, bloom: 0.28, chromatic: 0.12, grain: 0, shadowTint: '#0a2540', highlightTint: '#e0f2fe' },
  { id: 'tactical-grit', label: 'Tactical Action Grit', contrast: 1.18, saturate: 0.92, vibrance: 0.08, brightness: 0.98, warmth: 6, vignette: 0.34, bloom: 0.14, chromatic: 0.18, grain: 0.18, shadowTint: '#161f1a', highlightTint: '#fed7aa' },
  { id: 'retro-arcade', label: 'Vaporwave Arcade', contrast: 1.14, saturate: 1.36, vibrance: 0.22, brightness: 1.02, warmth: -6, vignette: 0.28, bloom: 0.4, chromatic: 0.42, grain: 0.12, shadowTint: '#2b0b42', highlightTint: '#67e8f9' },
];

export const LAYOUT_ARCHETYPES = [
  { id: 'hero-right', label: 'Hero Right + Title Left (16:9 Classic)', bestFor: '16:9 action, simulator, tycoon, boss raid' },
  { id: 'hero-left', label: 'Hero Left + Title Right (16:9 Reverse)', bestFor: '16:9 reveal, escape, clickbait pointer' },
  { id: 'versus-split', label: 'VS Split Battle (2 Subjects)', bestFor: '16:9 PvP, anime duel, battlegrounds' },
  { id: 'center-icon', label: 'Centered Hero Icon (1:1 Game Icon)', bestFor: '512x512 Roblox game icons & badges' },
  { id: 'top-headline', label: 'Top Headline + Bottom Showcase', bestFor: '16:9 obby, map showcase, event updates' },
  { id: 'vertical-poster', label: 'Vertical Poster (9:16 Shorts/TikTok)', bestFor: '1080x1920 vertical promos' },
];

export const TEXT_WARP_PRESETS = [
  { id: 'none', label: 'Dritto' },
  { id: 'arch', label: 'Arco Pro' },
  { id: 'dip', label: 'Curva Giù' },
  { id: 'wave', label: 'Onda' },
  { id: 'bulge', label: 'Zoom Centro' },
  { id: 'slant-up', label: 'Slancio Su' },
];

export const TEXT_PATTERN_PRESETS = [
  { id: 'gradient', label: '3-Stop Gradient' },
  { id: 'metallic-chrome', label: 'Chrome Metallico' },
  { id: 'gold-foil', label: 'Oro 24K Foil' },
  { id: 'lava-cracks', label: 'Crepe Magma' },
  { id: 'ice-crystal', label: 'Cristallo Ghiaccio' },
  { id: 'halftone-comic', label: 'Comic Halftone' },
  { id: 'neon-stripe', label: 'Neon Stripes' },
];

export const ICONIC_ROBLOX_ASSETS = [
  { id: '21070012', slug: 'dominus', label: 'Dominus Empyreus' },
  { id: '138932314', slug: 'dominus-gold', label: 'Dominus Aureus' },
  { id: '1365767', slug: 'valkyrie', label: 'Valkyrie Helm' },
  { id: '16895215', slug: 'darkheart', label: 'Darkheart Sword' },
  { id: '16641274', slug: 'illumina', label: 'Illumina Sword' },
  { id: '1031429', slug: 'domino-crown', label: 'Domino Crown' },
  { id: '10468797', slug: 'ban-hammer', label: 'Ban Hammer' },
  { id: '10472779', slug: 'bloxy-cola', label: 'Bloxy Cola' },
];

export const SEMANTIC_SLOTS = [
  'full-bleed',
  'title-left',
  'title-right',
  'title-top',
  'title-bottom',
  'title-center',
  'subtitle-left',
  'subtitle-right',
  'hero-right',
  'hero-left',
  'hero-center',
  'rival-left',
  'rival-right',
  'badge-top-left',
  'badge-top-right',
  'badge-top-center',
  'callout-center',
  'callout-arrow',
  'prop-left',
  'prop-right',
  'prop-center',
  'prop-corner',
  'hud-bottom-left',
  'hud-top-right',
];

export const LAYER_FIELD_GUIDE = {
  image: {
    purpose:
      'Background screenshot/AI render, uploaded PNG, official Roblox 3D Avatar (robloxUser), Catalog UGC Item (robloxAssetId), or Game Icon (robloxGameId) with Directional Rim-Light, Sticker Outline, Contact Shadow, and Magic Cutout.',
    keyProps: [
      'src (data URL or /api/agent/files/...)',
      'robloxUser',
      'robloxType (full|bust|headshot)',
      'robloxAssetId',
      'robloxGameId',
      'objectFit (contain|cover)',
      'rimLightColor',
      'rimLightSize (0..60)',
      'rimLightAngle (-180..180)',
      'rimLight2Color',
      'rimLight2Size',
      'contactShadow (boolean)',
      'bottomFade (0..0.6)',
      'strokeWidth (0..18)',
      'strokeColor',
      'brightness',
      'contrast',
      'saturate',
      'hueRotate',
      'flipX',
      'borderRadius',
    ],
  },
  model3d: {
    purpose:
      'External 3D model imported from Roblox Studio or Blender (.GLB / .GLTF / .OBJ) rendered with 4-point HDR studio lighting & transparent background.',
    keyProps: [
      'modelUrl (data URL or /api/agent/files/...)',
      'modelFormat (glb|gltf|obj)',
      'yaw (-3.14..3.14)',
      'pitch (-1.2..1.2)',
      'roll (-1.2..1.2)',
      'zoom (0.5..2.2)',
      'exposure (0.6..2.2)',
      'bloomStrength (0..1.6)',
      'rimLightColor',
      'rimLightSize',
      'primaryColor (OBJ fallback)',
      'accentColor',
    ],
  },
  rig3d: {
    purpose:
      'Articulated 3D Poseable Roblox Character Rig (beveled R15 joints) with ready poses, per-joint angle controls (head, torso, arms, elbows, legs, knees), 7 facial expressions, 3D hats/eyewear/hand props, outfits, optional live Roblox username color sync, lit by the world behind it. strokeWidth and rimLightSize add an old-style outline and glow: better left at 0.',
    keyProps: [
      'pose (hero-idle|point-left|point-right|shocked-omg|victory-jump|running|flex-rich|hero-slash|shrug|holding-two-hands|thinking|wave|reach|power-up|flying-kick|power-kick|aim|glam)',
      'joints ({ headYaw, headPitch, headRoll, torsoPitch, torsoYaw, torsoRoll, leftArmPitch, leftArmRoll, leftArmYaw, leftElbowBend, rightArmPitch, rightArmRoll, rightArmYaw, rightElbowBend, leftLegPitch, leftLegRoll, leftKneeBend, rightLegPitch, rightLegRoll, rightKneeBend, bodyY } in degrees)',
      'expression (happy|shocked|smug|cool|angry|excited|nervous)',
      'outfit (jacket|hoodie|suit|engineer|armor|classic|apron|racer|jersey|overalls|prisoner|tactical|superhero|dress)',
      'hat (none|hard-hat|crown|headphones|cap|visor|ninja-mask|chef-hat|witch-hat|pirate-hat|straw-hat|police-cap|helmet)',
      'hair (none|messy|spiky|long|ponytail|bob)',
      'hairColor',
      'eyeColor',
      'eyewear (none|shades|cyber-glasses)',
      'rightProp (none|cash-stack|wrench|sword|server-blade|tablet|hammer|trophy|katana|pizza|flashlight|pickaxe|carrot|football|blaster|fishing-rod|fish|staff|microphone)',
      'leftProp (none|cash-stack|wrench|sword|server-blade|tablet|hammer|trophy|katana|pizza|flashlight|pickaxe|carrot|football|blaster|fishing-rod|fish|staff|microphone)',
      'robloxUser (optional username to sync Roblox body colors)',
      'skinColor',
      'shirtColor',
      'shirtAccent',
      'pantsColor',
      'shoeColor',
      'hatColor',
      'propColor',
      'yaw (-3.14..3.14)',
      'pitch (-0.9..0.9)',
      'roll (-0.6..0.6)',
      'zoom (0.55..2.2)',
      'lens (0..1: 0 flat, 1 close and wide, what points at the viewer looks big)',
      'exposure (0.7..2.0)',
      'bloomStrength (0..1.4)',
      'rimLightColor',
      'rimLight2Color',
      'rimLightSize (0..56)',
      'strokeWidth (0..18)',
      'strokeColor',
    ],
  },
  world3d: {
    purpose:
      'Generated 3D Roblox-style scenery that fills the canvas (put it at the bottom). Every seed gives a different arrangement; the side where the hero stands is kept clear.',
    keyProps: [
      `world (${WORLD_TYPES.map((w) => w.id).join('|')})`,
      `time (${WORLD_TIMES.join('|')})`,
      'seed (any integer: another arrangement of the same world)',
      'focus (left|right|center: where the hero stands)',
      'palette ([sky top, sky bottom, ground, blocks, accent] hex colours, optional)',
      'blur (0..1 depth of field)',
    ],
  },
  creature3d: {
    purpose: 'Blocky 3D creature: pet, companion, monster, boss or vehicle, lit by the world behind it. Leave strokeWidth and rimLightSize at 0.',
    keyProps: [
      `creature (${CREATURE_TYPES.map((c) => c.id).join('|')})`,
      'bodyColor',
      'accentColor',
      'expression (happy|angry|shocked)',
      'yaw (radians, 0 = facing the viewer)',
      'pitch',
      'zoom (0.55..2.2)',
      'rimLightColor',
      'rimLightSize (0..56)',
      'strokeWidth (0..18)',
      'strokeColor',
    ],
  },
  text: {
    purpose:
      'Pro Canvas 2D Roblox GFX Headline with artifact-free round strokes, outer pop-stroke, shaded directional 3D extrusion, Arch/Wave/Bulge warp curves, Metallic/Gold/Lava/Ice/Halftone surface fills, glossy sheen, diamond sparkles, and [ACCENT] word highlighting.',
    keyProps: [
      'text (supports [WORD] highlight)',
      `fontFamily (${FONTS.join('|')})`,
      'fontSize',
      'align (left|center|right)',
      'uppercase',
      'justify (true: every line fills the width)',
      'warpType (none|arch|dip|wave|bulge|slant-up)',
      'warpAmount (0..0.6)',
      'fillPattern (gradient|metallic-chrome|gold-foil|lava-cracks|ice-crystal|halftone-comic|neon-stripe)',
      'accentColor',
      'glossy',
      'innerBevel',
      'sparkles',
      'fillStart',
      'fillMid',
      'fillEnd',
      'strokeColor',
      'strokeWidth',
      'outerStrokeWidth',
      'outerStrokeColor',
      'extrudeDepth',
      'extrudeColor',
      'extrudeAngle',
      'skewX',
      'glowColor',
      'glowBlur',
    ],
  },
  badge: {
    purpose: 'High-CTR auto-fit pill/slanted/ribbon/burst callout tag ("UPDATE 15", "10X LUCK", "NEW BOSS").',
    keyProps: ['text', 'badgeStyle (slanted|pill|ribbon|burst)', 'bgStart', 'bgEnd', 'textColor', 'borderColor', 'borderWidth', 'fontSize', 'fontFamily'],
  },
  shape: {
    purpose: 'Vector GFX callouts & Roblox HUD elements: curved/straight clickbait arrows, starbursts, VS split/badge, stat cards, target rings, speech bubbles, boss-hp-bar, level-bar, rarity-pill, tier-badge, robux-tag, countdown-timer.',
    keyProps: ['shapeType (14 shapes)', 'fillColor', 'fillEnd', 'strokeColor', 'strokeWidth', 'label', 'textColor', 'glowColor', 'glowBlur', 'flipX'],
  },
  frame: {
    purpose: 'Readability gradient fades (place BEHIND text, ABOVE background) & cinematic borders.',
    keyProps: ['frameType (bottom-fade|side-fade-left|side-fade-right|cinema-bars|neon-border|spotlight)', 'color', 'accentColor', 'intensity (0.1..1)', 'thickness'],
  },
  vfx: {
    purpose: '22 Studio-Grade 2D Procedural VFX overlays (glow-orb, speedlines, embers, lightning, god-rays, money-rain, anime-aura, energy-slash, fire-flames, lens-flare, etc.).',
    keyProps: ['fxType (22 effects)', 'color', 'secondaryColor', 'intensity (0.05..1.5)', 'count (4..220)', 'seed', 'blendMode (screen|normal|overlay|lighter)'],
  },
  code: {
    purpose: 'Custom agent-authored self-contained HTML/CSS/SVG artwork layer (custom illustrations, server racks, diagrams, HUD panels, bespoke backdrops).',
    keyProps: ['html', 'css'],
  },
};

export const VFX_TYPES = [
  { id: 'energy-slash', label: 'Anime Sword Energy Slash' },
  { id: 'anime-aura', label: 'Super Energy Flame Aura' },
  { id: 'shockwave-ring', label: 'Ground Impact Shockwave' },
  { id: 'god-rays', label: 'Volumetric Diagonal God-Rays' },
  { id: 'ground-fog', label: 'Cinematic Rolling Smoke/Fog' },
  { id: 'money-rain', label: 'Cash Bills & Gold Coins Rain' },
  { id: 'magic-runes', label: 'Arcane Summoning Rune Circle' },
  { id: 'fire-flames', label: 'Stylized Anime Fire Flames' },
  { id: 'comic-burst', label: 'Manga Action Impact Burst' },
  { id: 'star-sparkles', label: 'Anime 4-Point Star Sparkles' },
  { id: 'glow-orb', label: 'Volumetric Glow Orb' },
  { id: 'sunburst', label: 'Radial Sunburst Rays' },
  { id: 'speedlines', label: 'Tapered Action Speedlines' },
  { id: 'embers', label: 'Cinematic Embers / Sparks' },
  { id: 'lightning', label: 'Fractal Branching Lightning' },
  { id: 'bokeh', label: 'Depth Hex/Circle Bokeh' },
  { id: 'lens-flare', label: 'Anamorphic Lens Flare + Ghosts' },
  { id: 'vignette', label: 'Cinematic Vignette' },
  { id: 'anime-impact', label: 'Anime Impact Spikes' },
  { id: 'confetti', label: 'Celebration Confetti' },
  { id: 'snow-mist', label: 'Frost / Atmospheric Snow' },
  { id: 'halftone', label: 'Comic Halftone Dots' },
];

export const SHAPE_TYPES = [
  { id: 'arrow-curve', label: 'Clickbait Arrow (Curved)' },
  { id: 'arrow-straight', label: 'Pointer Arrow (Straight)' },
  { id: 'starburst', label: 'Explosion Starburst' },
  { id: 'vs-divider', label: 'VS Lightning Split' },
  { id: 'vs-badge', label: 'VS Emblem Medallion' },
  { id: 'stat-card', label: 'Glass Stat Panel' },
  { id: 'circle-ring', label: 'Glowing Target Ring' },
  { id: 'speech-bubble', label: 'Comic Speech Bubble' },
  { id: 'boss-hp-bar', label: 'Boss Health Bar HUD' },
  { id: 'level-bar', label: 'XP / Level MAX Bar HUD' },
  { id: 'rarity-pill', label: 'Mythic Rarity Pill (0.001%)' },
  { id: 'tier-badge', label: 'S+ Tier Rank Badge' },
  { id: 'robux-tag', label: 'Reward / Robux Tag' },
  { id: 'countdown-timer', label: 'Live Event Countdown HUD' },
];

export const FRAME_TYPES = [
  { id: 'bottom-fade', label: 'Bottom Readability Fade' },
  { id: 'side-fade-left', label: 'Left Text Readability Fade' },
  { id: 'side-fade-right', label: 'Right Text Readability Fade' },
  { id: 'cinema-bars', label: 'Widescreen Cinema Bars' },
  { id: 'neon-border', label: 'Neon Edge Frame' },
  { id: 'spotlight', label: 'Center Dramatic Spotlight' },
];

export const DEFAULT_RIG_JOINTS = {
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  torsoPitch: 0,
  torsoYaw: 0,
  torsoRoll: 0,
  leftArmPitch: 10,
  leftArmRoll: 12,
  leftArmYaw: 0,
  leftElbowBend: 18,
  rightArmPitch: 10,
  rightArmRoll: -12,
  rightArmYaw: 0,
  rightElbowBend: 18,
  leftLegPitch: -5,
  leftLegRoll: 5,
  leftKneeBend: 8,
  rightLegPitch: 5,
  rightLegRoll: -5,
  rightKneeBend: 8,
  bodyY: 0,
};

export const CHARACTER_POSE_PRESETS = [
  {
    id: 'hero-idle',
    label: 'Hero Stance',
    yaw: -0.34,
    pitch: 0.06,
    joints: {
      headYaw: 14,
      headPitch: -4,
      headRoll: -3,
      torsoPitch: 4,
      torsoYaw: -10,
      torsoRoll: 2,
      leftArmPitch: 18,
      leftArmRoll: 16,
      leftArmYaw: 10,
      leftElbowBend: 28,
      rightArmPitch: -22,
      rightArmRoll: -22,
      rightArmYaw: -14,
      rightElbowBend: 58,
      leftLegPitch: -10,
      leftLegRoll: 8,
      leftKneeBend: 12,
      rightLegPitch: 12,
      rightLegRoll: -8,
      rightKneeBend: 14,
      bodyY: 0,
    },
  },
  {
    id: 'point-left',
    label: 'Indica Sinistra',
    yaw: -0.28,
    pitch: 0.06,
    joints: {
      headYaw: -12,
      headPitch: -4,
      headRoll: -5,
      torsoPitch: 8,
      torsoYaw: -18,
      torsoRoll: -4,
      leftArmPitch: -30,
      leftArmRoll: 26,
      leftArmYaw: 10,
      leftElbowBend: 72,
      rightArmPitch: -88,
      rightArmRoll: -42,
      rightArmYaw: 28,
      rightElbowBend: 10,
      leftLegPitch: -14,
      leftLegRoll: 10,
      leftKneeBend: 16,
      rightLegPitch: 14,
      rightLegRoll: -8,
      rightKneeBend: 18,
      bodyY: 0,
    },
  },
  {
    id: 'point-right',
    label: 'Indica Destra',
    yaw: 0.28,
    pitch: 0.06,
    joints: {
      headYaw: 12,
      headPitch: -4,
      headRoll: 5,
      torsoPitch: 8,
      torsoYaw: 18,
      torsoRoll: 4,
      leftArmPitch: -88,
      leftArmRoll: 42,
      leftArmYaw: -28,
      leftElbowBend: 10,
      rightArmPitch: -30,
      rightArmRoll: -26,
      rightArmYaw: -10,
      rightElbowBend: 72,
      leftLegPitch: 14,
      leftLegRoll: 8,
      leftKneeBend: 18,
      rightLegPitch: -14,
      rightLegRoll: -10,
      rightKneeBend: 16,
      bodyY: 0,
    },
  },
  {
    id: 'shocked-omg',
    label: 'Shocked OMG!',
    yaw: -0.18,
    pitch: 0.08,
    joints: {
      headYaw: 6,
      headPitch: -12,
      headRoll: -8,
      torsoPitch: -12,
      torsoYaw: -6,
      torsoRoll: -5,
      leftArmPitch: -115,
      leftArmRoll: 22,
      leftArmYaw: -28,
      leftElbowBend: 105,
      rightArmPitch: -118,
      rightArmRoll: -22,
      rightArmYaw: 28,
      rightElbowBend: 105,
      leftLegPitch: -18,
      leftLegRoll: 12,
      leftKneeBend: 26,
      rightLegPitch: 14,
      rightLegRoll: -12,
      rightKneeBend: 22,
      bodyY: 0.05,
    },
  },
  {
    id: 'victory-jump',
    label: 'Salto Vittoria',
    yaw: -0.22,
    pitch: 0.05,
    joints: {
      headYaw: 8,
      headPitch: -10,
      headRoll: 6,
      torsoPitch: -8,
      torsoYaw: -8,
      torsoRoll: 6,
      leftArmPitch: -152,
      leftArmRoll: 28,
      leftArmYaw: 0,
      leftElbowBend: 24,
      rightArmPitch: -146,
      rightArmRoll: -32,
      rightArmYaw: 0,
      rightElbowBend: 30,
      leftLegPitch: -38,
      leftLegRoll: 12,
      leftKneeBend: 68,
      rightLegPitch: 24,
      rightLegRoll: -10,
      rightKneeBend: 54,
      bodyY: 0.38,
    },
  },
  {
    id: 'running',
    label: 'Corsa Azione',
    yaw: -0.52,
    pitch: 0.08,
    joints: {
      headYaw: 18,
      headPitch: -4,
      headRoll: -4,
      torsoPitch: 20,
      torsoYaw: -14,
      torsoRoll: -5,
      leftArmPitch: -30,
      leftArmRoll: 20,
      leftArmYaw: 10,
      leftElbowBend: 88,
      rightArmPitch: 56,
      rightArmRoll: -14,
      rightArmYaw: -10,
      rightElbowBend: 74,
      leftLegPitch: 44,
      leftLegRoll: 4,
      leftKneeBend: 58,
      rightLegPitch: -52,
      rightLegRoll: -4,
      rightKneeBend: 42,
      bodyY: 0.14,
    },
  },
  {
    id: 'flex-rich',
    label: 'Tycoon Flex',
    yaw: -0.32,
    pitch: 0.05,
    joints: {
      headYaw: 16,
      headPitch: -8,
      headRoll: -6,
      torsoPitch: -6,
      torsoYaw: -12,
      torsoRoll: 4,
      leftArmPitch: 22,
      leftArmRoll: 34,
      leftArmYaw: -22,
      leftElbowBend: 86,
      rightArmPitch: -74,
      rightArmRoll: -18,
      rightArmYaw: 14,
      rightElbowBend: 48,
      leftLegPitch: -12,
      leftLegRoll: 10,
      leftKneeBend: 10,
      rightLegPitch: 14,
      rightLegRoll: -10,
      rightKneeBend: 12,
      bodyY: 0,
    },
  },
  {
    id: 'hero-slash',
    label: 'Attacco / Spada',
    yaw: -0.45,
    pitch: 0.08,
    joints: {
      headYaw: 24,
      headPitch: 6,
      headRoll: -6,
      torsoPitch: 16,
      torsoYaw: -26,
      torsoRoll: -6,
      leftArmPitch: 36,
      leftArmRoll: 34,
      leftArmYaw: 14,
      leftElbowBend: 46,
      rightArmPitch: -58,
      rightArmRoll: -40,
      rightArmYaw: 0,
      rightElbowBend: 38,
      leftLegPitch: -26,
      leftLegRoll: 12,
      leftKneeBend: 34,
      rightLegPitch: 30,
      rightLegRoll: -14,
      rightKneeBend: 24,
      bodyY: -0.06,
    },
  },
  {
    id: 'shrug',
    label: 'Shrug / Boh?!',
    yaw: -0.1,
    pitch: 0.05,
    joints: {
      headYaw: 4,
      headPitch: -4,
      headRoll: 14,
      torsoPitch: -4,
      torsoYaw: 0,
      torsoRoll: 4,
      leftArmPitch: -34,
      leftArmRoll: 58,
      leftArmYaw: -18,
      leftElbowBend: 72,
      rightArmPitch: -34,
      rightArmRoll: -58,
      rightArmYaw: 18,
      rightElbowBend: 72,
      leftLegPitch: -6,
      leftLegRoll: 10,
      leftKneeBend: 10,
      rightLegPitch: 6,
      rightLegRoll: -10,
      rightKneeBend: 10,
      bodyY: 0,
    },
  },
  {
    id: 'holding-two-hands',
    label: 'Regge Oggetto',
    yaw: -0.34,
    pitch: 0.08,
    joints: {
      headYaw: 14,
      headPitch: 4,
      headRoll: -3,
      torsoPitch: 10,
      torsoYaw: -10,
      torsoRoll: 0,
      leftArmPitch: -68,
      leftArmRoll: -12,
      leftArmYaw: -26,
      leftElbowBend: 62,
      rightArmPitch: -68,
      rightArmRoll: 12,
      rightArmYaw: 26,
      rightElbowBend: 62,
      leftLegPitch: -10,
      leftLegRoll: 8,
      leftKneeBend: 16,
      rightLegPitch: 12,
      rightLegRoll: -8,
      rightKneeBend: 16,
      bodyY: -0.04,
    },
  },
  {
    id: 'thinking',
    label: 'Pensieroso',
    yaw: -0.26,
    pitch: 0.06,
    joints: {
      headYaw: 10,
      headPitch: 8,
      headRoll: -10,
      torsoPitch: 4,
      torsoYaw: -8,
      torsoRoll: -2,
      leftArmPitch: -26,
      leftArmRoll: -10,
      leftArmYaw: -38,
      leftElbowBend: 88,
      rightArmPitch: -96,
      rightArmRoll: 14,
      rightArmYaw: 34,
      rightElbowBend: 112,
      leftLegPitch: -8,
      leftLegRoll: 6,
      leftKneeBend: 10,
      rightLegPitch: 8,
      rightLegRoll: -6,
      rightKneeBend: 12,
      bodyY: 0,
    },
  },
  {
    id: 'wave',
    label: 'Saluto Wave',
    yaw: -0.22,
    pitch: 0.05,
    joints: {
      headYaw: 10,
      headPitch: -6,
      headRoll: 8,
      torsoPitch: -4,
      torsoYaw: -8,
      torsoRoll: 5,
      leftArmPitch: 14,
      leftArmRoll: 18,
      leftArmYaw: 0,
      leftElbowBend: 24,
      rightArmPitch: -142,
      rightArmRoll: -36,
      rightArmYaw: -10,
      rightElbowBend: 42,
      leftLegPitch: -8,
      leftLegRoll: 7,
      leftKneeBend: 10,
      rightLegPitch: 8,
      rightLegRoll: -7,
      rightKneeBend: 10,
      bodyY: 0,
    },
  },
  {
    id: 'reach',
    label: 'Mano verso di te',
    yaw: -0.3,
    pitch: 0.12,
    joints: {
      headYaw: 14, headPitch: -8, headRoll: -8, torsoPitch: 14, torsoYaw: 22, torsoRoll: -6,
      leftArmPitch: 34, leftArmRoll: 30, leftArmYaw: 0, leftElbowBend: 50,
      rightArmPitch: -84, rightArmRoll: -14, rightArmYaw: 0, rightElbowBend: 8,
      leftLegPitch: 30, leftLegRoll: 8, leftKneeBend: 46, rightLegPitch: -30, rightLegRoll: -8, rightKneeBend: 34, bodyY: 0.1,
    },
  },
  {
    id: 'power-up',
    label: 'Carica di energia',
    yaw: -0.24,
    pitch: 0.1,
    joints: {
      headYaw: 10, headPitch: 6, headRoll: 0, torsoPitch: 6, torsoYaw: -4, torsoRoll: 0,
      leftArmPitch: -14, leftArmRoll: 42, leftArmYaw: 0, leftElbowBend: 66,
      rightArmPitch: -14, rightArmRoll: -42, rightArmYaw: 0, rightElbowBend: 66,
      leftLegPitch: -16, leftLegRoll: 20, leftKneeBend: 28, rightLegPitch: -16, rightLegRoll: -20, rightKneeBend: 28, bodyY: -0.1,
    },
  },
  {
    id: 'flying-kick',
    label: 'Calcio volante',
    yaw: -0.5,
    pitch: 0.05,
    joints: {
      headYaw: 22, headPitch: 4, headRoll: 10, torsoPitch: -14, torsoYaw: 10, torsoRoll: 16,
      leftArmPitch: 26, leftArmRoll: 46, leftArmYaw: 0, leftElbowBend: 70,
      rightArmPitch: -40, rightArmRoll: -48, rightArmYaw: 0, rightElbowBend: 84,
      leftLegPitch: -20, leftLegRoll: 6, leftKneeBend: 100, rightLegPitch: -84, rightLegRoll: -10, rightKneeBend: 4, bodyY: 0.5,
    },
  },
  {
    id: 'power-kick',
    label: 'Tiro in porta',
    yaw: -0.42,
    pitch: 0.06,
    joints: {
      headYaw: 18, headPitch: 6, headRoll: 6, torsoPitch: -10, torsoYaw: 18, torsoRoll: 8,
      leftArmPitch: -52, leftArmRoll: 50, leftArmYaw: 0, leftElbowBend: 34,
      rightArmPitch: 34, rightArmRoll: -52, rightArmYaw: 0, rightElbowBend: 40,
      leftLegPitch: 8, leftLegRoll: 6, leftKneeBend: 16, rightLegPitch: -62, rightLegRoll: -16, rightKneeBend: 12, bodyY: 0.06,
    },
  },
  {
    id: 'aim',
    label: 'Prende la mira',
    yaw: -0.4,
    pitch: 0.08,
    joints: {
      headYaw: 18, headPitch: 4, headRoll: -6, torsoPitch: 6, torsoYaw: 14, torsoRoll: -3,
      leftArmPitch: 18, leftArmRoll: 24, leftArmYaw: 0, leftElbowBend: 62,
      rightArmPitch: -28, rightArmRoll: -24, rightArmYaw: 0, rightElbowBend: 58,
      leftLegPitch: 18, leftLegRoll: 10, leftKneeBend: 22, rightLegPitch: -22, rightLegRoll: -10, rightKneeBend: 24, bodyY: -0.04,
    },
  },
  {
    id: 'glam',
    label: 'Posa da sfilata',
    yaw: -0.24,
    pitch: 0.05,
    joints: {
      headYaw: 12, headPitch: -6, headRoll: 9, torsoPitch: -3, torsoYaw: -8, torsoRoll: -6,
      leftArmPitch: 8, leftArmRoll: 44, leftArmYaw: 0, leftElbowBend: 96,
      rightArmPitch: -128, rightArmRoll: -34, rightArmYaw: 0, rightElbowBend: 66,
      leftLegPitch: 10, leftLegRoll: 6, leftKneeBend: 10, rightLegPitch: -14, rightLegRoll: -4, rightKneeBend: 20, bodyY: 0,
    },
  },
];

export const CHARACTER_EXPRESSIONS = [
  { id: 'happy', label: 'Sorriso Classico' },
  { id: 'shocked', label: 'Shocked OMG!' },
  { id: 'smug', label: 'Smug / Sicuro' },
  { id: 'cool', label: 'Cool Grin' },
  { id: 'angry', label: 'Arrabbiato / Boss' },
  { id: 'excited', label: 'Super Hype' },
  { id: 'nervous', label: 'Spaventato / Sudore' },
];

export const CHARACTER_HATS = [
  { id: 'none', label: 'Nessuno' },
  { id: 'hard-hat', label: 'Casco Ingegnere' },
  { id: 'crown', label: 'Corona 24K' },
  { id: 'headphones', label: 'Cuffie Cyber' },
  { id: 'cap', label: 'Cappellino' },
  { id: 'visor', label: 'Visiera Neon' },
  { id: 'ninja-mask', label: 'Maschera Ninja' },
  { id: 'chef-hat', label: 'Cappello da Chef' },
  { id: 'witch-hat', label: 'Cappello da Strega' },
  { id: 'pirate-hat', label: 'Cappello da Pirata' },
  { id: 'straw-hat', label: 'Cappello di Paglia' },
  { id: 'police-cap', label: 'Cappello da Poliziotto' },
  { id: 'helmet', label: 'Casco da Corsa' },
];

export const CHARACTER_HAIR = [
  { id: 'none', label: 'Nessuno' },
  { id: 'messy', label: 'Spettinati' },
  { id: 'spiky', label: 'Anime a punte' },
  { id: 'long', label: 'Lunghi' },
  { id: 'ponytail', label: 'Coda alta' },
  { id: 'bob', label: 'Caschetto' },
];

export const CHARACTER_EYEWEAR = [
  { id: 'none', label: 'Nessuno' },
  { id: 'shades', label: 'Occhiali da Sole' },
  { id: 'cyber-glasses', label: 'Occhiali Cyber LED' },
];

export const CHARACTER_OUTFITS = [
  { id: 'jacket', label: 'Giacca Zip' },
  { id: 'hoodie', label: 'Felpa Hoodie' },
  { id: 'suit', label: 'Abito Tycoon' },
  { id: 'engineer', label: 'Gilet Tecnico' },
  { id: 'armor', label: 'Armatura Cyber' },
  { id: 'classic', label: 'Classico Roblox' },
  { id: 'apron', label: 'Grembiule da Cuoco' },
  { id: 'racer', label: 'Tuta da Pilota' },
  { id: 'jersey', label: 'Maglia da Calcio' },
  { id: 'overalls', label: 'Salopette da Contadino' },
  { id: 'prisoner', label: 'Divisa da Detenuto' },
  { id: 'tactical', label: 'Giubbotto Tattico' },
  { id: 'superhero', label: 'Supereroe con Mantello' },
  { id: 'dress', label: 'Vestito da Sfilata' },
];

export const CHARACTER_PROPS = [
  { id: 'none', label: 'Nessuno' },
  { id: 'cash-stack', label: 'Mazzetta Soldi' },
  { id: 'wrench', label: 'Chiave Inglese' },
  { id: 'server-blade', label: 'Server GPU' },
  { id: 'sword', label: 'Spada Neon' },
  { id: 'tablet', label: 'Tablet Holo' },
  { id: 'hammer', label: 'Ban Hammer' },
  { id: 'trophy', label: 'Trofeo Oro' },
  { id: 'katana', label: 'Katana' },
  { id: 'pizza', label: 'Trancio di Pizza' },
  { id: 'flashlight', label: 'Torcia' },
  { id: 'pickaxe', label: 'Piccone' },
  { id: 'carrot', label: 'Carota Gigante' },
  { id: 'football', label: 'Pallone' },
  { id: 'blaster', label: 'Blaster Giocattolo' },
  { id: 'fishing-rod', label: 'Canna da Pesca' },
  { id: 'fish', label: 'Pesce' },
  { id: 'staff', label: 'Bastone Magico' },
  { id: 'microphone', label: 'Microfono' },
];

export function resolveCharacterPoseJoints(poseId = 'hero-idle', customJoints = {}) {
  const preset = CHARACTER_POSE_PRESETS.find((p) => p.id === poseId) || CHARACTER_POSE_PRESETS[0];
  return {
    ...DEFAULT_RIG_JOINTS,
    ...(preset?.joints || {}),
    ...(customJoints && typeof customJoints === 'object' ? customJoints : {}),
  };
}

export const TEXT_STYLE_PRESETS = [
  {
    id: 'gold-mythic',
    name: 'Gold Mythic',
    fillStart: '#fff9c4',
    fillMid: '#ffcb2b',
    fillEnd: '#ff6b00',
    strokeColor: '#090b14',
    outerStrokeColor: '#ffffff',
    extrudeColor: '#3b1502',
    glowColor: 'rgba(255, 174, 0, 0.58)',
    accentColor: '#38e8ff',
    fillPattern: 'gradient',
  },
  {
    id: 'cyber-ice',
    name: 'Cyber Ice',
    fillStart: '#ffffff',
    fillMid: '#67e8f9',
    fillEnd: '#0284c7',
    strokeColor: '#050814',
    outerStrokeColor: '#38e8ff',
    extrudeColor: '#071e42',
    glowColor: 'rgba(0, 216, 255, 0.6)',
    accentColor: '#facc15',
    fillPattern: 'gradient',
  },
  {
    id: 'lava-boss',
    name: 'Inferno Fire',
    fillStart: '#fffbeb',
    fillMid: '#fb923c',
    fillEnd: '#dc2626',
    strokeColor: '#0c0305',
    outerStrokeColor: '#fde047',
    extrudeColor: '#3b0606',
    glowColor: 'rgba(255, 72, 0, 0.65)',
    accentColor: '#fde047',
    fillPattern: 'gradient',
  },
  {
    id: 'emerald-cash',
    name: 'Emerald Cash',
    fillStart: '#ecfdf5',
    fillMid: '#4ade80',
    fillEnd: '#15803d',
    strokeColor: '#05120a',
    outerStrokeColor: '#bbf7d0',
    extrudeColor: '#063318',
    glowColor: 'rgba(34, 197, 94, 0.6)',
    accentColor: '#facc15',
    fillPattern: 'gradient',
  },
  {
    id: 'royal-anime',
    name: 'Royal Violet',
    fillStart: '#fdf4ff',
    fillMid: '#e879f9',
    fillEnd: '#7e22ce',
    strokeColor: '#0c0618',
    outerStrokeColor: '#f5d0fe',
    extrudeColor: '#2e0a54',
    glowColor: 'rgba(192, 38, 211, 0.6)',
    accentColor: '#facc15',
    fillPattern: 'gradient',
  },
  {
    id: 'horror-blood',
    name: 'Horror Crimson',
    fillStart: '#fecaca',
    fillMid: '#ef4444',
    fillEnd: '#7f1d1d',
    strokeColor: '#050203',
    outerStrokeColor: '#fca5a5',
    extrudeColor: '#240307',
    glowColor: 'rgba(220, 38, 38, 0.65)',
    accentColor: '#ffffff',
    fillPattern: 'gradient',
  },
  {
    id: 'clean-white',
    name: 'Titanium Chrome',
    fillStart: '#ffffff',
    fillMid: '#cbd5e1',
    fillEnd: '#64748b',
    strokeColor: '#09090b',
    outerStrokeColor: '#38bdf8',
    extrudeColor: '#1e293b',
    glowColor: 'rgba(255, 255, 255, 0.42)',
    accentColor: '#facc15',
    fillPattern: 'metallic-chrome',
  },
  {
    id: 'bubblegum-pet',
    name: 'Pet Candy Pink',
    fillStart: '#fff1f2',
    fillMid: '#f472b6',
    fillEnd: '#db2777',
    strokeColor: '#1f0516',
    outerStrokeColor: '#ffffff',
    extrudeColor: '#500724',
    glowColor: 'rgba(244, 114, 182, 0.6)',
    accentColor: '#fde047',
    fillPattern: 'gradient',
  },
  {
    id: 'diamond-frost',
    name: 'Diamond Frost',
    fillStart: '#f0f9ff',
    fillMid: '#7dd3fc',
    fillEnd: '#0369a1',
    strokeColor: '#041224',
    outerStrokeColor: '#e0f2fe',
    extrudeColor: '#082f49',
    glowColor: 'rgba(103, 232, 249, 0.65)',
    accentColor: '#ffffff',
    fillPattern: 'gradient',
  },
  {
    id: 'toxic-slime',
    name: 'Radioactive Lime',
    fillStart: '#f7fee7',
    fillMid: '#a3e635',
    fillEnd: '#3f6212',
    strokeColor: '#091103',
    outerStrokeColor: '#bef264',
    extrudeColor: '#1a2e05',
    glowColor: 'rgba(163, 230, 53, 0.6)',
    accentColor: '#facc15',
    fillPattern: 'gradient',
  },
  {
    id: 'comic-yellow',
    name: 'Comic Pop Yellow',
    fillStart: '#fef9c3',
    fillMid: '#facc15',
    fillEnd: '#ea580c',
    strokeColor: '#09090b',
    outerStrokeColor: '#ffffff',
    extrudeColor: '#431407',
    glowColor: 'rgba(250, 204, 21, 0.55)',
    accentColor: '#ef4444',
    fillPattern: 'gradient',
  },
  {
    id: 'pirate-sunset',
    name: 'Blox Fruit Sunset',
    fillStart: '#fef08a',
    fillMid: '#fb7185',
    fillEnd: '#7e22ce',
    strokeColor: '#0c0518',
    outerStrokeColor: '#fde047',
    extrudeColor: '#2e1065',
    glowColor: 'rgba(251, 113, 133, 0.6)',
    accentColor: '#38bdf8',
    fillPattern: 'gradient',
  },
  {
    id: 'obsidian-chrome',
    name: 'Obsidian Chrome',
    fillStart: '#e2e8f0',
    fillMid: '#475569',
    fillEnd: '#0f172a',
    strokeColor: '#020617',
    outerStrokeColor: '#facc15',
    extrudeColor: '#020617',
    glowColor: 'rgba(250, 204, 21, 0.5)',
    accentColor: '#facc15',
    fillPattern: 'metallic-chrome',
  },
  {
    id: 'neon-vapor',
    name: 'Cyber Vaporwave',
    fillStart: '#67e8f9',
    fillMid: '#e879f9',
    fillEnd: '#ec4899',
    strokeColor: '#090518',
    outerStrokeColor: '#67e8f9',
    extrudeColor: '#3b0764',
    glowColor: 'rgba(236, 72, 153, 0.65)',
    accentColor: '#fde047',
    fillPattern: 'gradient',
  },
  {
    id: 'tactical-steel',
    name: 'Tactical Steel',
    fillStart: '#f8fafc',
    fillMid: '#94a3b8',
    fillEnd: '#334155',
    strokeColor: '#090b10',
    outerStrokeColor: '#f97316',
    extrudeColor: '#0f172a',
    glowColor: 'rgba(249, 115, 22, 0.55)',
    accentColor: '#f97316',
    fillPattern: 'metallic-chrome',
  },
  {
    id: 'blood-moon',
    name: 'Demon Blood Moon',
    fillStart: '#fff1f2',
    fillMid: '#f43f5e',
    fillEnd: '#881337',
    strokeColor: '#0c0206',
    outerStrokeColor: '#fda4af',
    extrudeColor: '#2d0410',
    glowColor: 'rgba(244, 63, 94, 0.65)',
    accentColor: '#facc15',
    fillPattern: 'gradient',
  },
];

export const POPULAR_AVATARS = [
  { user: 'TanqR', label: 'TanqR' },
  { user: 'KreekCraft', label: 'KreekCraft' },
  { user: 'Builderman', label: 'Builderman' },
  { user: 'Shedletsky', label: 'Shedletsky' },
  { user: 'Roblox', label: 'Roblox' },
  { user: 'mrflimflam', label: 'Flamingo' },
];

export function uid(prefix = 'layer') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyScene(width = 1920, height = 1080, name = 'Nuova Thumbnail') {
  const w = Math.max(256, Math.min(3840, Math.round(Number(width) || 1920)));
  const h = Math.max(256, Math.min(3840, Math.round(Number(height) || 1080)));
  return {
    version: 2,
    name,
    width: w,
    height: h,
    background: {
      type: 'gradient',
      color: '#090b12',
      gradient: 'radial-gradient(circle at 60% 45%, #161d34 0%, #090b12 100%)',
    },
    colorGrade: {
      preset: 'none',
      contrast: 1,
      saturate: 1,
      vibrance: 0,
      brightness: 1,
      warmth: 0,
      vignette: 0,
      bloom: 0,
      chromatic: 0,
      grain: 0,
      shadowTint: '',
      highlightTint: '',
    },
    layers: [],
  };
}

export function createDefaultLayer(type, overrides = {}) {
  const normalizedType = type === 'prop3d' ? 'model3d' : type;
  const base = {
    id: uid(normalizedType),
    name: normalizedType,
    type: normalizedType,
    x: 200,
    y: 200,
    width: 600,
    height: 220,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    blendMode: 'normal',
    shadow: {
      enabled: false,
      color: 'rgba(0,0,0,0.75)',
      blur: 28,
      offsetX: 0,
      offsetY: 16,
    },
  };

  if (normalizedType === 'rig3d') {
    const poseId = overrides.pose || 'hero-idle';
    const preset = CHARACTER_POSE_PRESETS.find((p) => p.id === poseId) || CHARACTER_POSE_PRESETS[0];
    const mergedJoints = resolveCharacterPoseJoints(poseId, overrides.joints);
    return {
      ...base,
      name: 'Personaggio 3D Posabile',
      x: 1020,
      y: 90,
      width: 820,
      height: 980,
      pose: poseId,
      expression: 'happy',
      outfit: 'jacket',
      hat: 'none',
      eyewear: 'none',
      rightProp: 'none',
      leftProp: 'none',
      robloxUser: '',
      hair: 'messy',
      hairColor: '#4a2c1c',
      eyeColor: '#2f8fe0',
      skinColor: '#f2bd94',
      shirtColor: '#0ea5e9',
      shirtAccent: '#38bdf8',
      pantsColor: '#1e293b',
      shoeColor: '#0f172a',
      hatColor: '#facc15',
      propColor: '#22c55e',
      yaw: preset?.yaw ?? -0.34,
      pitch: preset?.pitch ?? 0.06,
      roll: 0,
      zoom: 1.05,
      lens: 0.35,
      exposure: 1.06,
      bloomStrength: 0.16,
      rimLightColor: '',
      rimLight2Color: '',
      rimLightSize: 0,
      strokeWidth: 0,
      strokeColor: '#ffffff',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.72)',
        blur: 32,
        offsetX: 0,
        offsetY: 18,
      },
      ...overrides,
      joints: mergedJoints,
      type: 'rig3d',
    };
  }

  if (normalizedType === 'world3d') {
    return {
      ...base,
      name: 'Mondo 3D',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      world: 'meadow',
      time: 'auto',
      seed: 7,
      focus: 'right',
      palette: null,
      blur: 0.35,
      ...overrides,
      type: 'world3d',
    };
  }

  if (normalizedType === 'creature3d') {
    const kind = CREATURE_TYPES.find((c) => c.id === overrides.creature) || CREATURE_TYPES[0];
    return {
      ...base,
      name: `Creatura · ${kind.label}`,
      x: 1180,
      y: 480,
      width: 520,
      height: 520,
      creature: kind.id,
      bodyColor: kind.body,
      accentColor: kind.accent,
      expression: kind.scary ? 'angry' : 'happy',
      yaw: -0.4,
      pitch: 0.08,
      roll: 0,
      zoom: 1,
      lens: 0.2,
      exposure: 1.06,
      bloomStrength: 0.16,
      rimLightColor: '',
      rimLight2Color: '',
      rimLightSize: 0,
      strokeWidth: 0,
      strokeColor: '#ffffff',
      shadow: { enabled: true, color: 'rgba(0,0,0,0.72)', blur: 28, offsetX: 0, offsetY: 16 },
      ...overrides,
      type: 'creature3d',
    };
  }

  if (normalizedType === 'model3d') {
    return {
      ...base,
      name: '3D Model (.GLB/.OBJ)',
      x: 1080,
      y: 200,
      width: 620,
      height: 620,
      primaryColor: '#cbd5e1',
      accentColor: '#facc15',
      yaw: 0.45,
      pitch: 0.2,
      roll: 0,
      zoom: 1.05,
      metalness: 0.25,
      exposure: 1.3,
      bloomStrength: 0.45,
      rimLightColor: '#38e8ff',
      rimLightSize: 22,
      modelUrl: '',
      modelFormat: 'glb',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.68)',
        blur: 30,
        offsetX: 0,
        offsetY: 20,
      },
      ...overrides,
      type: 'model3d',
    };
  }

  if (normalizedType === 'image') {
    return {
      ...base,
      name: 'Image / Roblox Asset',
      x: 1040,
      y: 90,
      width: 820,
      height: 920,
      src: '',
      robloxUser: '',
      robloxType: 'full',
      robloxGameId: '',
      robloxAssetId: '',
      objectFit: 'contain',
      borderRadius: 0,
      brightness: 1.04,
      contrast: 1.08,
      saturate: 1.12,
      hueRotate: 0,
      rimLightColor: '',
      rimLightSize: 0,
      rimLightAngle: -28,
      rimLight2Color: '',
      rimLight2Size: 0,
      contactShadow: false,
      bottomFade: 0,
      strokeWidth: 0,
      strokeColor: '#ffffff',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.72)',
        blur: 36,
        offsetX: 0,
        offsetY: 22,
      },
      ...overrides,
    };
  }

  if (normalizedType === 'text') {
    return {
      ...base,
      name: '3D Title',
      x: 86,
      y: 220,
      width: 960,
      height: 320,
      rotation: -4,
      text: 'NEW UPDATE',
      fontFamily: 'Lilita One',
      fontSize: 168,
      fontWeight: 900,
      letterSpacing: 2,
      lineHeight: 0.94,
      align: 'left',
      uppercase: true,
      fillStart: '#fff8c5',
      fillMid: '#ffcb2b',
      fillEnd: '#ff6b00',
      fillPattern: 'gradient',
      accentColor: '#38e8ff',
      strokeColor: '#0a0c14',
      strokeWidth: 18,
      outerStrokeWidth: 5,
      outerStrokeColor: '#ffffff',
      extrudeDepth: 14,
      extrudeColor: '#2d1202',
      extrudeAngle: 78,
      skewX: -6,
      perspectiveTilt: 0,
      justify: false,
      warpType: 'none',
      warpAmount: 0,
      glossy: true,
      innerBevel: true,
      sparkles: false,
      glowColor: 'rgba(255, 165, 0, 0.5)',
      glowBlur: 28,
      ...overrides,
    };
  }

  if (normalizedType === 'badge') {
    return {
      ...base,
      name: 'Update Badge',
      x: 105,
      y: 95,
      width: 440,
      height: 92,
      rotation: -5,
      text: 'UPDATE 15',
      badgeStyle: 'slanted',
      bgStart: '#ff4b5c',
      bgEnd: '#b91c1c',
      textColor: '#ffffff',
      borderColor: '#0a0c14',
      borderWidth: 6,
      // The renderer shrinks it to fit, so a tall badge gets tall letters
      fontSize: Math.max(44, Math.round((Number(overrides.height) || 92) * 0.62)),
      fontFamily: 'Lilita One',
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.65)',
        blur: 20,
        offsetX: 0,
        offsetY: 12,
      },
      ...overrides,
    };
  }

  if (normalizedType === 'shape') {
    return {
      ...base,
      name: 'GFX Callout',
      x: 740,
      y: 340,
      width: 340,
      height: 220,
      rotation: -12,
      shapeType: 'arrow-curve',
      fillColor: '#ef4444',
      fillEnd: '#b91c1c',
      strokeColor: '#090b14',
      strokeWidth: 10,
      label: '',
      textColor: '#ffffff',
      glowColor: 'rgba(239, 68, 68, 0.55)',
      glowBlur: 20,
      shadow: {
        enabled: true,
        color: 'rgba(0,0,0,0.65)',
        blur: 18,
        offsetX: 0,
        offsetY: 10,
      },
      ...overrides,
    };
  }

  if (normalizedType === 'frame') {
    return {
      ...base,
      name: 'Readability Fade',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      frameType: 'side-fade-left',
      color: '#050814',
      accentColor: '#00d8ff',
      intensity: 0.72,
      thickness: 14,
      locked: false,
      ...overrides,
    };
  }

  if (normalizedType === 'vfx') {
    const natural = VFX_NATURAL_COLORS[overrides.fxType || 'embers'];
    return {
      ...base,
      name: 'Cinematic VFX',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      fxType: 'embers',
      color: natural?.[0] || '#38e8ff',
      secondaryColor: natural?.[1] || '#ff3b8d',
      intensity: 0.78,
      count: 64,
      seed: 101,
      blendMode: 'screen',
      ...overrides,
    };
  }

  if (normalizedType === 'code') {
    return {
      ...base,
      name: 'Custom Visual Layer',
      x: 240,
      y: 240,
      width: 520,
      height: 220,
      html: `<svg viewBox="0 0 520 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="6" width="508" height="208" rx="22" fill="#0f172a" stroke="#38bdf8" stroke-width="6"/><text x="260" y="124" text-anchor="middle" fill="#ffffff" font-family="Lilita One, Impact, sans-serif" font-size="48">CUSTOM VISUAL</text></svg>`,
      css: '',
      ...overrides,
    };
  }

  return { ...base, ...overrides };
}

export function normalizeScene(raw, fallbackWidth = 1920, fallbackHeight = 1080) {
  if (!raw || typeof raw !== 'object') return null;
  const width = Math.max(256, Math.min(3840, Math.round(Number(raw.width) || fallbackWidth)));
  const height = Math.max(256, Math.min(3840, Math.round(Number(raw.height) || fallbackHeight)));

  const layers = Array.isArray(raw.layers)
    ? raw.layers
        .filter((l) => {
          if (!l || typeof l !== 'object') return false;
          // Drop removed pre-made procedural 3D layers cleanly so legacy scenes never crash
          if (l.type === 'three3d' || l.type === 'avatar3d') return false;
          if (l.type === 'prop3d' && !l.modelUrl) return false;
          return true;
        })
        .map((l, idx) => {
          const type = l.type === 'prop3d' ? 'model3d' : l.type || 'text';
          const defaults = createDefaultLayer(type, type === 'rig3d' ? { pose: l.pose, joints: l.joints } : type === 'creature3d' ? { creature: l.creature } : {});
          return {
            ...defaults,
            ...l,
            type,
            id: l.id || uid(type || `l${idx}`),
            shadow: { ...defaults.shadow, ...(l.shadow || {}) },
            ...(type === 'rig3d' ? { joints: resolveCharacterPoseJoints(l.pose || defaults.pose, l.joints) } : {}),
            ...(type === 'world3d' && !Array.isArray(l.palette) ? { palette: defaults.palette } : {}),
          };
        })
    : [];

  return {
    version: 2,
    name: raw.name || 'Untitled Thumbnail',
    width,
    height,
    background: {
      type: raw.background?.type || 'gradient',
      color: raw.background?.color || '#090b12',
      gradient:
        raw.background?.gradient ||
        'radial-gradient(circle at 60% 45%, #1d2642 0%, #090b12 100%)',
    },
    colorGrade: {
      preset: raw.colorGrade?.preset || 'none',
      contrast: Number(raw.colorGrade?.contrast ?? 1),
      saturate: Number(raw.colorGrade?.saturate ?? 1),
      vibrance: Number(raw.colorGrade?.vibrance ?? 0),
      brightness: Number(raw.colorGrade?.brightness ?? 1),
      warmth: Number(raw.colorGrade?.warmth ?? 0),
      vignette: Number(raw.colorGrade?.vignette ?? 0),
      bloom: Number(raw.colorGrade?.bloom ?? 0),
      chromatic: Number(raw.colorGrade?.chromatic ?? 0),
      grain: Number(raw.colorGrade?.grain ?? 0),
      shadowTint: raw.colorGrade?.shadowTint || '',
      highlightTint: raw.colorGrade?.highlightTint || '',
    },
    layers,
  };
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function scaleStyleProps(layer, scale) {
  const next = { ...layer };
  if (typeof next.fontSize === 'number') {
    next.fontSize = Math.max(14, Math.round(next.fontSize * scale));
  }
  if (typeof next.strokeWidth === 'number' && next.strokeWidth > 0) {
    next.strokeWidth = Math.max(2, Math.round(next.strokeWidth * scale));
  }
  if (typeof next.outerStrokeWidth === 'number' && next.outerStrokeWidth > 0) {
    next.outerStrokeWidth = Math.max(1, Math.round(next.outerStrokeWidth * scale));
  }
  if (typeof next.extrudeDepth === 'number' && next.extrudeDepth > 0) {
    next.extrudeDepth = Math.max(2, Math.round(next.extrudeDepth * scale));
  }
  if (typeof next.borderWidth === 'number' && next.borderWidth > 0) {
    next.borderWidth = Math.max(2, Math.round(next.borderWidth * scale));
  }
  if (typeof next.rimLightSize === 'number' && next.rimLightSize > 0) {
    next.rimLightSize = Math.max(4, Math.round(next.rimLightSize * scale));
  }
  if (typeof next.rimLight2Size === 'number' && next.rimLight2Size > 0) {
    next.rimLight2Size = Math.max(4, Math.round(next.rimLight2Size * scale));
  }
  if (typeof next.glowBlur === 'number' && next.glowBlur > 0) {
    next.glowBlur = Math.max(4, Math.round(next.glowBlur * scale));
  }
  if (next.shadow && next.shadow.enabled) {
    next.shadow = {
      ...next.shadow,
      blur: Math.max(4, Math.round((next.shadow.blur || 24) * scale)),
      offsetX: Math.round((next.shadow.offsetX || 0) * scale),
      offsetY: Math.round((next.shadow.offsetY || 14) * scale),
    };
  }
  return next;
}

/** Effects that depict a real thing look wrong in the generic cyan/pink pair (teal banknotes, pink coins). */
export const VFX_NATURAL_COLORS = {
  'money-rain': ['#22c55e', '#facc15'],
  embers: ['#ff8a1f', '#ffd23f'],
  'fire-flames': ['#ff6a00', '#ffd23f'],
};

export function reflowSceneToSize(scene, nextWidth, nextHeight) {
  if (!scene) return scene;
  const oldW = Math.max(1, Number(scene.width) || 1920);
  const oldH = Math.max(1, Number(scene.height) || 1080);
  const newW = Math.max(256, Math.min(3840, Math.round(Number(nextWidth) || oldW)));
  const newH = Math.max(256, Math.min(3840, Math.round(Number(nextHeight) || oldH)));

  if (oldW === newW && oldH === newH) return scene;

  const scaleX = newW / oldW;
  const scaleY = newH / oldH;
  const oldRatio = oldW / oldH;
  const newRatio = newW / newH;
  const sameOrientation = Math.abs(oldRatio - newRatio) < 0.22;

  const isSquareIcon = oldRatio > 1.2 && newRatio >= 0.75 && newRatio <= 1.25;
  const iconPlan = isSquareIcon ? planSquareIcon(scene.layers || [], oldW, oldH, newW, newH) : null;

  const layers = (scene.layers || []).map((layer) => {
    const planned = iconPlan?.get(layer.id);
    if (planned) {
      const { scale, ...box } = planned;
      return { ...scaleStyleProps(layer, scale), ...box, ...(layer.type === 'text' ? { align: 'center' } : {}) };
    }
    const lw = Math.max(1, Number(layer.width) || 100);
    const lh = Math.max(1, Number(layer.height) || 100);
    const lx = Number(layer.x) || 0;
    const ly = Number(layer.y) || 0;

    const isOverscanVfx =
      layer.type === 'vfx' &&
      (layer.fxType === 'speedlines' || layer.fxType === 'sunburst' || layer.fxType === 'god-rays') &&
      (lw >= oldW * 0.9 || lh >= oldH * 0.9);

    const isFullBleed =
      layer.type === 'frame' ||
      layer.type === 'world3d' ||
      (layer.type === 'image' && layer.objectFit === 'cover' && lw >= oldW * 0.85 && lh >= oldH * 0.85) ||
      (layer.type === 'vfx' && lw >= oldW * 0.72 && lh >= oldH * 0.72);

    if (isOverscanVfx) {
      const padX = Math.round(newW * 0.1);
      const padY = Math.round(newH * 0.1);
      return {
        ...layer,
        x: -padX,
        y: -padY,
        width: newW + padX * 2,
        height: newH + padY * 2,
      };
    }

    if (isFullBleed) {
      return {
        ...layer,
        x: 0,
        y: 0,
        width: newW,
        height: newH,
      };
    }

    if (sameOrientation) {
      const u = Math.min(scaleX, scaleY);
      const styled = scaleStyleProps(layer, u);
      return {
        ...styled,
        x: Math.round(lx * scaleX),
        y: Math.round(ly * scaleY),
        width: Math.max(28, Math.round(lw * scaleX)),
        height: Math.max(24, Math.round(lh * scaleY)),
      };
    }

    const cxNorm = (lx + lw / 2) / oldW;
    const cyNorm = (ly + lh / 2) / oldH;
    const isWideToVertical = oldRatio > 1.2 && newRatio < 0.75;
    const isVerticalToWide = oldRatio < 0.75 && newRatio > 1.2;
    const isWideToSquare = oldRatio > 1.2 && newRatio >= 0.75 && newRatio <= 1.25;

    let sizeScale = Math.min(scaleX, scaleY);
    if (isWideToSquare) sizeScale = Math.min(scaleX, scaleY) * 1.15;
    else if (isWideToVertical) sizeScale = (newW / oldW) * 1.38;
    else if (isVerticalToWide) sizeScale = (newH / oldH) * 0.92;

    let w = Math.max(36, Math.round(lw * sizeScale));
    let h = Math.max(26, Math.round(lh * sizeScale));

    const maxW = Math.round(newW * 0.92);
    const maxH = Math.round(newH * 0.9);
    let extraShrink = 1;
    if (w > maxW) extraShrink = Math.min(extraShrink, maxW / w);
    if (h > maxH) extraShrink = Math.min(extraShrink, maxH / h);
    if (extraShrink < 1) {
      w = Math.max(36, Math.round(w * extraShrink));
      h = Math.max(26, Math.round(h * extraShrink));
      sizeScale *= extraShrink;
    }

    let nextCx = cxNorm * newW;
    let nextCy = cyNorm * newH;
    let alignOverride = undefined;

    if (isWideToVertical) {
      if (cxNorm < 0.52) {
        nextCx = newW * 0.5;
        nextCy = clamp(cyNorm * 0.52, 0.08, 0.48) * newH;
        if (layer.type === 'text') alignOverride = 'center';
      } else {
        nextCx = newW * 0.5;
        nextCy = clamp(0.5 + cyNorm * 0.44, 0.52, 0.9) * newH;
      }
    } else if (isVerticalToWide) {
      if (cyNorm < 0.48) {
        nextCx = newW * 0.28;
        nextCy = clamp(cyNorm * 1.65, 0.14, 0.82) * newH;
        if (layer.type === 'text') alignOverride = 'left';
      } else {
        nextCx = newW * 0.75;
        nextCy = newH * 0.52;
      }
    } else if (isWideToSquare) {
      if (layer.type === 'image' || layer.type === 'model3d' || ['rig3d', 'creature3d'].includes(layer.type)) {
        nextCx = clamp(cxNorm, 0.28, 0.72) * newW;
        nextCy = clamp(cyNorm, 0.26, 0.72) * newH;
      } else {
        nextCx = clamp(cxNorm * 1.12, 0.24, 0.74) * newW;
        nextCy = clamp(cyNorm, 0.14, 0.86) * newH;
      }
    }

    let x = Math.round(nextCx - w / 2);
    let y = Math.round(nextCy - h / 2);

    const allowBleedX = layer.type === 'image' || layer.type === 'model3d' || ['rig3d', 'creature3d'].includes(layer.type) || layer.type === 'vfx' ? Math.round(w * 0.18) : Math.round(newW * 0.02);
    const allowBleedY = layer.type === 'image' || layer.type === 'model3d' || ['rig3d', 'creature3d'].includes(layer.type) || layer.type === 'vfx' ? Math.round(h * 0.18) : Math.round(newH * 0.02);
    x = clamp(x, -allowBleedX, Math.max(-allowBleedX, newW - w + allowBleedX));
    y = clamp(y, -allowBleedY, Math.max(-allowBleedY, newH - h + allowBleedY));

    const styled = scaleStyleProps(layer, sizeScale);
    if (alignOverride) styled.align = alignOverride;

    return { ...styled, x, y, width: w, height: h };
  });

  // The icon puts the title across the subject, so the subject has to be behind it
  if (iconPlan) {
    const planned = layers.filter((l) => iconPlan.has(l.id));
    const hero = planned.find(isSubjectLayer);
    const labelIds = planned.filter((l) => l !== hero).map((l) => l.id);
    return { ...scene, width: newW, height: newH, layers: moveBelow(layers, hero.id, labelIds) };
  }

  return { ...scene, width: newW, height: newH, layers };
}
