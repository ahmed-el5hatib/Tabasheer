// One app. src/edition.js keeps a build flag; the shipped build uses 'faithful' (no extra gallery features).
const EDITION = (() => { try { return /WB_EDITION = '(\w+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, 'src', 'edition.js'), 'utf8'))[1]; } catch (e) { return 'faithful'; } })();
try { const { app: _a } = require('electron'); const _fs = require('fs'), _p = require('path'); _a.setName('Whiteboard'); if (!_a.commandLine.hasSwitch('user-data-dir')) { /* keep the data folder of the earlier test build if it exists, so boards made there are not lost */ const old = _p.join(_a.getPath('appData'), 'Whiteboard Faithful'); _a.setPath('userData', _fs.existsSync(old) ? old : _p.join(_a.getPath('appData'), 'Whiteboard')); } } catch (e) { }
const { app, BrowserWindow, ipcMain, Menu, protocol, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const updater = require('./updater');
let updateCfg = {}; try { updateCfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'update-config.json'), 'utf8')); } catch (e) { }
const TEST_API = (!app.isPackaged && process.env.WB_TEST_UPDATE_API) || ''; // test hook, ignored in the installed app
let pendingUpdate = null, readyInstaller = null, mainWin = null;
// The update check is the only network use. It runs here in the main process, only when the app asks (manual click, or
// the automatic check at start which can be switched off), and only toward the repository named in update-config.json.
// WB_TEST_UPDATE_PLATFORM is a test hook (only with WB_TEST_UPDATE_API, never packaged) that makes the check answer as
// another platform would, so the Windows flow can be tested on Linux and vice versa.
const testPlatform = () => (TEST_API && process.env.WB_TEST_UPDATE_PLATFORM) || undefined;
ipcMain.handle('update:check', async () => { const r = await updater.checkForUpdate(app.getVersion(), updateCfg, TEST_API ? { apiBase: TEST_API, https: require('http'), test: true, platform: testPlatform() } : {}); pendingUpdate = r.status === 'available' ? r : null; return r; });
// Linux (any platform whose config sets openReleasePage) never downloads or runs an installer: it opens the release
// page in the system browser. Only the page the check just returned, only https, only github.com.
ipcMain.handle('update:open-page', async () => {
  if (!pendingUpdate || !pendingUpdate.openInBrowser || !pendingUpdate.page) throw new Error('No update page to open');
  let u; try { u = new URL(pendingUpdate.page); } catch (e) { throw new Error('Bad release page URL'); }
  if (u.protocol !== 'https:' || u.hostname !== 'github.com') throw new Error('Refusing to open a page outside github.com');
  if (TEST_API) return { opened: false, url: u.toString() };
  await shell.openExternal(u.toString()); return { opened: true };
});
ipcMain.handle('update:download', async () => {
  if (!pendingUpdate) throw new Error('No update to download');
  if (pendingUpdate.openInBrowser || !pendingUpdate.asset) throw new Error('On this platform the app opens the release page instead of downloading');
  const o = TEST_API ? { https: require('http'), test: true } : {};
  o.onProgress = (g, t) => { try { mainWin && mainWin.webContents.send('update:progress', g, t); } catch (e) { } };
  const r = await updater.downloadAsset(pendingUpdate.asset, path.join(app.getPath('temp'), 'whiteboard-update'), o);
  readyInstaller = r.path; return { verified: r.verified, sha256: r.sha256 };
});
ipcMain.handle('update:install', async () => {
  if (!readyInstaller || !fs.existsSync(readyInstaller) || path.dirname(readyInstaller) !== path.join(app.getPath('temp'), 'whiteboard-update')) throw new Error('Nothing downloaded');
  if (TEST_API) { return { launched: false, path: readyInstaller }; }
  const { spawn } = require('child_process');
  // no shell, no arguments: only the file this app downloaded and verified. The app closes only if Windows really started it.
  const child = spawn(readyInstaller, [], { detached: true, stdio: 'ignore' });
  await new Promise((res, rej) => { child.once('error', rej); child.once('spawn', res); });
  child.unref(); setTimeout(() => app.quit(), 600); return { launched: true };
});
/* Presenter view: a second window a lecturer can drag to their own screen (or to the laptop panel while the projector shows the
   board), with the current slide, the next one, the clock and the elapsed time. It never draws the board itself: the board window
   sends it two pictures and a counter, and the presenter window sends back next/prev/blank. */
let presenterWin = null;
ipcMain.handle('presenter:open', async () => {
  if (presenterWin && !presenterWin.isDestroyed()) { presenterWin.focus(); return true; }
  presenterWin = new BrowserWindow({
    width: 1180, height: 760, title: 'Presenter view', backgroundColor: '#141517',
    webPreferences: { preload: path.join(__dirname, 'presenter-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  presenterWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  presenterWin.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://local/')) e.preventDefault(); });
  presenterWin.on('closed', () => { presenterWin = null; if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('presenter:closed'); });
  await presenterWin.loadURL('app://local/presenter.html');
  return true;
});
ipcMain.handle('presenter:close', () => { if (presenterWin && !presenterWin.isDestroyed()) presenterWin.close(); return true; });
ipcMain.on('presenter:state', (_e, st) => { if (presenterWin && !presenterWin.isDestroyed()) presenterWin.webContents.send('presenter:state', st); });
ipcMain.on('presenter:cmd', (_e, c) => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('presenter:cmd', c); });
let exportPdfUrl = null;
/* Vector PDF: the renderer sends the board as SVG; a hidden window prints it, so text stays text (fonts embedded) and shapes stay paths. */
ipcMain.handle('export:pdf', async (_e, svg, w, h) => {
  const fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
  if (typeof svg !== 'string' || svg.length > 200e6 || !(w > 0 && h > 0 && w < 20000 && h < 20000)) throw new Error('bad export');
  const file = path.join(os.tmpdir(), 'wb-export-' + Date.now() + '.html');
  fs.writeFileSync(file, '<!doctype html><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0;background:transparent}svg{display:block}</style>' + svg);
  exportPdfUrl = pathToFileURL(file).href; const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false } });
  try { await win.loadURL(exportPdfUrl); await new Promise((r) => setTimeout(r, 250)); /* let the embedded faces decode before printing, or Chromium substitutes a system font */ return await win.webContents.printToPDF({ pageSize: { width: w / 96, height: h / 96 }, printBackground: true, margins: { marginType: 'none' } }); }
  finally { win.destroy(); exportPdfUrl = null; try { fs.unlinkSync(file); } catch (e) { } }
});
/* The slide handout: one page per sheet of the chosen paper, with the frames laid out on it. Chromium does the layout, so the
   slides are real vector SVG on the page and the text stays selectable. opts: paper (a4|letter), margin (mm), perPage (1|2|4),
   landscape ('auto'|'landscape'|'portrait'), names (print the frame name above each slide). */
