/*
 * main.js — proses utama Electron.
 *  - Jendela DASHBOARD dibuka di layar utama (laptop).
 *  - Jendela LAYAR UNDIAN otomatis dibuka fullscreen di layar kedua (proyektor).
 *    Jika proyektor dicolok/dicabut saat aplikasi berjalan, jendela dipindah otomatis.
 */
const { app, BrowserWindow, ipcMain, screen, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_DIR = path.join(__dirname, '..', 'app');
let controlWin = null;
let displayWin = null;
let pilihanManualId = null; // id layar yang dipilih lewat tombol "Pindah layar"

// ---------------- lokasi data ----------------
function folderData() {
  // Versi portable: simpan di folder "data" di samping file .exe agar ikut tersalin.
  const kandidat = app.isPackaged
    ? path.join(path.dirname(process.execPath), 'data')
    : path.join(__dirname, '..', 'data');
  try {
    fs.mkdirSync(kandidat, { recursive: true });
    fs.accessSync(kandidat, fs.constants.W_OK);
    return kandidat;
  } catch {
    const cadangan = path.join(app.getPath('userData'), 'data');
    fs.mkdirSync(cadangan, { recursive: true });
    return cadangan;
  }
}
const FILE_DATA = () => path.join(folderData(), 'undian-data.json');

// ---------------- pemilihan layar ----------------
function layarTujuan() {
  const utama = screen.getPrimaryDisplay();
  const semua = screen.getAllDisplays();
  if (pilihanManualId != null) {
    const m = semua.find((d) => d.id === pilihanManualId);
    if (m) return m;
    pilihanManualId = null;
  }
  // Prioritas: layar yang BUKAN layar utama (proyektor / extended display)
  return semua.find((d) => d.id !== utama.id) || utama;
}

function namaLayar(d) {
  const semua = screen.getAllDisplays();
  const idx = semua.findIndex((x) => x.id === d.id) + 1;
  return `${d.label || 'Layar ' + idx} ${d.size.width}×${d.size.height}`;
}

function kirimStatus() {
  if (!controlWin || controlWin.isDestroyed() || !displayWin || displayWin.isDestroyed()) return;
  const d = screen.getDisplayMatching(displayWin.getBounds());
  const eksternal = d.id !== screen.getPrimaryDisplay().id;
  const jumlah = screen.getAllDisplays().length;
  const teks = eksternal
    ? `✔ Layar undian tampil di ${namaLayar(d)}${displayWin.isFullScreen() ? ' (fullscreen)' : ''}`
    : jumlah > 1
      ? `⚠ Layar undian ada di layar utama — klik "Pindah layar"`
      : '⚠ Proyektor belum terdeteksi — layar undian tampil sebagai jendela. Colok proyektor & pilih mode "Extend" (Win+P).';
  controlWin.webContents.send('status-layar', { teks, eksternal, jumlahLayar: jumlah });
}

function tempatkanLayarUndian() {
  if (!displayWin || displayWin.isDestroyed()) return;
  const d = layarTujuan();
  const eksternal = d.id !== screen.getPrimaryDisplay().id;
  console.log(`[layar] ${screen.getAllDisplays().length} layar terdeteksi; tujuan: ${namaLayar(d)} bounds=${JSON.stringify(d.bounds)} eksternal=${eksternal}`);

  const terapkan = () => {
    if (displayWin.isDestroyed()) return;
    if (eksternal) {
      displayWin.setBounds(d.bounds);
      displayWin.setFullScreen(true);
    } else {
      // Tidak ada proyektor: tampilkan sebagai jendela pratinjau di layar utama.
      const w = Math.round(d.workArea.width * 0.5), h = Math.round(w * 9 / 16);
      displayWin.setBounds({ x: d.workArea.x + d.workArea.width - w - 20, y: d.workArea.y + d.workArea.height - h - 20, width: w, height: h });
    }
    displayWin.show();
    setTimeout(kirimStatus, 400);
  };

  if (displayWin.isFullScreen()) {
    displayWin.once('leave-full-screen', () => setTimeout(terapkan, 150));
    displayWin.setFullScreen(false);
  } else {
    terapkan();
  }
}

let tundaPenempatan = null;
function jadwalkanPenempatan() {
  clearTimeout(tundaPenempatan);
  tundaPenempatan = setTimeout(tempatkanLayarUndian, 800);
}

// ---------------- jendela ----------------
function buatJendela() {
  const utama = screen.getPrimaryDisplay();
  const prefs = {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    autoplayPolicy: 'no-user-gesture-required'
  };

  controlWin = new BrowserWindow({
    x: utama.workArea.x, y: utama.workArea.y, width: utama.workArea.width, height: utama.workArea.height,
    title: 'Dashboard Pengundian Natal', backgroundColor: '#f4f1ea', show: false, webPreferences: prefs
  });
  controlWin.maximize();
  controlWin.loadFile(path.join(APP_DIR, 'control.html'));
  controlWin.once('ready-to-show', () => controlWin.show());
  controlWin.on('closed', () => { controlWin = null; app.quit(); });

  const d = layarTujuan();
  displayWin = new BrowserWindow({
    x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
    title: 'Layar Undian Natal', backgroundColor: '#062a1a', show: false, webPreferences: prefs
  });
  displayWin.loadFile(path.join(APP_DIR, 'display.html'));
  displayWin.once('ready-to-show', tempatkanLayarUndian);
  displayWin.on('enter-full-screen', kirimStatus);
  displayWin.on('leave-full-screen', kirimStatus);
  displayWin.on('moved', kirimStatus);
  // Layar undian tidak boleh tertutup tidak sengaja; ditutup bersama dashboard.
  displayWin.on('close', (e) => { if (controlWin) { e.preventDefault(); displayWin.minimize(); } });

  // Esc di layar undian keluar dari fullscreen, F11 masuk lagi.
  displayWin.webContents.on('before-input-event', (_e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') displayWin.setFullScreen(!displayWin.isFullScreen());
    if (input.key === 'Escape' && displayWin.isFullScreen()) displayWin.setFullScreen(false);
  });

  controlWin.webContents.on('did-finish-load', () => setTimeout(kirimStatus, 500));
}

// ---------------- IPC ----------------
ipcMain.on('bus', (event, msg) => {
  // Teruskan pesan ke semua jendela lain (dashboard <-> layar undian)
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.webContents !== event.sender && !w.isDestroyed()) w.webContents.send('bus', msg);
  }
});

