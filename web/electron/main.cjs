const { app, BrowserWindow, ipcMain, dialog, session, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

function getProgressPath() {
  return path.join(app.getPath('userData'), 'fizya12-progress.json');
}

function createWindow() {
  // Enforce strict 100% offline mode (allow only local file/data/blob/devtools)
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url || '';
    const allowed =
      url.startsWith('file://') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('devtools://') ||
      url.startsWith('chrome-extension://') ||
      (process.env.VITE_DEV_SERVER_URL && url.startsWith('http://localhost'));
    callback({ cancel: !allowed });
  });

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#070b16',
    title: 'فیزیای پۆلی ١٢ی زانستی — پلاتفۆڕمی زیرەکی ئۆفلاین',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('progress:load', async () => {
  try {
    const p = getProgressPath();
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    }
  } catch (err) {
    console.error('Load progress error:', err);
  }
  return null;
});

ipcMain.handle('progress:save', async (_event, data) => {
  try {
    fs.writeFileSync(getProgressPath(), JSON.stringify(data, null, 2), 'utf8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('progress:export', async (_event, data) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'هەڵگرتنی پاشەکەوتی پێشکەوتن',
    defaultPath: 'fizya12-backup.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return { ok: false };
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  return { ok: true, filePath };
});

ipcMain.handle('progress:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'گەڕاندنەوەی پاشەکەوتی پێشکەوتن',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths.length) return { ok: false };
  const content = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
  return { ok: true, data: content };
});

ipcMain.handle('pdf:export', async (_event, defaultFileName) => {
  try {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { ok: false };
    }

    const rawName =
      typeof defaultFileName === 'string' && defaultFileName.trim().length > 0
        ? path.basename(defaultFileName.trim())
        : 'fizya12-export.pdf';
    const safeName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;

    const pdfBuffer = await mainWindow.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
    });

    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'هەڵگرتن وەک فایلی PDF (ئۆفلاین)',
      defaultPath: safeName,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });

    if (canceled || !filePath) {
      return { ok: false };
    }

    fs.writeFileSync(filePath, pdfBuffer);
    return { ok: true, filePath };
  } catch (err) {
    console.error('PDF export error:', err);
    return { ok: false, error: String(err) };
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
