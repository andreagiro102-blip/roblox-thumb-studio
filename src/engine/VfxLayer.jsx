import React, { useEffect, useRef } from 'react';

function seededRand(seed = 101) {
  let s = Math.abs(Math.floor(seed)) || 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CANVAS_VFX = ['embers', 'lightning', 'bokeh', 'lens-flare', 'anime-impact', 'confetti', 'snow-mist'];

export function VfxLayer({ layer }) {
  const canvasRef = useRef(null);
  const fx = layer.fxType || 'embers';

  useEffect(() => {
    if (!CANVAS_VFX.includes(fx)) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = Math.max(64, Math.round(layer.width || 1920));
    const h = Math.max(64, Math.round(layer.height || 1080));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const rand = seededRand(layer.seed || 101);
    const c1 = layer.color || '#38e8ff';
    const c2 = layer.secondaryColor || '#ff3b8d';
    const intensity = Number(layer.intensity ?? 0.8);
    const count = Math.max(4, Math.min(200, Number(layer.count || 56)));

    if (fx === 'embers') {
      for (let i = 0; i < count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const len = 8 + rand() * 34;
        const thick = 2 + rand() * 5;
        const angle = -0.7 + (rand() - 0.5) * 0.7;
        const col = rand() > 0.35 ? c1 : c2;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.globalAlpha = (0.35 + rand() * 0.65) * intensity;
        ctx.shadowColor = col;
        ctx.shadowBlur = 18;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 0, len, thick, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, len * 0.45, thick * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (fx === 'lightning') {
      const bolts = Math.min(24, Math.max(3, Math.round(count / 3)));
      for (let b = 0; b < bolts; b++) {
        const col = b % 2 === 0 ? c1 : c2;
        let x = rand() * w;
        let y = rand() * h * 0.35;
        ctx.save();
        ctx.globalAlpha = (0.55 + rand() * 0.45) * intensity;
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 28;
        ctx.lineWidth = 4 + rand() * 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const pts = [[x, y]];
        for (let s = 0; s < 8; s++) {
          x += (rand() - 0.5) * 210;
          y += 70 + rand() * 110;
          pts.push([x, y]);
        }

        ctx.beginPath();
        pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.shadowBlur = 6;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }
    } else if (fx === 'bokeh') {
      for (let i = 0; i < count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 10 + rand() * 68;
        const col = rand() > 0.4 ? c1 : c2;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, col);
        grad.addColorStop(0.55, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = (0.1 + rand() * 0.35) * intensity;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (fx === 'lens-flare') {
      const cx = w * 0.62;
      const cy = h * 0.34;
      const streak = ctx.createLinearGradient(0, cy, w, cy);
      streak.addColorStop(0, 'rgba(0,0,0,0)');
      streak.addColorStop(0.45, c1);
      streak.addColorStop(0.62, '#ffffff');
      streak.addColorStop(0.8, c2);
      streak.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = 0.65 * intensity;
      ctx.fillStyle = streak;
      ctx.fillRect(0, cy - 8, w, 16);

      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 320);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.22, c1);
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, 320, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (fx === 'anime-impact') {
      // Dramatic manga impact spikes radiating from focal center
      const cx = w * 0.62;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.85;
      const spikes = Math.max(24, Math.min(110, count));
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 + (rand() - 0.5) * 0.04;
        const innerR = (0.24 + rand() * 0.22) * Math.min(w, h);
        const spread = 0.008 + rand() * 0.018;
        ctx.save();
        ctx.globalAlpha = (0.28 + rand() * 0.55) * intensity;
        ctx.fillStyle = i % 3 === 0 ? c2 : c1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
        ctx.lineTo(cx + Math.cos(a - spread) * maxR, cy + Math.sin(a - spread) * maxR);
        ctx.lineTo(cx + Math.cos(a + spread) * maxR, cy + Math.sin(a + spread) * maxR);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (fx === 'confetti') {
      const palette = [c1, c2, '#facc15', '#4ade80', '#ffffff', '#38bdf8'];
      for (let i = 0; i < count * 1.4; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const cw = 12 + rand() * 24;
        const ch = 6 + rand() * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI * 2);
        ctx.globalAlpha = (0.55 + rand() * 0.45) * intensity;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
        ctx.restore();
      }
    } else if (fx === 'snow-mist') {
      // Soft rolling bottom fog + drifting frost flakes
      const fog = ctx.createLinearGradient(0, h * 0.45, 0, h);
      fog.addColorStop(0, 'rgba(0,0,0,0)');
      fog.addColorStop(1, c1);
      ctx.save();
      ctx.globalAlpha = 0.36 * intensity;
      ctx.fillStyle = fog;
      ctx.fillRect(0, h * 0.45, w, h * 0.55);
      ctx.restore();

      for (let i = 0; i < count * 1.3; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 2 + rand() * 8;
        ctx.save();
        ctx.globalAlpha = (0.25 + rand() * 0.65) * intensity;
        ctx.fillStyle = rand() > 0.25 ? '#ffffff' : c2;
        ctx.shadowColor = c1;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }, [fx, layer.width, layer.height, layer.color, layer.secondaryColor, layer.intensity, layer.count, layer.seed]);

  if (fx === 'glow-orb') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${layer.color || '#00d8ff'} 0%, ${layer.secondaryColor || 'transparent'} 48%, transparent 72%)`,
          opacity: layer.intensity ?? 0.8,
          filter: 'blur(26px)',
          pointerEvents: 'none',
        }}
      />
    );
  }

  if (fx === 'sunburst') {
    const col = layer.color || 'rgba(255,255,255,0.22)';
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `repeating-conic-gradient(from 0deg, ${col} 0deg 8deg, transparent 8deg 20deg)`,
          opacity: layer.intensity ?? 0.55,
          WebkitMaskImage: 'radial-gradient(circle at center, black 10%, transparent 74%)',
          maskImage: 'radial-gradient(circle at center, black 10%, transparent 74%)',
          pointerEvents: 'none',
        }}
      />
    );
  }

  if (fx === 'speedlines') {
    const col = layer.color || 'rgba(255,255,255,0.28)';
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `repeating-conic-gradient(from 3deg, ${col} 0deg 1.1deg, transparent 1.1deg 6.5deg)`,
          opacity: layer.intensity ?? 0.65,
          WebkitMaskImage: 'radial-gradient(circle at center, transparent 36%, black 75%)',
          maskImage: 'radial-gradient(circle at center, transparent 36%, black 75%)',
          pointerEvents: 'none',
        }}
      />
    );
  }

  if (fx === 'vignette') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `radial-gradient(ellipse at center, transparent 42%, ${layer.color || 'rgba(4,6,14,0.82)'} 100%)`,
          opacity: layer.intensity ?? 0.85,
          pointerEvents: 'none',
        }}
      />
    );
  }

  if (fx === 'halftone') {
    const col = layer.color || 'rgba(255,255,255,0.26)';
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundImage: `radial-gradient(${col} 22%, transparent 23%)`,
          backgroundSize: '26px 26px',
          opacity: layer.intensity ?? 0.45,
          WebkitMaskImage: 'radial-gradient(circle at center, transparent 30%, black 100%)',
          maskImage: 'radial-gradient(circle at center, transparent 30%, black 100%)',
          pointerEvents: 'none',
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
    />
  );
}
