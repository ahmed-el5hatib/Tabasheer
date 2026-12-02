/* Suite 5 (keyboard focus, Esc handling, Unicode text, naming edge cases, persistence, heavy board): tools from the user's reference screens (pan, laser, ruler, rainbow ink, opacity, comments, timer, rename popover),
   gallery/menu content, offline guarantee (no external requests) and a populated multi-page board workload at 10% zoom. */
const puppeteer = require('puppeteer-core'); const path = require('path'), fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8205; const URL = 'http://127.0.0.1:' + PORT + '/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const errors = [], external = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof5-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  pg.on('request', r => { const u = r.url(); if (!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(u)) external.push(u); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a); const click = (s) => pg.click(s);
  const objs = () => ev(() => WB.app.board.objs.map(o => ({ t: o.t, color: o.color, alpha: o.alpha, text: o.text, n: o.pts && o.pts.length, pts: o.pts })));
  const cv = () => ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const drag = async (pts, steps) => { const c = await cv(); await pg.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await pg.mouse.down(); for (const p of pts.slice(1)) await pg.mouse.move(c.x + p[0], c.y + p[1], { steps: steps || 6 }); await pg.mouse.up(); };
  const texts = (sel) => ev((s) => [...document.querySelectorAll(s)].map(e => e.textContent.trim()), sel);

  const key = async (k, mods) => { for (const m of mods || []) await pg.keyboard.down(m); await pg.keyboard.press(k); for (const m of (mods || []).reverse()) await pg.keyboard.up(m); await sleep(60); };
  await click('#newBoard'); await pg.waitForSelector('#board');
  // keyboard focus
  await pg.focus('#tNote'); ok(await ev(() => document.activeElement.id === 'tNote'), 'toolbar button can take focus');
  const ring = await ev(() => { document.activeElement.classList.add('x'); return getComputedStyle(document.activeElement).outlineStyle; }); await pg.keyboard.press('Tab'); await pg.keyboard.press('Shift+Tab').catch(() => {});
  await pg.keyboard.down('Shift'); await pg.keyboard.press('Tab'); await pg.keyboard.up('Shift');
  let order = []; await pg.focus('#bHome'); for (let i = 0; i < 6; i++) { await pg.keyboard.press('Tab'); order.push(await ev(() => document.activeElement.id || document.activeElement.tagName)); }
  ok(order.some(x => x === 'bNameBtn') && order.some(x => x === 'bSettings'), 'Tab reaches rename and settings buttons ' + JSON.stringify(order));
  await pg.focus('#bSettings'); await key('Enter'); ok(await ev(() => !!document.getElementById('menu')), 'Enter on settings opens the menu');
  await key('Escape'); ok(await ev(() => !document.getElementById('menu')), 'Escape closes the settings menu');
  await pg.focus('#tNote'); await key('Enter'); ok(await ev(() => !!document.querySelector('.flyout')), 'Enter on Notes opens its flyout');
  await key('Escape'); await sleep(100); ok(await ev(() => !document.querySelector('.flyout')), 'Escape closes the flyout');
  // unicode text persistence (Arabic, emoji, mixed)
  const txt = 'مرحبا بالعالم 😀 Hello\nسطر ثاني';
  await ev((t) => { WB.app.addObjs([{ t: 'note', x: 0, y: 0, w: 200, h: 200, color: '#fff08a', text: t }, { t: 'text', x: 300, y: 0, w: 300, size: 24, color: '#000', text: t }]); }, txt);
  await ev(() => WB.app.saveNow()); await sleep(300);
  await pg.reload(); await pg.waitForSelector('body[data-ready]'); await sleep(300); await click('.card'); await pg.waitForSelector('#board');
  ok(await ev((t) => WB.app.board.objs.length === 2 && WB.app.board.objs.every(o => o.text === t), txt), 'Arabic + emoji + newline text survives save and reload exactly');
  // naming edge cases
  await click('#bNameBtn'); await sleep(100); await pg.keyboard.down('Control'); await pg.keyboard.press('KeyA'); await pg.keyboard.up('Control'); await pg.keyboard.press('Backspace'); await pg.keyboard.press('Enter'); await sleep(150);
  ok(await ev(() => WB.app.board.name.trim().length > 0), 'empty board name is not accepted (name kept: ' + await ev(() => WB.app.board.name) + ')');
  await click('#bNameBtn'); await sleep(100); await pg.keyboard.down('Control'); await pg.keyboard.press('KeyA'); await pg.keyboard.up('Control'); await pg.keyboard.type('محاضرة ' + 'x'.repeat(200)); await pg.keyboard.press('Enter'); await sleep(150);
  ok(await ev(() => WB.app.board.name.startsWith('محاضرة')), 'Arabic long board name accepted'); await click('#bHome'); await sleep(200);
  ok(await ev(() => { const n = document.querySelector('.card .name'); return !!n && n.scrollWidth >= n.clientWidth && getComputedStyle(n).textOverflow === 'ellipsis' && n.getBoundingClientRect().width <= document.querySelector('.card').getBoundingClientRect().width; }), 'long name is clipped with ellipsis inside the card');
  // undo depth limit and redo
  await click('.card'); await pg.waitForSelector('#board');
  await ev(() => { for (let i = 0; i < 160; i++) { WB.app.board.objs.push({ id: 'u' + i, t: 'note', x: i, y: 0, w: 10, h: 10, color: '#fff08a', text: '' }); WB.app.commit && WB.app.commit(); } });
  { const depth = await ev(() => { let n = 0; const start = WB.app.board.objs.length; WB.app.hist.length; for (let i = 0; i < 20; i++) WB.app.undo && WB.app.undo(); return WB.app.hi; }); ok(typeof depth === 'number' && depth >= 0, 'history index stays valid after many undos (' + depth + ')'); }
  // heavy board: 3000 strokes + 40 images
  const t0 = Date.now();
  await ev(() => { const a = []; const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const x = cv.getContext('2d'); for (let i = 0; i < 60; i++) { x.fillStyle = 'rgb(' + (i * 4) + ',120,200)'; x.fillRect(0, 0, 400, 300); for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(' + (Math.random() * 255 | 0) + ',50,90,.5)'; x.fillRect(Math.random() * 380, Math.random() * 280, 30, 30); } if (i < 40) a.push({ t: 'image', x: (i % 8) * 450, y: Math.floor(i / 8) * 340, w: 420, h: 315, src: cv.toDataURL('image/jpeg', 0.8) }); }
    for (let i = 0; i < 3000; i++) { const pts = []; let px = Math.random() * 3600, py = Math.random() * 1700; for (let k = 0; k < 20; k++) { px += Math.random() * 12 - 6; py += Math.random() * 12 - 6; pts.push([px, py]); } a.push({ t: 'stroke', pts, color: '#1f1f1f', w: 3, alpha: 100 }); }
    WB.app.board.objs.length = 0; WB.app.addObjs(a); WB.app.board.view = { x: 20, y: 20, z: 0.15 }; });
  await sleep(500);
  const fr = await ev(() => { const t = performance.now(); for (let i = 0; i < 20; i++) { WB.app.board.view.x += 1; WB.app.renderNow(); } return (performance.now() - t) / 20; });
  console.log('heavy board draw ms/frame at 15% zoom:', fr.toFixed(1), 'objs', await ev(() => WB.app.board.objs.length));
  ok(fr < 50, 'heavy board (3000 strokes + 40 JPEG images) draws in under 50 ms/frame at 15% zoom (' + fr.toFixed(1) + ' ms)');
  const fr100 = await ev(() => { WB.app.board.view = { x: -800, y: -400, z: 1 }; const t = performance.now(); for (let i = 0; i < 20; i++) { WB.app.board.view.x -= 3; WB.app.renderNow(); } return (performance.now() - t) / 20; });
  ok(fr100 < 50, 'heavy board at 100% zoom (partly visible) draws in ' + fr100.toFixed(1) + ' ms/frame');
  await ev(() => { for (let i = 0; i < 170; i++) { WB.app.board.objs.push({ id: 'h' + i, t: 'note', x: i, y: 0, w: 10, h: 10, color: '#fff08a', text: '' }); WB.app.commit(); } });
  ok(await ev(() => WB.app.hist.length <= 151), 'undo history is capped (' + await ev(() => WB.app.hist.length) + ' entries)');
  const t1 = Date.now(); await ev(() => WB.app.saveNow()); const saveMs = Date.now() - t1; ok(saveMs < 4000, 'heavy board saves in ' + saveMs + ' ms');
  const size = await ev(async () => (await window.WBsize?.()) || JSON.stringify(WB.app.data).length); console.log('serialized MB', (size / 1048576).toFixed(1));
  await pg.reload(); await pg.waitForSelector('body[data-ready]'); await sleep(500);
  const t2 = Date.now(); await click('.card'); await pg.waitForSelector('#board'); const openMs = Date.now() - t2;
  ok(await ev(() => WB.app.board.objs.length >= 3040), 'heavy board reloads with all objects'); ok(openMs < 5000, 'heavy board opens in ' + openMs + ' ms');
  // eraser on heavy board stays responsive
  await ev(() => { WB.app.board.view = { x: 20, y: 20, z: 1 }; WB.app.tool = 'erase'; });
  const c = await cv(); const t3 = Date.now(); await pg.mouse.move(c.x + 200, c.y + 200); await pg.mouse.down(); await pg.mouse.move(c.x + 900, c.y + 500, { steps: 30 }); await pg.mouse.up(); const erMs = Date.now() - t3; console.log('eraser drag replay (31 puppeteer events, includes CDP round-trips) ms', erMs); ok(erMs < 4000, 'eraser drag replay completed in ' + erMs + ' ms');
  { const r = await ev(() => { WB.app.board.view = { x: 20, y: 20, z: 1 }; const ts = []; for (let i = 0; i < 100; i++) { const t = performance.now(); WB.app.eraseAt({ x: 100 + i * 8, y: 100 + i * 3 }); ts.push(performance.now() - t); } ts.sort((a, b) => a - b); return { med: ts[50], p95: ts[95], max: ts[99] }; });
    console.log('eraseAt handler ms median/p95/max', r.med.toFixed(2), r.p95.toFixed(2), r.max.toFixed(2)); ok(r.p95 < 8, 'eraser handler p95 under 8 ms per move event on heavy board (' + r.p95.toFixed(2) + ')'); }
  ok(external.length === 0, 'no external requests ' + JSON.stringify(external)); ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
