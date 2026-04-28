import { useTimer } from './timer';

const KEY = 'mete.state.v1';
const SCHEMA_VERSION = 1;
const PERSIST_FIELDS = ['profileId', 'profiles', 'activeMode', 'floaterSize', 'sessions', 'cycleCount'];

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
  return useTimer.subscribe((state) => {
    const slice = { schemaVersion: SCHEMA_VERSION };
    PERSIST_FIELDS.forEach((k) => { slice[k] = state[k]; });
    const json = JSON.stringify(slice);
    if (json === last) return;
    last = json;
    try {
      if (window.api?.store) window.api.store.set(KEY, slice);
      else localStorage.setItem(KEY, json);
    } catch (e) {
      console.warn('[mete] persist write failed', e);
    }
  });
}
