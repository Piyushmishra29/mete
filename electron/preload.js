const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  store: {
    get: (k) => ipcRenderer.invoke('store:get', k),
    set: (k, v) => ipcRenderer.invoke('store:set', k, v),
  },
  window: {
    resize: (size) => ipcRenderer.send('window:resize', size),
    open: (route) => ipcRenderer.send('window:open', route),
  },
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  idle: {
    onChange: (cb) => {
      const fn = (_e, idle) => cb(idle);
      ipcRenderer.on('idle:change', fn);
      return () => ipcRenderer.removeListener('idle:change', fn);
    },
  },
  hotkeys: {
    setEnabled: (enabled, accel) => ipcRenderer.send('hotkeys:set', { enabled, accel }),
    onCommand: (cb) => {
      const fn = (_e, cmd) => cb(cmd);
      ipcRenderer.on('hotkeys:command', fn);
      return () => ipcRenderer.removeListener('hotkeys:command', fn);
    },
  },
  login: {
    set: (enabled) => ipcRenderer.invoke('login:set', enabled),
  },
});
