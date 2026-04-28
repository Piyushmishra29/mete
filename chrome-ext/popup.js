// 5x7 dot-matrix font
const FONT = {
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['01110','10001','00001','00110','00001','10001','01110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['00110','01000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  ':': ['00000','00000','00100','00000','00000','00100','00000'],
};

const DOT = 4;
const GAP = 2;

// Stub when loaded outside the extension context (e.g. Puppeteer screenshotting)
const STUB = {
  modes: {
    A: { name: 'a-mode', seconds: 15 * 60 },
    B: { name: 'b-mode', seconds: 90 * 60 },
  },
  activeMode: 'B',
  startedAt: Date.now() - 47 * 60 * 1000,
  pausedElapsedMs: 0,
  running: true,
  autoCycle: true,
  cycleCount: 0,
  notifications: true,
};
const HAS_CHROME = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage;
function send(type, extra) {
  if (!HAS_CHROME) return Promise.resolve(STUB);
  return new Promise((res) => chrome.runtime.sendMessage({ type, ...(extra || {}) }, res));
}

function elapsedMs(s) {
  return s.pausedElapsedMs + (s.running && s.startedAt ? Date.now() - s.startedAt : 0);
}

function fmt(absRemSec) {
  const h = Math.floor(absRemSec / 3600);
  const m = Math.floor((absRemSec % 3600) / 60);
  const sec = absRemSec % 60;
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(sec)}`;
  return `${pad(m)}:${pad(sec)}`;
}
function pad(n) { return String(n).padStart(2, '0'); }
function fmtLabel(s) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

function dotChar(ch, dim) {
  const grid = FONT[ch] || FONT['0'];
  const wrap = document.createElement('div');
  wrap.className = 'dot-char' + (ch === ':' ? ' colon' : '');
  wrap.style.gridTemplateColumns = `repeat(${grid[0].length}, ${DOT}px)`;
  wrap.style.gridTemplateRows = `repeat(${grid.length}, ${DOT}px)`;
  wrap.style.gap = `${GAP}px`;
  grid.forEach((row) => {
    [...row].forEach((c) => {
      const d = document.createElement('span');
      d.className = 'dot ' + (c === '1' ? (dim ? 'dot-dim' : 'dot-on') : 'dot-off');
      d.style.width = `${DOT}px`;
      d.style.height = `${DOT}px`;
      wrap.appendChild(d);
    });
  });
  return wrap;
}

function renderMatrix(text, overrun) {
  const wrap = document.createElement('div');
  wrap.className = 'dot-matrix' + (overrun ? ' overrun' : '');
  let foundNonZero = false;
  [...text].forEach((ch) => {
    const dim = !foundNonZero && (ch === '0' || ch === ':');
    if (!dim) foundNonZero = true;
    wrap.appendChild(dotChar(ch, dim));
  });
  return wrap;
}

let state = null;

async function refresh() {
  state = await send('get');
  render();
}

function render() {
  if (!state) return;
  const root = document.getElementById('root');
  root.innerHTML = '';

  const target = state.modes[state.activeMode].seconds * 1000;
  const elapsed = elapsedMs(state);
  const remaining = target - elapsed;
  const overrun = remaining < 0;
  const progress = Math.min(elapsed / target, 1);

  // modes
  const modes = document.createElement('div');
  modes.className = 'modes';
  ['A', 'B'].forEach((id) => {
    const m = state.modes[id];
    const row = document.createElement('div');
    row.className = 'mode-row' + (state.activeMode === id ? ' active' : '');
    row.innerHTML = `
      <span class="badge ${state.activeMode === id ? 'active' : ''}">${id}</span>
      <span>${m.name}</span>
      <span class="mode-time">${fmtLabel(m.seconds)}</span>
    `;
    row.onclick = async () => { await send('switchMode', { mode: id }); refresh(); };
    modes.appendChild(row);
  });
  if (overrun) {
    const pos = document.createElement('span');
    pos.className = 'pos';
    pos.textContent = 'pos';
    modes.firstElementChild.appendChild(pos);
  }
  root.appendChild(modes);

  // display
  const disp = document.createElement('div');
  disp.className = 'display';
  disp.appendChild(renderMatrix(fmt(Math.floor(Math.abs(remaining) / 1000)), overrun));
  disp.onclick = async () => { await send('togglePause'); refresh(); };
  root.appendChild(disp);

  // controls
  const ctrls = document.createElement('div');
  ctrls.className = 'controls';
  const stopBtn = document.createElement('button');
  stopBtn.className = 'ctrl';
  stopBtn.title = 'stop';
  stopBtn.innerHTML = '<span class="icon-stop"></span>';
  stopBtn.onclick = async () => { await send('stop'); refresh(); };

  const div = document.createElement('div');
  div.className = 'divider';

  const skipBtn = document.createElement('button');
  skipBtn.className = 'ctrl';
  skipBtn.title = 'skip';
  skipBtn.innerHTML = '<span class="icon-skip"></span>';
  skipBtn.onclick = async () => { await send('skip'); refresh(); };

  const main = document.createElement('button');
  main.className = 'ctrl ctrl-main';
  main.title = 'play / pause';
  main.innerHTML = `
    <svg class="ring" viewBox="0 0 60 60">
      <circle cx="30" cy="30" r="27" class="ring-bg" />
      <circle cx="30" cy="30" r="27" class="ring-fg"
        style="stroke-dasharray:${2 * Math.PI * 27}; stroke-dashoffset:${2 * Math.PI * 27 * (1 - progress)}" />
    </svg>
    <span class="${state.running ? 'icon-pause' : 'icon-play'}"></span>
  `;
  main.onclick = async () => { await send('togglePause'); refresh(); };

  ctrls.append(stopBtn, div, skipBtn, main);
  root.appendChild(ctrls);
}

refresh();
let renderLoop = setInterval(() => render(), 250);
document.addEventListener('visibilitychange', () => {
  clearInterval(renderLoop);
  if (!document.hidden) renderLoop = setInterval(() => render(), 250);
});