ipcMain.handle('store:load', () => {
  try { return JSON.parse(fs.readFileSync(FILE_DATA(), 'utf8')); } catch { return null; }
});

ipcMain.handle('store:save', (_e, data) => {
  const file = FILE_DATA();
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file); // tulis atomik agar data aman bila listrik mati
  return true;
});

ipcMain.handle('app:lokasi-data', () => FILE_DATA());

ipcMain.handle('app:ekspor-csv', async (_e, csv) => {
  const r = await dialog.showSaveDialog(controlWin, {
    title: 'Simpan hasil undian',
    defaultPath: path.join(app.getPath('documents'), 'hasil-undian-natal.csv'),
    filters: [{ name: 'CSV (Excel)', extensions: ['csv'] }]
  });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, csv, 'utf8');
  return true;
});

ipcMain.on('layar:pindah', () => {
  const semua = screen.getAllDisplays();
  const kini = screen.getDisplayMatching(displayWin.getBounds());
  const i = semua.findIndex((d) => d.id === kini.id);
  pilihanManualId = semua[(i + 1) % semua.length].id;
  tempatkanLayarUndian();
});
ipcMain.on('layar:fullscreen', () => { displayWin.setFullScreen(!displayWin.isFullScreen()); displayWin.show(); });
ipcMain.on('layar:muat-ulang', () => { displayWin.reload(); displayWin.show(); });

// ---------------- siklus aplikasi ----------------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (controlWin) { controlWin.restore(); controlWin.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    buatJendela();
    screen.on('display-added', jadwalkanPenempatan);
    screen.on('display-removed', jadwalkanPenempatan);
    screen.on('display-metrics-changed', jadwalkanPenempatan);
  });
  app.on('window-all-closed', () => app.quit());
}
