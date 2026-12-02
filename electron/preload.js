// preload.js — jembatan aman antara halaman (app/*.html) dan proses utama Electron.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronBus', {
  send: (msg) => ipcRenderer.send('bus', msg),
  on: (fn) => ipcRenderer.on('bus', (_e, msg) => fn(msg))
});

contextBridge.exposeInMainWorld('electronStore', {
  load: () => ipcRenderer.invoke('store:load'),
  save: (data) => ipcRenderer.invoke('store:save', data)
});

contextBridge.exposeInMainWorld('electronApp', {
  lokasiData: () => ipcRenderer.invoke('app:lokasi-data'),
  eksporCsv: (csv) => ipcRenderer.invoke('app:ekspor-csv', csv),
  pindahLayar: () => ipcRenderer.send('layar:pindah'),
  toggleFullscreen: () => ipcRenderer.send('layar:fullscreen'),
  muatUlangLayar: () => ipcRenderer.send('layar:muat-ulang'),
  onStatusLayar: (fn) => ipcRenderer.on('status-layar', (_e, s) => fn(s))
});
