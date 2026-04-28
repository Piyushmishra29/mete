import { useEffect, useRef } from 'react';
import { useTimer } from '../store/timer';
import { playAlert, playEnd, playChime } from './sound';

const NOTIFY_COOLDOWN_MS = 30_000;
function notify(title, body, last) {
  const now = Date.now();
  if (now - (last.lastNotifyAt || 0) < NOTIFY_COOLDOWN_MS) return;
  last.lastNotifyAt = now;
  window.api?.notify?.(title, body);
}

// Reacts to store transitions: cycle completion, pre-end warning, hourly chime, idle pause.
export function useSideEffects() {
  const last = useRef({ cycleCount: 0, hourMark: -1, prewarned: false, lastNotifyAt: 0, lastElapsed: 0, lastMode: null });

  useEffect(() => {
    return useTimer.subscribe((s) => {
      const cfg = s.profiles[s.profileId];

      // Reset pre-end latch on any cycle restart: auto-cycle (cycleCount up),
      // manual skip/switch (activeMode change), or stop/reset (elapsed back to 0).
      const cycleRestarted = s.cycleCount > last.current.cycleCount
        || s.activeMode !== last.current.lastMode
        || (s.elapsed === 0 && last.current.lastElapsed > 0);
      if (cycleRestarted) last.current.prewarned = false;
      last.current.lastElapsed = s.elapsed;
      last.current.lastMode = s.activeMode;

      // Mode-change: cycleCount increased
      if (s.cycleCount > last.current.cycleCount) {
        last.current.cycleCount = s.cycleCount;
        if (cfg.alertSound) playEnd();
        if (cfg.notifications && cfg.modeChangeAlert) {
          notify('Mete', `→ ${s.activeMode}-mode`, last.current);
        }
      }

      // Pre-end warning — window check, not strict equality (tolerates dropped ticks)
      const target = cfg.modes[s.activeMode].seconds;
      const remaining = target - s.elapsed;
      if (
        cfg.preEndLeadSec > 0 &&
        remaining <= cfg.preEndLeadSec &&
        remaining > 0 &&
        !last.current.prewarned
      ) {
        last.current.prewarned = true;
        if (cfg.alertSound) playAlert();
        if (cfg.preEndType === 'sys' && cfg.notifications) {
          notify('Mete', `${cfg.preEndLeadSec}s remaining`, last.current);
        }
      }

      // Hourly chime — every elapsed minute % 60 === 0
      if (cfg.hourlyChime && s.running) {
        const totalSec = s.elapsed;
        const hourMark = Math.floor(totalSec / 3600);
        if (hourMark > 0 && hourMark !== last.current.hourMark) {
          last.current.hourMark = hourMark;
          playChime();
        }
      }
    });
  }, []);
}

// Hotkeys: register with main when cfg.hotkeysEnabled changes; respond to commands.
export function useHotkeys() {
  useEffect(() => {
    if (!window.api?.hotkeys) return undefined;
    const sync = (cfg) => window.api.hotkeys.setEnabled(!!cfg.hotkeysEnabled);
    sync(useTimer.getState().profiles[useTimer.getState().profileId]);
    const unsubStore = useTimer.subscribe((s) => sync(s.profiles[s.profileId]));
    const unsubCmd = window.api.hotkeys.onCommand((cmd) => {
      const t = useTimer.getState();
      if (cmd === 'playPause') t.togglePause();
      else if (cmd === 'next') t.skip();
      else if (cmd === 'toggleForm') t.cycleSize();
    });
    return () => { unsubStore(); unsubCmd(); };
  }, []);
}

// Login launch sync. The main-side handler now returns
// { ok, reason } so we can log without surfacing a noisy error
// when running unsigned in dev.
export function useLoginLaunch() {
  useEffect(() => {
    if (!window.api?.login) return undefined;
    let lastSent = null;
    return useTimer.subscribe(async (s) => {
      const enabled = !!s.profiles[s.profileId].loginLaunch;
      if (enabled === lastSent) return;
      lastSent = enabled;
      try {
        const res = await window.api.login.set(enabled);
        if (res && !res.ok) {
          console.info('[mete] login launch unavailable:', res.reason);
        }
      } catch (e) {
        console.warn('[mete] login:set call failed', e);
      }
    });
  }, []);
}

// Idle-pause bridge: subscribe to native idle events.
export function useIdlePause() {
  const wasRunningWhenIdle = useRef(false);
  useEffect(() => {
    if (!window.api?.idle) return undefined;
    return window.api.idle.onChange((idle) => {
      const s = useTimer.getState();
      const cfg = s.profiles[s.profileId];
      if (!cfg.idleAutoPause) return;
      if (cfg.idleAppliesTo !== 'both' && cfg.idleAppliesTo !== s.activeMode) return;
      if (idle && s.running) {
        wasRunningWhenIdle.current = true;
        s.togglePause();
      } else if (!idle && !s.running && wasRunningWhenIdle.current) {
        wasRunningWhenIdle.current = false;
        s.togglePause();
      }
    });
  }, []);
}
