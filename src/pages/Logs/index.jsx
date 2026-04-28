import React, { useState, useRef, useEffect } from 'react';
import { useTimer } from '../../store/timer';

function fmtSec(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function localDateKey(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function Day({ sessions }) {
  const byDay = {};
  sessions.forEach((s) => {
    const key = localDateKey(s.startedAt);
    byDay[key] ??= { A: { t: 0, c: 0 }, B: { t: 0, c: 0 } };
    byDay[key][s.mode].t += s.durationSec;
    byDay[key][s.mode].c += s.cycles;
  });
  const days = Object.keys(byDay).sort().reverse();
  return (
    <div className="logs-day">
      <div className="logs-row logs-head">
        <span>day</span><span>A·t</span><span>A·c</span><span>B·t</span><span>B·c</span>
      </div>
      {days.map((d) => (
        <div key={`${d}-${byDay[d].A.c}-${byDay[d].B.c}-${byDay[d].A.t}-${byDay[d].B.t}`} className="logs-row">
          <span>{d}</span>
          <span>{fmtSec(byDay[d].A.t)}</span>
          <span>{byDay[d].A.c}</span>
          <span>{fmtSec(byDay[d].B.t)}</span>
          <span>{byDay[d].B.c}</span>
        </div>
      ))}
      {days.length === 0 && <div className="logs-empty">no sessions yet.</div>}
    </div>
  );
}

function Total({ sessions, onReset }) {
  const total = sessions.reduce((a, s) => ({ t: a.t + s.durationSec, c: a.c + s.cycles, A: a.A + (s.mode === 'A' ? s.durationSec : 0), B: a.B + (s.mode === 'B' ? s.durationSec : 0) }), { t: 0, c: 0, A: 0, B: 0 });
  const [holdProgress, setHoldProgress] = useState(0);
  const intervalRef = useRef(null);
  const stopRef = useRef(null);

  const cleanup = () => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (stopRef.current) { window.removeEventListener('pointerup', stopRef.current); stopRef.current = null; }
    setHoldProgress(0);
  };

  useEffect(() => cleanup, []); // run on unmount

  const startHold = () => {
    cleanup();
    let p = 0;
    intervalRef.current = setInterval(() => {
      p += 5;
      setHoldProgress(p);
      if (p >= 100) { cleanup(); onReset(); }
    }, 80);
    stopRef.current = cleanup;
    window.addEventListener('pointerup', stopRef.current);
  };
  return (
    <div className="logs-total">
      <div className="metric"><span>total</span><b>{fmtSec(total.t)}</b></div>
      <div className="metric"><span>A</span><b>{fmtSec(total.A)}</b></div>
      <div className="metric"><span>B</span><b>{fmtSec(total.B)}</b></div>
      <div className="metric"><span>cycles</span><b>{total.c}</b></div>
      <button className="reset-btn" onPointerDown={startHold}>
        <span style={{ width: `${holdProgress}%` }} />
        long-press to reset
      </button>
    </div>
  );
}

export default function LogsPage() {
  const sessions = useTimer((s) => s.sessions);
  const reset = useTimer((s) => s.resetSessions);
  const [tab, setTab] = useState('day');
  return (
    <div className="logs-page">
      <div className="logs-tabs">
        <button className={tab === 'day' ? 'on' : ''} onClick={() => setTab('day')}>day</button>
        <button className={tab === 'total' ? 'on' : ''} onClick={() => setTab('total')}>total</button>
      </div>
      {tab === 'day' ? <Day sessions={sessions} /> : <Total sessions={sessions} onReset={reset} />}
    </div>
  );
}
