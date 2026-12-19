import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Sparkles, Wrench, X } from 'lucide-react';

export function CtrAuditPopover({ audit, onAutoFix, onAskAiFix, onSelectLayer, onClose }) {
  if (!audit) return null;

  const scoreColor =
    audit.score >= 85 ? '#4ade80' : audit.score >= 65 ? '#f59e0b' : '#f87171';

  const checkItems = [
    { key: 'has3dWorld', label: 'Mondo 3D' },
    { key: 'hasHeroSubject', label: 'Soggetto Hero' },
    { key: 'hasHeadline', label: 'Titolo 3D' },
    { key: 'hasReadabilityFrame', label: 'Contrasto Testo' },
    { key: 'hasVfx', label: 'Luci / VFX' },
    { key: 'hasColorGrade', label: 'Color Grade' },
  ];

  return (
    <div className="audit-popover" onPointerDown={(e) => e.stopPropagation()}>
      <div className="audit-popover-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="audit-grade-pill" style={{ borderColor: scoreColor, color: scoreColor }}>
            {audit.grade} · {audit.score}/100
          </span>
          <span style={{ fontWeight: 600, fontSize: 12 }}>Roblox CTR & Layout Audit</span>
        </div>
        <button className="icon-btn" onClick={onClose} title="Chiudi">
          <X size={13} />
        </button>
      </div>

      <div className="audit-checklist">
        {checkItems.map((it) => {
          const ok = Boolean(audit.checklist?.[it.key]);
          return (
            <span key={it.key} className={`audit-check-chip ${ok ? 'ok' : ''}`}>
              <CheckCircle2 size={10} /> {it.label}
            </span>
          );
        })}
      </div>

      <div className="audit-issues-list">
        {audit.issues.length === 0 ? (
          <div className="audit-clean">
            <CheckCircle2 size={14} color="#4ade80" />
            <span>Composizione pulita! Nessun overlap, clipping o conflitto con la UI di Roblox.</span>
          </div>
        ) : (
          audit.issues.map((issue, idx) => {
            const Icon =
              issue.severity === 'error'
                ? AlertTriangle
                : issue.severity === 'warning'
                ? AlertTriangle
                : Info;
            const col =
              issue.severity === 'error'
                ? '#f87171'
                : issue.severity === 'warning'
                ? '#f59e0b'
                : '#60a5fa';
            return (
              <div
                key={`${issue.code}-${idx}`}
                className="audit-issue-row"
                onClick={() => {
                  if (issue.layerIds?.[0]) onSelectLayer?.(issue.layerIds[0]);
                }}
              >
                <Icon size={12} color={col} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, color: 'var(--text)' }}>{issue.message}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    {issue.suggestion}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="audit-actions">
        <button className="btn btn-outline" style={{ flex: 1 }} onClick={onAutoFix}>
          <Wrench size={12} /> Auto-Fix Layout
        </button>
        <button className="btn btn-blue" style={{ flex: 1 }} onClick={onAskAiFix}>
          <Sparkles size={12} /> Rifinisci con AI
        </button>
      </div>
    </div>
  );
}
