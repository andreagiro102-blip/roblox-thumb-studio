// Builds the self-contained HTML document for the fixed-resolution Roblox Thumbnail stage
// Injects Google Fonts, built-in rbx-* CSS utilities, and the window.RbxThumb JavaScript SDK.

const ROBLOX_FONTS_LINK =
  'https://fonts.googleapis.com/css2?family=Bangers&family=Bungee&family=Fredoka:wght@600;700&family=Lilita+One&family=Luckiest+Guy&family=Montserrat:wght@800;900&family=Rubik:wght@800;900&family=Titan+One&display=swap';

export const RBX_BASE_CSS = `
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #090b10;
  -webkit-font-smoothing: antialiased;
}
#stage {
  position: relative;
  overflow: hidden;
  font-family: 'Fredoka', 'Rubik', 'Montserrat', system-ui, sans-serif;
  user-select: none;
}

/* ---- Iconic Roblox Typography ---- */
.rbx-title {
  font-family: 'Lilita One', 'Titan One', 'Fredoka', Impact, sans-serif;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  line-height: 0.94;
  paint-order: stroke fill;
  -webkit-text-stroke: 14px #0b0e17;
  filter: drop-shadow(0 12px 0 #070910) drop-shadow(0 20px 28px rgba(0, 0, 0, 0.72));
}

.rbx-text-gold {
  background: linear-gradient(180deg, #fff8b0 0%, #ffd83d 42%, #ff9900 80%, #ff6a00 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.rbx-text-emerald {
  background: linear-gradient(180deg, #d8ffe4 0%, #4ade80 42%, #16a34a 85%, #0f7a38 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.rbx-text-fire {
  background: linear-gradient(180deg, #fff5a8 0%, #ff9e1b 45%, #ff2e2e 85%, #b91c1c 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.rbx-text-cyber {
  background: linear-gradient(180deg, #e0ffff 0%, #38e8ff 45%, #0284c7 85%, #1d4ed8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.rbx-text-mythic {
  background: linear-gradient(180deg, #ffe3ff 0%, #f472b6 38%, #a855f7 76%, #6d28d9 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.rbx-text-white {
  background: linear-gradient(180deg, #ffffff 0%, #f1f5f9 62%, #cbd5e1 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* ---- VFX Overlays ---- */
.rbx-sunburst {
  position: absolute;
  inset: -45%;
  background: repeating-conic-gradient(
    from 0deg,
    rgba(255, 255, 255, 0.16) 0deg 10deg,
    transparent 10deg 22deg
  );
  pointer-events: none;
}
.rbx-speedlines {
  position: absolute;
  inset: -30%;
  background: repeating-conic-gradient(
    from 4deg,
    rgba(255, 255, 255, 0.22) 0deg 1.4deg,
    transparent 1.4deg 8deg
  );
  -webkit-mask-image: radial-gradient(circle at center, transparent 34%, black 72%);
  mask-image: radial-gradient(circle at center, transparent 34%, black 72%);
  pointer-events: none;
}
.rbx-halftone {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(0, 0, 0, 0.24) 2px, transparent 2.5px);
  background-size: 16px 16px;
  pointer-events: none;
}
.rbx-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 48%, rgba(5, 8, 18, 0.68) 100%);
  pointer-events: none;
}

/* ---- Rim Glows ---- */
.rbx-glow-gold {
  filter: drop-shadow(0 0 28px rgba(255, 200, 40, 0.9)) drop-shadow(0 18px 28px rgba(0, 0, 0, 0.65));
}
.rbx-glow-purple {
  filter: drop-shadow(0 0 32px rgba(192, 100, 255, 0.95)) drop-shadow(0 18px 28px rgba(0, 0, 0, 0.65));
}
.rbx-glow-cyan {
  filter: drop-shadow(0 0 30px rgba(0, 229, 255, 0.92)) drop-shadow(0 18px 28px rgba(0, 0, 0, 0.65));
}
.rbx-glow-red {
  filter: drop-shadow(0 0 30px rgba(255, 58, 58, 0.95)) drop-shadow(0 18px 28px rgba(0, 0, 0, 0.65));
}
.rbx-glow-green {
  filter: drop-shadow(0 0 30px rgba(52, 211, 153, 0.92)) drop-shadow(0 18px 28px rgba(0, 0, 0, 0.65));
}

/* ---- Authentic Roblox Badges ---- */
.rbx-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 32px;
  border-radius: 22px;
  border: 6px solid #0b0e17;
  font-family: 'Lilita One', 'Fredoka', sans-serif;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #ffffff;
  text-shadow: 0 4px 0 rgba(0, 0, 0, 0.55);
  box-shadow: 0 10px 0 #0b0e17, 0 18px 30px rgba(0, 0, 0, 0.45), inset 0 6px 0 rgba(255, 255, 255, 0.35);
}
.rbx-badge-update {
  background: linear-gradient(180deg, #ff5f6d 0%, #dc2626 100%);
}
.rbx-badge-op {
  background: linear-gradient(180deg, #facc15 0%, #ea580c 100%);
}
.rbx-badge-vs {
  background: linear-gradient(180deg, #a855f7 0%, #6d28d9 100%);
}
.rbx-robux-tag {
  background: linear-gradient(180deg, #4ade80 0%, #15803d 100%);
}
`;

