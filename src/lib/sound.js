let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

function tone({ freq = 880, dur = 0.12, type = 'sine', gain = 0.15, attack = 0.005, release = 0.05 }) {
  const a = ac();
  if (a.state === 'suspended') a.resume().catch(() => {});
  const t0 = a.currentTime;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.linearRampToValueAtTime(0, t0 + dur + release);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + release + 0.02);
}

export function playClick() { tone({ freq: 1500, dur: 0.02, type: 'square', gain: 0.05 }); }
export function playAlert() {
  tone({ freq: 880, dur: 0.1, type: 'triangle', gain: 0.2 });
  setTimeout(() => tone({ freq: 1320, dur: 0.14, type: 'triangle', gain: 0.2 }), 120);
}
export function playEnd() {
  [660, 880, 1320].forEach((f, i) => setTimeout(() => tone({ freq: f, dur: 0.12, type: 'sine', gain: 0.18 }), i * 130));
}
export function playChime() {
  [880, 1320].forEach((f, i) => setTimeout(() => tone({ freq: f, dur: 0.18, type: 'sine', gain: 0.14 }), i * 200));
}
