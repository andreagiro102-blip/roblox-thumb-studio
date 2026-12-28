import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Columns2,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Square,
  Terminal,
  Wand2,
} from 'lucide-react';
import { streamAiChat } from '../services/bridgeApi';
import { analyzeSceneLayout, autoFixSceneIssues } from '../engine/sceneSchema';

const CLI_FALLBACK = {
  antigravity: {
    id: 'antigravity',
    name: 'Antigravity',
    command: 'agy',
    badge: 'Google CLI',
    status: 'not_installed',
    installed: false,
    models: [
      { id: '', label: 'Default' },
      { id: 'pro', label: 'Pro' },
      { id: 'flash', label: 'Flash' },
    ],
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    command: 'claude',
    badge: 'Claude CLI',
    status: 'not_installed',
    installed: false,
    models: [
      { id: '', label: 'Default' },
      { id: 'sonnet', label: 'Sonnet' },
      { id: 'opus', label: 'Opus' },
      { id: 'haiku', label: 'Haiku' },
    ],
  },
  codex: {
    id: 'codex',
    name: 'Codex',
    command: 'codex',
    badge: 'Codex CLI',
    status: 'not_installed',
    installed: false,
    models: [
      { id: '', label: 'Default' },
      { id: 'gpt-5.4', label: 'GPT-5.4' },
      { id: 'gpt-5.3-codex', label: 'GPT-5.3 Codex' },
      { id: 'o4-mini', label: 'o4-mini' },
    ],
  },
};

const API_PROVIDER_IDS = ['gemini-api', 'anthropic-api', 'openai-api', 'custom-api'];

const STARTER_BRIEFS = [
  {
    title: 'Titolo 3D Boss Raid',
    prompt:
      'Aggiungi un titolo gigante INFERNO [BOSS] stile lava-boss, badge UPDATE 15 in alto a sinistra, fade scuro dietro il testo e scintille embers mantenendo intatto lo sfondo attuale.',
  },
  {
    title: 'Scuola di magia',
    prompt:
      'Crea la copertina di School of Magic: mondo 3D arcane, omino 3D con cappello da strega e bastone magico a destra, titolo 3D grande a sinistra ben leggibile.',
  },
  {
    title: 'Data Center Tycoon',
    prompt:
      'Crea uno sfondo SVG custom con rack server neon blu/viola (layer code), aggiungi titolo 3D DATA CENTER + TYCOON ben separati senza sovrapposizioni, badge BUILD YOUR EMPIRE e color grade cyber-neon.',
  },
  {
    title: 'Anime Duel VS',
    prompt:
      'Componi un layout VS Split con avatar TanqR a sinistra e KreekCraft a destra con rim-light contrastanti, fulmine VS al centro e titolo 3D SHADOW CLASH in stile royal-anime.',
  },
  {
    title: 'Polish & Color Grade',
    prompt:
      'Rifinisci la scena attuale: allinea i testi con i visualBounds reali senza sovrapposizioni, aggiungi fade di leggibilità dietro le scritte, rim-light sul soggetto e color grade vibrant-roblox.',
  },
];

function cleanSummary(text) {
  if (!text) return '';
  return text.replace(/```[\s\S]*?```/g, '').trim();
}

