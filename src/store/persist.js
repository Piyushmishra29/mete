import { useTimer } from './timer';

const KEY = 'mete.state.v1';
const SCHEMA_VERSION = 1;
// elapsed/running/reminder are deliberately NOT persisted: writing them
// every tick (#16) caused a 1 Hz disk-write storm. State you need to
// preserve across launches is config-shaped, not realtime-shaped.
const PERSIST_FIELDS = ['profileId', 'profiles', 'activeMode', 'floaterSize', 'sessions', 'cycleCount'];
const WRITE_DEBOUNCE_MS = 400;

const MIGRATIONS = {
  // 0 → 1: initial schema; ensure sessions[] and schemaVersion exist.
  0: (s) => ({ ...s, sessions: s.sessions || [], schemaVersion: 1 }),
};

function migrate(data) {
  if (!data) return null;
  let cur = data;
  let v = cur.schemaVersion || 0;
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) break;
    cur = step(cur);
    v = cur.schemaVersion || v + 1;
  }
  return cur;
}

export async function loadPersisted() {
  try {
    const raw = window.api?.store
      ? await window.api.store.get(KEY)
      : JSON.parse(localStorage.getItem(KEY) || 'null');
    const data = migrate(raw);
    if (data) useTimer.getState().hydrate(data);
  } catch (e) {
    console.warn('[mete] persist load failed; using defaults', e);
  }
}

export function startPersistSync() {
  let last = '';
  let pending = null;
  let timer = null;

  const flush = () => {
    timer = null;
    if (!pending) return;
    const json = JSON.stringify(pending);
    if (json === last) return;
    last = json;
    try {
      if (window.api?.store) window.api.store.set(KEY, pending);
      else localStorage.setItem(KEY, json);
    } catch (e) {
      console.warn('[mete] persist write failed', e);
    }
  };

  const unsub = useTimer.subscribe((state) => {
    const slice = { schemaVersion: SCHEMA_VERSION };
    PERSIST_FIELDS.forEach((k) => { slice[k] = state[k]; });
    pending = slice;
    if (!timer) timer = setTimeout(flush, WRITE_DEBOUNCE_MS);
  });

  // Flush on unload so we don't lose the last write.
  const onHide = () => { if (timer) { clearTimeout(timer); flush(); } };
  window.addEventListener('beforeunload', onHide);
  document.addEventListener('visibilitychange', () => { if (document.hidden) onHide(); });

  return () => {
    unsub();
    if (timer) clearTimeout(timer);
    window.removeEventListener('beforeunload', onHide);
    flush();
  };
}
