const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, Notification, powerMonitor, globalShortcut } = require('electron');
const path = require('path');
const Store = require('electron-store');

const store = new Store({ name: 'mete' });

const SIZES = {
  large: { width: 360, height: 360 },
  pill: { width: 320, height: 80 },
  slim: { width: 220, height: 56 },
};

let tray = null;
let floater = null;
let panels = {}; // { logs, config }

const baseUrl = () => process.env.ELECTRON_START_URL || `file://${path.join(__dirname, '..', 'build', 'index.html')}`;

function createFloater() {
  floater = new BrowserWindow({
    width: SIZES.large.width,
    height: SIZES.large.height,
    show: false,
    frame: false,
    resizable: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    fullscreenable: false,
    hasShadow: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  floater.loadURL(`${baseUrl()}#/`);
  floater.on('blur', () => {
    if (!floater.webContents.isDevToolsOpened()) floater.hide();
  });
}

function openPanel(route) {
  const existing = panels[route];
  if (existing && !existing.isDestroyed()) {
    existing.show();
    existing.focus();
    return;
  }
  if (existing && existing.isDestroyed()) panels[route] = null;
  const w = new BrowserWindow({
    width: route === 'config' ? 560 : 480,
    height: 600,
    show: true,
    title: route === 'logs' ? 'Logs' : 'Configuration',
    backgroundColor: '#0c0c0c',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  w.loadURL(`${baseUrl()}#/${route}`);
  w.on('closed', () => { panels[route] = null; });
  panels[route] = w;
}

function getFloaterPosition() {
  const wb = floater.getBounds();
  const tb = tray.getBounds();
  const x = Math.round(tb.x + tb.width / 2 - wb.width / 2);
  const y = Math.round(tb.y + tb.height + 4);
  return { x, y };
}

function toggleFloater() {
  if (floater.isVisible()) floater.hide();
  else {
    const { x, y } = getFloaterPosition();
    floater.setPosition(x, y, false);
    floater.show();
    floater.focus();
  }
}

function createTray() {
  const iconPath = path.join(__dirname, 'iconTemplate.png');
  let icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) {
    console.warn('[mete] tray iconTemplate.png missing or unreadable at', iconPath);
    icon = nativeImage.createEmpty();
  } else {
    icon.setTemplateImage(true);
  }
  tray = new Tray(icon);
  tray.setToolTip('Mete');
  tray.on('click', toggleFloater);
  tray.on('right-click', () => {
    tray.popUpContextMenu(Menu.buildFromTemplate([
      { label: 'Show', click: toggleFloater },
      { label: 'Logs', click: () => openPanel('logs') },
      { label: 'Configuration', click: () => openPanel('config') },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() },
    ]));
  });
}

ipcMain.handle('store:get', (_e, key) => {
  try { return store.get(key); }
  catch (e) { console.warn('[mete] store:get failed', e); return null; }
});
ipcMain.handle('store:set', (_e, key, value) => {
  try { store.set(key, value); return true; }
  catch (e) { console.warn('[mete] store:set failed', e); return false; }
});
ipcMain.on('window:resize', (_e, size) => {
  const dim = SIZES[size] || SIZES.large;
  if (!floater || floater.isDestroyed()) return;
  const old = floater.getBounds();
  const cx = old.x + old.width / 2;
  floater.setBounds({
    x: Math.round(cx - dim.width / 2),
    y: old.y,
    width: dim.width,
    height: dim.height,
  });
});
ipcMain.on('window:open', (_e, route) => openPanel(route));
ipcMain.on('notify', (_e, { title, body }) => {
  if (Notification.isSupported()) new Notification({ title, body }).show();
});

const DEFAULT_ACCEL = {
  playPause: 'CommandOrControl+Alt+P',
  next: 'CommandOrControl+Alt+N',
  toggleFloater: 'CommandOrControl+Alt+H',
  toggleForm: 'CommandOrControl+Alt+F',
};
function sendCmd(cmd) {
  if (floater && !floater.isDestroyed()) floater.webContents.send('hotkeys:command', cmd);
}
function registerHotkeys(accel = DEFAULT_ACCEL) {
  globalShortcut.unregisterAll();
  try {
    globalShortcut.register(accel.playPause, () => sendCmd('playPause'));
    globalShortcut.register(accel.next, () => sendCmd('next'));
    globalShortcut.register(accel.toggleFloater, () => toggleFloater());
    globalShortcut.register(accel.toggleForm, () => sendCmd('toggleForm'));
  } catch (e) {
    console.warn('[mete] hotkey register failed', e);
  }
}
ipcMain.on('hotkeys:set', (_e, { enabled, accel }) => {
  if (enabled) registerHotkeys({ ...DEFAULT_ACCEL, ...(accel || {}) });
  else globalShortcut.unregisterAll();
});

ipcMain.handle('login:set', (_e, enabled) => {
  // Unsigned dev builds throw "Operation not permitted" on macOS.
  // We swallow it here and report success/failure so the renderer can
  // disable the toggle gracefully.
  if (!app.isPackaged) {
    return { ok: false, reason: 'unavailable in dev (signed builds only)' };
  }
  try {
    app.setLoginItemSettings({ openAtLogin: !!enabled, openAsHidden: true });
    return { ok: true };
  } catch (e) {
    console.warn('[mete] login:set failed', e);
    return { ok: false, reason: e.message };
  }
});

let idleSub = null;
function startIdleWatch() {
  let wasIdle = false;
  idleSub = setInterval(() => {
    const sec = powerMonitor.getSystemIdleTime();
    const idle = sec >= 30;
    if (idle !== wasIdle) {
      wasIdle = idle;
      if (floater && !floater.isDestroyed()) floater.webContents.send('idle:change', idle);
    }
  }, 5000);
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') app.dock.hide();
  createFloater();
  createTray();
  startIdleWatch();
});

app.on('will-quit', () => {
  if (idleSub) clearInterval(idleSub);
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', (e) => { e.preventDefault(); });