const PAPER_MM = { a4: [210, 297], letter: [215.9, 279.4] };
ipcMain.handle('export:pdf-pages', async (_e, pages, opts) => {
  const fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
  if (!Array.isArray(pages) || !pages.length || pages.length > 500) throw new Error('bad export');
  for (const pg of pages) if (!pg || typeof pg.svg !== 'string' || pg.svg.length > 200e6 || !(pg.w > 0 && pg.h > 0 && pg.w < 20000 && pg.h < 20000)) throw new Error('bad export');
  opts = opts || {};
  const per = [1, 2, 4].includes(opts.perPage) ? opts.perPage : 1;
  const mm = PAPER_MM[opts.paper] || null;
  /* no paper chosen: the page is the slide itself, as before */
  let pw, ph;
  if (mm) {
    const land = opts.landscape === 'landscape' || (opts.landscape !== 'portrait' && pages[0].w > pages[0].h);
    pw = (land ? mm[1] : mm[0]) * 96 / 25.4; ph = (land ? mm[0] : mm[1]) * 96 / 25.4;
  } else { pw = pages[0].w; ph = pages[0].h; }
  const pad = Math.max(0, Math.min(60, opts.margin == null ? 0 : +opts.margin)) * 96 / 25.4;
  const cols = per === 1 ? 1 : (per === 4 ? 2 : (pw > ph ? 2 : 1));
  const rows = Math.ceil(per / cols);
  /* ids inside each SVG (gradients, clip paths) restart per frame, so give every slide its own prefix: two slides on one page
     would otherwise share a gradient id and the second would pick up the first one's paint */
  const uniq = (svg, i) => svg.replace(/\bid="([^"]+)"/g, (m, id) => 'id="s' + i + '-' + id + '"').replace(/url\(#([^)]+)\)/g, (m, id) => 'url(#s' + i + '-' + id + ')').replace(/(xlink:href|href)="#([^"]+)"/g, (m, a, id) => a + '="#s' + i + '-' + id + '"');
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const sheets = [];
  for (let i = 0; i < pages.length; i += per) {
    const cells = pages.slice(i, i + per).map((pg, j) => '<div class="cell">' + (opts.names && pg.name ? '<div class="nm">' + esc(pg.name) + '</div>' : '') + '<div class="pic">' + uniq(pg.svg, i + j) + '</div></div>').join('');
    sheets.push('<div class="page">' + cells + '</div>');
  }
  const css = '@page{size:' + pw.toFixed(2) + 'px ' + ph.toFixed(2) + 'px;margin:0}html,body{margin:0;background:#fff}'
    + '.page{width:' + pw.toFixed(2) + 'px;height:' + ph.toFixed(2) + 'px;box-sizing:border-box;padding:' + pad.toFixed(2) + 'px;'
    + 'display:grid;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr);gap:8px;page-break-after:always;break-after:page;overflow:hidden}'
    + '.page:last-child{page-break-after:auto;break-after:auto}'
    + '.cell{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:0;overflow:hidden}'
    + '.pic{flex:0 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}'
    + '.pic svg{width:100%;height:auto;max-width:100%;max-height:100%;display:block}'
    + '.nm{font:11px system-ui,sans-serif;color:#666;margin-bottom:2px}'
    /* several slides on a sheet need a hairline, or a white slide on white paper has no edge and the sheet looks half empty */
    + (per > 1 ? '.pic{border:1px solid #dcdcdc}' : '');
  const file = path.join(os.tmpdir(), 'wb-export-' + Date.now() + '.html');
  fs.writeFileSync(file, '<!doctype html><meta charset="utf-8"><style>' + css + '</style>' + sheets.join(''));
  exportPdfUrl = pathToFileURL(file).href; const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false } });
  try { await win.loadURL(exportPdfUrl); await new Promise((r) => setTimeout(r, 250)); return await win.webContents.printToPDF({ pageSize: { width: pw / 96, height: ph / 96 }, printBackground: true, margins: { marginType: 'none' }, preferCSSPageSize: true }); }
  finally { win.destroy(); exportPdfUrl = null; try { fs.unlinkSync(file); } catch (e) { } }
});
const texengine = require('./texengine');
ipcMain.handle('tex:detect', (_e, custom) => texengine.detect(app.getPath('userData'), typeof custom === 'string' ? custom : ''));
ipcMain.handle('tex:compile', (_e, opts) => texengine.compile(app.getPath('userData'), opts || {}));
ipcMain.handle('tex:open', async (_e, url) => { const { shell } = require('electron'); if (!texengine.ALLOWED_URLS.has(url)) throw new Error('not an official download link'); await shell.openExternal(url); return true; });
ipcMain.handle('tex:locate', async () => { const { dialog } = require('electron'); const r = await dialog.showOpenDialog({ title: 'Locate the TeX engine (tectonic, xelatex, ...)', properties: ['openFile'] }); return r.canceled ? '' : r.filePaths[0]; });
ipcMain.handle('update:info', () => ({ version: app.getVersion(), repo: updateCfg.repo || '', platform: process.platform }));

