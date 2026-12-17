import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Save, X } from 'lucide-react';

export function CodeDrawer({ scene, onApplySceneJson, onSaveWorkspace, onClose }) {
  const [text, setText] = useState(() => JSON.stringify(scene, null, 2));
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setText(JSON.stringify(scene, null, 2));
    setError('');
  }, [scene]);

  const handleApply = () => {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.layers)) {
        setError('JSON valido ma manca l’array "layers".');
        return;
      }
      setError('');
      onApplySceneJson(parsed);
    } catch (err) {
      setError(`JSON non valido: ${err.message}`);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="code-drawer">
      <div className="code-drawer-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Code2 size={13} />
          <span style={{ fontWeight: 600 }}>thumbnails/active.scene.json</span>
          {error && <span style={{ color: '#f87171', fontSize: 11 }}>{error}</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button className="btn btn-blue" style={{ height: 22, fontSize: 11 }} onClick={handleApply}>
            <Check size={11} /> Applica JSON
          </button>
          <button className="btn btn-outline" style={{ height: 22, fontSize: 11 }} onClick={onSaveWorkspace}>
            <Save size={11} /> Salva file
          </button>
          <button className="btn btn-outline" style={{ height: 22, fontSize: 11 }} onClick={handleCopy}>
            {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'Copiato' : 'Copia'}
          </button>
          <button className="icon-btn" onClick={onClose}>
            <X size={13} />
          </button>
        </div>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}
