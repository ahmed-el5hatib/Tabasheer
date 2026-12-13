/* Second UI test suite: file inserts, resize, lock, duplicate, clipboard, shortcuts, gallery actions, exports, enhance, history. */
const puppeteer = require('puppeteer-core'); const path = require('path'), fs = require('fs');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const serve = require('./serve'); const PORT = 8202; const URL = 'http://127.0.0.1:' + PORT + '/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT);
  const dl = fs.mkdtempSync('/tmp/wbdl-'); const prof = fs.mkdtempSync('/tmp/wbprof2-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 800 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await pg.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a); const click = (s) => pg.click(s);
  const objs = () => ev(() => WB.app.board.objs.map(o => ({ t: o.t, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, text: o.text, locked: o.locked, n: o.pts && o.pts.length, size: o.size })));
  const cv = () => ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const drag = async (pts) => { const c = await cv(); await pg.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await pg.mouse.down(); for (const p of pts.slice(1)) await pg.mouse.move(c.x + p[0], c.y + p[1], { steps: 6 }); await pg.mouse.up(); };
  const scr = (o) => ev((i) => { const o = WB.app.board.objs[i], v = WB.app.board.view; return { x: o.x * v.z + v.x, y: o.y * v.z + v.y, w: (o.w || 0) * v.z, h: (o.h || 0) * v.z }; }, o);
  const waitCount = async (n) => { for (let i = 0; i < 40; i++) { if ((await objs()).length === n) return true; await sleep(100); } return false; };
  const tile = async (key) => { await ev(() => { WB.app.panel = 'create'; WB.app.subpanel = null; WB.app.setTool('select'); }); await click('[data-tile="' + key + '"]'); };

  await click('#newBoard'); await pg.waitForSelector('#board');
  // ---- image insert via real file chooser input
  const png = await ev(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#d33'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#fff'; x.fillRect(100, 60, 100, 80); return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync('/tmp/wbtest.png', Buffer.from(png, 'base64'));
  await ev(() => { WB.app.panel = 'create'; WB.app.subpanel = null; WB.app.setTool('select'); });
  (await pg.$('#fileImage')).uploadFile('/tmp/wbtest.png'); ok(await waitCount(1), 'image inserted via file input'); let o = await objs(); ok(o[0].t === 'image' && o[0].w > 100, 'image object has size');
  // big image downscale
  const big = await ev(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const x = c.getContext('2d'); x.fillStyle = '#36c'; x.fillRect(0, 0, 4000, 3000); return c.toDataURL('image/jpeg', 0.5).split(',')[1]; });
  fs.writeFileSync('/tmp/wbbig.jpg', Buffer.from(big, 'base64')); (await pg.$('#fileImage')).uploadFile('/tmp/wbbig.jpg'); ok(await waitCount(2), 'large image inserted');
  ok(await ev(() => { const im = new Image(); im.src = WB.app.board.objs[1].src; return new Promise(r => im.onload = () => r(Math.max(im.naturalWidth, im.naturalHeight) <= 1600)); }), 'large image downscaled to <=1600px');
  // undo keeps image src intact (history dedupe)
  await click('#bUndo'); ok(await waitCount(1), 'undo image insert'); await ev(() => WB.app.redo()); ok(await waitCount(2) && await ev(() => WB.app.board.objs[1].src.startsWith('data:image')), 'redo restores image with data intact');
  // ---- document insert
  fs.writeFileSync('/tmp/wbnotes.txt', 'Line one of my document\nLine two'); (await pg.$('#fileDoc')).uploadFile('/tmp/wbnotes.txt'); ok(await waitCount(3), 'document inserted');
  ok(await ev(() => { const d = WB.app.board.objs[2]; return d.t === 'doc' && d.name === 'wbnotes.txt' && d.text.includes('Line two'); }), 'text document card holds file name and text preview');
  fs.writeFileSync('/tmp/wbdata.bin', Buffer.alloc(5000, 7)); (await pg.$('#fileDoc')).uploadFile('/tmp/wbdata.bin'); ok(await waitCount(4) && await ev(() => /preview not available/.test(WB.app.board.objs[3].text)), 'binary document shows "preview not available" placeholder');
  // ---- PDF import: build a real 2-page PDF with Chrome, import it, check pages become images
  { const p2 = await br.newPage(); await p2.setContent('<h1 style="font-size:60px">PDF Page One</h1><div style="page-break-after:always"></div><h1 style="font-size:60px">Second Page</h1>'); const pdfBuf = await p2.pdf({ format: 'A4' }); await p2.close(); fs.writeFileSync('/tmp/wbtest.pdf', pdfBuf); }
  const nBeforePdf = (await objs()).length; (await pg.$('#fileDoc')).uploadFile('/tmp/wbtest.pdf'); await pg.waitForSelector('#pdfInsert'); await sleep(300); ok(await ev(() => document.querySelectorAll('#pdfAll,[data-page]').length === 3), 'page picker lists 2 pages + select all'); await pg.click('#pdfInsert'); ok(await waitCount(nBeforePdf + 2), 'PDF import creates one image per page (2 pages)');
  ok(await ev(() => { const a = WB.app.board.objs.slice(-2); return a.every(o => o.t === 'image' && o.src.startsWith('data:image/jpeg') && o.src.length > 5000); }), 'PDF pages are rendered raster images with content');
  await ev(() => WB.app.fitView()); await sleep(300); await ev(() => WB.app.render()); await pg.screenshot({ path: path.join(SHOTS, 'g3-pdf-import.png') });
  await ev(() => { WB.app.board.objs = []; WB.app.board.objs.push({ id: 'a', t: 'note', x: 100, y: 100, w: 160, h: 160, color: '#fff08a', text: 'N' }); WB.app.sel = []; WB.app.histReset(); WB.app.render(); });
  const select = (i) => ev((i) => { WB.app.setTool('select'); WB.app.sel = [WB.app.board.objs[i]]; WB.app.renderChrome(); WB.app.render(); }, i);
  // ---- resize note via handle
  await select(0); await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.render(); });
  await drag([[263, 263], [363, 303]]); o = await objs(); ok(o[0].w >= 255 && o[0].w <= 265 && o[0].h >= 195 && o[0].h <= 205, 'resize handle enlarges note (w=' + Math.round(o[0].w) + ',h=' + Math.round(o[0].h) + ')');
  await click('#bUndo'); o = await objs(); ok(o[0].w === 160, 'undo resize');
  const moreItem = async (t) => { await click('#selMore'); await ev((t) => { [...document.querySelectorAll('.selpop .pi')].find(e => e.textContent === t).click(); }, t); };
  // ---- duplicate (More menu)
  await select(0); await moreItem('Duplicate'); o = await objs(); ok(o.length === 2 && Math.abs(o[1].x - o[0].x - 24) < 1, 'duplicate button creates offset copy');
  // ---- copy / paste keyboard
  await pg.keyboard.down('Control'); await pg.keyboard.press('c'); await pg.keyboard.press('v'); await pg.keyboard.up('Control'); o = await objs(); ok(o.length === 3, 'Ctrl+C / Ctrl+V pastes a copy');
  await pg.keyboard.down('Control'); await pg.keyboard.press('d'); await pg.keyboard.up('Control'); o = await objs(); ok(o.length === 4, 'Ctrl+D duplicates');
  // ---- lock
  await select(0); await moreItem('Lock'); ok(await ev(() => WB.app.board.objs[0].locked === true), 'lock button locks object');
  const before = await objs(); await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.render(); }); await drag([[130, 130], [230, 230]]); const after = await objs(); ok(after[0].x === before[0].x && after[0].y === before[0].y, 'locked object cannot be dragged');
  await select(0); const n4 = (await objs()).length; await pg.keyboard.press('Delete'); ok((await objs()).length === n4, 'locked object cannot be deleted');
  await select(0); await click('#selLock'); ok(await ev(() => !WB.app.board.objs[0].locked), 'unlock works');
  // ---- shortcuts
  await pg.keyboard.down('Alt'); await pg.keyboard.press('KeyH'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.tool === 'ink3'), 'Alt+H selects highlighter');
  await pg.keyboard.down('Alt'); await pg.keyboard.press('KeyX'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.tool === 'erase'), 'Alt+X selects eraser');
  await pg.keyboard.down('Alt'); await pg.keyboard.press('KeyW'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.tool.startsWith('ink')), 'Alt+W selects pen');
  await pg.keyboard.down('Alt'); await pg.keyboard.press('KeyA'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.inks[WB.app.inkIdx].arrow === 1), 'Alt+A single arrow mode');
  await pg.keyboard.down('Alt'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyA'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.inks[WB.app.inkIdx].arrow === 2), 'Alt+Shift+A double arrow mode');
  await pg.keyboard.press('Escape'); ok(await ev(() => WB.app.tool === 'select'), 'Escape returns to select');
  // ---- enhance inked shapes: rough rectangle -> clean rectangle polygon
  await ev(() => { WB.app.board.objs = []; WB.app.sel = []; WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.enhance = true; WB.app.inks[0].arrow = 0; WB.app.setTool('ink'); WB.app.tool = 'ink0'; WB.app.inkIdx = 0; WB.app.render(); });
  await drag([[300, 300], [420, 304], [545, 298], [548, 380], [546, 450], [420, 455], [302, 449], [298, 380], [301, 302]]);
  o = await objs(); ok(o.length === 1 && o[0].n === 5, 'rough rectangle snapped to clean rectangle (5 points)');
  await ev(() => { WB.app.enhance = false; }); await drag([[300, 500], [420, 504], [545, 498], [548, 580], [546, 650], [420, 655], [302, 649], [298, 580], [301, 502]]); o = await objs(); ok(o[1].n > 5, 'enhance off keeps freehand stroke');
  // ---- double-click text + text in shape
  await ev(() => WB.app.setTool('select')); { const c = await cv(); await pg.mouse.click(c.x + 800, c.y + 150, { count: 2 }); } await pg.waitForSelector('#inlineEdit'); await pg.keyboard.type('Dbl'); await ev(() => WB.app.finishEdit());
  ok((await objs()).some(x => x.t === 'text' && x.text === 'Dbl'), 'double-click on empty canvas creates text box');
  // ---- gallery actions
  await ev(() => WB.app.renameBoard('Alpha')); await click('#bHome');
  await click('#newBoard'); await pg.waitForSelector('#board'); await click('#bHome');
  ok(await ev(() => document.querySelectorAll('.card').length === 2), 'two boards in gallery');
  ok(await ev(() => [...document.querySelectorAll('.card .thumb')].some(t => t.style.backgroundImage.includes('data:image/jpeg'))), 'gallery card shows real thumbnail for non-empty board');
  await pg.screenshot({ path: path.join(SHOTS, 'g1-gallery.png') });
  await ev(() => document.querySelector('.card[data-id] .more').click()); await pg.waitForSelector('#menu');
  /* the desktop build leaves WB_EDITION at its faithful default, so gating Duplicate behind the enhanced flag left the card menu with no way to copy a board at all */
  ok(JSON.stringify(await ev(() => [...document.querySelectorAll('#menu button')].map(b => b.textContent.trim()))) === JSON.stringify(['Delete', 'Rename', 'Duplicate']), 'gallery card menu is Delete, Rename, Duplicate');
  await ev(() => document.body.click()); await sleep(100); await ev(() => { window.WB_EDITION = 'enhanced'; });
  await ev(() => document.querySelector('.card[data-id] .more').click()); await pg.waitForSelector('#menu');
  ok(JSON.stringify(await ev(() => [...document.querySelectorAll('#menu button')].map(b => b.textContent.trim()))) === JSON.stringify(['Delete', 'Rename', 'Duplicate']), 'enhanced edition: gallery card menu adds Duplicate');
  await ev(() => [...document.querySelectorAll('#menu button')].find(b => b.textContent === 'Duplicate').click()); await sleep(200); await ev(() => { window.WB_EDITION = 'faithful'; });
  ok(await ev(() => document.querySelectorAll('.card').length === 3), 'enhanced: gallery Duplicate adds a card');
  await ev(() => document.querySelector('.card .more').click()); await ev(() => [...document.querySelectorAll('#menu button')].find(b => b.textContent === 'Rename').click()); await pg.waitForSelector('.modal input'); await ev(() => { document.querySelector('.modal input').value = 'Renamed!'; }); await click('#dlgOk'); await sleep(200);
  ok(await ev(() => [...document.querySelectorAll('.card .name')].some(n => n.textContent === 'Renamed!')), 'gallery Rename works');
  const nBefore = await ev(() => document.querySelectorAll('.card').length);
  await ev(() => document.querySelector('.card .more').click()); await ev(() => [...document.querySelectorAll('#menu button')].find(b => b.textContent === 'Delete').click()); await click('#dlgOk'); await sleep(200);
  ok(await ev(() => document.querySelectorAll('.card').length === 2) && nBefore === 3, 'gallery Delete (with confirm) removes a card');
  // ---- exports (real downloads)
  await ev(() => document.querySelector('.card[data-id]').click()); await pg.waitForSelector('#board'); await ev(() => { WB.app.board.objs.length || WB.app.board.objs.push({ id: 'z', t: 'note', x: 0, y: 0, w: 100, h: 100, color: '#fff08a', text: 'x' }); });
  await click('#bShare'); await ev(() => [...document.querySelectorAll('#menu button')].find(b => /PNG/.test(b.textContent)).click()); await sleep(1200);
  let files = fs.readdirSync(dl); const pngf = files.find(f => f.endsWith('.png')); ok(!!pngf && fs.readFileSync(path.join(dl, pngf)).slice(1, 4).toString() === 'PNG', 'PNG export downloads a valid PNG file (' + pngf + ')');
  await click('#bShare'); await ev(() => [...document.querySelectorAll('#menu button')].find(b => /Save board/.test(b.textContent)).click()); await sleep(1200);
  files = fs.readdirSync(dl); const jf = files.find(f => f.endsWith('.whiteboard.json')); let valid = false; try { const j = JSON.parse(fs.readFileSync(path.join(dl, jf), 'utf8')); valid = Array.isArray(j.board.objs); } catch (e) { } ok(valid, 'board file export downloads valid JSON (' + jf + ')');
  // ---- settings: bg colors, enhance toggle
  await click('#bSettings'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => b.textContent === 'Format background').click()); await ev(() => document.querySelector('[data-color="#2b2b2b"]').click()); ok(await ev(() => WB.app.board.bgColor === '#2b2b2b'), 'background color change');
  await click('#bSettings'); await ev(() => [...document.querySelectorAll('#menu button')].find(b => /Enhance/.test(b.textContent)).click()); ok(await ev(() => WB.app.enhance === true), 'Enhance inked shapes toggle in settings menu flips the setting (was off, now on)');
  await pg.screenshot({ path: path.join(SHOTS, 'g2-dark-bg.png') });
  // ---- corrupt-file / quota safety in browser mode: bad localStorage must not crash boot
  await ev(() => localStorage.setItem('wb.boards.v1', '{not json')); await pg.reload(); await pg.waitForSelector('body[data-ready]'); ok(await ev(() => !!document.getElementById('newBoard')), 'app boots with corrupt stored data (empty state, no crash)');
  ok(errors.length === 0, 'no console/page errors ' + JSON.stringify(errors.slice(0, 3)));
  await br.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
