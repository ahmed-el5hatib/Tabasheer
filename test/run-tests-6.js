/* Suite 6: object keyboard/drag/undo edge cases. */
const puppeteer = require('puppeteer-core'); const path = require('path'), fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8206; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof6-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  const key = async (k, mods) => { for (const m of mods || []) await pg.keyboard.down(m); await pg.keyboard.press(k); for (const m of [...(mods || [])].reverse()) await pg.keyboard.up(m); await sleep(80); };
  await pg.click('#newBoard'); await pg.waitForSelector('#board');
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.addObjs([{ t: 'note', x: 200, y: 200, w: 200, h: 200, color: '#fff08a', text: 'A' }]); WB.app.draw && WB.app.draw(); });
  const n0 = () => ev(() => WB.app.board.objs.length); const o0 = () => ev(() => { const o = WB.app.board.objs[0]; return o && { x: o.x, y: o.y, w: o.w, h: o.h }; });
  await ev(() => { WB.app.sel = [WB.app.board.objs[0]]; });
  await pg.mouse.click(5, 5).catch(() => {}); await ev(() => { WB.app.sel = [WB.app.board.objs[0]]; });
  const a = await o0(); await key('ArrowRight'); const b = await o0(); ok(b.x > a.x && b.y === a.y, 'ArrowRight moves selection (' + a.x + ' to ' + b.x + ')');
  await key('ArrowDown'); const c = await o0(); ok(c.y > b.y, 'ArrowDown moves selection');
  await key('z', ['Control']); await key('z', ['Control']); const d = await o0(); ok(d.x === a.x && d.y === a.y, 'two undos restore the original position');
  await key('y', ['Control']); const e2 = await o0(); ok(e2.x === b.x, 'redo reapplies the move');
  await ev(() => { WB.app.sel = [WB.app.board.objs[0]]; }); await key('d', ['Control']); ok(await n0() === 2, 'Ctrl+D duplicates');
  await key('Delete'); ok(await n0() === 1, 'Delete removes the selection');
  await key('z', ['Control']); ok(await n0() === 2, 'undo brings back the deleted duplicate');
  await ev(() => { WB.app.board.objs[0].locked = true; WB.app.sel = [WB.app.board.objs[0]]; }); const l0 = await o0(); await key('ArrowLeft'); const l1 = await o0(); ok(l0.x === l1.x, 'locked object ignores arrow-key moves');
  await ev(() => { WB.app.board.objs[0].locked = false; });
  // pointer drag of an object
  await ev(() => { WB.app.board.objs = [{ id: 'q1', t: 'note', x: 300, y: 300, w: 200, h: 200, color: '#fff08a', text: 'B' }]; WB.app.sel = []; WB.app.setTool('select'); WB.app.histReset(); });
  const r = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  await pg.mouse.move(r.x + 400, r.y + 400); await pg.mouse.down(); await pg.mouse.move(r.x + 500, r.y + 450, { steps: 8 }); await pg.mouse.up(); await sleep(100);
  const m = await o0(); ok(Math.abs(m.x - 400) < 3 && Math.abs(m.y - 350) < 3, 'dragging a note moves it by the pointer delta (' + m.x + ',' + m.y + ')');
  await key('z', ['Control']); const um = await o0(); ok(um.x === 300 && um.y === 300, 'one undo reverts a whole drag');
  // click on empty canvas deselects
  await pg.mouse.click(r.x + 900, r.y + 100); ok(await ev(() => WB.app.sel.length === 0), 'clicking empty canvas clears selection');
  // rapid undo/redo spam keeps state consistent
  for (let i = 0; i < 30; i++) await ev(() => { WB.app.undo(); WB.app.redo(); WB.app.undo(); });
  ok(await ev(() => WB.app.hi >= 0 && WB.app.hi < WB.app.hist.length), 'undo/redo spam keeps history index valid');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
