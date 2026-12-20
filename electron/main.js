/* تطبيق ويندوز: شباك فيه الموقع + أيقونة جنب الساعة. قفل الشباك بيخبّيه بس والتذكير يفضل شغال. */
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage, shell } = require('electron');
const path = require('path');

app.setAppUserModelId('com.hasana.app'); // لازم عشان إشعارات ويندوز تظهر باسم التطبيق

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null, tray = null, quitting = false;
const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.png'));

function createWindow(show = true) {
  win = new BrowserWindow({
    width: 430, height: 820, minWidth: 360, minHeight: 600,
    show, backgroundColor: '#0A1A18', title: 'حسنة', icon,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // أي رابط خارجي يتفتح في المتصفح مش جوه التطبيق
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.on('close', (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
}

function showWin() { if (!win) createWindow(); win.show(); win.focus(); }

app.on('second-instance', showWin);

app.whenReady().then(() => {
  const hidden = process.argv.includes('--hidden');
  createWindow(!hidden);
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('حسنة');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'فتح حسنة', click: showWin },
    { type: 'separator' },
    { label: 'خروج', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWin);
});

app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { /* نفضل شغالين في الخلفية */ });

ipcMain.on('hasana:notify', (_e, title, body) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon, silent: true }); // الصوت بتشغله الصفحة نفسها
  n.on('click', showWin);
  n.show();
});
ipcMain.handle('hasana:getAutoStart', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('hasana:setAutoStart', (_e, v) => {
  app.setLoginItemSettings({ openAtLogin: v, args: v ? ['--hidden'] : [] });
  return app.getLoginItemSettings().openAtLogin;
});
