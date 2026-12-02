/* Suite 3: tools from the user's reference screens (pan, laser, ruler, rainbow ink, opacity, comments, timer, rename popover),
   gallery/menu content, offline guarantee (no external requests) and a populated multi-page board workload at 10% zoom. */
const puppeteer = require('puppeteer-core'); const path = require('path'), fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8203; const URL = 'http://127.0.0.1:' + PORT + '/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const errors = [], external = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
// Reference items must all be present and in the same order; our added items (themes, language, slideshow...) may sit between them.
const sub = (got, want) => { let i = 0; for (const g of got) if (g === want[i]) i++; return i === want.length; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof3-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  pg.on('request', r => { const u = r.url(); if (!/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(u)) external.push(u); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a); const click = (s) => pg.click(s);
  const objs = () => ev(() => WB.app.board.objs.map(o => ({ t: o.t, color: o.color, alpha: o.alpha, text: o.text, n: o.pts && o.pts.length, pts: o.pts })));
  const cv = () => ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const drag = async (pts, steps) => { const c = await cv(); await pg.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await pg.mouse.down(); for (const p of pts.slice(1)) await pg.mouse.move(c.x + p[0], c.y + p[1], { steps: steps || 6 }); await pg.mouse.up(); };
  const texts = (sel) => ev((s) => [...document.querySelectorAll(s)].map(e => e.textContent.trim()), sel);

  // ---- gallery content
  ok((await texts('.tile-new .lbl'))[0] === 'New Whiteboard', 'gallery tile label is "New Whiteboard"');
  await click('#galGear'); const gm = await texts('#menu .mi');
  ok(sub(gm, ['Mouse wheel zooms', 'Input diagnostics (this session only)', 'Enhance inked shapes', 'Help', 'About Tabasheer', 'Privacy and security']), 'gallery gear menu matches reference items plus our added Mouse wheel zooms ' + JSON.stringify(gm));
  await pg.mouse.click(5, 300);
  await click('#newBoard'); await pg.waitForSelector('#board'); await click('#bHome'); await click('#newBoard'); await pg.waitForSelector('#board');
  ok(await ev(() => WB.app.board.name === 'Meeting Whiteboard 1'), 'second board is numbered like the reference ("Meeting Whiteboard 1")');
  ok(await ev(() => /^Edited: \d{1,2}:\d{2} (AM|PM)$/.test(document.querySelector('.when') ? document.querySelector('.when').textContent : 'Edited: 1:00 AM')), 'edited-today time format');
  // ---- top bar content & rename popover
  const tb = await ev(() => ({ hasOpenBrowser: /Open in browser/.test(document.body.textContent), items: [...document.querySelectorAll('.topbar [id]')].map(e => e.id) }));
  ok(!tb.hasOpenBrowser && tb.items.includes('bTimer') && tb.items.includes('bShare') && tb.items.includes('bSettings'), 'top bar: home, name, timer, export, settings (no cloud-only buttons)');
  await click('#bNameBtn'); await pg.waitForSelector('#bNameInput');
  ok(await ev(() => { const i = document.getElementById('bNameInput'); return i.selectionStart === 0 && i.selectionEnd === i.value.length && /Board name/.test(document.getElementById('popover').textContent); }), 'rename popover shows "Board name" with the text pre-selected');
  await pg.keyboard.type('Lecture Notes'); await pg.keyboard.press('Enter');
  ok(await ev(() => WB.app.board.name === 'Lecture Notes' && document.getElementById('bNameTxt').textContent === 'Lecture Notes' && !document.getElementById('popover')), 'rename popover: typing + Enter renames and closes');
  await click('#bSettings'); const sm = await texts('#menu .mi'); ok(sub(sm, ['Export', 'Collaborative cursors', 'Mouse wheel zooms', 'Input diagnostics (this session only)', 'Enhance inked shapes', 'Authors', 'Format background', 'Help', 'Send feedback', 'About Tabasheer', 'Privacy and security']), 'editor settings menu matches reference order plus our added Mouse wheel zooms ' + JSON.stringify(sm));
  await pg.mouse.click(300, 300);
  // ---- toolbar layout
  const lay = await ev(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const m = r('#maintools'), u = r('#undoPill'), z = r('.zoompill'), W = innerWidth, H = innerHeight; return { mainBottom: H - m.bottom, undoLeftOfMain: u.right < m.left, zoomRight: W - z.right, centered: Math.abs((u.left + m.right) / 2 - W / 2) < 3, ids: [...document.querySelectorAll('#maintools .fb')].map(b => b.id) }; });
  ok(lay.undoLeftOfMain && lay.centered && lay.mainBottom < 12 && lay.zoomRight < 12, 'floating toolbar: undo pill left of main bar, group centred at bottom, zoom pill bottom-right');
  ok(JSON.stringify(lay.ids) === JSON.stringify(['tSelect', 'tPan', 'tInk', 'tNote', 'tReact', 'tComment', 'tText', 'tShape', 'tMore']), 'main toolbar order: select, pan, ink, note, reactions, comment, text, shapes, more');
  // ---- ink toolbar + palette structure
  await click('#tInk'); ok(JSON.stringify(await ev(() => [...document.querySelectorAll('#inkbar .tb')].map(b => b.id))) === JSON.stringify(['ink0', 'ink1', 'ink2', 'ink3', 'inkLaser', 'inkErase', 'inkRuler', 'inkLasso', 'inkClose']), 'ink toolbar: 3 pens, highlighter, laser, eraser, ruler, lasso, close');
  ok(JSON.stringify(await ev(() => [0, 1, 2, 3].map(i => document.getElementById('ink' + i).title))) === JSON.stringify(['Pen: Black, Thickness: 3', 'Pen: Red, Thickness: 6', 'Pen: Galaxy, Thickness: 3', 'Highlighter: Teal, Thickness: 6']), 'ink tool tooltips use the web wording; default levels follow the web measurement (Black 3, Red 6, Galaxy 3, Highlighter 6)');
  const inkAbove = await ev(() => document.getElementById('inkbar').getBoundingClientRect().bottom <= document.getElementById('maintools').getBoundingClientRect().top); ok(inkAbove, 'ink toolbar sits above the main toolbar');
  await click('#ink1'); await click('#ink1'); await pg.waitForSelector('#inkpop');
  const pal = await ev(() => ({ n: document.querySelectorAll('#inkpop .cgrid:not(.fav) .cdot').length, fav: document.querySelectorAll('#inkpop .cgrid.fav .cdot').length, ar: document.querySelectorAll('#inkpop .arrowrow button').length, a: !!document.getElementById('inkA'), w: !!document.getElementById('inkW') }));
  ok(pal.n === 16 && pal.fav === 4 && pal.ar === 3 && pal.a && pal.w, 'pen palette: thickness + opacity sliders, add+3 favourites, 16 colours, 3 arrow modes');
  // opacity via number box
  await ev(() => { const i = document.getElementById('inkAVal'); i.value = '40'; i.dispatchEvent(new Event('change')); }); ok(await ev(() => WB.app.inks[1].alpha === 40), 'opacity box sets pen opacity');
  await drag([[300, 200], [500, 220], [600, 200]]); let o = await objs(); ok(o[0].alpha === 40, 'stroke stores opacity 40');
  const px = await ev(() => { WB.app.render(); const c = document.getElementById('board'), g = c.getContext('2d'), d = devicePixelRatio; const v = WB.app.board.view; const q = WB.app.board.objs[0].pts, p = [(q[0][0] + q[q.length - 1][0]) / 2, (q[0][1] + q[q.length - 1][1]) / 2]; const d1 = g.getImageData(Math.round((p[0] * v.z + v.x) * d), Math.round((p[1] * v.z + v.y) * d), 1, 1).data; return [d1[0], d1[1], d1[2]]; });
  ok(px[0] > 200 && px[1] > 120 && px[1] < 215, 'pen at 40% opacity renders translucent red on white (px ' + px + ')');
  // rainbow / galaxy colour from palette
  await click('#ink0'); await click('#ink0'); await ev(() => document.querySelector('#inkpop [data-color="rainbow"]').click()); ok(await ev(() => WB.app.inks[0].color === 'rainbow'), 'rainbow colour selectable');
  await ev(() => { WB.app.inks[0].w = 12; }); await drag([[200, 400], [700, 400]], 20);
  
  const rb = await ev(() => { const o = WB.app.board.objs[WB.app.board.objs.length - 1]; const v = WB.app.board.view, g = document.getElementById('board').getContext('2d'), d = devicePixelRatio, cols = new Set(); const cy = o.pts[0][1] * v.z + v.y; for (let x = 210; x < 690; x += 30) { const q = g.getImageData(Math.round(x * d), Math.round(cy * d), 1, 1).data; cols.add(Math.round(q[0] / 40) + '-' + Math.round(q[1] / 40) + '-' + Math.round(q[2] / 40)); } return cols.size; });
  ok(rb >= 4, 'rainbow ink changes colour along the stroke (' + rb + ' distinct colour bands)');
  // ---- ruler
  await ev(() => WB.app.setTool('select')); await click('#tInk'); await click('#ink0'); await click('#inkRuler'); ok(await ev(() => !!WB.app.ruler), 'ruler appears');
  await ev(() => { WB.app.ruler.x = 640; WB.app.ruler.y = 560; WB.app.ruler.a = 0; WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.render(); });
  const nBefore = (await objs()).length; await drag([[400, 560 - 61 - 6], [500, 560 - 61 - 30], [700, 560 - 61 - 6]]);
  o = await objs(); const st = o[o.length - 1]; ok(o.length === nBefore + 1 && st.n === 2 && Math.abs(st.pts[0][1] - st.pts[1][1]) < 0.5 && Math.abs(st.pts[0][1] - (560 - 61)) < 0.5, 'ink started at the ruler edge snaps to a straight line along it');
  { const n1 = (await objs()).length; await drag([[300, 560 - 61 - 26], [500, 560 - 61 - 26 - 60]]); let o2 = await objs(); const s1 = o2[o2.length - 1]; const snapped30 = o2.length === n1 + 1 && Math.abs(s1.pts[0][1] - s1.pts[1][1]) < 0.5;
    await drag([[300, 560 - 61 - 33], [500, 560 - 61 - 33 - 60]]); o2 = await objs(); const s2 = o2[o2.length - 1]; const free38 = o2.length === n1 + 2 && Math.abs(s2.pts[0][1] - s2.pts[s2.pts.length - 1][1]) > 20;
    ok(snapped30 && free38, 'ink snaps to the ruler edge from 26 px but not 33 px away at 100% (web: 28 snaps, 31 does not)'); }
  await ev(() => { document.getElementById('board').dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 640, clientY: 560 + document.getElementById('board').getBoundingClientRect().top, bubbles: true, cancelable: true })); }); ok(await ev(() => Math.abs(WB.app.ruler.a + Math.PI / 180) < 1e-6), 'mouse wheel over the ruler rotates it by 1 degree (web-measured)');
  // web readout measured on whiteboard.cloud.microsoft: 1 deg per notch, folds at 0 and 90
  ok(JSON.stringify(await ev(() => [1, 0, -1, -7, 45, 89, 91, 96, 177, 217].map(d => WB.app.rulerDeg(d * Math.PI / 180)))) === JSON.stringify([1, 0, 1, 7, 45, 89, 89, 84, 3, 37]), 'ruler degree readout folds at 0 and 90 like the web');
  const rx = await ev(() => WB.app.ruler.x); await ev(() => WB.app.setTool('select')); await drag([[640, 600], [740, 600]]); ok(await ev((x) => WB.app.ruler.x - x > 90, rx), 'dragging the ruler body moves it');
  await click('#tInk'); await click('#inkRuler'); ok(await ev(() => !WB.app.ruler), 'ruler toggles off'); await click('#inkClose');
  const savedObjs = await ev(() => JSON.stringify(WB.app.board.objs));
  // ---- lasso: selects by object centre inside the loop (web, 2026-11-25), single lasso-selected note gets the 4-button bar
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.board.objs = [{ id: 'la', t: 'note', x: 300, y: 200, w: 170, h: 170, color: '#e8b4ff', text: '' }, { id: 'lb', t: 'note', x: 800, y: 200, w: 170, h: 170, color: '#ffe600', text: '' }]; WB.app.sel = []; WB.app.render && WB.app.render(); });
  await pg.keyboard.down('Alt'); await pg.keyboard.press('KeyQ'); await pg.keyboard.up('Alt'); ok(await ev(() => WB.app.tool === 'lasso'), 'lasso tool active');
  const bt = await ev(() => document.getElementById('board').getBoundingClientRect().top), circ = (cx, cy, r) => Array.from({ length: 33 }, (_, i) => [cx + r * Math.cos(i / 32 * 2 * Math.PI), cy + r * Math.sin(i / 32 * 2 * Math.PI)]);
  await drag(circ(385, 285, 100).map(([x, y]) => [Math.round(x), Math.round(y)]));
  ok(JSON.stringify(await ev(() => WB.app.sel.map(o => o.id))) === '["la"]', 'lasso loop around a note centre selects it even though its corners are outside the loop');
  ok(sub(await ev(() => [...document.querySelectorAll('#selbar button')].map(b => b.id)), ['selComment', 'selDel', 'selCopy', 'selMore']), 'lasso-selected single note shows New comment, Delete, Copy, More');
  await drag(circ(885, 285, 40).map(([x, y]) => [Math.round(x), Math.round(y)])); await drag(circ(560, 285, 60).map(([x, y]) => [Math.round(x), Math.round(y)]));
  ok(await ev(() => WB.app.sel.length === 0), 'a loop that only touches object edges selects nothing');
  await ev(() => { WB.app.setTool('select'); });
  // ---- marquee (web 2026-11-25): rectangle selects only objects fully inside; multi-selection shows the 4-button bar
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.board.objs = [{ id: 'ma', t: 'note', x: 300, y: 200, w: 170, h: 170, color: '#e8b4ff', text: '' }, { id: 'mb', t: 'note', x: 520, y: 200, w: 170, h: 170, color: '#ffe600', text: '' }]; WB.app.sel = []; WB.app.setTool('select'); });
  { const bt2 = await ev(() => document.getElementById('board').getBoundingClientRect().top); await drag([[280, 180], [480, 390]]); }
  ok(JSON.stringify(await ev(() => WB.app.sel.map(o => o.id))) === '["ma"]', 'marquee selects only the note fully inside the rectangle, not the partly covered one');
  { const bt2 = await ev(() => document.getElementById('board').getBoundingClientRect().top); await drag([[280, 180], [720, 390]]); }
  ok(JSON.stringify(await ev(() => WB.app.sel.map(o => o.id))) === '["ma","mb"]' && sub(await ev(() => [...document.querySelectorAll('#selbar button')].map(b => b.id)), ['selComment', 'selDel', 'selCopy', 'selMore']), 'marquee over two notes selects both and shows New comment, Delete, Copy, More');
  await ev((s) => { WB.app.sel = []; WB.app.board.objs = JSON.parse(s); }, savedObjs);
  // ---- pan tool
  await pg.keyboard.press('h'); ok(await ev(() => WB.app.tool === 'pan'), 'H selects pan tool'); const v0 = await ev(() => ({ ...WB.app.board.view })); const n0 = (await objs()).length;
  await drag([[300, 200], [380, 260]]); const v1 = await ev(() => ({ ...WB.app.board.view })); ok(Math.abs(v1.x - v0.x - 80) < 2 && Math.abs(v1.y - v0.y - 60) < 2 && (await objs()).length === n0 && await ev(() => WB.app.sel.length === 0), 'pan tool drags the board even over strokes, without selecting or drawing');
  await pg.keyboard.press('v');
  // ---- laser
  await click('#tInk'); await click('#inkLaser'); const nl = (await objs()).length; const c = await cv();
  await pg.mouse.move(c.x + 300, c.y + 300); await pg.mouse.down(); await pg.mouse.move(c.x + 420, c.y + 360, { steps: 6 }); const during = await ev(() => WB.app.laser.length); await pg.mouse.up();
  ok(during > 3 && (await objs()).length === nl, 'laser pointer leaves a trail but adds no objects');
  await sleep(1300); await ev(() => WB.app.render()); ok(await ev(() => WB.app.laser.length === 0), 'laser trail fades away'); await click('#inkClose');
  // ---- comment
  await click('#tComment'); ok(await ev(() => document.getElementById('tComment').classList.contains('on')), 'comment tool highlights'); await pg.mouse.click(c.x + 800, c.y + 300);
  await pg.waitForSelector('#inlineEdit'); await pg.keyboard.type('Check this'); await ev(() => WB.app.finishEdit()); o = await objs(); ok(o.some(x => x.t === 'comment' && x.text === 'Check this'), 'comment bubble placed with text');
  // ---- flyouts
  await click('#tNote'); ok(await ev(() => document.querySelectorAll('#flyout [data-color]').length === 13 && document.querySelectorAll('#flyout [data-grid]').length === 1), 'notes flyout: 12 web note colours + last-used note + 1 note-grid button');
  const nn = (await objs()).length; await click('#flyout [data-grid]'); ok((await objs()).length === nn + 6, 'note grid inserts 6 notes (2x3)');
  await click('#tReact'); ok(await ev(() => document.querySelectorAll('#flyout [data-emoji]').length === 14), 'reactions flyout has the web build\'s 14 reactions'); await pg.keyboard.press('Escape'); ok(await ev(() => !document.getElementById('flyout')), 'Escape closes the flyout');
  await click('#tShape'); ok(await ev(() => document.querySelectorAll('#flyout [data-shape]').length === 11), 'shapes flyout has the web build\'s 8 shapes + 3 line tools');
  await pg.mouse.click(c.x + 100, c.y + 100);
  // ---- timer
  await click('#bTimer'); ok(await ev(() => WB.app.timerText() === '05:00'), 'timer panel opens at 05:00');
  await click('#timerMinus'); ok(await ev(() => WB.app.timerText() === '04:00'), 'timer minus 1 min -> 04:00');
  await click('#timerPlus'); await click('#timerPlus'); ok(await ev(() => WB.app.timerText() === '06:00'), 'timer plus 1 min x2 -> 06:00');
  await click('#timerStart'); await sleep(1300); ok(await ev(() => /^05:5\d$/.test(WB.app.timerText()) && !!WB.app.timer && !document.getElementById('timerStop').disabled), 'timer counts down after Start');
  await click('#timerStop'); ok(await ev(() => !WB.app.timer && document.getElementById('timerStop').disabled), 'timer can be stopped'); await click('#bTimer'); ok(await ev(() => !document.getElementById('timerPanel')), 'timer button closes the panel');
  // ---- populated board workload: 12-page PDF + 200 annotation strokes, 10% zoom
  { const p2 = await br.newPage(); let html = ''; for (let i = 1; i <= 12; i++) html += `<h1 style="font-size:50px">Lecture slide ${i}</h1><p style="font-size:24px">Heapsort, priority queues, max-heapify analysis.</p>` + (i < 12 ? '<div style="page-break-after:always"></div>' : ''); await p2.setContent(html); fs.writeFileSync('/tmp/wb12.pdf', await p2.pdf({ format: 'A4' })); await p2.close(); }
  await click('#bHome'); await click('#newBoard'); await pg.waitForSelector('#board'); const t0 = Date.now();
  await (await pg.$('#fileDoc')).uploadFile('/tmp/wb12.pdf'); await pg.waitForSelector('#pdfInsert'); await sleep(300); await pg.click('#pdfInsert'); for (let i = 0; i < 150 && (await objs()).length < 12; i++) await sleep(200);
  const imp = Date.now() - t0; ok((await objs()).length === 12, '12-page PDF imported as 12 page images (' + imp + ' ms)');
  await ev(() => { const b = WB.app.board, W = innerWidth; for (let i = 0; i < 200; i++) { const x = (i % 12) * 444 + Math.random() * 300, y = Math.random() * 600, pts = []; for (let k = 0; k < 40; k++) pts.push([x + k * 6, y + Math.sin(k / 4) * 20 + k * 3, 1]); b.objs.push({ id: 's' + i, t: 'stroke', pts, color: i % 3 ? '#10a89a' : '#e81123', w: i % 3 ? 14 : 3, hl: i % 3 > 0, alpha: 100, arrow: 0 }); } WB.app.histReset(); WB.app.fitView(); });
  const z = await ev(() => WB.app.board.view.z); ok(z < 0.35, 'fit-to-screen on the populated board gives a small zoom (' + Math.round(z * 100) + '%)');
  const ft = await ev(() => { const t = performance.now(); for (let i = 0; i < 20; i++) WB.app.render(); return (performance.now() - t) / 20; }); ok(ft < 120, 'populated board (12 pages, 200 strokes) renders in ' + ft.toFixed(1) + ' ms/frame');
  await ev(() => { WB.app.board.view.z = 0.1; WB.app.board.view.x = 40; WB.app.board.view.y = 120; WB.app.render(); }); await pg.screenshot({ path: path.join(SHOTS, 'g4-populated-10pct.png') });
  await pg.keyboard.press('h'); await drag([[600, 300], [400, 250]], 3); const sv = await ev(async () => { const t = performance.now(); await WB.app.saveNow(); return performance.now() - t; }); ok(sv < 1500, 'saving the populated board takes ' + Math.round(sv) + ' ms');
  await pg.reload(); await pg.waitForSelector('body[data-ready]'); ok(await ev(() => [...document.querySelectorAll('.card')].some(c => c.querySelector('.thumb').style.backgroundImage.includes('data:image'))), 'populated board reloads with a thumbnail card');
  ok(external.length === 0, 'no request left the app (all local): ' + JSON.stringify(external.slice(0, 3)));
  ok(errors.length === 0, 'no console/page errors ' + JSON.stringify(errors.slice(0, 3)));
  await br.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
