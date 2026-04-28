import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, useNavigate } from 'react-router-dom';
import './App.css';
import { useTimer } from './store/timer';
import { loadPersisted, startPersistSync } from './store/persist';
import { useSideEffects, useIdlePause, useHotkeys, useLoginLaunch } from './lib/effects';
import Large from './components/Floater/Large';
import Pill from './components/Floater/Pill';
import Slim from './components/Floater/Slim';
import LogsPage from './pages/Logs';
import ConfigPage from './pages/Config';

function useTickLoop() {
  const tick = useTimer((s) => s.tick);
  const running = useTimer((s) => s.running);
  useEffect(() => {
    if (!running) return undefined;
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
      </Routes>
    </HashRouter>
  );
}
