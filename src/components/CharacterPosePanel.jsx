import React, { useState } from 'react';
import { FlipHorizontal, RotateCcw, Sparkles, User } from 'lucide-react';
import {
  CHARACTER_EXPRESSIONS,
  CHARACTER_EYEWEAR,
  CHARACTER_HAIR,
  CHARACTER_HATS,
  CHARACTER_OUTFITS,
  CHARACTER_POSE_PRESETS,
  CHARACTER_PROPS,
  DEFAULT_RIG_JOINTS,
  resolveCharacterPoseJoints,
} from '../engine/sceneSchema';
import { resolveApiUrl } from '../services/bridgeApi';

export function MiniSlider({ label, value, min, max, step = 1, suffix = '°', onChange }) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="range-row">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(value ?? 0)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="range-val">
          {Math.round(Number(value ?? 0) * 100) / 100}
          {suffix}
        </span>
      </div>
    </div>
  );
}

export function MiniColor({ label, value, onChange }) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#ffffff';
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="color-row">
        <input type="color" value={safeHex} onChange={(e) => onChange(e.target.value)} />
        <input
          type="text"
          className="field-input"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}

export function CharacterPosePanel({ layer, bridgeUrl, onUpdate }) {
  const [jointTab, setJointTab] = useState('arms'); // 'arms' | 'head' | 'legs'
  const [syncUser, setSyncUser] = useState(layer.robloxUser || '');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const joints = resolveCharacterPoseJoints(layer.pose || 'hero-idle', layer.joints);

  const setJoint = (key, val) => {
    onUpdate({
      joints: {
        ...joints,
        [key]: val,
      },
    });
  };

  const applyPosePreset = (preset) => {
    onUpdate({
      pose: preset.id,
      yaw: preset.yaw ?? layer.yaw ?? -0.3,
      pitch: preset.pitch ?? layer.pitch ?? 0.06,
      joints: resolveCharacterPoseJoints(preset.id),
    });
  };

  const mirrorPose = () => {
    onUpdate({
      yaw: -(Number(layer.yaw) || 0),
      joints: {
        ...joints,
        headYaw: -(joints.headYaw || 0),
        headRoll: -(joints.headRoll || 0),
        torsoYaw: -(joints.torsoYaw || 0),
        torsoRoll: -(joints.torsoRoll || 0),
        leftArmPitch: joints.rightArmPitch || 0,
        leftArmRoll: -(joints.rightArmRoll || 0),
        leftArmYaw: -(joints.rightArmYaw || 0),
        leftElbowBend: joints.rightElbowBend || 0,
        rightArmPitch: joints.leftArmPitch || 0,
        rightArmRoll: -(joints.leftArmRoll || 0),
        rightArmYaw: -(joints.leftArmYaw || 0),
        rightElbowBend: joints.leftElbowBend || 0,
        leftLegPitch: joints.rightLegPitch || 0,
        leftLegRoll: -(joints.rightLegRoll || 0),
        leftKneeBend: joints.rightKneeBend || 0,
        rightLegPitch: joints.leftLegPitch || 0,
        rightLegRoll: -(joints.leftLegRoll || 0),
        rightKneeBend: joints.leftKneeBend || 0,
      },
    });
  };

  const resetPose = () => {
    onUpdate({
      pose: 'hero-idle',
      yaw: 0,
      pitch: 0.04,
      roll: 0,
      joints: { ...DEFAULT_RIG_JOINTS },
    });
  };

  const handleSyncRobloxColors = async (e) => {
    e?.preventDefault();
    const user = syncUser.trim();
    if (!user) return;
    setSyncBusy(true);
    setSyncMsg('');
    try {
      const res = await fetch(resolveApiUrl(bridgeUrl, `/api/roblox/avatar-colors/${encodeURIComponent(user)}`));
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      onUpdate({
        robloxUser: data.user?.name || user,
        skinColor: data.colors?.head || layer.skinColor,
        shirtColor: data.colors?.torso || layer.shirtColor,
        pantsColor: data.colors?.leftLeg || layer.pantsColor,
      });
      setSyncMsg(`Colori sincronizzati da ${data.user?.name || user}`);
    } catch (err) {
      setSyncMsg(err?.message || 'Errore sync Roblox');
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <>
      {/* 1. Pose Presets & Quick Controls */}
      <div className="prop-group">
        <div className="section-label">Personaggio 3D Posabile (R15)</div>

        <div className="prop-field">
          <label>Pose Rapide (1 Click)</label>
          <div className="quick-chips">
            {CHARACTER_POSE_PRESETS.map((p) => (
              <button
                key={p.id}
                className={`mini-chip ${layer.pose === p.id ? 'active' : ''}`}
                style={
                  layer.pose === p.id
                    ? { borderColor: 'var(--accent)', color: '#fff', background: 'rgba(59,130,246,0.22)' }
                    : undefined
                }
                onClick={() => applyPosePreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 5 }}>
          <button className="btn btn-outline" style={{ flex: 1, height: 26, fontSize: 11 }} onClick={mirrorPose}>
            <FlipHorizontal size={11} /> Specchia Posa
          </button>
          <button className="btn btn-outline" style={{ flex: 1, height: 26, fontSize: 11 }} onClick={resetPose}>
            <RotateCcw size={11} /> Reset Giunti
          </button>
        </div>
      </div>

      {/* 2. Articulated Body Joint Sliders */}
      <div className="prop-group">
        <div className="section-label">Articolazioni Corpo (Muovi Arti)</div>
        <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
          {[
            { id: 'arms', label: 'Braccia' },
            { id: 'head', label: 'Testa / Torso' },
            { id: 'legs', label: 'Gambe / Salto' },
          ].map((t) => (
            <button
              key={t.id}
              className="mini-chip"
              style={{
                flex: 1,
                justifyContent: 'center',
                borderColor: jointTab === t.id ? 'var(--accent)' : undefined,
                color: jointTab === t.id ? '#fff' : undefined,
                background: jointTab === t.id ? 'rgba(59,130,246,0.22)' : undefined,
              }}
              onClick={() => setJointTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {jointTab === 'arms' && (
          <>
            <MiniSlider label="Braccio DX Alza/Avanti" value={joints.rightArmPitch} min={-170} max={90} onChange={(v) => setJoint('rightArmPitch', v)} />
            <MiniSlider label="Braccio DX Apri" value={joints.rightArmRoll} min={-120} max={35} onChange={(v) => setJoint('rightArmRoll', v)} />
            <MiniSlider label="Braccio DX Ruota" value={joints.rightArmYaw} min={-70} max={70} onChange={(v) => setJoint('rightArmYaw', v)} />
            <MiniSlider label="Gomito DX Piega" value={joints.rightElbowBend} min={0} max={140} onChange={(v) => setJoint('rightElbowBend', v)} />
            <MiniSlider label="Braccio SX Alza/Avanti" value={joints.leftArmPitch} min={-170} max={90} onChange={(v) => setJoint('leftArmPitch', v)} />
            <MiniSlider label="Braccio SX Apri" value={joints.leftArmRoll} min={-35} max={120} onChange={(v) => setJoint('leftArmRoll', v)} />
            <MiniSlider label="Braccio SX Ruota" value={joints.leftArmYaw} min={-70} max={70} onChange={(v) => setJoint('leftArmYaw', v)} />
            <MiniSlider label="Gomito SX Piega" value={joints.leftElbowBend} min={0} max={140} onChange={(v) => setJoint('leftElbowBend', v)} />
          </>
        )}

        {jointTab === 'head' && (
          <>
            <MiniSlider label="Testa Ruota (Yaw)" value={joints.headYaw} min={-65} max={65} onChange={(v) => setJoint('headYaw', v)} />
            <MiniSlider label="Testa Su/Giù (Pitch)" value={joints.headPitch} min={-40} max={40} onChange={(v) => setJoint('headPitch', v)} />
            <MiniSlider label="Testa Inclina (Roll)" value={joints.headRoll} min={-35} max={35} onChange={(v) => setJoint('headRoll', v)} />
            <MiniSlider label="Torso Inclina Avanti" value={joints.torsoPitch} min={-30} max={40} onChange={(v) => setJoint('torsoPitch', v)} />
            <MiniSlider label="Torso Ruota (Twist)" value={joints.torsoYaw} min={-50} max={50} onChange={(v) => setJoint('torsoYaw', v)} />
            <MiniSlider label="Torso Lato (Roll)" value={joints.torsoRoll} min={-25} max={25} onChange={(v) => setJoint('torsoRoll', v)} />
          </>
        )}

        {jointTab === 'legs' && (
          <>
            <MiniSlider label="Gamba DX Avanti/Indietro" value={joints.rightLegPitch} min={-85} max={85} onChange={(v) => setJoint('rightLegPitch', v)} />
            <MiniSlider label="Gamba DX Apri" value={joints.rightLegRoll} min={-45} max={15} onChange={(v) => setJoint('rightLegRoll', v)} />
            <MiniSlider label="Ginocchio DX Piega" value={joints.rightKneeBend} min={0} max={130} onChange={(v) => setJoint('rightKneeBend', v)} />
            <MiniSlider label="Gamba SX Avanti/Indietro" value={joints.leftLegPitch} min={-85} max={85} onChange={(v) => setJoint('leftLegPitch', v)} />
            <MiniSlider label="Gamba SX Apri" value={joints.leftLegRoll} min={-15} max={45} onChange={(v) => setJoint('leftLegRoll', v)} />
            <MiniSlider label="Ginocchio SX Piega" value={joints.leftKneeBend} min={0} max={130} onChange={(v) => setJoint('leftKneeBend', v)} />
            <MiniSlider label="Altezza Salto (Y)" value={joints.bodyY} min={-0.4} max={0.9} step={0.02} suffix="" onChange={(v) => setJoint('bodyY', v)} />
          </>
        )}
      </div>

      {/* 3. Expression, Outfit, Hats & Hand Props */}
      <div className="prop-group">
        <div className="section-label">Stile, Espressione & Accessori</div>

        <div className="prop-grid-2">
          <div className="prop-field">
            <label>Espressione</label>
            <select
              className="field-select"
              value={layer.expression || 'happy'}
              onChange={(e) => onUpdate({ expression: e.target.value })}
            >
              {CHARACTER_EXPRESSIONS.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.label}</option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Outfit</label>
            <select
              className="field-select"
              value={layer.outfit || 'jacket'}
              onChange={(e) => onUpdate({ outfit: e.target.value })}
            >
              {CHARACTER_OUTFITS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="prop-grid-2">
          <div className="prop-field">
            <label>Capelli</label>
            <select className="field-select" value={layer.hair || 'none'} onChange={(e) => onUpdate({ hair: e.target.value })}>
              {CHARACTER_HAIR.map((h) => (
                <option key={h.id} value={h.id}>{h.label}</option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Cappello</label>
            <select
              className="field-select"
              value={layer.hat || 'none'}
              onChange={(e) => onUpdate({ hat: e.target.value })}
            >
              {CHARACTER_HATS.map((h) => (
                <option key={h.id} value={h.id}>{h.label}</option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Occhiali</label>
            <select
              className="field-select"
              value={layer.eyewear || 'none'}
              onChange={(e) => onUpdate({ eyewear: e.target.value })}
            >
              {CHARACTER_EYEWEAR.map((ew) => (
                <option key={ew.id} value={ew.id}>{ew.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="prop-grid-2">
          <div className="prop-field">
            <label>Oggetto Mano DX</label>
            <select
              className="field-select"
              value={layer.rightProp || 'none'}
              onChange={(e) => onUpdate({ rightProp: e.target.value })}
            >
              {CHARACTER_PROPS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="prop-field">
            <label>Oggetto Mano SX</label>
            <select
              className="field-select"
              value={layer.leftProp || 'none'}
              onChange={(e) => onUpdate({ leftProp: e.target.value })}
            >
              {CHARACTER_PROPS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Sync colors from any real Roblox user */}
        <form onSubmit={handleSyncRobloxColors} style={{ display: 'flex', gap: 4, marginTop: 4 }}>
          <input
            className="field-input"
            style={{ flex: 1, minWidth: 0 }}
            value={syncUser}
            onChange={(e) => setSyncUser(e.target.value)}
            placeholder="Sync colori Roblox (es. Builderman)"
          />
          <button className="btn btn-outline" style={{ height: 26, padding: '0 8px', fontSize: 11 }} disabled={syncBusy || !syncUser.trim()}>
            <User size={11} /> Sync
          </button>
        </form>
        {syncMsg && <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>{syncMsg}</div>}

        <div className="prop-grid-2">
          <MiniColor label="Pelle" value={layer.skinColor || '#f2bd94'} onChange={(skinColor) => onUpdate({ skinColor })} />
          <MiniColor label="Capelli" value={layer.hairColor || '#4a2c1c'} onChange={(hairColor) => onUpdate({ hairColor })} />
          <MiniColor label="Occhi" value={layer.eyeColor || '#2f8fe0'} onChange={(eyeColor) => onUpdate({ eyeColor })} />
          <MiniColor label="Maglia / Giacca" value={layer.shirtColor || '#0ea5e9'} onChange={(shirtColor) => onUpdate({ shirtColor })} />
          <MiniColor label="Accento / LED" value={layer.shirtAccent || '#38bdf8'} onChange={(shirtAccent) => onUpdate({ shirtAccent })} />
          <MiniColor label="Pantaloni" value={layer.pantsColor || '#1e293b'} onChange={(pantsColor) => onUpdate({ pantsColor })} />
          <MiniColor label="Cappello" value={layer.hatColor || '#facc15'} onChange={(hatColor) => onUpdate({ hatColor })} />
          <MiniColor label="Oggetto" value={layer.propColor || '#22c55e'} onChange={(propColor) => onUpdate({ propColor })} />
        </div>
      </div>

      {/* 4. 3D Camera, Studio Rim-Lights & Sticker Outline */}
      <div className="prop-group">
        <div className="section-label">Camera 3D, Rim-Light & Contorno</div>
        <MiniSlider label="Angolo Corpo (Yaw)" value={layer.yaw ?? -0.34} min={-3.14} max={3.14} step={0.04} suffix="" onChange={(yaw) => onUpdate({ yaw })} />
        <MiniSlider label="Inclinazione (Pitch)" value={layer.pitch ?? 0.06} min={-0.8} max={0.8} step={0.04} suffix="" onChange={(pitch) => onUpdate({ pitch })} />
        <MiniSlider label="Zoom Personaggio" value={layer.zoom ?? 1.05} min={0.55} max={2.2} step={0.04} suffix="x" onChange={(zoom) => onUpdate({ zoom })} />
        <MiniSlider label="Prospettiva (vicinanza)" value={layer.lens ?? 0.35} min={0} max={1} step={0.05} suffix="" onChange={(lens) => onUpdate({ lens })} />
        <MiniSlider label="Contorno Sticker" value={layer.strokeWidth ?? 0} min={0} max={18} step={1} suffix="px" onChange={(strokeWidth) => onUpdate({ strokeWidth })} />
        <div className="prop-grid-2">
          <MiniColor label="Colore Contorno" value={layer.strokeColor || '#ffffff'} onChange={(strokeColor) => onUpdate({ strokeColor })} />
          <MiniColor label="Rim-Light 1" value={layer.rimLightColor || '#38e8ff'} onChange={(rimLightColor) => onUpdate({ rimLightColor })} />
        </div>
        <div className="prop-grid-2">
          <MiniColor label="Rim-Light 2" value={layer.rimLight2Color || '#facc15'} onChange={(rimLight2Color) => onUpdate({ rimLight2Color })} />
          <MiniSlider label="Glow Rim" value={layer.rimLightSize ?? 0} min={0} max={56} step={1} suffix="px" onChange={(rimLightSize) => onUpdate({ rimLightSize })} />
        </div>
        <MiniSlider label="HDR Bloom" value={layer.bloomStrength ?? 0.35} min={0} max={1.4} step={0.05} suffix="" onChange={(bloomStrength) => onUpdate({ bloomStrength })} />
      </div>
    </>
  );
}
