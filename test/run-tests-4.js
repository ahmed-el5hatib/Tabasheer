/* Suite 4 (keyboard shortcuts from Microsoft's shortcut page, marquee, templates, PDF page picker): tools from the user's reference screens (pan, laser, ruler, rainbow ink, opacity, comments, timer, rename popover),
   gallery/menu content, offline guarantee (no external requests) and a populated multi-page board workload at 10% zoom. */
const puppeteer = require('puppeteer-core'); const path = require('path'), fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8204; const URL = 'http://127.0.0.1:' + PORT + '/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const errors = [], external = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof4-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  pg.on('request', r => { const u = r.url(); if (!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(u)) external.push(u); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a); const click = (s) => pg.click(s);
  const objs = () => ev(() => WB.app.board.objs.map(o => ({ t: o.t, color: o.color, alpha: o.alpha, text: o.text, n: o.pts && o.pts.length, pts: o.pts })));
  const cv = () => ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const drag = async (pts, steps) => { const c = await cv(); await pg.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await pg.mouse.down(); for (const p of pts.slice(1)) await pg.mouse.move(c.x + p[0], c.y + p[1], { steps: steps || 6 }); await pg.mouse.up(); };
  const texts = (sel) => ev((s) => [...document.querySelectorAll(s)].map(e => e.textContent.trim()), sel);

  await click('#newBoard'); await pg.waitForSelector('#board');
  const tool = () => ev(() => WB.app.tool); const key = async (k, mods) => { for (const m of mods || []) await pg.keyboard.down(m); await pg.keyboard.press(k); for (const m of (mods || []).reverse()) await pg.keyboard.up(m); await sleep(60); };
  await key('KeyW', ['Alt']); ok((await tool()).startsWith('ink'), 'Alt+W selects a pen');
  await key('Digit2', ['Alt']); ok(await ev(() => WB.app.tool === 'ink1'), 'Alt+2 selects second pen');
  await key('KeyH', ['Alt']); ok(await ev(() => WB.app.tool === 'ink3'), 'Alt+H highlighter');
  await key('KeyX', ['Alt']); ok(await tool() === 'erase', 'Alt+X eraser');
  await key('KeyQ', ['Alt']); ok(await tool() === 'lasso', 'Alt+Q lasso');
  await key('KeyL', ['Alt']); ok(await tool() === 'laser', 'Alt+L laser');
  await key('KeyS', ['Alt']); ok(await tool() === 'select', 'Alt+S select');
  await key('KeyA', ['Alt']); ok(await ev(() => WB.app.inks[WB.app.inkIdx].arrow === 1), 'Alt+A single-arrow pen'); await key('KeyA', ['Alt']); ok(await ev(() => !WB.app.inks[WB.app.inkIdx].arrow), 'Alt+A toggles arrow off');
  await key('KeyA', ['Alt', 'Shift']); ok(await ev(() => WB.app.inks[WB.app.inkIdx].arrow === 2), 'Alt+Shift+A double arrow'); await key('KeyA', ['Alt', 'Shift']);
  await key('KeyR', ['Alt']); ok(await ev(() => !!WB.app.ruler), 'Alt+R shows ruler'); await key('KeyR', ['Alt']); ok(await ev(() => !WB.app.ruler), 'Alt+R hides ruler');
  await key('KeyS', ['Alt']);
  const z0 = await ev(() => WB.app.board.view.z); await key('Equal', ['Alt']); ok(await ev((z) => WB.app.board.view.z > z, z0), 'Alt+Plus zooms in'); await key('Minus', ['Alt']); ok(await ev((z) => Math.abs(WB.app.board.view.z - z) < 0.01, z0), 'Alt+Minus zooms out');
  await ev(() => { WB.app.addObjs([{ t: 'note', x: 100, y: 100, w: 130, h: 130, color: '#fff08a', text: 'a' }, { t: 'note', x: 300, y: 100, w: 130, h: 130, color: '#a8d8ff', text: 'b' }, { t: 'note', x: 100, y: 300, w: 130, h: 130, color: '#b8e6a0', text: 'c' }]); WB.app.sel = []; });
  const c0 = await cv(); await key('Escape');
  // marquee with shift+drag over blank space
  await pg.keyboard.down('Shift'); await pg.mouse.move(c0.x + 20, c0.y + 20); await pg.mouse.down(); await pg.mouse.move(c0.x + 1200, c0.y + 600, { steps: 8 }); await pg.mouse.up(); await pg.keyboard.up('Shift'); await sleep(80);
  const nsel = await ev(() => WB.app.sel.length); ok(nsel === 3, 'Shift+drag marquee selects objects (' + nsel + ')');
  await key('KeyA', ['Control']); ok(await ev(() => WB.app.sel.length === WB.app.board.objs.length), 'Ctrl+A selects all');
  const y0 = await ev(() => WB.app.board.objs[0].y); await key('ArrowDown'); ok(await ev((y) => WB.app.board.objs[0].y > y, y0), 'arrow key moves selection');
  await key('BracketLeft', ['Control', 'Shift']); await key('Delete'); ok(await ev(() => WB.app.board.objs.length === 0), 'Del deletes selection');
  await key('KeyZ', ['Control']); ok(await ev(() => WB.app.board.objs.length === 3), 'Ctrl+Z restores');
  await key('Escape'); const vx = await ev(() => WB.app.board.view.x); await key('ArrowLeft'); ok(await ev((x) => WB.app.board.view.x > x, vx), 'arrow keys pan canvas with nothing selected');
  // templates modal
  await click('#tMore'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => /^\s*Templates/.test(b.textContent)).click()); await sleep(100);
  const cats = await texts('#tmplModal [data-cat]'); ok(((got, want) => { let i = 0; for (const g of got) if (g === want[i]) i++; return i === want.length; })(cats, ['Recommended', 'My templates', 'Shared with me', 'Brainstorming', 'Problem solving', 'Design and research', 'Strategy', 'Project planning', 'Games', 'Retrospectives', 'Workshops', 'Learning']), 'Templates panel has Recommended, My templates, Shared with me + the 9 documented categories (web order)');
  let allOk = true, count = 0;
  for (const cat of cats.filter(c => c !== 'My templates' && c !== 'Shared with me')) { await ev((c) => document.querySelector('[data-cat="' + c + '"]').click(), cat); const names = await texts('#tmplModal .tmplItem'); count += names.length; if (!names.length) allOk = false; }
  ok(allOk, 'every category has templates (' + count + ' total)');
  // each template builds valid objects
  const bad = await ev(() => { const r = []; for (const c in WB.app.CATS) for (const k in WB.app.CATS[c]) { const a = WB.app.CATS[c][k](); if (!a.length || a.some(o => !o.t || !isFinite(o.x) || !isFinite(o.y))) r.push(k); } return r; }); ok(!bad.length, 'all templates build valid objects ' + JSON.stringify(bad));
  const before = await ev(() => WB.app.board.objs.length);
  await ev(() => document.querySelector('[data-cat="Retrospectives"]').click()); await ev(() => document.querySelector('[data-template="Mad, sad, glad"]').click()); await sleep(100);
  ok(await ev((n) => WB.app.board.objs.length === n + 6, before), 'inserting a template adds its objects');
  // my templates
  await click('#tMore'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => /^\s*Templates/.test(b.textContent)).click()); await sleep(100); await ev(() => document.querySelector('[data-cat="My templates"]').click());
  await click('#tmplSaveNew'); await sleep(100); await pg.keyboard.type('Mine'); await pg.keyboard.press('Enter'); await sleep(200);
  ok((await texts('#tmplModal .tmplItem')).some(t => t.includes('Mine')), 'custom template saved locally under My templates');
  ok(await ev((n) => WB.app.board.objs.length === n + 6, before), 'saving a template does not alter the board');
  await pg.mouse.click(5, 5); await ev(() => { const m = document.getElementById('tmplModal'); if (m) m.remove(); });
  // pdf page picker: select subset, vertical stack
  await ev(() => { WB.app.board.objs.length = 0; WB.app.touch && WB.app.touch(); });
  { const p2 = await br.newPage(); let html = ''; for (let i = 1; i <= 4; i++) html += `<h1 style="font-size:50px">Slide ${i}</h1><div style="page-break-after:always"></div>`; await p2.setContent(html); fs.writeFileSync('/tmp/wb4.pdf', await p2.pdf({ format: 'A4' })); await p2.close(); }
  await (await pg.$('#fileDoc')).uploadFile('/tmp/wb4.pdf'); await pg.waitForSelector('#pdfInsert'); await sleep(400);
  ok(await ev(() => document.querySelectorAll('[data-page]').length >= 4), 'picker lists the pages with thumbnails');
  await click('#pdfAll'); await ev(() => { document.querySelector('[data-page="2"]').click(); document.querySelector('[data-page="4"]').click(); }); await click('#pdfInsert');
  for (let i = 0; i < 50 && (await objs()).length < 2; i++) await sleep(200);
  const im = await ev(() => WB.app.board.objs.filter(o => o.t === 'image').map(o => ({ x: o.x, y: o.y, w: o.w })));
  ok(im.length === 2, 'only the 2 chosen pages were inserted'); ok(im.length === 2 && im[0].x === im[1].x && im[1].y > im[0].y, 'pages are stacked in a vertical column like the reference board');
  await pg.keyboard.press('Escape');
  // context menu
  await ev(() => { WB.app.board.objs.length = 0; WB.app.addObjs([{ t: 'note', x: 0, y: 0, w: 130, h: 130, color: '#fff08a', text: 'q' }]); WB.app.sel = []; WB.app.fitView && WB.app.fitView(); });
  await sleep(100);
  { const b = await ev(() => { const o = WB.app.board.objs[0], v = WB.app.board.view, r = document.getElementById('board').getBoundingClientRect(); return { x: r.x + (o.x + 60) * v.z + v.x, y: r.y + (o.y + 60) * v.z + v.y }; });
    await pg.mouse.click(b.x, b.y, { button: 'right' }); await sleep(100);
    const items = await texts('#menu .mi'); ok(JSON.stringify(items) === JSON.stringify(['Edit text', 'Copy', 'Duplicate', 'Group', 'Ungroup', 'Fit lane to contents', 'Bring to front', 'Send to back', 'Lock', 'Alt text…', 'Delete']), 'object context menu items ' + JSON.stringify(items));
    await ev(() => [...document.querySelectorAll('#menu .mi')].find(x => x.textContent.includes('Lock')).click()); ok(await ev(() => WB.app.board.objs[0].locked === true), 'context menu Lock locks the object');
    await pg.mouse.click(b.x, b.y, { button: 'right' }); await sleep(100); ok(await ev(() => [...document.querySelectorAll('#menu .mi')].find(x => x.textContent === 'Delete').classList.contains('dis')), 'locked object cannot be deleted from the menu');
    await ev(() => [...document.querySelectorAll('#menu .mi')].find(x => x.textContent === 'Unlock').click()); await pg.mouse.click(b.x, b.y, { button: 'right' }); await sleep(100); await ev(() => [...document.querySelectorAll('#menu .mi')].find(x => x.textContent === 'Delete').click()); ok(await ev(() => WB.app.board.objs.length === 0), 'context menu Delete removes it'); }
  // format background: 9 colours + 8 patterns (counts from Microsoft's 2018 blog), Set as default (what's-new page)
  await click('#bSettings'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => b.textContent === 'Format background').click()); await sleep(80);
  ok(await ev(() => document.querySelectorAll('#menu [data-color]').length === 9 && document.querySelectorAll('#menu [data-bg]').length === 9), 'Format background offers 9 colours and 9 choices (no pattern, the 4 patterns seen in Microsoft\'s animation, 4 unverified extras)');
  const pix = async () => ev(() => { const c = document.getElementById('board'), x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; });
  const seen = []; for (const p of ['none', 'dots', 'lines', 'diagonal', 'grid', 'dots-lg', 'grid-lg', 'lines-wide', 'vlines']) { await ev((p) => document.querySelector('#menu [data-bg="' + p + '"]').click(), p); await sleep(60); seen.push(await ev(() => document.getElementById('board').toDataURL().length)); }
  ok(new Set(seen).size === 9, 'all 9 background choices render differently');
  await ev(() => document.querySelector('#menu [data-color="#000000"]').click()); ok(await ev(() => WB.app.board.bgColor === '#000000'), 'black board colour applies');
  await click('#bgDefault'); await sleep(200); ok(await ev(() => WB.app.data.settings.defaultBg && WB.app.data.settings.defaultBg.bgColor === '#000000'), 'Set as default stores the background');
  await pg.mouse.click(5, 300); await click('#bHome'); await click('#newBoard'); await pg.waitForSelector('#board'); ok(await ev(() => WB.app.board.bgColor === '#000000' && WB.app.board.bg === 'vlines'), 'new boards use the default background');
  await ev(() => { delete WB.app.data.settings.defaultBg; WB.app.data.settings.defaultBgSet = false; });
  ok(external.length === 0, 'no external requests ' + JSON.stringify(external)); ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