function buildSdkScript(bridgeUrl) {
  const safeBridge = JSON.stringify((bridgeUrl || '').replace(/\/$/, ''));
  return `
window.RbxThumb = (function () {
  const BRIDGE = ${safeBridge};

  function resolveEl(target) {
    if (!target) return null;
    if (typeof target === 'string') return document.querySelector(target);
    return target;
  }

  function avatar(usernameOrId, opts = {}) {
    const type = opts.type || 'full';
    const size = opts.size || 720;
    const base = BRIDGE || '';
    return base + '/api/roblox/avatar?user=' + encodeURIComponent(String(usernameOrId || 'Roblox')) + '&type=' + encodeURIComponent(type) + '&size=' + encodeURIComponent(size);
  }

  function gameIcon(id, size = 512) {
    const base = BRIDGE || '';
    return base + '/api/roblox/game-icon?id=' + encodeURIComponent(String(id || '')) + '&size=' + encodeURIComponent(size);
  }

  function drawParticles(target, opts = {}) {
    const canvas = resolveEl(target);
    if (!canvas || !canvas.getContext) return;
    const rect = canvas.getBoundingClientRect();
    const w = canvas.width || Math.round(rect.width) || 1920;
    const h = canvas.height || Math.round(rect.height) || 1080;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const type = opts.type || 'stars';
    const count = opts.count || 48;
    const colors = opts.colors || ['#fff7a8', '#ffd83d', '#38e8ff', '#ffffff', '#f472b6'];

    // Deterministic pseudo-random so renders stay crisp and reproducible
    let seed = opts.seed || 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const size = (opts.minSize || 8) + rand() * ((opts.maxSize || 28) - (opts.minSize || 8));
      const color = colors[Math.floor(rand() * colors.length)];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI * 2);

      if (type === 'stars') {
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const r = p % 2 === 0 ? size : size * 0.28;
          const a = (p * Math.PI) / 4;
          if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (type === 'coins') {
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = Math.max(3, size * 0.14);
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(-size * 0.2, -size * 0.2, size * 0.45, size * 0.22, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (type === 'lightning') {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3 + rand() * 5;
        ctx.shadowColor = color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        let lx = 0, ly = 0;
        ctx.moveTo(lx, ly);
        for (let s = 0; s < 5; s++) {
          lx += (rand() - 0.5) * size * 2.4;
          ly += size * 1.4;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      } else if (type === 'confetti') {
        ctx.fillStyle = color;
        ctx.fillRect(-size * 0.6, -size * 0.3, size * 1.2, size * 0.6);
      } else if (type === 'embers' || type === 'sparks') {
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.9, size * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawStuds(target, opts = {}) {
    const canvas = resolveEl(target);
    if (!canvas || !canvas.getContext) return;
    const w = canvas.width || 1920;
    const h = canvas.height || 420;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const base = opts.color || '#22c55e';
    const dark = opts.dark || '#15803d';
    const hi = opts.highlight || '#86efac';
    const rows = opts.rows || 7;
    const cols = opts.cols || 18;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, dark);
    grad.addColorStop(1, base);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const y = t * h;
      const rx = 20 + t * 24;
      const ry = 8 + t * 10;
      const step = w / cols;
      for (let c = -1; c <= cols + 1; c++) {
        const x = (c + (r % 2 ? 0.5 : 0)) * step;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(x, y + ry * 0.45, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = base;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = hi;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.ellipse(x - rx * 0.2, y - ry * 0.22, rx * 0.48, ry * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawBlockyCharacter(target, opts = {}) {
    const el = resolveEl(target);
    if (!el) return;
    const skin = opts.skin || '#ffd29d';
    const shirt = opts.shirt || '#2563eb';
    const shirtAccent = opts.shirtAccent || '#60a5fa';
    const pants = opts.pants || '#1e293b';
    const hair = opts.hair || '#3b2416';
    const face = opts.face || 'hyped';
    const pose = opts.pose || 'hero';
    const accessory = opts.accessory || 'crown';
    const scale = opts.scale || 1;

    const leftArmRot = pose === 'victory' ? -135 : pose === 'run' ? -45 : -22;
    const rightArmRot = pose === 'victory' ? 135 : pose === 'run' ? 50 : 28;
    const leftLegRot = pose === 'run' ? 28 : -5;
    const rightLegRot = pose === 'run' ? -30 : 6;

    let faceSvg = '';
    if (face === 'angry') {
      faceSvg = \`
        <path d="M122 108 L145 118 M178 108 L155 118" stroke="#111827" stroke-width="6" stroke-linecap="round"/>
        <circle cx="135" cy="126" r="7" fill="#111827"/><circle cx="165" cy="126" r="7" fill="#111827"/>
        <path d="M132 152 Q150 140 168 152" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/>
      \`;
    } else if (face === 'cool') {
      faceSvg = \`
        <rect x="116" y="110" width="32" height="20" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
        <rect x="152" y="110" width="32" height="20" rx="5" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
        <line x1="148" y1="118" x2="152" y2="118" stroke="#38bdf8" stroke-width="4"/>
        <path d="M135 148 Q154 158 168 144" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/>
      \`;
    } else if (face === 'shocked') {
      faceSvg = \`
        <circle cx="134" cy="120" r="10" fill="#fff" stroke="#111827" stroke-width="4"/><circle cx="134" cy="120" r="4" fill="#111827"/>
        <circle cx="166" cy="120" r="10" fill="#fff" stroke="#111827" stroke-width="4"/><circle cx="166" cy="120" r="4" fill="#111827"/>
        <ellipse cx="150" cy="150" rx="14" ry="18" fill="#7f1d1d" stroke="#111827" stroke-width="5"/>
      \`;
    } else {
      // hyped
      faceSvg = \`
        <circle cx="134" cy="120" r="8" fill="#111827"/><circle cx="131" cy="117" r="2.8" fill="#fff"/>
        <circle cx="166" cy="120" r="8" fill="#111827"/><circle cx="163" cy="117" r="2.8" fill="#fff"/>
        <path d="M126 138 Q150 168 174 138 Z" fill="#ffffff" stroke="#111827" stroke-width="5" stroke-linejoin="round"/>
      \`;
    }

    let accSvg = '';
    if (accessory === 'crown') {
      accSvg = \`
        <path d="M108 78 L118 36 L138 62 L150 28 L162 62 L182 36 L192 78 Z"
              fill="url(#rbxCrownGrad)" stroke="#0f172a" stroke-width="6" stroke-linejoin="round"/>
        <circle cx="150" cy="58" r="7" fill="#ef4444" stroke="#0f172a" stroke-width="3"/>
        <circle cx="126" cy="64" r="5" fill="#38bdf8" stroke="#0f172a" stroke-width="2.5"/>
        <circle cx="174" cy="64" r="5" fill="#38bdf8" stroke="#0f172a" stroke-width="2.5"/>
      \`;
    } else if (accessory === 'halo') {
      accSvg = \`
        <ellipse cx="150" cy="48" rx="46" ry="13" fill="none" stroke="#fde047" stroke-width="11"/>
        <ellipse cx="150" cy="48" rx="46" ry="13" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.8"/>
      \`;
    } else if (accessory === 'sword') {
      accSvg = \`
        <g transform="translate(232, 165) rotate(28)">
          <rect x="-8" y="-120" width="16" height="108" rx="4" fill="#38e8ff" stroke="#0f172a" stroke-width="5"/>
          <rect x="-24" y="-14" width="48" height="14" rx="5" fill="#fbbf24" stroke="#0f172a" stroke-width="5"/>
          <rect x="-7" y="0" width="14" height="30" rx="4" fill="#475569" stroke="#0f172a" stroke-width="5"/>
        </g>
      \`;
    } else if (accessory === 'wings') {
      accSvg = \`
        <path d="M98 200 C30 130 10 210 38 275 C62 295 88 260 98 245 Z" fill="#a855f7" stroke="#0f172a" stroke-width="6"/>
        <path d="M202 200 C270 130 290 210 262 275 C238 295 212 260 202 245 Z" fill="#a855f7" stroke="#0f172a" stroke-width="6"/>
      \`;
    }

    el.innerHTML = \`
      <svg viewBox="0 0 300 420" width="\${Math.round(300 * scale)}" height="\${Math.round(420 * scale)}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
        <defs>
          <linearGradient id="rbxCrownGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="60%" stop-color="#facc15"/>
            <stop offset="100%" stop-color="#ea580c"/>
          </linearGradient>
        </defs>
        \${accessory === 'wings' ? accSvg : ''}
        <!-- Legs -->
        <g transform="translate(124, 290) rotate(\${leftLegRot})">
          <rect x="-22" y="0" width="44" height="102" rx="10" fill="\${pants}" stroke="#0b0e17" stroke-width="7"/>
          <rect x="-14" y="8" width="12" height="82" rx="5" fill="#ffffff" opacity="0.12"/>
        </g>
        <g transform="translate(176, 290) rotate(\${rightLegRot})">
          <rect x="-22" y="0" width="44" height="102" rx="10" fill="\${pants}" stroke="#0b0e17" stroke-width="7"/>
          <rect x="-14" y="8" width="12" height="82" rx="5" fill="#ffffff" opacity="0.12"/>
        </g>
        <!-- Left Arm -->
        <g transform="translate(88, 195) rotate(\${leftArmRot})">
          <rect x="-20" y="-8" width="42" height="108" rx="12" fill="\${skin}" stroke="#0b0e17" stroke-width="7"/>
          <rect x="-20" y="-8" width="42" height="44" rx="10" fill="\${shirt}" stroke="#0b0e17" stroke-width="7"/>
        </g>
        <!-- Right Arm -->
        <g transform="translate(212, 195) rotate(\${rightArmRot})">
          <rect x="-22" y="-8" width="42" height="108" rx="12" fill="\${skin}" stroke="#0b0e17" stroke-width="7"/>
          <rect x="-22" y="-8" width="42" height="44" rx="10" fill="\${shirt}" stroke="#0b0e17" stroke-width="7"/>
        </g>
        <!-- Torso -->
        <rect x="96" y="176" width="108" height="122" rx="14" fill="\${shirt}" stroke="#0b0e17" stroke-width="7"/>
        <path d="M114 186 L186 186 L176 232 L124 232 Z" fill="\${shirtAccent}" opacity="0.45"/>
        <rect x="104" y="184" width="16" height="102" rx="6" fill="#ffffff" opacity="0.16"/>
        <!-- Head -->
        <rect x="104" y="76" width="92" height="94" rx="22" fill="\${skin}" stroke="#0b0e17" stroke-width="7"/>
        <path d="M104 102 C104 72 196 72 196 102 L196 90 C196 68 104 68 104 90 Z" fill="\${hair}"/>
        <path d="M102 98 C108 66 192 66 198 98 C184 84 166 94 150 84 C132 95 116 84 102 98 Z" fill="\${hair}" stroke="#0b0e17" stroke-width="5" stroke-linejoin="round"/>
        \${faceSvg}
        \${accessory !== 'wings' ? accSvg : ''}
      </svg>
    \`;
  }

  function drawPet(target, opts = {}) {
    const el = resolveEl(target);
    if (!el) return;
    const style = opts.style || 'dragon';
    const rarity = opts.rarity || 'mythic';
    const scale = opts.scale || 1;

    const palettes = {
      mythic: { body: '#a855f7', dark: '#6b21a8', accent: '#f472b6', eye: '#38e8ff', glow: '#e879f9' },
      legendary: { body: '#f59e0b', dark: '#b45309', accent: '#fef08a', eye: '#ffffff', glow: '#facc15' },
      epic: { body: '#3b82f6', dark: '#1d4ed8', accent: '#38e8ff', eye: '#fde047', glow: '#60a5fa' },
      rare: { body: '#22c55e', dark: '#15803d', accent: '#bbf7d0', eye: '#ffffff', glow: '#4ade80' },
    };
    const p = palettes[rarity] || palettes.mythic;
    const body = opts.color || p.body;
    const dark = opts.dark || p.dark;
    const accent = opts.accent || p.accent;

    let extras = '';
    if (style === 'dragon') {
      extras = \`
        <path d="M44 108 L6 66 L22 134 L48 148 Z" fill="\${accent}" stroke="#0b0e17" stroke-width="7" stroke-linejoin="round"/>
        <path d="M196 108 L234 66 L218 134 L192 148 Z" fill="\${accent}" stroke="#0b0e17" stroke-width="7" stroke-linejoin="round"/>
        <path d="M62 60 L44 20 L86 48 Z" fill="#fef08a" stroke="#0b0e17" stroke-width="6" stroke-linejoin="round"/>
        <path d="M178 60 L196 20 L154 48 Z" fill="#fef08a" stroke="#0b0e17" stroke-width="6" stroke-linejoin="round"/>
      \`;
    } else if (style === 'cat') {
      extras = \`
        <path d="M56 66 L50 18 L98 52 Z" fill="\${body}" stroke="#0b0e17" stroke-width="7" stroke-linejoin="round"/>
        <path d="M184 66 L190 18 L142 52 Z" fill="\${body}" stroke="#0b0e17" stroke-width="7" stroke-linejoin="round"/>
        <path d="M62 58 L60 34 L84 52 Z" fill="\${accent}"/>
        <path d="M178 58 L180 34 L156 52 Z" fill="\${accent}"/>
      \`;
    } else if (style === 'dog') {
      extras = \`
        <rect x="26" y="72" width="28" height="62" rx="12" fill="\${dark}" stroke="#0b0e17" stroke-width="7"/>
        <rect x="186" y="72" width="28" height="62" rx="12" fill="\${dark}" stroke="#0b0e17" stroke-width="7"/>
      \`;
    } else if (style === 'dominus') {
      extras = \`
        <path d="M36 64 L120 18 L204 64 L196 184 L120 202 L44 184 Z" fill="\${dark}" stroke="#0b0e17" stroke-width="8" stroke-linejoin="round"/>
        <path d="M72 46 L120 12 L168 46" fill="none" stroke="#facc15" stroke-width="8" stroke-linecap="round"/>
      \`;
    }

    el.innerHTML = \`
      <svg viewBox="0 0 240 230" width="\${Math.round(240 * scale)}" height="\${Math.round(230 * scale)}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
        <ellipse cx="120" cy="126" rx="95" ry="90" fill="\${p.glow}" opacity="0.28"/>
        \${extras}
        <!-- Iconic Simulator Blocky Cube Body -->
        <rect x="46" y="52" width="148" height="144" rx="28" fill="\${body}" stroke="#0b0e17" stroke-width="8"/>
        <path d="M54 146 L186 146 L186 168 C186 182 176 190 164 190 L76 190 C64 190 54 182 54 168 Z" fill="\${dark}" opacity="0.55"/>
        <!-- Glossy Specular Highlight -->
        <rect x="64" y="64" width="112" height="24" rx="12" fill="#ffffff" opacity="0.34"/>
        <!-- Cute Eyes -->
        <circle cx="92" cy="118" r="16" fill="#0b0e17"/>
        <circle cx="148" cy="118" r="16" fill="#0b0e17"/>
        <circle cx="96" cy="113" r="6" fill="\${p.eye}"/>
        <circle cx="152" cy="113" r="6" fill="\${p.eye}"/>
        <circle cx="87" cy="124" r="3" fill="#ffffff"/>
        <circle cx="143" cy="124" r="3" fill="#ffffff"/>
        <!-- Smile / Snout -->
        <path d="M106 144 Q120 158 134 144" stroke="#0b0e17" stroke-width="7" fill="none" stroke-linecap="round"/>
        <ellipse cx="72" cy="138" rx="10" ry="6" fill="#fda4af" opacity="0.7"/>
        <ellipse cx="168" cy="138" rx="10" ry="6" fill="#fda4af" opacity="0.7"/>
      </svg>
    \`;
  }

  return {
    avatar,
    gameIcon,
    drawParticles,
    drawStuds,
    drawBlockyCharacter,
    drawPet,
  };
})();
`;
}

export function buildStageDocument({ code, width, height, bridgeUrl }) {
  const safeCode = code || '';
  return `<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link href="${ROBLOX_FONTS_LINK}" rel="stylesheet" crossorigin="anonymous" />
  <style>${RBX_BASE_CSS}</style>
  <style>
    #stage {
      width: ${width}px;
      height: ${height}px;
    }
  </style>
  <script>
    window.addEventListener('error', function (e) {
      window.parent && window.parent.postMessage({
        type: 'bloxthumb:runtime-error',
        message: e.message || String(e.error || 'Runtime error'),
        line: e.lineno || 0
      }, '*');
    });
    ${buildSdkScript(bridgeUrl)}
  </script>
</head>
<body>
  <div id="stage">
    ${safeCode}
  </div>
  <script>
    window.addEventListener('load', function () {
      window.parent && window.parent.postMessage({ type: 'bloxthumb:rendered' }, '*');
    });
  </script>
</body>
</html>`;
}
