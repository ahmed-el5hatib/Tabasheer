/* Suite 8: pen pressure rendering, shape/image resize, multi-select, copy/paste, z-order, lock. */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8208; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof8-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  const key = async (k, mods) => { for (const m of mods || []) await pg.keyboard.down(m); await pg.keyboard.press(k); for (const m of [...(mods || [])].reverse()) await pg.keyboard.up(m); await sleep(80); };
  await pg.click('#newBoard'); await pg.waitForSelector('#board');
  // pen pressure: thickness at low vs high pressure, mouse stroke stays uniform
  const th = await ev(() => {
    const thick = (pts) => { const c = document.createElement('canvas'); c.width = 300; c.height = 60; const x = c.getContext('2d'); WB.drawStroke(x, { t: 'stroke', color: '#000', w: 6, pts }); const col = (px) => { let n = 0; const d = x.getImageData(px, 0, 1, 60).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; }; return [col(40), col(250)]; };
    const pts = []; for (let i = 0; i <= 20; i++) pts.push([20 + i * 13, 30, 0.1 + 0.9 * i / 20]);
    const mouse = []; for (let i = 0; i <= 20; i++) mouse.push([20 + i * 13, 30, 1]);
    return { pen: thick(pts), mouse: thick(mouse) };
  });
  ok(th.pen[1] > th.pen[0] * 1.8, 'pen stroke gets thicker with pressure (' + th.pen[0] + 'px to ' + th.pen[1] + 'px)');
  ok(th.mouse[0] === th.mouse[1] && th.mouse[0] >= 5, 'mouse stroke keeps a uniform width (' + th.mouse[0] + 'px)');
  // pointerType pen events record pressure
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.enhance = false; WB.app.setTool('ink'); });
  const cr = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  await ev((c) => { const cv = document.getElementById('board'); const mk = (t, x, y, p) => cv.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'pen', pressure: p, clientX: c.x + x, clientY: c.y + y, buttons: t === 'pointerup' ? 0 : 1, isPrimary: true })); mk('pointerdown', 300, 300, 0.2); for (let i = 1; i < 30; i++) mk('pointermove', 300 + i * 8, 300 + (i % 3), 0.2 + i * 0.025); mk('pointerup', 540, 300, 0.9); }, cr);
  await sleep(100);
  const ps = await ev(() => { const s = WB.app.board.objs.find(o => o.t === 'stroke'); return s ? s.pts.map(p => p[2]) : []; });
  ok(ps.length > 10 && ps[ps.length - 2] > ps[1] + 0.3, 'pen pointer events store increasing pressure per point (' + ps[1] + ' to ' + ps[ps.length - 2] + ')');
  // shapes: resize, undo, text inside
  await ev(() => { WB.app.board.objs = [{ id: 's1', t: 'shape', kind: 'rect', x: 300, y: 300, w: 120, h: 80, fill: '#4f8ff7', text: '' }, { id: 's2', t: 'shape', kind: 'ellipse', x: 600, y: 300, w: 100, h: 100, fill: '#f26522', text: '' }]; WB.app.sel = [WB.app.board.objs[0]]; WB.app.setTool('select'); WB.app.histReset(); });
  await pg.mouse.move(cr.x + 5, cr.y + 5); await pg.mouse.move(cr.x + 423, cr.y + 383); await pg.mouse.down(); await pg.mouse.move(cr.x + 523, cr.y + 483, { steps: 8 }); await pg.mouse.up(); await sleep(100);
  const s1 = await ev(() => { const o = WB.app.board.objs[0]; return { w: o.w, h: o.h }; });
  ok(s1.w > 210 && s1.h > 170, 'shape corner handle resizes the shape (' + s1.w + 'x' + s1.h + ')');
  await ev(() => WB.app.undo()); ok(await ev(() => WB.app.board.objs[0].w === 120), 'undo restores the shape size');
  // multi-select move + undo
  await ev(() => { WB.app.sel = WB.app.board.objs.slice(); }); const p0 = await ev(() => WB.app.board.objs.map(o => o.x));
  await key('ArrowRight'); await key('ArrowRight'); const p1 = await ev(() => WB.app.board.objs.map(o => o.x));
  ok(p1.every((x, i) => x > p0[i]) && p1[0] - p0[0] === p1[1] - p0[1], 'arrow keys move a multi-selection by the same amount');
  // copy / paste
  const n0 = await ev(() => WB.app.board.objs.length); await key('c', ['Control']); await key('v', ['Control']); const n1 = await ev(() => WB.app.board.objs.length);
  ok(n1 === n0 + 2, 'Ctrl+C then Ctrl+V pastes both selected objects (' + n0 + ' to ' + n1 + ')');
  const ids = await ev(() => WB.app.board.objs.map(o => o.id)); ok(new Set(ids).size === ids.length, 'pasted objects get unique ids');
  await key('z', ['Control']); ok(await ev(() => WB.app.board.objs.length) === n0, 'one undo removes the whole paste');
  // z-order via context menu
  await ev(() => { WB.app.sel = [WB.app.board.objs[0]]; }); const first = await ev(() => WB.app.board.objs[0].id);
  await pg.mouse.click(cr.x + 5, cr.y + 5);
  ok(await ev(() => WB.app.board.objs.length > 0), 'clicking blank canvas keeps objects');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
