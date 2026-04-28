import React, { useState } from 'react';
import { useTimer, SHAPES, COLORS } from '../../store/timer';
import ModeGlyph from '../../components/ModeGlyph';
import Scrubber from '../../components/Scrubber';

function Toggle({ value, onChange, label }) {
  return (
    <div className="cfg-row">
      <span>{label}</span>
      <button className={`cfg-toggle ${value ? 'on' : ''}`} onClick={() => onChange(!value)}>
        <span className="cfg-toggle__knob" />
      </button>
    </div>
  );
}

function Pick({ value, options, onChange, label }) {
  return (
    <div className="cfg-row">
      <span>{label}</span>
      <div className="cfg-pick">
        {options.map((o) => (
          <button key={o.value || o} className={value === (o.value || o) ? 'on' : ''} onClick={() => onChange(o.value || o)}>
            {o.label || o}
          </button>
        ))}
      </div>
    </div>
  );
}

function ModeBlock({ id }) {
  const cfg = useTimer((s) => s.profiles[s.profileId]);
  const update = useTimer((s) => s.updateMode);
  const m = cfg.modes[id];
  return (
    <div className="cfg-mode">
      <div className="cfg-mode-head">
        <ModeGlyph shape={m.shape} color={m.color} active size={26} letter={id} />
        <input
          value={m.name}
          maxLength={6}
          onChange={(e) => update(id, { name: e.target.value })}
        />
      </div>
      <div className="cfg-row cfg-row--col">
        <span>duration</span>
        <Scrubber
          value={m.seconds}
          min={60}
          max={7200}
          step={60}
          onChange={(v) => update(id, { seconds: v })}
          format={(s) => {
            const h = Math.floor(s / 3600);
            const mn = Math.floor((s % 3600) / 60);
            return h > 0 ? `${h}h ${mn}m` : `${mn}m`;
          }}
        />
      </div>
      <div className="cfg-row">
        <span>shape</span>
        <div className="cfg-shapes">
          {SHAPES.map((sh) => (
            <button key={sh} className={m.shape === sh ? 'on' : ''} onClick={() => update(id, { shape: sh })}>
              <ModeGlyph shape={sh} color={m.color} active size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="cfg-row">
        <span>color</span>
        <div className="cfg-colors">
          {Object.entries(COLORS).map(([k, hex]) => (
            <button key={k} className={m.color === k ? 'on' : ''} onClick={() => update(id, { color: k })} style={{ background: hex }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ConfigPage() {
  const t = useTimer();
  const cfg = useTimer((s) => s.profiles[s.profileId]);
  const upd = t.updateConfig;
  const [tab, setTab] = useState('logic');
  return (
    <div className="cfg-page">
      <div className="cfg-tabs">
        {['logic', 'view', 'core'].map((x) => (
          <button key={x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>
        ))}
        <div className="cfg-profile">
          {['P1', 'P2', 'P3'].map((p) => (
            <button key={p} className={t.profileId === p ? 'on' : ''} onClick={() => t.setProfile(p)}>{p}</button>
          ))}
        </div>
      </div>

      {tab === 'logic' && (
        <div className="cfg-section">
          <h3>13.1 modes</h3>
          <ModeBlock id="A" />
          <ModeBlock id="B" />
          <h3>13.2 behavior</h3>
          <Toggle label="auto cycle" value={cfg.autoCycle} onChange={(v) => upd({ autoCycle: v })} />
          <Pick label="mode count" value={cfg.modeCount} options={['rem', 'elap']} onChange={(v) => upd({ modeCount: v })} />
          <h3>13.3 pre-end</h3>
          <Pick label="warning" value={cfg.preEndType} options={['sys', 'flo']} onChange={(v) => upd({ preEndType: v })} />
          <div className="cfg-row">
            <span>before end (sec)</span>
            <input type="number" min={0} value={cfg.preEndLeadSec} onChange={(e) => upd({ preEndLeadSec: +e.target.value })} />
          </div>
          <h3>13.4 idle</h3>
          <Pick label="reset to" value={cfg.idleResetMode} options={['A', 'B']} onChange={(v) => upd({ idleResetMode: v })} />
          <Toggle label="auto pause" value={cfg.idleAutoPause} onChange={(v) => upd({ idleAutoPause: v })} />
          <Pick label="applies to" value={cfg.idleAppliesTo} options={['A', 'B', 'both']} onChange={(v) => upd({ idleAppliesTo: v })} />
        </div>
      )}

      {tab === 'view' && (
        <div className="cfg-section">
          <h3>14.1 display</h3>
          <Pick label="theme" value={cfg.theme} options={['system', 'light', 'dark']} onChange={(v) => upd({ theme: v })} />
          <Pick label="digits" value={cfg.digitStyle} options={[{ value: 1, label: 'style 1' }, { value: 2, label: 'style 2' }, { value: 3, label: 'style 3' }]} onChange={(v) => upd({ digitStyle: v })} />
          <h3>14.2 floater</h3>
          <Toggle label="show in A" value={cfg.showInA} onChange={(v) => upd({ showInA: v })} />
          <Toggle label="show in B" value={cfg.showInB} onChange={(v) => upd({ showInB: v })} />
          <Pick label="collapsed form" value={cfg.collapsedForm} options={['pill', 'slim']} onChange={(v) => upd({ collapsedForm: v })} />
          <Toggle label="swipe gesture" value={cfg.swipeGesture} onChange={(v) => upd({ swipeGesture: v })} />
          <Toggle label="blinking colon" value={cfg.blinkingColon} onChange={(v) => upd({ blinkingColon: v })} />
          <Toggle label="digits ghosting" value={cfg.digitsGhosting} onChange={(v) => upd({ digitsGhosting: v })} />
        </div>
      )}

      {tab === 'core' && (
        <div className="cfg-section">
          <h3>15.1 alerts</h3>
          <Toggle label="notifications" value={cfg.notifications} onChange={(v) => upd({ notifications: v })} />
          <Toggle label="mode change" value={cfg.modeChangeAlert} onChange={(v) => upd({ modeChangeAlert: v })} />
          <Toggle label="hourly chime" value={cfg.hourlyChime} onChange={(v) => upd({ hourlyChime: v })} />
          <h3>15.2 sound</h3>
          <Toggle label="alert sound" value={cfg.alertSound} onChange={(v) => upd({ alertSound: v })} />
          <Toggle label="click sound" value={cfg.clickSound} onChange={(v) => upd({ clickSound: v })} />
          <Toggle label="haptics" value={cfg.haptics} onChange={(v) => upd({ haptics: v })} />
          <h3>15.3 global</h3>
          <Toggle label="hotkeys" value={cfg.hotkeysEnabled} onChange={(v) => upd({ hotkeysEnabled: v })} />
          <Toggle label="login launch" value={cfg.loginLaunch} onChange={(v) => upd({ loginLaunch: v })} />
          <Toggle label="auto start" value={cfg.autoStart} onChange={(v) => upd({ autoStart: v })} />
          <Toggle label="time auto-hide" value={cfg.timeAutoHide} onChange={(v) => upd({ timeAutoHide: v })} />
        </div>
      )}
    </div>
  );
}
