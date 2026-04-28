import React, { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import { useTimer } from './store/timer';
import { loadPersisted, startPersistSync } from './store/persist';
import { useSideEffects, useIdlePause, useHotkeys, useLoginLaunch } from './lib/effects';
import Large from './components/Floater/Large';
import Pill from './components/Floater/Pill';
import Slim from './components/Floater/Slim';
import LogsPage from './pages/Logs';
import ConfigPage from './pages/Config';
import GridPage from './pages/Demo/Grid';

const isDemo = () => /[?&]demo=1/.test(window.location.search);

function seedFromUrl() {
  const p = new URLSearchParams(window.location.search);
  const t = useTimer.getState();
  if (p.has('size')) t.setSize(p.get('size'));
  if (p.has('mode')) useTimer.setState({ activeMode: p.get('mode') });
  if (p.has('elapsed')) useTimer.setState({ elapsed: parseInt(p.get('elapsed'), 10) });
  if (p.has('overrun')) {
    const cfg = t.profiles[t.profileId];
    const target = cfg.modes[useTimer.getState().activeMode].seconds;
    useTimer.setState({ elapsed: target + parseInt(p.get('overrun'), 10) });
  }
  if (p.has('reminder')) {
    const sec = parseInt(p.get('reminder'), 10);
    useTimer.setState({ reminder: { totalSec: sec, remainingSec: sec } });
  }
  if (p.has('running')) useTimer.setState({ running: p.get('running') === '1' });
  if (p.has('cycles')) useTimer.setState({ cycleCount: parseInt(p.get('cycles'), 10) });
  if (p.has('sessions')) {
    const n = parseInt(p.get('sessions'), 10);
    const sessions = [];
    const now = Date.now();
    for (let i = 0; i < n; i++) {
      sessions.push({
        mode: i % 2 ? 'A' : 'B',
        startedAt: now - (i + 1) * 90 * 60 * 1000,
        durationSec: i % 2 ? 15 * 60 : 90 * 60,
        cycles: 1,
        profile: 'P1',
      });
    }
    useTimer.setState({ sessions, cycleCount: n });
  }
}

function useTickLoop() {
  const tick = useTimer((s) => s.tick);
  const running = useTimer((s) => s.running);
  useEffect(() => {
    if (!running) return undefined;
    if (isDemo()) return undefined;
    const id = setInterval(() => tick(), 1000);
    return () => clearInterval(id);
  }, [running, tick]);
}

function Floater() {
  useTickLoop();
  useSideEffects();
  useIdlePause();
  useHotkeys();
  useLoginLaunch();
  const size = useTimer((s) => s.floaterSize);
  const openLogs = () => window.api?.window?.open
    ? window.api.window.open('logs')
    : window.open('#/logs', '_blank');
  const openConfig = () => window.api?.window?.open
    ? window.api.window.open('config')
    : window.open('#/config', '_blank');

  return (
    <div className={`page ${size}-page`}>
      {size === 'large' && <Large openLogs={openLogs} openConfig={openConfig} />}
      {size === 'pill' && <Pill openLogs={openLogs} />}
      {size === 'slim' && <Slim openLogs={openLogs} />}
    </div>
  );
}

export default function App() {
  useEffect(() => {
    if (isDemo()) {
      seedFromUrl();
      return undefined;
    }
    let unsub;
    loadPersisted().then(() => { unsub = startPersistSync(); });
    return () => unsub && unsub();
  }, []);

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Floater />} />
        <Route path="/logs" element={<LogsPage />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="/grid" element={<GridPage />} />
      </Routes>
    </HashRouter>
  );
}
