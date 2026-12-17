import React, { useState } from 'react';
import { Check, Code2, Copy, Plus, Save } from 'lucide-react';

const SNIPPETS = [
  {
    label: '+ Titolo 3D',
    code: `\n<div class="rbx-title rbx-text-gold" style="position:absolute;left:90px;top:120px;font-size:150px;transform:rotate(-5deg);z-index:20;">NEW UPDATE!</div>\n`,
  },
  {
    label: '+ Badge OP',
    code: `\n<div class="rbx-badge rbx-badge-op" style="position:absolute;right:90px;top:70px;font-size:48px;transform:rotate(6deg);z-index:25;">🔥 10X LUCK</div>\n`,
  },
  {
    label: '+ Pet Mitico',
    code: `\n<div id="new-pet" class="rbx-glow-purple" style="position:absolute;right:150px;bottom:140px;z-index:18;"></div>\n<script>RbxThumb.drawPet('#new-pet', { style: 'dragon', rarity: 'mythic', scale: 2.0 });</script>\n`,
  },
  {
    label: '+ Personaggio',
    code: `\n<div id="new-char" class="rbx-glow-cyan" style="position:absolute;left:760px;bottom:80px;z-index:16;"></div>\n<script>RbxThumb.drawBlockyCharacter('#new-char', { face: 'hyped', pose: 'victory', accessory: 'crown', scale: 1.5 });</script>\n`,
  },
  {
    label: '+ Particelle',
    code: `\n<canvas id="extra-fx" width="1920" height="1080" style="position:absolute;inset:0;z-index:14;pointer-events:none;"></canvas>\n<script>RbxThumb.drawParticles('#extra-fx', { type: 'stars', count: 45 });</script>\n`,
  },
];

export function CodeEditor({ code, onChange, fullHeight, onSaveWorkspace, workspaceSynced }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.target;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className={`editor-pane ${fullHeight ? 'full-height' : ''}`}>
      <div className="editor-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontWeight: 600,
              color: '#e2e8f0',
              flexShrink: 0,
            }}
          >
            <Code2 size={14} color="#00d2ff" />
            thumbnails/active.html
          </span>
          <div className="snippet-bar">
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                className="snippet-chip"
                onClick={() => onChange(code + s.code)}
                title={`Inserisci snippet ${s.label}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {workspaceSynced && (
            <span style={{ fontSize: 11, color: '#4ade80' }}>● Sync attivo</span>
          )}
          <button
            className="btn"
            style={{ height: 26, fontSize: 11.5, padding: '0 8px' }}
            onClick={onSaveWorkspace}
            title="Salva in thumbnails/active.html"
          >
            <Save size={12} /> Salva file
          </button>
          <button
            className="btn"
            style={{ height: 26, fontSize: 11.5, padding: '0 8px' }}
            onClick={handleCopy}
          >
            {copied ? <Check size={12} color="#4ade80" /> : <Copy size={12} />}
            {copied ? 'Copiato' : 'Copia'}
          </button>
        </div>
      </div>

      <div className="editor-body">
        <textarea
          className="code-textarea"
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="Scrivi HTML/CSS/JS o usa la chat AI a destra per generare la tua thumbnail Roblox..."
        />
      </div>
    </div>
  );
}
