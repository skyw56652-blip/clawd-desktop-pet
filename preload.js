const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clawdDesktop', {
  setIgnoreMouseEvents: (ignore) => ipcRenderer.send('set-ignore-mouse', Boolean(ignore)),
  setUiExpanded: (expand) => ipcRenderer.send('set-ui-expanded', Boolean(expand)),
  dragStart: () => ipcRenderer.send('drag-start'),
  dragMove: (dx, dy) => ipcRenderer.send('drag-move', { dx, dy }),
  dragEnd: () => ipcRenderer.send('drag-end'),
  hideWindow: () => ipcRenderer.send('toggle-visibility', false),
  writeClipboard: (text) => ipcRenderer.send('write-clipboard', String(text || '')),
  openTarget: (target) => ipcRenderer.send('open-target', String(target || '')),
  onEdgeState: (cb) => ipcRenderer.on('edge-state', (_, st) => cb(st)),
  onClipboardChange: (cb) => ipcRenderer.on('clipboard-changed', (_, text) => cb(text)),
  onSystemStats: (cb) => ipcRenderer.on('system-stats', (_, stats) => cb(stats)),
  onOpenVault: (cb) => ipcRenderer.on('open-vault', () => cb())
});