const storeFile = () => path.join(app.getPath('userData'), 'boards.json');

/* A corrupt boards file used to be recovered from silently: the app fell back to the last good copy and said nothing, so a lecturer
   could spend a morning adding to a board that was really an older file. The recovery still happens, but the window is told what
   happened so it can say so once, at start. */
let loadWarning = '';
ipcMain.handle('store:load', () => {
  loadWarning = '';
  let txt;
  try { txt = fs.readFileSync(storeFile(), 'utf8'); } catch (e) { return null; }
  try { JSON.parse(txt); return txt; } catch (e) {
    const kept = storeFile() + '.corrupt-' + Date.now();
    try { fs.copyFileSync(storeFile(), kept); } catch (e2) { }
    try { const bak = fs.readFileSync(storeFile() + '.bak', 'utf8'); JSON.parse(bak); loadWarning = 'Your boards file could not be read, so the last good copy was opened instead. A copy of the damaged file was kept beside it.'; return bak; } catch (e3) { loadWarning = 'Your boards file could not be read and there was no good copy to fall back on. A copy of the damaged file was kept beside it.'; return null; }
  }
});
ipcMain.handle('store:load-warning', () => loadWarning);
ipcMain.handle('store:save', (_e, text) => {
  if (Date.now() < restoreGuardUntil) return false; /* a restore just happened: the old window must not write its copy back */
  if (typeof text !== 'string' || text.length > 500 * 1024 * 1024) throw new Error('Refusing to save: invalid or oversized data');
  const f = storeFile();
  const tmp = f + '.tmp';
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(tmp, text);
  try { if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); } catch (e) { }
  try { require('./backup').rollingBackup(f, Date.now()); } catch (e) { }
  fs.renameSync(tmp, f);
  return true;
});

