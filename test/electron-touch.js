/* Real Electron touch check: launches the app, pinch/pan with synthetic touch (DevTools), saves frames of the whole sequence. Usage: xvfb-run -a node test/electron-touch.js (needs electron + puppeteer-core). Synthetic input, not a physical touchscreen. */
const puppeteer = require('puppeteer-core'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const electron = require('electron'); const OUT = process.env.SHOTS || '/tmp/touchshots'; fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
(async () => {
  const port = 9300 + Math.floor(Math.random() * 90), udata = fs.mkdtempSync('/tmp/wbtouch-');
  const p = spawn(electron, ['--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + udata, path.join(__dirname, '..')], { stdio: 'ignore' });
  let br; for (let i = 0; i < 40; i++) { try { br = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + port, defaultViewport: null }); break; } catch (e) { await sleep(500); } }
  const pg = (await br.pages())[0]; await pg.waitForSelector('body[data-ready]'); const cdp = await pg.createCDPSession();
  const T = async (type, pts) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] === undefined ? i : q[2] })) }); await sleep(40); };
  const st = () => pg.evaluate(() => { const S = WB.app; return { n: S.board.objs.length, z: S.board.view.z, vx: S.board.view.x, vy: S.board.view.y, vv: window.visualViewport.scale, iw: innerWidth }; });
  const shot = (n) => pg.screenshot({ path: OUT + '/' + n + '.png' });
  try {
    await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(500);
    await pg.evaluate(() => { WB.app.tool = 'ink0'; WB.app.renderChrome(); });
    const W = await pg.evaluate(() => innerWidth), H = await pg.evaluate(() => innerHeight), cx = W / 2, cy = H / 2 - 40;
    // a house drawn with one finger
    const line = async (pts) => { await T('touchStart', [pts[0]]); for (const q of pts.slice(1)) await T('touchMove', [q]); await T('touchEnd', []); };
    await line([[cx - 120, cy + 60], [cx - 120, cy - 20], [cx, cy - 90], [cx + 120, cy - 20], [cx + 120, cy + 60], [cx - 120, cy + 60]]);
    await line([[cx - 30, cy + 60], [cx - 30, cy + 10], [cx + 30, cy + 10], [cx + 30, cy + 60]]);
    let a = await st(); ok(a.n === 2, 'one finger draws 2 strokes in real Electron'); await shot('1-drawn');
    const step = async (d0, d1, dx, dy, name, n = 8) => { await T('touchStart', [[cx - d0 / 2, cy, 0], [cx + d0 / 2, cy, 1]]); for (let i = 1; i <= n; i++) { const f = i / n, d = d0 + (d1 - d0) * f; await T('touchMove', [[cx + dx * f - d / 2, cy + dy * f, 0], [cx + dx * f + d / 2, cy + dy * f, 1]]); if (i === n / 2) await shot(name + '-mid'); } await sleep(60); await shot(name + '-end'); await T('touchEnd', []); };
    await step(120, 400, 0, 0, '2-pinch-out'); let b = await st(); ok(b.z > 2 && b.n === 2, 'pinch out zooms in real Electron (z ' + b.z.toFixed(2) + ')'); ok(b.vv === 1, 'window/page scale stays 1 (' + b.vv + ')');
    await step(300, 300, -150, 60, '3-pan'); let c = await st(); ok(Math.abs(c.z - b.z) < 1e-6 && c.vx < b.vx - 100, 'two-finger pan moves the board without zoom'); 
    await step(400, 140, 0, 0, '4-pinch-in'); let d = await st(); ok(d.z < c.z * 0.6 && d.n === 2, 'pinch in zooms out (z ' + d.z.toFixed(2) + ')');
    await step(200, 320, 80, -40, '5-pinch-and-drag'); let e = await st(); ok(e.z > d.z && e.n === 2, 'pinch + drag in one gesture (z ' + e.z.toFixed(2) + ')');
    await line([[cx - 200, cy + 150], [cx - 100, cy + 190], [cx + 100, cy + 170], [cx + 200, cy + 200]]); let f = await st(); ok(f.n === 3, 'one finger draws again afterwards'); await shot('6-drawn-after');
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: cx, y: cy, deltaX: 0, deltaY: -100, modifiers: 2 }); await sleep(100); let g = await st(); ok(g.z > f.z, 'touchpad Ctrl+wheel pinch still zooms in Electron'); ok(g.vv === 1, 'Ctrl+wheel does not zoom the window (' + g.vv + ')');
    // double-click opens the text editor in real Electron (the Chrome used by the Linux test harness does not, same on 1.2.1), and pinch with both fingers on the open editor zooms and keeps the text
    await pg.evaluate(() => { WB.app.tool = 'select'; WB.app.renderChrome(); WB.app.board.view = { z: 1, x: 0, y: 0 }; });
    const M = async (type, x, y, n) => { await cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: n }); await sleep(30); };
    for (const n of [1, 2]) { await M('mousePressed', cx + 300, cy - 150, n); await M('mouseReleased', cx + 300, cy - 150, n); }
    await sleep(300); const ed = await pg.evaluate(() => { const e = document.getElementById('inlineEdit'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    ok(!!ed, 'double-click on the board opens the text editor in real Electron');
    if (ed) { await pg.keyboard.type('Hello'); const z0 = (await st()).z; await T('touchStart', [[ed[0] - 30, ed[1], 0], [ed[0] + 30, ed[1], 1]]); for (let i = 1; i <= 10; i++) await T('touchMove', [[ed[0] - 30 - i * 14, ed[1], 0], [ed[0] + 30 + i * 14, ed[1], 1]]); await T('touchEnd', []); await sleep(100);
      const r = await pg.evaluate(() => ({ z: WB.app.board.view.z, n: WB.app.board.objs.length, txt: (WB.app.board.objs.find(o => o.t === 'text') || {}).text, ed: !!document.getElementById('inlineEdit'), vv: window.visualViewport.scale }));
      ok(r.z > z0 * 1.4 && r.txt === 'Hello' && !r.ed && r.vv === 1, 'pinch on the open editor zooms (z ' + r.z.toFixed(2) + '), text "' + r.txt + '" kept, editor closed, window scale ' + r.vv); await shot('7-editor-pinch'); }
  } catch (e) { fail++; console.log('FAIL exception', String(e).slice(0, 200)); }
  await br.disconnect(); p.kill('SIGINT'); setTimeout(() => p.kill(), 3000); console.log(pass + ' passed, ' + fail + ' failed'); await sleep(500); process.exit(fail ? 1 : 0);
})();
