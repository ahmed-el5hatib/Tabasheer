/* The presenter window only needs two things from the board window: the pictures to show, and the four commands a lecturer
   presses. No filesystem, no network, no node. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('presenterBridge', {
  onState: (cb) => ipcRenderer.on('presenter:state', (_e, st) => cb(st)),
  cmd: (c) => ipcRenderer.send('presenter:cmd', c)
});