/* Backups are written once an hour while saving (see backup.js), but until now restoring one meant copying a file over boards.json
   with the app closed, which is no use to someone who has just lost a morning's board. These two handlers let the app show what it
   has and put one back; the current file is kept aside first, so a restore can itself be undone. */
ipcMain.handle('backup:list', () => {
  const dir = path.join(app.getPath('userData'), 'backups');
  let names = [];
  try { names = fs.readdirSync(dir).filter((n) => /^boards-\d+\.json$/.test(n)).sort().reverse(); } catch (e) { return []; }
  const out = [];
  for (const n of names.slice(0, 40)) {
    const p = path.join(dir, n);
    try {
      const st = fs.statSync(p);
      let boards = 0, title = '';
      try { const d = JSON.parse(fs.readFileSync(p, 'utf8')); boards = Object.keys(d.boards || {}).length; const first = (d.order || [])[0]; title = (first && d.boards[first] && d.boards[first].name) || ''; } catch (e) { boards = -1; }
      out.push({ name: n, at: Number(n.slice(7, -5)) || st.mtimeMs, size: st.size, boards, title });
    } catch (e) { }
  }
  return out;
});
/* After a restore the running window still holds the old boards in memory, and its own autosave would write them straight back over
   the restored file. So the window is reloaded from disk immediately, and saves are refused for a few seconds while that happens;
   without the guard the restore looked successful and then quietly undid itself. */
let restoreGuardUntil = 0;
/* A backup on demand, for the moment before something risky (a big delete, a reorganisation of a deck) rather than waiting for the
   next hourly one. rollingBackup refuses to make two inside its gap, so the gap is passed as zero here. */
ipcMain.handle('backup:now', () => {
  const f = storeFile();
  if (!fs.existsSync(f)) throw new Error('There is nothing saved yet');
  try { require('./backup').rollingBackup(f, Date.now(), { gapMs: 0 }); } catch (e) { throw new Error('Could not write a backup'); }
  return true;
});
/* One board out of a backup, for the common case: a board was deleted by mistake, but the other boards have been worked on since
   that backup, so restoring the whole file would throw that work away. The board comes back as a copy with a fresh id, next to the
   current boards, rather than replacing anything. */
/* The whole backup as text, so it can be saved somewhere else: a USB stick, another machine, a folder that gets backed up. */
ipcMain.handle('backup:read', (_e, name) => {
  if (!/^boards-\d+\.json$/.test(String(name || ''))) throw new Error('That is not a backup file');
  const txt = fs.readFileSync(path.join(app.getPath('userData'), 'backups', name), 'utf8');
  JSON.parse(txt);
  return txt;
});
ipcMain.handle('backup:boards', (_e, name) => {
  if (!/^boards-\d+\.json$/.test(String(name || ''))) throw new Error('That is not a backup file');
  const p = path.join(app.getPath('userData'), 'backups', name);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  return (d.order || Object.keys(d.boards || {})).map((id) => {
    const b = (d.boards || {})[id] || {};
    return { id, name: b.name || 'Untitled', objs: (b.objs || []).length, edited: b.edited || 0 };
  });
});
ipcMain.handle('backup:restore-board', (_e, name, id) => {
  if (!/^boards-\d+\.json$/.test(String(name || ''))) throw new Error('That is not a backup file');
  const src = path.join(app.getPath('userData'), 'backups', name), dst = storeFile();
  const d = JSON.parse(fs.readFileSync(src, 'utf8'));
  const board = d.boards && d.boards[id];
  if (!board) throw new Error('That board is not in this backup');
  let cur = { boards: {}, order: [] };
  try { cur = JSON.parse(fs.readFileSync(dst, 'utf8')); } catch (e) { }
  if (!cur.boards) cur.boards = {};
  if (!Array.isArray(cur.order)) cur.order = Object.keys(cur.boards);
  const nid = 'restored-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const copy = JSON.parse(JSON.stringify(board));
  copy.id = nid; copy.edited = Date.now();
  cur.boards[nid] = copy; cur.order.unshift(nid);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  try { if (fs.existsSync(dst)) fs.copyFileSync(dst, dst + '.before-restore-' + Date.now()); } catch (e) { }
  fs.writeFileSync(dst, JSON.stringify(cur));
  restoreGuardUntil = Date.now() + 6000;
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.reload();
  return true;
});
ipcMain.handle('backup:restore', (_e, name) => {
  if (!/^boards-\d+\.json$/.test(String(name || ''))) throw new Error('That is not a backup file');
  const src = path.join(app.getPath('userData'), 'backups', name), dst = storeFile();
  const txt = fs.readFileSync(src, 'utf8');
  JSON.parse(txt); /* a corrupt backup must not replace a good board file */
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  try { if (fs.existsSync(dst)) fs.copyFileSync(dst, dst + '.before-restore-' + Date.now()); } catch (e) { }
  fs.writeFileSync(dst, txt);
  restoreGuardUntil = Date.now() + 6000;
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.reload();
  return true;
});

