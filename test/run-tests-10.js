/* Suite 10: PDF import edge cases (rotated, huge, encrypted, corrupt). Needs /tmp/p-rot.pdf, p-big.pdf, p-enc.pdf, p-bad.pdf (made by the test runner script). */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8210; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const f of ['p-rot', 'p-big', 'p-enc', 'p-bad']) if (!fs.existsSync('/tmp/' + f + '.pdf')) { console.log('SKIP missing /tmp/' + f + '.pdf'); process.exit(3); }
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof10-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const logs = []; const pg = await br.newPage(); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(300);
  const n = () => ev(() => WB.app.board.objs.length); const toast = () => ev(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join('|'));
  // rotated 2-page wide PDF
  await (await pg.$('#fileDoc')).uploadFile('/tmp/p-rot.pdf'); await pg.waitForSelector('#pdfInsert'); await sleep(400); await pg.click('#pdfInsert'); await sleep(1200);
  const imgs = await ev(() => WB.app.board.objs.filter(o => o.t === 'image').map(o => ({ w: o.w, h: o.h })));
  ok(imgs.length === 2, 'rotated PDF imports 2 pages'); { /* source: 600x300 pt landscape page with /Rotate 90 -> displayed 300x600, aspect 0.5 */ const asp = imgs[0].w / imgs[0].h; ok(Math.abs(asp - 0.5) < 0.01, 'rotated page displays at source aspect 300:600 = 0.5 (got ' + asp.toFixed(3) + ')'); }
  // huge page
  const n1 = await n(); await (await pg.$('#fileDoc')).uploadFile('/tmp/p-big.pdf'); await sleep(2500);
  const big = await ev(() => { const o = WB.app.board.objs.filter(o => o.t === 'image').pop(); return o && { w: o.w, h: o.h, len: o.src.length }; });
  ok(await n() === n1 + 1 && big && big.h > big.w, 'A0-size page imports as one image (' + (big && Math.round(big.w) + 'x' + Math.round(big.h)) + ', ' + (big && Math.round(big.len / 1024)) + ' KB)');
  { const o = await ev(() => WB.app.board.objs.filter(o => o.t === 'image').pop()); const asp = o.w / o.h; ok(Math.abs(asp - 2384 / 3370) < 0.01, 'A0 page keeps source aspect 2384:3370 (got ' + asp.toFixed(3) + ')');
    const px = await ev(() => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.src = WB.app.board.objs.filter(o => o.t === 'image').pop().src; })); ok(Math.max(px[0], px[1]) <= 3000 && Math.max(px[0], px[1]) >= 2900, 'raster is capped at 3000 px on the long side (' + px.join('x') + ')');
    /* annotate on the large page at zoom 300% and make sure ink lands in page coordinates */
    await ev((id) => { const o = WB.app.board.objs.filter(o => o.t === 'image').pop(); WB.app.board.view = { x: 100 - o.x * 3, y: 100 - o.y * 3, z: 3 }; WB.app.enhance = false; WB.app.setTool('ink'); }, 0);
    const cr = await ev(() => { const r = document.getElementById('board').getBoundingClientRect(); return { x: r.x, y: r.y }; });
    await pg.mouse.move(cr.x + 400, cr.y + 300); await pg.mouse.down(); await pg.mouse.move(cr.x + 700, cr.y + 420, { steps: 10 }); await pg.mouse.up(); await sleep(150);
    const st = await ev(() => WB.app.board.objs.filter(o => o.t === 'stroke').pop()); const v = await ev(() => WB.app.board.view);
    ok(st && Math.abs(st.pts[0][0] - (400 - v.x) / 3) < 2, 'ink drawn at 300% zoom over the large page lands at the right world position'); await ev(() => WB.app.setTool('select')); }
  // encrypted: cancel, wrong password, retry, success (password is 'userpw')
  const n2 = await n(); const typePw = async (v) => { await pg.waitForSelector('#pdfPw'); await pg.type('#pdfPw', v); };
  await (await pg.$('#fileDoc')).uploadFile('/tmp/p-enc.pdf'); await typePw('x'); await pg.keyboard.press('Escape'); await sleep(600);
  ok(await n() === n2 && !(await pg.$('#pdfPw')), 'cancelling the password prompt adds nothing and closes it');
  await (await pg.$('#fileDoc')).uploadFile('/tmp/p-enc.pdf'); await typePw('wrong'); await pg.click('#pdfPwOk'); await sleep(700);
  ok(await ev(() => /Incorrect/.test((document.getElementById('pdfPwErr') || {}).textContent || '')), 'wrong password shows "Incorrect password" and asks again');
  await pg.$eval('#pdfPw', (e) => { e.value = ''; }); await pg.type('#pdfPw', 'userpw'); await pg.click('#pdfPwOk'); await sleep(2500);
  ok(await n() === n2 + 1, 'correct password after a wrong one imports the page');
  const stored = await ev(() => JSON.stringify(localStorage) + JSON.stringify(WB.app.data || {}));
  ok(!stored.includes('userpw') && !stored.includes('ownerpw'), 'password is not persisted in storage or board data');
  ok(!logs.some(l => /userpw|wrong/.test(l)), 'password is not written to the console');
  const n3 = await n(); await (await pg.$('#fileDoc')).uploadFile('/tmp/p-enc.pdf'); await typePw('wrong'); await pg.click('#pdfPwCancel'); await sleep(600);
  ok(await n() === n3 && !(await pg.$('#pdfPw')), 'cancel after a wrong attempt also leaves the board unchanged');
  // corrupt
  await (await pg.$('#fileDoc')).uploadFile('/tmp/p-bad.pdf'); await sleep(1500);
  ok(await n() === n3 && /PDF/i.test(await toast()), 'corrupt PDF gives a message and adds nothing (' + await toast() + ')');
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors).slice(0, 200));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
