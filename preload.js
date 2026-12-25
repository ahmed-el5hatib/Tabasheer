const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nativeStore', {
  load: () => ipcRenderer.invoke('store:load'),
  save: (text) => ipcRenderer.invoke('store:save', text),
  exportPdf: (svg, w, h) => ipcRenderer.invoke('export:pdf', svg, w, h),
  exportPdfPages: (pages, opts) => ipcRenderer.invoke('export:pdf-pages', pages, opts || {}),
  backups: () => ipcRenderer.invoke('backup:list'),
  backupNow: () => ipcRenderer.invoke('backup:now'),
  backupBoards: (name) => ipcRenderer.invoke('backup:boards', name),
  backupRead: (name) => ipcRenderer.invoke('backup:read', name),
  restoreBackupBoard: (name, id) => ipcRenderer.invoke('backup:restore-board', name, id),
  restoreBackup: (name) => ipcRenderer.invoke('backup:restore', name),
  presenterOpen: () => ipcRenderer.invoke('presenter:open'),
  presenterClose: () => ipcRenderer.invoke('presenter:close'),
  presenterState: (st) => ipcRenderer.send('presenter:state', st),
  onPresenterCmd: (cb) => ipcRenderer.on('presenter:cmd', (_e, c) => cb(c)),
  onPresenterClosed: (cb) => ipcRenderer.on('presenter:closed', () => cb()),
  texDetect: (custom) => ipcRenderer.invoke('tex:detect', custom || ''),
  texCompile: (o) => ipcRenderer.invoke('tex:compile', o),
  texOpen: (url) => ipcRenderer.invoke('tex:open', url),
  texLocate: () => ipcRenderer.invoke('tex:locate'),
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openUpdatePage: () => ipcRenderer.invoke('update:open-page'),
  updateInfo: () => ipcRenderer.invoke('update:info'),
  onUpdateProgress: (fn) => ipcRenderer.on('update:progress', (_e, g, t) => fn(g, t))
});