const SRC = path.join(__dirname, 'src');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.bcmap': 'application/octet-stream', '.pfb': 'application/octet-stream', '.ttf': 'font/ttf', '.icc': 'application/octet-stream' };
// Offline by design: stop Chromium's own background network use (spell-check dictionary download, component updates,
// pings, connectivity probes) and make every host name fail to resolve, so nothing can leave this computer.
for (const sw of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'no-pings', 'disable-sync', 'disable-breakpad', 'no-default-browser-check']) app.commandLine.appendSwitch(sw);
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('disable-features', 'NetworkTimeServiceQuerying,OptimizationHints,Translate,MediaRouter,CertificateTransparencyComponentUpdater,AutofillServerCommunication,SpellcheckService');
let blockedRequests = 0;
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// Serves only files under ./src through app://local/..., nothing else on disk, no network.
function appProtocol(request) {
  try {
    const u = new URL(request.url);
    if (u.hostname !== 'local') return new Response('forbidden', { status: 403 });
    let rel = decodeURIComponent(u.pathname); if (rel === '/' || rel === '') rel = '/index.html';
    const full = path.resolve(SRC, '.' + rel);
    if (full !== SRC && !full.startsWith(SRC + path.sep)) return new Response('forbidden', { status: 403 });
    const data = fs.readFileSync(full);
    return new Response(data, { headers: { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' } });
  } catch (e) { return new Response('not found', { status: 404 }); }
}
app.appProtocolForTest = appProtocol;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 720, minHeight: 480,
    title: 'Tabasheer', backgroundColor: '#e5e5e5', icon: path.join(__dirname, 'src', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false }
  });
  win.on('page-title-updated', (e) => e.preventDefault()); /* keep the per-edition window title, not the HTML title */
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://local/')) e.preventDefault(); });
  mainWin = win;
  win.loadURL('app://local/index.html');
}
app.whenReady().then(() => {
  protocol.handle('app', appProtocol);
  session.defaultSession.setSpellCheckerEnabled(false); session.defaultSession.setSpellCheckerLanguages([]); session.defaultSession.setSpellCheckerDictionaryDownloadURL('app://local/no-dictionaries/');
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => { const ok = /^(app|data|blob|devtools|chrome-extension):/i.test(d.url) || (exportPdfUrl && d.url === exportPdfUrl); if (!ok) { blockedRequests++; console.error('[offline] blocked request: ' + d.url); } cb({ cancel: !ok }); });
  // Only the microphone, only for the app's own page, only so the board can be recorded with sound. Everything else stays denied.
  const micOnly = (perm, details) => perm === 'media' && details && Array.isArray(details.mediaTypes) && details.mediaTypes.length > 0 && details.mediaTypes.every((t) => t === 'audio') && /^app:\/\/local\//.test(details.requestingUrl || details.securityOrigin || '');
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb, details) => cb(micOnly(perm, details)));
  session.defaultSession.setPermissionCheckHandler((_wc, perm, _origin, details) => micOnly(perm, details));
  // Exports use the normal Save As dialog. Only the automated test sets WB_TEST_DOWNLOAD_DIR to skip the dialog and save there.
  if (process.env.WB_TEST_DOWNLOAD_DIR) session.defaultSession.on('will-download', (_e, item) => item.setSavePath(path.join(process.env.WB_TEST_DOWNLOAD_DIR, path.basename(item.getFilename()))));
  createWindow();
});
app.on('window-all-closed', () => app.quit());

