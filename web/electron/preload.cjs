const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fizyaDesktop', {
  isDesktop: true,
  loadProgress: () => ipcRenderer.invoke('progress:load'),
  saveProgress: (data) => ipcRenderer.invoke('progress:save', data),
  exportProgress: (data) => ipcRenderer.invoke('progress:export', data),
  importProgress: () => ipcRenderer.invoke('progress:import'),
  exportPdf: (defaultFileName) => ipcRenderer.invoke('pdf:export', defaultFileName),
});
