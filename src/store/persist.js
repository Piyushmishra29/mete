import { useTimer } from './timer';

const KEY = 'interval.state.v1';
const PERSIST_FIELDS = ['profileId', 'profiles', 'activeMode', 'floaterSize', 'sessions', 'cycleCount'];

export async function loadPersisted() {
  try {
    const data = window.api?.store
      ? await window.api.store.get(KEY)
      : JSON.parse(localStorage.getItem(KEY) || 'null');
    if (data) useTimer.getState().hydrate(data);
  } catch (e) {
    console.warn('persist load failed', e);
  }
}

export function startPersistSync() {
  let last = '';
  return useTimer.subscribe((state) => {
    const slice = {};
    PERSIST_FIELDS.forEach((k) => { slice[k] = state[k]; });
    const json = JSON.stringify(slice);
    if (json === last) return;
    last = json;
    if (window.api?.store) window.api.store.set(KEY, slice);
    else localStorage.setItem(KEY, json);
  });
}
