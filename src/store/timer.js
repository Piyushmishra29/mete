import { create } from 'zustand';

const SHAPES = ['circle', 'square', 'diamond', 'triangle', 'hexagon', 'plus', 'ring', 'dot', 'pentagon'];
const COLORS = {
  blue: '#2c7ef0',
  orange: '#ff8a3d',
  green: '#3ddc84',
  pink: '#ff5ea1',
  purple: '#a86bff',
  yellow: '#ffd23d',
  red: '#ff5050',
  cyan: '#3dd8ff',
  white: '#e8e8e8',
};

const DEFAULT_PROFILE = {
  modes: {
    A: { name: 'a-mode', seconds: 15 * 60, shape: 'square', color: 'white' },
    B: { name: 'b-mode', seconds: 90 * 60, shape: 'circle', color: 'blue' },
  },
  autoCycle: true,
  modeCount: 'elap',
  preEndType: 'flo',
  preEndLeadSec: 60,
  idleResetMode: 'A',
  idleAutoPause: false,
  idleAppliesTo: 'both',
  theme: 'system',
  digitStyle: 1,
  showInA: true,
  showInB: true,
  collapsedForm: 'pill',
  swipeGesture: true,
  blinkingColon: false,
  digitsGhosting: false,
  notifications: true,
  modeChangeAlert: true,
  hourlyChime: false,
  alertSound: true,
  clickSound: false,
  haptics: true,
  hotkeysEnabled: false,
  loginLaunch: false,
  autoStart: true,
  timeAutoHide: true,
};

const DEFAULT_STATE = {
  profileId: 'P1',
  profiles: { P1: DEFAULT_PROFILE, P2: DEFAULT_PROFILE, P3: DEFAULT_PROFILE },
  activeMode: 'B',
  elapsed: 0,
  running: true,
  reminder: null, // { totalSec, remainingSec }
  floaterSize: 'large', // large | pill | slim
  sessions: [],
  cycleCount: 0,
};

const SESSIONS_CAP = 5000;

function sanitizeProfile(p) {
  if (!p || !p.modes) return DEFAULT_PROFILE;
  const safeModes = {};
  for (const id of ['A', 'B']) {
    const m = p.modes[id] || DEFAULT_PROFILE.modes[id];
    safeModes[id] = {
      name: typeof m.name === 'string' && m.name.length ? m.name.slice(0, 12) : DEFAULT_PROFILE.modes[id].name,
      seconds: Math.max(60, Number(m.seconds) || DEFAULT_PROFILE.modes[id].seconds),
      shape: SHAPES.includes(m.shape) ? m.shape : DEFAULT_PROFILE.modes[id].shape,
      color: COLORS[m.color] ? m.color : DEFAULT_PROFILE.modes[id].color,
    };
  }
  return { ...DEFAULT_PROFILE, ...p, modes: safeModes };
}

function sanitizeState(data) {
  if (!data) return null;
  const profiles = {};
  for (const k of ['P1', 'P2', 'P3']) {
    profiles[k] = sanitizeProfile(data.profiles?.[k]);
  }
  const sessions = Array.isArray(data.sessions) ? data.sessions.slice(-SESSIONS_CAP) : [];
  return {
    ...data,
    profiles,
    sessions,
    profileId: ['P1', 'P2', 'P3'].includes(data.profileId) ? data.profileId : 'P1',
    activeMode: ['A', 'B'].includes(data.activeMode) ? data.activeMode : 'B',
    floaterSize: ['large', 'pill', 'slim'].includes(data.floaterSize) ? data.floaterSize : 'large',
    cycleCount: Number.isFinite(data.cycleCount) ? data.cycleCount : 0,
  };
}

export const useTimer = create((set, get) => ({
  ...DEFAULT_STATE,

  hydrate: (data) => set({ ...DEFAULT_STATE, ...(sanitizeState(data) || {}) }),

  config: () => get().profiles[get().profileId],

  tick: () => set((s) => {
    if (!s.running) return s;
    const cfg = s.profiles[s.profileId];
    const target = cfg.modes[s.activeMode].seconds;
    const nextElapsed = s.elapsed + 1;
    const nextReminder = s.reminder
      ? { ...s.reminder, remainingSec: Math.max(0, s.reminder.remainingSec - 1) }
      : null;

    if (cfg.autoCycle && nextElapsed === target) {
      const nextMode = s.activeMode === 'A' ? 'B' : 'A';
      const sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const session = {
        id: sid,
        mode: s.activeMode,
        startedAt: Date.now() - target * 1000,
        durationSec: target,
        cycles: 1,
        profile: s.profileId,
      };
      const nextSessions = [...s.sessions, session];
      if (nextSessions.length > SESSIONS_CAP) nextSessions.splice(0, nextSessions.length - SESSIONS_CAP);
      return {
        elapsed: 0,
        activeMode: nextMode,
        cycleCount: s.cycleCount + 1,
        sessions: nextSessions,
        reminder: nextReminder,
      };
    }
    return { elapsed: nextElapsed, reminder: nextReminder };
  }),

  togglePause: () => set((s) => ({ running: !s.running })),

  switchMode: (mode) => set({ activeMode: mode, elapsed: 0, running: true }),

  stop: () => set({ running: false, elapsed: 0 }),

  skip: () => {
    const { activeMode, switchMode } = get();
    switchMode(activeMode === 'A' ? 'B' : 'A');
  },

  setReminder: (sec) => set({ reminder: { totalSec: sec, remainingSec: sec } }),
  cancelReminder: () => set({ reminder: null }),

  setSize: (size) => {
    set({ floaterSize: size });
    if (window.api?.window?.resize) window.api.window.resize(size);
  },
  cycleSize: () => {
    const order = ['large', 'pill', 'slim'];
    const next = order[(order.indexOf(get().floaterSize) + 1) % order.length];
    get().setSize(next);
  },

  setProfile: (id) => set({ profileId: id, elapsed: 0 }),

  updateMode: (modeId, patch) => set((s) => {
    const safe = { ...patch };
    if (safe.seconds !== undefined) safe.seconds = Math.max(60, Number(safe.seconds) || 60);
    const p = s.profiles[s.profileId];
    return {
      profiles: {
        ...s.profiles,
        [s.profileId]: { ...p, modes: { ...p.modes, [modeId]: { ...p.modes[modeId], ...safe } } },
      },
    };
  }),

  updateConfig: (patch) => set((s) => ({
    profiles: { ...s.profiles, [s.profileId]: { ...s.profiles[s.profileId], ...patch } },
  })),

  resetSessions: () => set({ sessions: [], cycleCount: 0 }),
}));

export { COLORS, SHAPES };