export function AiStudioPanel({
  bridgeOnline,
  bridgeUrl,
  cliProviders,
  apiConfig,
  onUpdateApiConfig,
  onRefreshBridge,
  onOpenSettings,
  scene,
  selectedLayer,
  onApplyScene,
  onSaveCurrentVariant,
  onOpenCompareAb,
  capturePreview,
  captureGuidedPreview,
  externalPrompt,
  onClearExternalPrompt,
}) {
  const providers = cliProviders || CLI_FALLBACK;
  const [mode, setMode] = useState('cli'); // 'cli' | 'api'
  const [cliId, setCliId] = useState('codex');
  const [apiId, setApiId] = useState('gemini-api');
  const [cliModels, setCliModels] = useState({ antigravity: '', claude: '', codex: '' });
  const [sessions, setSessions] = useState({ antigravity: null, claude: null, codex: null });
  const [useAccountUsage, setUseAccountUsage] = useState(true);
  const [autoApply, setAutoApply] = useState(true);
  const [attachPreview, setAttachPreview] = useState(false);
  const [autopilotCtr, setAutopilotCtr] = useState(true);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [statusLine, setStatusLine] = useState('');

  const abortRef = useRef(null);
  const endRef = useRef(null);
  const autoSelectedRef = useRef(false);

  useEffect(() => {
    if (autoSelectedRef.current || !cliProviders) return;
    const ready = ['antigravity', 'claude', 'codex'].find(
      (id) => cliProviders[id]?.status === 'ready'
    );
    if (ready) {
      setCliId(ready);
      autoSelectedRef.current = true;
    }
  }, [cliProviders]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusLine]);

  useEffect(() => {
    if (!externalPrompt?.text) return;
    setInput(externalPrompt.text);
    onClearExternalPrompt?.();
  }, [externalPrompt, onClearExternalPrompt]);

  const activeCli = providers[cliId] || CLI_FALLBACK[cliId];
  const activeApi = apiConfig[apiId];

  const stop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setStatusLine('');
  };

  const resetChat = () => {
    setSessions((prev) => ({ ...prev, [cliId]: null }));
    setMessages([]);
  };

  const send = async (overrideText = null) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;

    if (mode === 'cli' && !bridgeOnline) {
      onOpenSettings?.('bridge');
      return;
    }
    if (mode === 'api' && !activeApi?.apiKey && apiId !== 'custom-api') {
      onOpenSettings?.('keys');
      return;
    }

    if (!overrideText) setInput('');
    const userId = `u-${Date.now()}`;
    const botId = `a-${Date.now() + 1}`;
    const labelName = mode === 'cli' ? activeCli.name : activeApi.label;

    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', text },
      {
        id: botId,
        role: 'assistant',
        providerLabel: labelName,
        text: '',
        extractedScene: null,
        applied: false,
        streaming: true,
      },
    ]);

    setStreaming(true);
    setStatusLine(`Connessione a ${labelName}...`);

    let previewDataUrl = null;
    if (attachPreview && capturePreview) {
      setStatusLine('Cattura anteprima canvas...');
      previewDataUrl = await capturePreview();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const runChatTurn = ({ turnMessage, turnScene, turnPreview, turnSessionId, targetMsgId }) =>
      new Promise((resolve) => {
        streamAiChat({
          bridgeOnline,
          bridgeUrl,
          signal: controller.signal,
          payload:
            mode === 'cli'
              ? {
                  mode: 'cli',
                  provider: cliId,
                  message: turnMessage,
                  currentScene: turnScene,
                  model: cliModels[cliId] || '',
                  sessionId: turnSessionId || null,
                  useAccountUsage,
                  previewDataUrl: turnPreview,
                  syncWorkspace: true,
                }
              : {
                  mode: 'api',
                  provider: apiId,
                  apiKey: activeApi.apiKey,
                  baseUrl: activeApi.baseUrl,
                  model: activeApi.model,
                  message: turnMessage,
                  currentScene: turnScene,
                  previewDataUrl: turnPreview,
                  syncWorkspace: bridgeOnline,
                },
          onStatus: (s) => setStatusLine(s),
          onSession: (sid) => setSessions((prev) => ({ ...prev, [cliId]: sid })),
          onDelta: (delta) => {
            setStatusLine('');
            setMessages((prev) =>
              prev.map((m) => (m.id === targetMsgId ? { ...m, text: m.text + delta } : m))
            );
          },
          onDone: (res) => resolve({ ok: true, ...res }),
          onError: (errText) => resolve({ ok: false, error: errText }),
        }).catch((err) => resolve({ ok: false, error: err.name === 'AbortError' ? '__ABORT__' : err.message }));
      });

    try {
      const pass1 = await runChatTurn({
        turnMessage: text,
        turnScene: scene,
        turnPreview: previewDataUrl,
        turnSessionId: sessions[cliId],
        targetMsgId: botId,
      });

      if (!pass1.ok) {
        if (pass1.error !== '__ABORT__') {
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, error: pass1.error, streaming: false } : m))
          );
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, streaming: false } : m))
          );
        }
        return;
      }

      const activeSid = pass1.sessionId && mode === 'cli' ? pass1.sessionId : sessions[cliId];
      if (pass1.sessionId && mode === 'cli') {
        setSessions((prev) => ({ ...prev, [cliId]: pass1.sessionId }));
      }

      let finalScene = pass1.extractedScene || null;
      let applied = false;
      let auditInfo = finalScene ? analyzeSceneLayout(finalScene) : null;
      let autoFixedCount = 0;

      if (finalScene && autoApply) {
        // Mechanical CTR auto-fix pass before rendering
        if (autopilotCtr && auditInfo && auditInfo.score < 92) {
          const { scene: fixed, fixes } = autoFixSceneIssues(finalScene);
          if (fixes.length > 0) {
            finalScene = fixed;
            autoFixedCount = fixes.length;
            auditInfo = analyzeSceneLayout(finalScene);
          }
        }
        onApplyScene?.(finalScene, `${labelName}`);
        applied = true;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                text: pass1.fullText || m.text,
                extractedScene: finalScene,
                applied,
                auditScore: auditInfo?.score,
                auditGrade: auditInfo?.grade,
                autoFixedCount,
                streaming: false,
              }
            : m
        )
      );

      // Autopilot CTR Pass 2: if score is STILL below 90 after mechanical fix, capture Guided Vision & auto-polish!
      if (
        autopilotCtr &&
        finalScene &&
        applied &&
        auditInfo &&
        auditInfo.score < 90 &&
        !controller.signal.aborted
      ) {
        setStatusLine(`Controllo composizione ${auditInfo.score}/100 · guardo il risultato e rifinisco...`);
        await new Promise((r) => setTimeout(r, 420));
        const guidedImg = (await captureGuidedPreview?.()) || (await capturePreview?.()) || null;
        const pass2Id = `a-${Date.now() + 2}`;
        setMessages((prev) => [
          ...prev,
          {
            id: pass2Id,
            role: 'assistant',
            providerLabel: `${labelName} · Autopilot Pass 2`,
            text: '',
            extractedScene: null,
            applied: false,
            streaming: true,
          },
        ]);

        const issueBullets = auditInfo.issues
          .slice(0, 5)
          .map((i) => `- [${i.severity}] ${i.message} (${i.suggestion})`)
          .join('\n');
        const polishPrompt = `AUTOPILOT CTR PASS 2 (current score ${auditInfo.score}/100, Grade ${auditInfo.grade}):\nInspect the rendered Guided Vision preview and fix ALL remaining issues so the thumbnail hits Grade S (95+):\n${issueBullets}\nKeep the creative concept intact, sharpen focal contrast, and return the complete Scene v2 JSON.`;

        const pass2 = await runChatTurn({
          turnMessage: polishPrompt,
          turnScene: finalScene,
          turnPreview: guidedImg,
          turnSessionId: activeSid,
          targetMsgId: pass2Id,
        });

        if (pass2.ok && pass2.extractedScene) {
          const polished = pass2.extractedScene;
          const pAudit = analyzeSceneLayout(polished);
          onApplyScene?.(polished, `${labelName} · Autopilot`);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === pass2Id
                ? {
                    ...m,
                    text: pass2.fullText || 'Rifinitura completata.',
                    extractedScene: polished,
                    applied: true,
                    auditScore: pAudit.score,
                    auditGrade: pAudit.grade,
                    streaming: false,
                  }
                : m
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === pass2Id
                ? { ...m, error: pass2.error === '__ABORT__' ? '' : pass2.error, streaming: false }
                : m
            )
          );
        }
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      setStatusLine('');
    }
  };

  return (
    <div className="ai-panel">
      <div className="ai-config-head">
        {/* Account CLI vs Direct API Key Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div className="mode-switch" style={{ flex: 1 }}>
            <button className={mode === 'cli' ? 'active' : ''} onClick={() => setMode('cli')}>
              <Terminal size={12} /> Account CLI
            </button>
            <button className={mode === 'api' ? 'active' : ''} onClick={() => setMode('api')}>
              <KeyRound size={12} /> API Key
            </button>
          </div>
          <button
            className="icon-btn"
            onClick={() => onOpenSettings?.(mode === 'api' ? 'keys' : 'bridge')}
            title="Configura API Keys e Bridge"
          >
            <Settings size={13} />
          </button>
          <button className="icon-btn" onClick={onRefreshBridge} title="Rileva CLI">
            <RefreshCw size={12} />
          </button>
          <button className="icon-btn" onClick={resetChat} title="Nuova sessione">
            <RotateCcw size={12} />
          </button>
        </div>

        {/* Provider Selector */}
        {mode === 'cli' ? (
          <>
            <div className="provider-pills">
              {['antigravity', 'claude', 'codex'].map((id) => {
                const p = providers[id] || CLI_FALLBACK[id];
                const dotClass =
                  !bridgeOnline || !p.installed
                    ? 'dot-off'
                    : p.status === 'ready'
                    ? 'dot-ok'
                    : 'dot-warn';
                const sub = !bridgeOnline
                  ? 'Offline'
                  : !p.installed
                  ? 'Mancante'
                  : p.status === 'ready'
                  ? 'Pronto'
                  : 'Login';
                return (
                  <button
                    key={id}
                    className={`provider-pill ${cliId === id ? 'selected' : ''}`}
                    onClick={() => setCliId(id)}
                  >
                    <div className="provider-pill-top">
                      <span>{p.name}</span>
                      <span className={`dot ${dotClass}`} />
                    </div>
                    <span className="provider-pill-sub">{sub}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <label className="check-inline" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={useAccountUsage}
                  onChange={(e) => setUseAccountUsage(e.target.checked)}
                />
                <span>Usa abbonamento account</span>
              </label>

              <select
                className="field-select"
                style={{ height: 24, fontSize: 11 }}
                value={cliModels[cliId] || ''}
                onChange={(e) => setCliModels((prev) => ({ ...prev, [cliId]: e.target.value }))}
              >
                {(activeCli.models || [{ id: '', label: 'Default' }]).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {!bridgeOnline ? (
              <div className="notice-box">
                Bridge locale offline. Avvia <code>npm run bridge</code> oppure usa la tab{' '}
                <strong>API Key</strong>.
              </div>
            ) : !activeCli.installed ? (
              <div className="notice-box">
                <code>{activeCli.command}</code> non trovata. {activeCli.installHint}
              </div>
            ) : activeCli.status === 'login_required' ? (
              <div className="notice-box">{activeCli.authDetail}</div>
            ) : null}
          </>
        ) : (
          <>
            <div className="provider-pills cols-4">
              {API_PROVIDER_IDS.map((id) => {
                const cfg = apiConfig[id];
                const hasKey = Boolean(cfg?.apiKey) || id === 'custom-api';
                return (
                  <button
                    key={id}
                    className={`provider-pill ${apiId === id ? 'selected' : ''}`}
                    onClick={() => setApiId(id)}
                  >
                    <div className="provider-pill-top">
                      <span>{cfg.label}</span>
                      <span className={`dot ${hasKey ? 'dot-ok' : 'dot-warn'}`} />
                    </div>
                    <span className="provider-pill-sub">{cfg.model || 'Imposta modello'}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: 5 }}>
              <input
                type="password"
                className="field-input"
                style={{ flex: 1, height: 26, fontSize: 11 }}
                value={activeApi.apiKey || ''}
                placeholder={`Incolla ${activeApi.label} Key...`}
                onChange={(e) =>
                  onUpdateApiConfig({
                    ...apiConfig,
                    [apiId]: { ...activeApi, apiKey: e.target.value },
                  })
                }
              />
              {activeApi.models?.length > 0 ? (
                <select
                  className="field-select"
                  style={{ height: 26, fontSize: 11, maxWidth: 132 }}
                  value={activeApi.model}
                  onChange={(e) =>
                    onUpdateApiConfig({
                      ...apiConfig,
                      [apiId]: { ...activeApi, model: e.target.value },
                    })
                  }
                >
                  {activeApi.models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="field-input"
                  style={{ width: 118, height: 26, fontSize: 11 }}
                  value={activeApi.model || ''}
                  placeholder="Model ID"
                  onChange={(e) =>
                    onUpdateApiConfig({
                      ...apiConfig,
                      [apiId]: { ...activeApi, model: e.target.value },
                    })
                  }
                />
              )}
            </div>

            {apiId === 'custom-api' && (
              <input
                className="field-input"
                style={{ height: 26, fontSize: 11 }}
                value={activeApi.baseUrl || ''}
                placeholder="Base URL (es. https://openrouter.ai/api/v1)"
                onChange={(e) =>
                  onUpdateApiConfig({
                    ...apiConfig,
                    [apiId]: { ...activeApi, baseUrl: e.target.value },
                  })
                }
              />
            )}
          </>
        )}
      </div>

      {/* Messages / AI-First Starter Briefs */}
      <div className="ai-messages">
        {messages.length === 0 ? (
          <div className="ai-starter-wrap">
            <div className="ai-empty" style={{ margin: 0 }}>
              <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>
                Descrivi la tua copertina
              </div>
              Descrivi il gioco e lo stile: l’AI costruisce mondo 3D, avatar, luci, callout e
              testo. Tu fai solo gli ultimi ritocchi sul canvas.
            </div>
            <div className="section-label" style={{ marginTop: 10 }}>
              Brief Rapidi
            </div>
            <div className="brief-list">
              {STARTER_BRIEFS.map((b) => (
                <button
                  key={b.title}
                  className="brief-card"
                  onClick={() => setInput(b.prompt)}
                  title="Carica questo brief nel prompt"
                >
                  <span style={{ fontWeight: 600, color: 'var(--text)' }}>{b.title}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {b.prompt.slice(0, 74)}...
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="chat-msg user">
                {m.text}
              </div>
            ) : (
              <div key={m.id} className={`chat-msg assistant ${m.error ? 'error' : ''}`}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                    fontSize: 10.5,
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>{m.providerLabel}</span>
                  {m.streaming && <span>Generazione...</span>}
                </div>

                {m.error ? (
                  <div>{m.error}</div>
                ) : (
                  <>
                    <div>
                      {cleanSummary(m.text) ||
                        (m.streaming ? statusLine || 'Generazione scena...' : 'Scena aggiornata.')}
                    </div>
                    {m.extractedScene && (
                      <div className="apply-bar">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ color: m.applied ? '#4ade80' : 'var(--text-secondary)' }}>
                            {m.applied
                              ? `Applicata (${m.extractedScene.layers?.length || 0}L)`
                              : `Pronta (${m.extractedScene.layers?.length || 0}L)`}
                          </span>
                          {typeof m.auditScore === 'number' && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '1px 5px',
                                borderRadius: 4,
                                background: m.auditScore >= 85 ? 'rgba(74,222,128,0.16)' : 'rgba(245,158,11,0.18)',
                                color: m.auditScore >= 85 ? '#4ade80' : '#f59e0b',
                              }}
                            >
                              Controllo {m.auditScore}/100
                            </span>
                          )}
                          {m.autoFixedCount > 0 && (
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                              +{m.autoFixedCount} fix
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {onSaveCurrentVariant && (
                            <button
                              className="btn btn-outline"
                              style={{ height: 22, padding: '0 6px', fontSize: 10.5 }}
                              onClick={() => onSaveCurrentVariant(`${m.extractedScene.name || 'AI Variant'}`)}
                              title="Salva questa scena tra le Varianti A/B"
                            >
                              Salva A/B
                            </button>
                          )}
                          <button
                            className="btn btn-blue"
                            style={{ height: 22, padding: '0 8px', fontSize: 11 }}
                            onClick={() => onApplyScene?.(m.extractedScene, m.providerLabel)}
                          >
                            <Check size={11} /> {m.applied ? 'Riapplica' : 'Applica'}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          )
        )}
        {streaming && statusLine && (
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{statusLine}</div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="ai-composer">
        {scene?.layers?.length > 0 && !streaming && (
          <div className="ai-quick-actions">
            {[
              {
                label: 'Correggi layout e contrasto',
                prompt:
                  'Analizza la scena corrente, correggi eventuali overlap o problemi di leggibilità in Roblox Discover, potenzia il contrasto e applica un Color Grading da prima pagina.',
              },
              {
                label: 'Più Epico / VFX',
                prompt:
                  'Rendi la scena molto più epica e cinematografica: migliora l’angolazione 3D, aggiungi doppio rim-light all’avatar e particelle/luci drammatiche mantenendo il titolo super leggibile.',
              },
              {
                label: 'Variante B (Test A/B)',
                run: async () => {
                  await onSaveCurrentVariant?.(`${scene.name || 'Scena'} · Var A`);
                  send(
                    'Crea una Variante B alternativa ad alto CTR con composizione diversa (es. layout opposto, VS split o nuovo 3D Prop PBR), palette colori più aggressiva e titolo ancora più incisivo per test A/B su Roblox.'
                  );
                },
              },
            ].map((qa) => (
              <button
                key={qa.label}
                className="mini-chip"
                onClick={() => (qa.run ? qa.run() : setInput(qa.prompt))}
                title={qa.prompt || 'Salva Variante A e genera subito Variante B con AI'}
              >
                {qa.label}
              </button>
            ))}
            {onOpenCompareAb && (
              <button
                className="mini-chip"
                onClick={onOpenCompareAb}
                title="Confronta le varianti A/B con slider split-screen"
              >
                <Columns2 size={10} style={{ display: 'inline', marginRight: 3 }} />
                Confronta A/B
              </button>
            )}
          </div>
        )}

        {selectedLayer && (
          <button
            className="context-layer-chip"
            onClick={() =>
              setInput((prev) =>
                prev
                  ? prev
                  : `Migliora il layer "${selectedLayer.name}" (id: ${selectedLayer.id}): `
              )
            }
          >
            <Wand2 size={11} /> Modifica selezionato: <strong>{selectedLayer.name}</strong>
          </button>
        )}

        <div className="composer-wrap">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Descrivi la thumbnail o chiedi una modifica all'AI..."
          />
          {streaming ? (
            <button className="btn btn-outline" onClick={stop}>
              <Square size={11} /> Stop
            </button>
          ) : (
            <button className="btn btn-primary" disabled={!input.trim()} onClick={() => send()}>
              <Send size={12} />
            </button>
          )}
        </div>

        <div className="composer-meta">
          <label className="check-inline">
            <input
              type="checkbox"
              checked={autoApply}
              onChange={(e) => setAutoApply(e.target.checked)}
            />
            <span>Auto-applica</span>
          </label>
          <label
            className="check-inline"
            title="Dopo ogni risposta controlla la composizione, corregge i difetti e, sotto 90 punti, chiede una seconda passata"
          >
            <input
              type="checkbox"
              checked={autopilotCtr}
              onChange={(e) => setAutopilotCtr(e.target.checked)}
            />
            <Sparkles size={11} />
            <span>Auto-correggi</span>
          </label>
          <label
            className="check-inline"
            title="Allega uno screenshot del canvas corrente per feedback visivo"
          >
            <input
              type="checkbox"
              checked={attachPreview}
              onChange={(e) => setAttachPreview(e.target.checked)}
            />
            <Camera size={11} />
            <span>Vision</span>
          </label>
        </div>
      </div>
    </div>
  );
}
