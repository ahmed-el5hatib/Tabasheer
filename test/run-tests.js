/* Automated UI tests. Usage: CHROME=/path/to/chrome node test/run-tests.js  (needs puppeteer-core) */
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const puppeteer = require('puppeteer-core');
const path = require('path'), fs = require('fs');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const serve = require('./serve'); const PORT = 8201; const URL = 'http://127.0.0.1:' + PORT + '/';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const errors = [];
const ok = (c, m) => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m); } };
(async () => {
  const srv = await serve(PORT);
  const userDir = fs.mkdtempSync('/tmp/wbprof-');
  const launch = () => puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + userDir, '--window-size=1280,800'], defaultViewport: { width: 1280, height: 800 } });
  let br = await launch(); let pg = await br.newPage();
  pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const shot = (n) => pg.screenshot({ path: path.join(SHOTS, n + '.png') });
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  const objs = () => ev(() => WB.app.board.objs.map(o => ({ t: o.t, kind: o.kind, text: o.text, x: o.x, y: o.y, w: o.w, h: o.h, n: o.pts && o.pts.length })));
  const cv = async () => { const r = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; }); return r; };
  const drag = async (pts) => { const c = await cv(); await pg.mouse.move(c.x + pts[0][0], c.y + pts[0][1]); await pg.mouse.down(); for (const p of pts.slice(1)) await pg.mouse.move(c.x + p[0], c.y + p[1], { steps: 4 }); await pg.mouse.up(); };
  const click = async (sel) => { await pg.click(sel); };
  const tile = async (key) => { await ev(() => { WB.app.panel = 'create'; WB.app.subpanel = null; }); await ev(() => WB.app.setTool('select')); await click('[data-tile="' + key + '"]'); };

  // gallery
  ok(await ev(() => !!document.getElementById('newBoard')), 'gallery shows New Whiteboard tile');
  await shot('01-gallery-empty');
  await click('#newBoard');
  await pg.waitForSelector('#board');
  ok(await ev(() => WB.app.board && WB.app.board.name === 'Meeting Whiteboard'), 'new board opens with default name');
  await shot('02-editor-blank');

  // pen drawing
  await click('#tInk'); await drag([[400, 200], [450, 260], [520, 240], [580, 300]]);
  let o = await objs(); ok(o.length === 1 && o[0].t === 'stroke' && o[0].n > 3, 'pen stroke drawn');
  // second pen red
  await click('#ink1'); await drag([[400, 400], [500, 420], [600, 400]]);
  o = await objs(); ok(o.length === 2, 'red pen (arrow) stroke drawn');
  // highlighter
  await click('#ink3'); await drag([[300, 500], [500, 500]]);
  o = await objs(); ok(o.length === 3, 'highlighter stroke drawn');
  // shift straight line
  await click('#ink0'); { const c = await cv(); await pg.keyboard.down('Shift'); await pg.mouse.move(c.x + 700, c.y + 200); await pg.mouse.down(); await pg.mouse.move(c.x + 800, c.y + 230, { steps: 5 }); await pg.mouse.up(); await pg.keyboard.up('Shift'); }
  o = await objs(); ok(o.length === 4 && o[3].n === 2, 'Shift gives straight line (2 points)');
  // ink popup
  await click('#ink0'); await pg.waitForSelector('#inkpop'); await shot('03-ink-popup');
  await ev(() => document.querySelector('#inkpop [data-color="#0063b1"]').click());
  ok(await ev(() => WB.app.inks[0].color === '#0063b1'), 'pen color changes from popup');
  // undo / redo
  await click('#inkClose'); await click('#bUndo'); o = await objs(); ok(o.length === 3, 'undo removes last stroke');
  await ev(() => WB.app.redo()); o = await objs(); ok(o.length === 4, 'redo restores stroke');
  await shot('04-ink-drawn');
  // eraser
  const before = JSON.stringify((await objs()).map(x => x.pts)); await click('#tInk'); await click('#inkErase'); await drag([[395, 195], [600, 320]]);
  o = await objs(); ok(JSON.stringify(o.map(x => x.pts)) !== before, 'eraser (default partial-stroke mode) changes the strokes it touches (' + o.length + ' strokes after, was 4)');
  await click('#bUndo'); o = await objs(); ok(o.length === 4, 'undo of erase restores strokes');
  if (await pg.$('#inkClose')) await click('#inkClose');

  // create panel: notes
  await click('#tNote'); await pg.waitForSelector('#flyout'); await shot('05-notes-flyout');
  await click('#flyout [data-color]'); { const c = await cv(); await pg.mouse.click(c.x + 700, c.y + 450); }
  await pg.keyboard.press('Enter'); await pg.waitForSelector('#inlineEdit'); await pg.keyboard.type('Hello team'); await pg.keyboard.down('Control'); await pg.keyboard.press('Enter'); await pg.keyboard.up('Control');
  o = await objs(); const note = o.find(x => x.t === 'note'); ok(note && note.text === 'Hello team', 'sticky note placed and text typed');
  // move note by drag
  await click('#tSelect'); { const n0 = note; const c = await cv(); const v = await ev(() => WB.app.board.view); const sx = n0.x * v.z + v.x + 60, sy = n0.y * v.z + v.y + 100; await drag([[sx, sy], [sx + 100, sy + 50]]); }
  o = await objs(); const note2 = o.find(x => x.t === 'note'); ok(Math.abs(note2.x - note.x - 100) < 2 && Math.abs(note2.y - note.y - 50) < 2, 'drag moves note by drag delta');
  // shape
  await click('#tShape'); await shot('07-shapes-flyout'); await click('[data-shape="ellipse"]'); { const c = await cv(); await pg.mouse.click(c.x + 950, c.y + 250); }
  o = await objs(); ok(o.some(x => x.t === 'shape' && x.kind === 'ellipse'), 'ellipse shape placed');
  // reaction
  await click('#tReact'); await click('[data-emoji="👍"]'); { const c = await cv(); await pg.mouse.click(c.x + 1000, c.y + 500); }
  o = await objs(); ok(o.some(x => x.t === 'react'), 'reaction placed');
  // text via panel
  await click('#tText'); { const c = await cv(); await pg.mouse.click(c.x + 400, c.y + 600); } await pg.waitForSelector('#inlineEdit'); await pg.keyboard.type('Plan'); await ev(() => WB.app.finishEdit());
  o = await objs(); ok(o.some(x => x.t === 'text' && x.text === 'Plan'), 'text box placed');
  // template
  await click('#tMore'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => /^\s*Templates/.test(b.textContent)).click()); await sleep(100); await ev(() => document.querySelector('[data-cat="Project planning"]').click()); await ev(() => document.querySelector('[data-template="Kanban"]').click());
  o = await objs(); ok(o.filter(x => x.t === 'shape').length >= 6, 'Kanban template inserted');
  await ev(() => WB.app.fitView()); await new Promise(r => setTimeout(r, 200)); await ev(() => WB.app.render()); await shot('08-full-board');
  // zoom
  const z0 = await ev(() => WB.app.board.view.z); await click('#zIn'); const z1 = await ev(() => WB.app.board.view.z); ok(z1 > z0, 'zoom in works');
  // pan
  await click('#zOut'); await click('#zOut'); await click('#zOut'); await click('#tSelect'); const v0 = await ev(() => ({ ...WB.app.board.view }));
  const empty = await ev(() => { for (let x = 1200; x > 300; x -= 40) for (let y = 600; y > 100; y -= 40) { const v = WB.app.board.view, wx = (x - v.x) / v.z, wy = (y - v.y) / v.z; if (!WB.app.board.objs.some(o => WB.hit(o, wx, wy, 12))) return [x, y]; } return null; });
  await ev(() => WB.app.setTool('pan')); await drag([empty, [empty[0] - 100, empty[1] - 50]]); const v1 = await ev(() => ({ ...WB.app.board.view })); await ev(() => WB.app.setTool('select'));
  ok(Math.abs(v1.x - v0.x + 100) < 2 && Math.abs(v1.y - v0.y + 50) < 2, 'dragging empty canvas with the hand tool pans the view');
  await drag([empty, [empty[0] - 100, empty[1] - 50]]); const v2 = await ev(() => ({ ...WB.app.board.view }));
  ok(Math.abs(v2.x - v1.x) < 1 && Math.abs(v2.y - v1.y) < 1, 'in Select mode a drag on empty canvas does not pan (web draws a selection rectangle)');
  // background
  await click('#bSettings'); await shot('09-settings-menu'); await ev(() => [...document.querySelectorAll('#menu .mi')].find(b => b.textContent === 'Format background').click()); await ev(() => document.querySelector('[data-bg="dots"]').click()); ok(await ev(() => WB.app.board.bg === 'dots'), 'background dots');
  // rename
  await ev(() => WB.app.renameBoard('My Sprint Board'));
  // persistence: save, reload app
  const count = (await objs()).length; await ev(() => WB.app.saveNow());
  await pg.reload(); await pg.waitForSelector('body[data-ready]');
  ok(await ev(() => document.querySelectorAll('.card').length === 1), 'board card appears in gallery after reload');
  await shot('10-gallery-with-board');
  await pg.click('.card'); await pg.waitForSelector('#board');
  ok((await objs()).length === count, 'all ' + count + ' objects restored after reload');
  ok(await ev(() => WB.app.board.name === 'My Sprint Board' && WB.app.board.bg === 'dots'), 'name & background restored');
  await new Promise(r => setTimeout(r, 300)); await shot('11-restored-board');
  // lasso + delete
  await click('#tInk'); await click('#inkLasso'); await drag([[60, 10], [1200, 10], [1200, 750], [60, 750], [60, 12]]);
  ok(await ev(() => WB.app.sel.length > 3), 'lasso selects objects (' + (await ev(() => WB.app.sel.length)) + ')');
  await click('#inkClose'); await ev(() => WB.app.sel = WB.app.board.objs.slice(0, 2)); await pg.keyboard.press('Delete');
  ok((await objs()).length === count - 2, 'Delete removes selection');
  // PNG export render
  const dataLen = await ev(() => WB.renderBoard(WB.app.board, 2000, 2000, 20).toDataURL('image/png').length); ok(dataLen > 2000, 'export image renders (' + dataLen + ' bytes b64)');
  // board file roundtrip
  const rt = await ev(async () => { const txt = JSON.stringify({ board: WB.app.board }); const f = new File([txt], 'x.whiteboard.json'); await WB.app.openBoardFile(f); return WB.app.board.objs.length; });
  ok(rt === count - 2, 'board file save/open roundtrip keeps objects');
  // duplicate + delete board from gallery
  await click('#bHome'); ok(await ev(() => document.querySelectorAll('.card').length === 2), 'two boards in gallery after file open');
  ok(errors.length === 0, 'no console/page errors ' + JSON.stringify(errors.slice(0, 3)));
  await br.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
