const { app, BrowserWindow, ipcMain, screen, clipboard, shell, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

let win = null;
let tray = null;
let lastClip = '';
let lastCpuInfo = null;

const PET_SIZE = 124;
const UI_W = 420;
const UI_H = 470;

let uiExpanded = false;
let isDragging = false;

const patrol = {
  edge: 'bottom',
  x: 0,
  y: 0,
  speed: 2.2,
  pauseTicks: 0
};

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
  if (!lastCpuInfo) { lastCpuInfo = { idle, total }; return 0; }
  const dIdle = idle - lastCpuInfo.idle;
  const dTotal = total - lastCpuInfo.total;
  lastCpuInfo = { idle, total };
  return dTotal > 0 ? (1 - dIdle / dTotal) * 100 : 0;
}

function getWorkArea() {
  return screen.getPrimaryDisplay().workArea;
}

// Windows DPI-safe position setter: always uses setBounds with explicit PET_SIZE & strict screen clamping!
function applyPetBounds() {
  if (!win || win.isDestroyed() || uiExpanded) return;
  const wa = getWorkArea();
  const minX = wa.x;
  const maxX = wa.x + wa.width - PET_SIZE;
  const minY = wa.y;
  const maxY = wa.y + wa.height - PET_SIZE;
  patrol.x = Math.max(minX, Math.min(maxX, patrol.x));
  patrol.y = Math.max(minY, Math.min(maxY, patrol.y));
  win.setBounds({
    x: Math.round(patrol.x),
    y: Math.round(patrol.y),
    width: PET_SIZE,
    height: PET_SIZE
  });
}

function snapToNearestEdge(cx, cy) {
  const wa = getWorkArea();
  const minX = wa.x, maxX = wa.x + wa.width - PET_SIZE;
  const minY = wa.y, maxY = wa.y + wa.height - PET_SIZE;
  const dBottom = Math.abs(cy - maxY);
  const dTop = Math.abs(cy - minY);
  const dLeft = Math.abs(cx - minX);
  const dRight = Math.abs(cx - maxX);
  const m = Math.min(dBottom, dTop, dLeft, dRight);

  patrol.x = Math.max(minX, Math.min(maxX, cx));
  patrol.y = Math.max(minY, Math.min(maxY, cy));
  if (m === dBottom) { patrol.edge = 'bottom'; patrol.y = maxY; }
  else if (m === dLeft) { patrol.edge = 'left'; patrol.x = minX; }
  else if (m === dTop) { patrol.edge = 'top'; patrol.y = minY; }
  else { patrol.edge = 'right'; patrol.x = maxX; }
  applyPetBounds();
}

