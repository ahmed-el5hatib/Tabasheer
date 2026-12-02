/* Suite 7: text editing and resize edge cases. */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8207; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof7-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  await pg.click('#newBoard'); await pg.waitForSelector('#board');
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; });
  const r = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const hist = () => ev(() => WB.app.hist.length); const cnt = () => ev(() => WB.app.board.objs.length);
  // double click empty canvas creates text and focuses editor
  await pg.mouse.click(r.x + 300, r.y + 200, { count: 2 }); await sleep(150);
  ok(await ev(() => document.activeElement && document.activeElement.id === 'inlineEdit'), 'double-click on empty canvas opens a focused text editor');
  await pg.keyboard.type('مرحبا Hello 123'); await pg.keyboard.press('Enter'); await pg.keyboard.type('line2'); await pg.keyboard.press('Escape'); await sleep(100);
  ok(await ev(() => WB.app.board.objs.length === 1 && WB.app.board.objs[0].text === 'مرحبا Hello 123\nline2'), 'typed multi-line mixed Arabic/Latin text is stored exactly');
  ok(await ev(() => !document.getElementById('inlineEdit')), 'Escape closes the editor');
  // empty text object gets removed
  await pg.mouse.click(r.x + 700, r.y + 400, { count: 2 }); await sleep(150); await pg.keyboard.press('Escape'); await sleep(100);
  ok(await cnt() === 1, 'an empty text box is discarded on close');
  // opening and closing without a change adds no history entry
  const h0 = await hist(); await ev(() => { WB.app.editText(WB.app.board.objs[0]); }); await sleep(80); await pg.keyboard.press('Escape'); await sleep(80);
  ok(await hist() === h0, 'editing without changes adds no undo step (' + h0 + ' to ' + await hist() + ')');
  // undo of a text edit restores the old text
  await ev(() => { WB.app.editText(WB.app.board.objs[0]); }); await sleep(80); await pg.keyboard.type(' more'); await pg.keyboard.press('Escape'); await sleep(80);
  ok(await ev(() => WB.app.board.objs[0].text.endsWith(' more')), 'appended text is kept');
  await ev(() => WB.app.undo()); ok(await ev(() => !WB.app.board.objs[0].text.endsWith(' more')), 'undo reverts the text edit');
  // very long text does not break save/reload
  const long = 'سطر طويل '.repeat(3000); await ev((t) => { WB.app.board.objs[0].text = t; WB.app.saveNow(); }, long); await sleep(300);
  await pg.reload(); await pg.waitForSelector('body[data-ready]'); await sleep(300); await pg.click('.card'); await pg.waitForSelector('#board');
  ok(await ev((t) => WB.app.board.objs[0].text === t, long), '27k-char text survives save and reload');
  // keyboard shortcuts do not fire while typing in the editor
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.editText(WB.app.board.objs[0]); }); await sleep(80);
  const n = await cnt(); await pg.keyboard.down('Control'); await pg.keyboard.press('KeyA'); await pg.keyboard.up('Control'); await pg.keyboard.press('Delete'); await sleep(80);
  ok(await cnt() === n && await ev(() => !!document.getElementById('inlineEdit')), 'Ctrl+A and Delete inside the editor edit text, not the board');
  await pg.keyboard.press('Escape'); await sleep(80);
  // resize minimum size
  await ev(() => { WB.app.board.objs = [{ id: 'r1', t: 'note', x: 300, y: 300, w: 200, h: 200, color: '#fff08a', text: 'R' }]; WB.app.sel = [WB.app.board.objs[0]]; WB.app.histReset(); WB.app.draw && WB.app.draw(); });
  await pg.mouse.move(r.x + 5, r.y + 5); await pg.mouse.move(r.x + 500, r.y + 500); await pg.mouse.down(); await pg.mouse.move(r.x + 320, r.y + 310, { steps: 6 }); await pg.mouse.up(); await sleep(100);
  const o = await ev(() => { const o = WB.app.board.objs[0]; return { w: o.w, h: o.h, x: o.x, y: o.y }; });
  ok(o.w >= 30 && o.h >= 30 && o.x === 300 && o.y === 300 && o.w < 200, 'dragging the corner handle shrinks the note but never below the minimum (' + o.w + 'x' + o.h + ')');
  await ev(() => WB.app.undo()); ok(await ev(() => WB.app.board.objs[0].w === 200), 'one undo reverts the resize');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
