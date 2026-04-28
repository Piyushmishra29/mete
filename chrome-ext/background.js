// Service worker: holds timer state, fires cycle-end alarms, sends notifications.

const SCHEMA_VERSION = 1;
const DEFAULT_STATE = {
  schemaVersion: SCHEMA_VERSION,
  modes: {
    A: { name: 'a-mode', seconds: 15 * 60 },
    B: { name: 'b-mode', seconds: 90 * 60 },
  },
  activeMode: 'B',
  startedAt: null,           // ms epoch when current run began (null when not started)
  pausedElapsedMs: 0,        // accumulated before current run segment
  running: false,
  autoCycle: true,
  cycleCount: 0,
  notifications: true,
  sessions: [],
};

function migrate(s) {
  if (!s) return null;
  const v = s.schemaVersion || 0;
  if (v < 1) {
    s.sessions = s.sessions || [];
    s.schemaVersion = 1;
  }
  return s;
}

async function getState() {
  try {
    const { state } = await chrome.storage.local.get('state');
    return { ...DEFAULT_STATE, ...(migrate(state) || {}) };
  } catch (e) {
    console.warn('[mete-ext] storage read failed; using defaults', e);
    return { ...DEFAULT_STATE };
  }
}
async function setState(patch) {
  const cur = await getState();
  const next = { ...cur, ...patch };
  await chrome.storage.local.set({ state: next });
  return next;
}

function elapsedMs(s) {
  return s.pausedElapsedMs + (s.running && s.startedAt ? Date.now() - s.startedAt : 0);
}

async function scheduleCycleAlarm(s) {
  await chrome.alarms.clear('cycle-end');
  if (!s.running) return;
  const targetMs = s.modes[s.activeMode].seconds * 1000;
  const remaining = targetMs - elapsedMs(s);
  if (remaining <= 0) return;
  await chrome.alarms.create('cycle-end', { when: Date.now() + remaining });
}

async function play() {
  const s = await getState();
  if (s.running) return s;
  return scheduleAndReturn(await setState({ running: true, startedAt: Date.now() }));
}

async function pause() {
  const s = await getState();
  if (!s.running) return s;
  const next = await setState({
    running: false,
    pausedElapsedMs: elapsedMs(s),
    startedAt: null,
  });
  await chrome.alarms.clear('cycle-end');
  return next;
}

async function togglePause() {
  const s = await getState();
  return s.running ? pause() : play();
}

async function stop() {
  await chrome.alarms.clear('cycle-end');
  return setState({ running: false, startedAt: null, pausedElapsedMs: 0 });
}

async function switchMode(mode) {
  await chrome.alarms.clear('cycle-end');
  const next = await setState({
    activeMode: mode,
    startedAt: Date.now(),
    pausedElapsedMs: 0,
    running: true,
  });
  return scheduleAndReturn(next);
}

async function skip() {
  const s = await getState();
  return switchMode(s.activeMode === 'A' ? 'B' : 'A');
}

async function scheduleAndReturn(s) {
  await scheduleCycleAlarm(s);
  return s;
}

async function onCycleEnd() {
  const s = await getState();
  const nextMode = s.activeMode === 'A' ? 'B' : 'A';
  const session = {
    id: (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode: s.activeMode,
    startedAt: Date.now() - s.modes[s.activeMode].seconds * 1000,
    durationSec: s.modes[s.activeMode].seconds,
    cycles: 1,
  };
  if (s.notifications) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Mete',
      message: `${s.modes[s.activeMode].name} done → ${s.modes[nextMode].name}`,
      priority: 1,
    });
  }
  if (!s.autoCycle) {
    await setState({ sessions: [...(s.sessions || []), session] });
    await stop();
    return;
  }
  await switchMode(nextMode);
  await setState({
    cycleCount: (s.cycleCount || 0) + 1,
    sessions: [...(s.sessions || []), session],
  });
}

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'cycle-end') onCycleEnd();
});

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  (async () => {
    let res;
    switch (msg.type) {
      case 'get':
        res = await getState();
        // SW may have been evicted; reconcile alarm on every wake-up read
        await scheduleCycleAlarm(res);
        break;
      case 'togglePause': res = await togglePause(); break;
      case 'play': res = await play(); break;
      case 'pause': res = await pause(); break;
      case 'stop': res = await stop(); break;
      case 'skip': res = await skip(); break;
      case 'switchMode': res = await switchMode(msg.mode); break;
      case 'updateMode': {
        const cur = await getState();
        res = await setState({
          modes: { ...cur.modes, [msg.id]: { ...cur.modes[msg.id], ...msg.patch } },
        });
        await scheduleCycleAlarm(res);
        break;
      }
      case 'setAutoCycle': res = await setState({ autoCycle: !!msg.value }); break;
      case 'setNotifications': res = await setState({ notifications: !!msg.value }); break;
      default: res = await getState();
    }
    send(res);
  })();
  return true;
});

chrome.commands.onCommand.addListener((cmd) => {
  if (cmd === 'play_pause') togglePause();
  else if (cmd === 'next_mode') skip();
});

chrome.runtime.onInstalled.addListener(async () => {
  const s = await getState();
  await scheduleCycleAlarm(s);
});

self.addEventListener('activate', () => self.clients.claim?.());
