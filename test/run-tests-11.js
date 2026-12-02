/* Suite 11: images (insert, resize aspect, drag, rotate-safe save) and gallery keyboard flows. */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8211; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof11-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e) + ' @@ ' + String(e.stack || '').split('\n').slice(1,4).join(' / '))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(300);
  const png = await ev(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#e81123'; x.fillRect(0, 0, 400, 200); x.fillStyle = '#fff'; x.fillRect(0, 0, 40, 40); return c.toDataURL('image/png'); });
  fs.writeFileSync('/tmp/wb-img.png', Buffer.from(png.split(',')[1], 'base64'));
  await (await pg.$('#fileImage')).uploadFile('/tmp/wb-img.png'); await sleep(800);
  const o = await ev(() => WB.app.board.objs.find(o => o.t === 'image')); ok(!!o && Math.abs(o.w / o.h - 2) < 0.01, 'inserted image keeps the 2:1 aspect (' + (o && o.w + 'x' + o.h) + ')');
  // select and resize with the corner handle: aspect must stay 2:1
  await ev(() => { WB.app.board.view = { x: 0, y: 0, z: 1 }; WB.app.sel = [WB.app.board.objs[0]]; WB.app.board.objs[0].x = 300; WB.app.board.objs[0].y = 300; WB.app.draw && WB.app.draw(); WB.app.histReset(); });
  const cr = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const b = await ev(() => { const o = WB.app.board.objs[0]; return { x: o.x, y: o.y, w: o.w, h: o.h }; });
  await pg.mouse.move(cr.x + b.x + b.w, cr.y + b.y + b.h); await pg.mouse.down(); await pg.mouse.move(cr.x + b.x + b.w + 103, cr.y + b.y + b.h + 3, { steps: 6 }); await pg.mouse.up(); await sleep(100);
  const o2 = await ev(() => WB.app.board.objs[0]); ok(o2.w > b.w + 60 && Math.abs(o2.w / o2.h - 2) < 0.01, 'resizing an image keeps its aspect (' + Math.round(o2.w) + 'x' + Math.round(o2.h) + ')');
  await ev(() => WB.app.undo()); ok(await ev((w) => WB.app.board.objs[0].w === w, b.w), 'undo restores the image size');
  // drag
  await pg.mouse.move(cr.x + b.x + 20, cr.y + b.y + 20); await pg.mouse.down(); await pg.mouse.move(cr.x + b.x + 120, cr.y + b.y + 70, { steps: 6 }); await pg.mouse.up(); await sleep(100);
  const o3 = await ev(() => WB.app.board.objs[0]); ok(Math.abs(o3.x - (b.x + 100)) < 3 && Math.abs(o3.y - (b.y + 50)) < 3, 'dragging an image moves it by the pointer delta');
  // save + reload keeps image
  await ev(() => WB.app.saveNow()); await pg.reload(); await pg.waitForSelector('body[data-ready]'); await sleep(300); await pg.click('.card'); await pg.waitForSelector('#board');
  ok(await ev(() => WB.app.board.objs.some(o => o.t === 'image' && o.src.startsWith('data:image'))), 'image survives save and reload');
  // gallery keyboard: card is focusable and Enter opens it
  await pg.click('#bHome'); await pg.waitForSelector('.card'); await sleep(200);
  await pg.focus('.card'); ok(await ev(() => document.activeElement.classList.contains('card')), 'gallery card can take keyboard focus');
  await pg.keyboard.press('Enter'); await pg.waitForSelector('#board', { timeout: 3000 }).catch(() => {}); ok(!!(await pg.$('#board')), 'Enter on a focused card opens the board');
  await pg.click('#bHome'); await pg.waitForSelector('.card'); await sleep(200); await pg.focus('.card'); await pg.keyboard.press('Space'); await sleep(300); ok(!!(await pg.$('#board')), 'Space on a focused card opens the board');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors).slice(0, 200));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
