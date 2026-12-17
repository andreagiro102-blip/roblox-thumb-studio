export const TEMPLATES = [
  {
    id: 'mythic-pet-simulator',
    name: 'Mythic Pet Simulator',
    category: 'Simulator',
    presetId: 'thumb-16-9',
    accent: '#a855f7',
    code: `<style>
  .scene {
    position: relative;
    width: 100%;
    height: 100%;
    background: radial-gradient(circle at 68% 45%, #38bdf8 0%, #2563eb 36%, #3b0764 82%, #14052b 100%);
    overflow: hidden;
  }
  .aura-orb {
    position: absolute;
    right: 120px;
    top: 80px;
    width: 920px;
    height: 920px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(244, 114, 182, 0.78) 0%, rgba(168, 85, 247, 0.45) 45%, transparent 72%);
    filter: blur(22px);
  }
  .ground {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 245px;
    border-top: 10px solid #0b0e17;
  }
  .title-wrap {
    position: absolute;
    left: 88px;
    top: 138px;
    transform: rotate(-5.5deg);
    z-index: 20;
  }
  .title-top {
    font-size: 162px;
    display: block;
  }
  .title-bottom {
    font-size: 196px;
    display: block;
    margin-top: -16px;
  }
  .update-badge {
    position: absolute;
    left: 104px;
    top: 52px;
    font-size: 46px;
    transform: rotate(-6deg);
    z-index: 25;
  }
  .luck-badge {
    position: absolute;
    left: 118px;
    bottom: 130px;
    font-size: 56px;
    transform: rotate(3.5deg);
    z-index: 25;
  }
  .pet-main {
    position: absolute;
    right: 125px;
    top: 195px;
    transform: rotate(7deg);
    z-index: 15;
  }
  .pet-side {
    position: absolute;
    right: 545px;
    bottom: 135px;
    transform: rotate(-11deg);
    z-index: 16;
  }
  .hero-char {
    position: absolute;
    left: 690px;
    bottom: 85px;
    transform: rotate(-4deg);
    z-index: 14;
  }
  .egg {
    position: absolute;
    right: 45px;
    bottom: 110px;
    width: 240px;
    height: 290px;
    z-index: 18;
    transform: rotate(12deg);
  }
</style>

<div class="scene">
  <div class="rbx-sunburst"></div>
  <div class="aura-orb"></div>
  <div class="rbx-speedlines"></div>
  <canvas id="fx-particles" width="1920" height="1080" style="position:absolute;inset:0;z-index:12;"></canvas>
  <canvas id="ground-studs" class="ground" width="1920" height="245"></canvas>

  <div class="rbx-badge rbx-badge-update update-badge">★ NEW UPDATE 9</div>

  <div class="title-wrap">
    <span class="rbx-title rbx-text-mythic title-top">MYTHIC</span>
    <span class="rbx-title rbx-text-gold title-bottom">PET WORLD!</span>
  </div>

  <div class="rbx-badge rbx-badge-op luck-badge">🔥 10X HATCH LUCK</div>

  <div id="hero" class="hero-char rbx-glow-cyan"></div>
  <div id="pet-dragon" class="pet-main rbx-glow-purple"></div>
  <div id="pet-cat" class="pet-side rbx-glow-gold"></div>

  <!-- Golden Mystery Egg -->
  <svg class="egg rbx-glow-gold" viewBox="0 0 220 270">
    <defs>
      <linearGradient id="eggG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="55%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
    </defs>
    <path d="M110 14 C174 14 206 112 206 176 C206 232 166 256 110 256 C54 256 14 232 14 176 C14 112 46 14 110 14 Z"
          fill="url(#eggG)" stroke="#0b0e17" stroke-width="10"/>
    <ellipse cx="76" cy="96" rx="22" ry="44" fill="#ffffff" opacity="0.4" transform="rotate(-18 76 96)"/>
    <text x="110" y="188" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="112" fill="#ffffff" stroke="#0b0e17" stroke-width="10" paint-order="stroke">?</text>
  </svg>

  <div class="rbx-vignette"></div>
</div>

<script>
  RbxThumb.drawStuds('#ground-studs', { color: '#22c55e', dark: '#14532d', highlight: '#86efac', rows: 6, cols: 16 });
  RbxThumb.drawParticles('#fx-particles', { type: 'stars', count: 55, colors: ['#fff7a8', '#f472b6', '#38e8ff', '#ffffff'] });
  RbxThumb.drawBlockyCharacter('#hero', {
    skin: '#ffd6a5',
    shirt: '#0284c7',
    shirtAccent: '#38bdf8',
    pants: '#1e1b4b',
    hair: '#29170f',
    face: 'hyped',
    pose: 'victory',
    accessory: 'crown',
    scale: 1.48
  });
  RbxThumb.drawPet('#pet-dragon', { style: 'dragon', rarity: 'mythic', scale: 2.35 });
  RbxThumb.drawPet('#pet-cat', { style: 'cat', rarity: 'legendary', scale: 1.45 });
</script>`,
  },
  {
    id: 'impossible-obby',
    name: '99% Impossible Obby',
    category: 'Obby',
    presetId: 'thumb-16-9',
    accent: '#ef4444',
    code: `<style>
  .scene {
    position: relative;
    width: 100%;
    height: 100%;
    background: linear-gradient(180deg, #0ea5e9 0%, #38bdf8 46%, #fde047 85%, #fb923c 100%);
    overflow: hidden;
  }
  .clouds {
    position: absolute;
    inset: 0;
    z-index: 2;
  }
  .title-block {
    position: absolute;
    left: 86px;
    top: 112px;
    transform: rotate(-6deg);
    z-index: 20;
  }
  .t1 { font-size: 158px; display: block; }
  .t2 { font-size: 190px; display: block; margin-top: -18px; }
  .fail-badge {
    position: absolute;
    right: 92px;
    top: 74px;
    font-size: 62px;
    transform: rotate(7deg);
    z-index: 24;
  }
  .runner {
    position: absolute;
    left: 860px;
    top: 230px;
    transform: rotate(8deg);
    z-index: 16;
  }
  .stages-svg {
    position: absolute;
    inset: 0;
    z-index: 10;
  }
</style>

<div class="scene">
  <div class="rbx-sunburst" style="opacity:0.75"></div>
  <div class="rbx-speedlines"></div>

  <!-- Floating Rainbow Obby Blocks -->
  <svg class="stages-svg" viewBox="0 0 1920 1080">
    <!-- Dramatic Clouds -->
    <g fill="#ffffff" opacity="0.88">
      <ellipse cx="260" cy="860" rx="280" ry="95"/>
      <ellipse cx="760" cy="960" rx="340" ry="110"/>
      <ellipse cx="1520" cy="880" rx="360" ry="120"/>
    </g>
    <!-- Neon Staircase Platforms -->
    <g stroke="#0b0e17" stroke-width="10" stroke-linejoin="round">
      <polygon points="180,880 560,820 620,890 240,955" fill="#ef4444"/>
      <polygon points="240,955 620,890 620,965 240,1030" fill="#991b1b"/>

      <polygon points="590,740 960,680 1020,750 650,815" fill="#f97316"/>
      <polygon points="650,815 1020,750 1020,825 650,890" fill="#c2410c"/>

      <polygon points="990,600 1370,540 1430,610 1050,675" fill="#facc15"/>
      <polygon points="1050,675 1430,610 1430,685 1050,750" fill="#a16207"/>

      <polygon points="1390,455 1780,395 1840,465 1450,530" fill="#22c55e"/>
      <polygon points="1450,530 1840,465 1840,540 1450,605" fill="#15803d"/>
    </g>
    <!-- Laser Hazard Beam -->
    <line x1="1260" y1="300" x2="1260" y2="900" stroke="#ff2e2e" stroke-width="26" opacity="0.55"/>
    <line x1="1260" y1="300" x2="1260" y2="900" stroke="#ffffff" stroke-width="8"/>
  </svg>

  <canvas id="obby-fx" width="1920" height="1080" style="position:absolute;inset:0;z-index:14"></canvas>

  <div class="title-block">
    <span class="rbx-title rbx-text-fire t1">MEGA</span>
    <span class="rbx-title rbx-text-white t2">OBBY!</span>
  </div>

  <div class="rbx-badge rbx-badge-update fail-badge">💀 99% FAIL!</div>

  <div id="runner" class="runner rbx-glow-gold"></div>
  <div class="rbx-vignette"></div>
</div>

<script>
  RbxThumb.drawParticles('#obby-fx', { type: 'confetti', count: 65, colors: ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#a855f7'] });
  RbxThumb.drawBlockyCharacter('#runner', {
    skin: '#ffe0b2',
    shirt: '#ef4444',
    shirtAccent: '#fde047',
    pants: '#0f172a',
    hair: '#1e1b4b',
    face: 'shocked',
    pose: 'run',
    accessory: 'halo',
    scale: 1.55
  });
</script>`,
  },
  {
    id: 'anime-battlegrounds',
    name: 'Anime Battlegrounds VS',
    category: 'PvP / Anime',
    presetId: 'thumb-16-9',
    accent: '#00d2ff',
    code: `<style>
  .scene {
    position: relative;
    width: 100%;
    height: 100%;
    background: #070612;
    overflow: hidden;
  }
  .split-left {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 24% 55%, #06b6d4 0%, #1d4ed8 42%, #090d24 85%);
    clip-path: polygon(0 0, 56% 0, 44% 100%, 0 100%);
  }
  .split-right {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 76% 55%, #f43f5e 0%, #7e22ce 45%, #12041f 85%);
    clip-path: polygon(56% 0, 100% 0, 100% 100%, 44% 100%);
  }
  .slash-beam {
    position: absolute;
    inset: 0;
    z-index: 12;
  }
  .fighter-l {
    position: absolute;
    left: 140px;
    bottom: 40px;
    transform: rotate(-5deg);
    z-index: 14;
  }
  .fighter-r {
    position: absolute;
    right: 135px;
    bottom: 40px;
    transform: scaleX(-1) rotate(-5deg);
    z-index: 14;
  }
  .vs-badge {
    position: absolute;
    left: 50%;
    top: 46%;
    transform: translate(-50%, -50%) rotate(-8deg);
    font-size: 138px;
    padding: 16px 46px;
    z-index: 25;
  }
  .top-title {
    position: absolute;
    width: 100%;
    text-align: center;
    top: 42px;
    font-size: 148px;
    z-index: 24;
  }
  .bottom-tag {
    position: absolute;
    left: 50%;
    bottom: 58px;
    transform: translateX(-50%);
    font-size: 52px;
    z-index: 24;
  }
</style>

<div class="scene">
  <div class="split-left"></div>
  <div class="split-right"></div>
  <div class="rbx-speedlines" style="opacity:0.95"></div>

  <svg class="slash-beam" viewBox="0 0 1920 1080">
    <polygon points="1065,0 1105,0 860,1080 815,1080" fill="#ffffff" opacity="0.92"/>
    <polygon points="1040,0 1130,0 885,1080 790,1080" fill="#38e8ff" opacity="0.4"/>
  </svg>

  <canvas id="bolt-fx" width="1920" height="1080" style="position:absolute;inset:0;z-index:16"></canvas>

  <div class="rbx-title rbx-text-cyber top-title">AWAKENED CLASH</div>

  <div id="f1" class="fighter-l rbx-glow-cyan"></div>
  <div id="f2" class="fighter-r rbx-glow-red"></div>

  <div class="rbx-badge rbx-badge-op vs-badge">VS</div>
  <div class="rbx-badge rbx-badge-vs bottom-tag">⚡ NEW AWAKENING</div>

  <div class="rbx-vignette"></div>
</div>

<script>
  RbxThumb.drawParticles('#bolt-fx', { type: 'lightning', count: 22, colors: ['#38e8ff', '#f472b6', '#fde047', '#ffffff'], minSize: 22, maxSize: 48 });
  RbxThumb.drawBlockyCharacter('#f1', {
    skin: '#ffe0bd',
    shirt: '#0284c7',
    shirtAccent: '#e0f2fe',
    pants: '#0f172a',
    hair: '#38bdf8',
    face: 'cool',
    pose: 'hero',
    accessory: 'sword',
    scale: 1.82
  });
  RbxThumb.drawBlockyCharacter('#f2', {
    skin: '#fcd5b5',
    shirt: '#991b1b',
    shirtAccent: '#f43f5e',
    pants: '#18181b',
    hair: '#f43f5e',
    face: 'angry',
    pose: 'hero',
    accessory: 'wings',
    scale: 1.82
  });
</script>`,
  },
  {
    id: 'mega-tycoon',
    name: 'Mega Cash Tycoon',
    category: 'Tycoon',
    presetId: 'thumb-16-9',
    accent: '#22c55e',
    code: `<style>
  .scene {
    position: relative;
    width: 100%;
    height: 100%;
    background: radial-gradient(circle at 60% 35%, #4ade80 0%, #15803d 45%, #052e16 100%);
    overflow: hidden;
  }
  .floor {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 290px;
    border-top: 10px solid #0b0e17;
  }
  .title-box {
    position: absolute;
    left: 92px;
    top: 145px;
    transform: rotate(-5deg);
    z-index: 20;
  }
  .t1 { font-size: 160px; display: block; }
  .t2 { font-size: 196px; display: block; margin-top: -16px; }
  .ceo {
    position: absolute;
    right: 170px;
    bottom: 90px;
    z-index: 16;
  }
  .cash-pill {
    position: absolute;
    left: 112px;
    bottom: 130px;
    font-size: 62px;
    transform: rotate(3deg);
    z-index: 24;
  }
  .vault {
    position: absolute;
    right: 540px;
    bottom: 180px;
    width: 340px;
    height: 300px;
    z-index: 12;
  }
</style>

<div class="scene">
  <div class="rbx-sunburst"></div>
  <div class="rbx-halftone"></div>
  <canvas id="tycoon-floor" class="floor" width="1920" height="290"></canvas>
  <canvas id="coins-fx" width="1920" height="1080" style="position:absolute;inset:0;z-index:15"></canvas>

  <!-- Glowing Cash Stack SVG -->
  <svg class="vault rbx-glow-green" viewBox="0 0 320 260">
    <g stroke="#0b0e17" stroke-width="9" stroke-linejoin="round">
      <rect x="20" y="135" width="260" height="90" rx="14" fill="#16a34a"/>
      <rect x="38" y="88" width="260" height="90" rx="14" fill="#22c55e"/>
      <rect x="24" y="42" width="260" height="90" rx="14" fill="#4ade80"/>
      <rect x="122" y="42" width="64" height="183" fill="#facc15"/>
    </g>
    <text x="154" y="106" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="68" fill="#0b0e17">$</text>
  </svg>

  <div class="title-box">
    <span class="rbx-title rbx-text-gold t1">BILLIONAIRE</span>
    <span class="rbx-title rbx-text-emerald t2">TYCOON!</span>
  </div>

  <div class="rbx-badge rbx-robux-tag cash-pill">💸 $999,999,999</div>

  <div id="ceo" class="ceo rbx-glow-gold"></div>
  <div class="rbx-vignette"></div>
</div>

<script>
  RbxThumb.drawStuds('#tycoon-floor', { color: '#334155', dark: '#0f172a', highlight: '#94a3b8', rows: 6, cols: 16 });
  RbxThumb.drawParticles('#coins-fx', { type: 'coins', count: 44, minSize: 16, maxSize: 38 });
  RbxThumb.drawBlockyCharacter('#ceo', {
    skin: '#ffd6a5',
    shirt: '#111827',
    shirtAccent: '#facc15',
    pants: '#111827',
    hair: '#451a03',
    face: 'cool',
    pose: 'victory',
    accessory: 'crown',
    scale: 1.78
  });
</script>`,
  },
  {
    id: 'square-game-icon',
    name: 'Square Game Icon (1:1)',
    category: 'Game Icon',
    presetId: 'icon-1-1',
    accent: '#f59e0b',
    code: `<style>
  .scene {
    position: relative;
    width: 100%;
    height: 100%;
    background: radial-gradient(circle at 50% 44%, #facc15 0%, #ea580c 52%, #7c2d12 100%);
    overflow: hidden;
  }
  .pet-wrap {
    position: absolute;
    left: 50%;
    top: 48%;
    transform: translate(-50%, -52%) rotate(-4deg);
    z-index: 12;
  }
  .icon-title {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 22px;
    text-align: center;
    font-size: 92px;
    -webkit-text-stroke: 9px #0b0e17;
    transform: rotate(-3deg);
    z-index: 20;
  }
  .top-pill {
    position: absolute;
    left: 50%;
    top: 18px;
    transform: translateX(-50%) rotate(2deg);
    font-size: 26px;
    padding: 7px 20px;
    border-width: 4px;
    border-radius: 14px;
    box-shadow: 0 5px 0 #0b0e17;
    z-index: 20;
  }
</style>

<div class="scene">
  <div class="rbx-sunburst"></div>
  <div class="rbx-speedlines"></div>
  <canvas id="icon-fx" width="512" height="512" style="position:absolute;inset:0;z-index:10"></canvas>
  <div class="rbx-badge rbx-badge-update top-pill">NEW!</div>
  <div id="icon-pet" class="pet-wrap rbx-glow-gold"></div>
  <div class="rbx-title rbx-text-gold icon-title">PET X</div>
  <div class="rbx-vignette"></div>
</div>

<script>
  RbxThumb.drawParticles('#icon-fx', { type: 'stars', count: 28, minSize: 6, maxSize: 18, colors: ['#fff7a8', '#ffffff', '#38e8ff'] });
  RbxThumb.drawPet('#icon-pet', { style: 'dragon', rarity: 'legendary', scale: 1.38 });
</script>`,
  },
];
