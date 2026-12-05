const { app, BrowserWindow, ipcMain, screen, clipboard, shell, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

let win = null;
let tray = null;
let lastClip = '';
let lastCpuInfo = null;

// Inline 16x16 orange Clawd tray icon (zero external icon dependency)
function createTrayIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <rect x="4" y="6" width="24" height="18" rx="4" fill="#d97757"/>
    <rect x="1" y="11" width="4" height="8" rx="1" fill="#d97757"/>
    <rect x="27" y="11" width="4" height="8" rx="1" fill="#d97757"/>
    <rect x="9" y="12" width="4" height="6" rx="1" fill="#1a1616"/>
    <rect x="19" y="12" width="4" height="6" rx="1" fill="#1a1616"/>
    <rect x="7" y="24" width="4" height="5" fill="#d97757"/>
    <rect x="21" y="24" width="4" height="5" fill="#d97757"/>
  </svg>`;
  return nativeImage.createFromDataURL('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
}

function getCpuPercent() {
  const cpus = os.cpus();
  let idle = 0, total = 0;
  for (const c of cpus) {
    for (const k in c.times) total += c.times[k];
    idle += c.times.idle;
  }
  if (!lastCpuInfo) {
    lastCpuInfo = { idle, total };
    return 0;
  }
  const dIdle = idle - lastCpuInfo.idle;
  const dTotal = total - lastCpuInfo.total;
  lastCpuInfo = { idle, total };
  return dTotal > 0 ? (1 - dIdle / dTotal) * 100 : 0;
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const winW = Math.min(920, width);
  const winH = Math.min(480, height);

  win = new BrowserWindow({
    width: winW,
    height: winH,
    x: Math.floor(width - winW - 20),
    y: Math.floor(height - winH),
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
}

function toggleVisibility(forceState) {
  if (!win) return;
  const show = typeof forceState === 'boolean' ? forceState : !win.isVisible();
  if (show) win.show();
  else win.hide();
}

app.whenReady().then(() => {
  createWindow();

  // Windows System Tray
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Clawd 小橘怪桌宠');
  const trayMenu = Menu.buildFromTemplate([
    { label: '显示 / 隐藏小橘怪 (Alt+Shift+H)', click: () => toggleVisibility() },
    { label: '打开剪贴板与待办 (Alt+Shift+C)', click: () => { toggleVisibility(true); win.webContents.send('open-vault'); } },
    { type: 'separator' },
    { label: '退出小橘怪', click: () => app.quit() }
  ]);
  tray.setContextMenu(trayMenu);
  tray.on('click', () => toggleVisibility());

  // Windows Global Hotkeys
  globalShortcut.register('Alt+Shift+H', () => toggleVisibility());
  globalShortcut.register('Alt+Shift+C', () => {
    toggleVisibility(true);
    win.webContents.send('open-vault');
  });

  // Live Clipboard Watcher
  lastClip = clipboard.readText() || '';
  setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const cur = clipboard.readText() || '';
    if (cur && cur !== lastClip) {
      lastClip = cur;
      win.webContents.send('clipboard-changed', cur);
    }
  }, 900);

  // Live CPU & RAM Monitor
  setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const cpu = getCpuPercent();
    const mem = (1 - os.freemem() / os.totalmem()) * 100;
    win.webContents.send('system-stats', { cpu, mem });
  }, 4000);
});

ipcMain.on('set-ignore-mouse', (_, ignore) => {
  if (win && !win.isDestroyed()) {
    win.setIgnoreMouseEvents(Boolean(ignore), { forward: true });
  }
});

ipcMain.on('toggle-visibility', (_, state) => toggleVisibility(state));

ipcMain.on('write-clipboard', (_, text) => {
  lastClip = text;
  clipboard.writeText(text);
});

ipcMain.on('open-target', (_, rawTarget) => {
  if (!rawTarget) return;
  const expanded = rawTarget.replace(/%([^%]+)%/g, (_, key) => process.env[key] || '');
  if (/^https?:\/\//i.test(expanded)) {
    shell.openExternal(expanded);
  } else if (expanded.includes('\\') || expanded.includes('/') || expanded.endsWith('.exe')) {
    shell.openPath(expanded);
  } else {
    exec(`start "" ${expanded}`, { shell: 'cmd.exe' });
  }
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
