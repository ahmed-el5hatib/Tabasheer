/* Real Electron: touchpad-style pinch (DevTools synthesizePinchGesture, mouse/touchpad source) must zoom the board, plus touchscreen pinch. Usage: xvfb-run -a node test/electron-pad.js */
const puppeteer = require('puppeteer-core'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const electron = require('electron'); const sleep = (ms) => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
(async () => {
  const port = 9400 + Math.floor(Math.random() * 90), udata = fs.mkdtempSync('/tmp/wbpad-');
  const p = spawn(electron, ['--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + udata, path.join(__dirname, '..')], { stdio: 'ignore' });
  let br; for (let i = 0; i < 40; i++) { try { br = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + port, defaultViewport: null }); break; } catch (e) { await sleep(500); } }
  const pg = (await br.pages())[0]; await pg.waitForSelector('body[data-ready]'); const cdp = await pg.createCDPSession();
  const st = () => pg.evaluate(() => ({ z: WB.app.board.view.z, vv: window.visualViewport.scale }));
  try {
    await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(500);
    const pinchPad = async (scale, src) => { await cdp.send('Input.synthesizePinchGesture', { x: 640, y: 360, scaleFactor: scale, relativeSpeed: 300, gestureSourceType: src }); await sleep(300); };
    let a = await st(); await pinchPad(2, 'mouse'); let b = await st(); ok(b.z > a.z * 1.3, 'touchpad-style pinch out zooms the board (z ' + a.z.toFixed(2) + ' -> ' + b.z.toFixed(2) + ')'); ok(b.vv === 1, 'window scale stays 1 (' + b.vv + ')');
    await pinchPad(0.5, 'mouse'); let c = await st(); ok(c.z < b.z * 0.8, 'touchpad-style pinch in zooms out (z ' + c.z.toFixed(2) + ')');
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 360, deltaX: 0, deltaY: -100, modifiers: 2 }); await sleep(100); let d = await st(); ok(d.z > c.z, 'Ctrl+wheel zooms (z ' + d.z.toFixed(2) + ')');
    await pinchPad(2, 'touch'); let e = await st(); ok(e.vv === 1, 'touchscreen pinch on the board does not zoom the window (' + e.vv + ')');
    for (const [y, nm] of [[690, 'bottom toolbar'], [20, 'title bar']]) { await cdp.send('Input.synthesizePinchGesture', { x: 640, y, scaleFactor: 2.5, relativeSpeed: 300, gestureSourceType: 'touch' }); await sleep(300); const f = await st(); ok(f.vv === 1, 'touchscreen pinch over the ' + nm + ' does not zoom the window (' + f.vv + ')'); }
  } catch (e) { fail++; console.log('FAIL exception', String(e).slice(0, 200)); }
  await br.disconnect(); p.kill('SIGINT'); setTimeout(() => p.kill(), 3000); console.log(pass + ' passed, ' + fail + ' failed'); await sleep(500); process.exit(fail ? 1 : 0);
})();