function createWindow() {
  const wa = getWorkArea();
  patrol.x = wa.x + wa.width - PET_SIZE - 12;
  patrol.y = wa.y + wa.height - PET_SIZE;
  patrol.edge = 'bottom';

  win = new BrowserWindow({
    width: PET_SIZE,
    height: PET_SIZE,
    x: Math.round(patrol.x),
    y: Math.round(patrol.y),
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: true, // Required on Windows high-DPI so setBounds never drifts/shrinks!
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile(path.join(__dirname, 'index.html'));
}

function toggleVisibility(forceState) {
  if (!win) return;
  const show = typeof forceState === 'boolean' ? forceState : !win.isVisible();
  if (show) { win.show(); applyPetBounds(); }
  else win.hide();
}

function setUiMode(expand) {
  if (!win || win.isDestroyed()) return;
  uiExpanded = Boolean(expand);
  const wa = getWorkArea();
  if (uiExpanded) {
    const nx = Math.max(wa.x + 8, Math.min(wa.x + wa.width - UI_W - 8, Math.round(patrol.x - (UI_W - PET_SIZE) / 2)));
    const ny = Math.max(wa.y + 8, Math.min(wa.y + wa.height - UI_H - 8, Math.round(patrol.y - (UI_H - PET_SIZE) / 2)));
    win.setBounds({ x: nx, y: ny, width: UI_W, height: UI_H });
  } else {
    applyPetBounds();
  }
}

app.whenReady().then(() => {
  createWindow();

  tray = new Tray(createTrayIcon());
  tray.setToolTip('Clawd 边缘巡逻小橘怪');
  const trayMenu = Menu.buildFromTemplate([
    { label: '显示 / 隐藏小橘怪 (Alt+Shift+H)', click: () => toggleVisibility() },
    { label: '打开剪贴板与待办 (Alt+Shift+C)', click: () => { toggleVisibility(true); setUiMode(true); win.webContents.send('open-vault'); } },
    { label: '重置到右下角', click: () => { const wa = getWorkArea(); patrol.edge = 'bottom'; patrol.x = wa.x + wa.width - PET_SIZE - 12; patrol.y = wa.y + wa.height - PET_SIZE; applyPetBounds(); } },
    { type: 'separator' },
    { label: '退出小橘怪', click: () => app.quit() }
  ]);
  tray.setContextMenu(trayMenu);
  tray.on('click', () => toggleVisibility());

  globalShortcut.register('Alt+Shift+H', () => toggleVisibility());
  globalShortcut.register('Alt+Shift+C', () => {
    toggleVisibility(true);
    setUiMode(true);
    win.webContents.send('open-vault');
  });

  // Strict 4-Edge Perimeter Patrol Loop (30fps, strictly clamped inside visible screen!)
  setInterval(() => {
    if (!win || win.isDestroyed() || !win.isVisible() || uiExpanded || isDragging) return;
    const wa = getWorkArea();
    const minX = wa.x, maxX = wa.x + wa.width - PET_SIZE;
    const minY = wa.y, maxY = wa.y + wa.height - PET_SIZE;

    if (patrol.pauseTicks > 0) {
      patrol.pauseTicks--;
      win.webContents.send('edge-state', { edge: patrol.edge, walking: false });
      return;
    }

    if (Math.random() < 0.006) {
      patrol.pauseTicks = 45 + Math.floor(Math.random() * 70);
      win.webContents.send('edge-state', { edge: patrol.edge, walking: false });
      return;
    }

    if (patrol.edge === 'bottom') {
      patrol.x -= patrol.speed;
      patrol.y = maxY;
      if (patrol.x <= minX) { patrol.x = minX; patrol.edge = 'left'; }
    } else if (patrol.edge === 'left') {
      patrol.y -= patrol.speed;
      patrol.x = minX;
      if (patrol.y <= minY) { patrol.y = minY; patrol.edge = 'top'; }
    } else if (patrol.edge === 'top') {
      patrol.x += patrol.speed;
      patrol.y = minY;
      if (patrol.x >= maxX) { patrol.x = maxX; patrol.edge = 'right'; }
    } else {
      patrol.y += patrol.speed;
      patrol.x = maxX;
      if (patrol.y >= maxY) { patrol.y = maxY; patrol.edge = 'bottom'; }
    }

    applyPetBounds();
    win.webContents.send('edge-state', { edge: patrol.edge, walking: true });
  }, 33);

  lastClip = clipboard.readText() || '';
  setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const cur = clipboard.readText() || '';
    if (cur && cur !== lastClip) {
      lastClip = cur;
      win.webContents.send('clipboard-changed', cur);
    }
  }, 1000);

  setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const cpu = getCpuPercent();
    const mem = (1 - os.freemem() / os.totalmem()) * 100;
    win.webContents.send('system-stats', { cpu, mem });
  }, 5000);
});

ipcMain.on('set-ignore-mouse', () => {});
ipcMain.on('set-ui-expanded', (_, expand) => setUiMode(expand));
ipcMain.on('drag-start', () => { isDragging = true; });
ipcMain.on('drag-move', (_, { dx, dy }) => {
  if (!win || win.isDestroyed() || uiExpanded) return;
  patrol.x += dx;
  patrol.y += dy;
  applyPetBounds();
});
ipcMain.on('drag-end', () => {
  isDragging = false;
  snapToNearestEdge(patrol.x, patrol.y);
  if (win && !win.isDestroyed() && !uiExpanded) {
    win.webContents.send('edge-state', { edge: patrol.edge, walking: false });
  }
});

ipcMain.on('toggle-visibility', (_, state) => toggleVisibility(state));
ipcMain.on('write-clipboard', (_, text) => { lastClip = text; clipboard.writeText(text); });
ipcMain.on('open-target', (_, rawTarget) => {
  if (!rawTarget) return;
  const expanded = rawTarget.replace(/%([^%]+)%/g, (_, key) => process.env[key] || '');
  if (/^https?:\/\//i.test(expanded)) shell.openExternal(expanded);
  else if (expanded.includes('\\') || expanded.includes('/') || expanded.endsWith('.exe')) shell.openPath(expanded);
  else exec(`start "" ${expanded}`, { shell: 'cmd.exe' });
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
