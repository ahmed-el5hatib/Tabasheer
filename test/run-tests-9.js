/* Suite 9: hover and pressed states exist and differ from rest, keyboard reaches flyout items. */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8209; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof9-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 720 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  const bg = (sel) => ev((s) => { const e = document.querySelector(s); const c = getComputedStyle(e); return c.backgroundColor + '|' + c.boxShadow + '|' + (e.querySelector('svg') ? getComputedStyle(e.querySelector('svg')).transform : ''); }, sel);
  const states = async (sel, name) => {
    await pg.mouse.move(2, 2); await sleep(120); const rest = await bg(sel);
    const el = await pg.$(sel); const b = await el.boundingBox(); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await sleep(250); const hov = await bg(sel);
    await pg.mouse.down(); await sleep(250); const act = await bg(sel); await pg.mouse.move(2, 2); await pg.mouse.up(); await sleep(100);
    ok(rest !== hov, name + ': hover differs from rest'); ok(hov !== act, name + ': pressed differs from hover');
  };
  await states('#newBoard', 'gallery New board tile');
  await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(300);
  await states('#bHome', 'editor Home button');
  await states('#tNote', 'toolbar Notes button'); await ev(() => WB.app.setTool('select')); /* toolbar buttons now act on press, so the press in states() opened the flyout */ await sleep(100);
  await pg.focus('#tNote'); await pg.keyboard.press('Enter'); await sleep(150);
  const items = await ev(() => document.querySelectorAll('.flyout button').length);
  await sleep(50); const inFly = await ev(() => !!document.activeElement.closest('.flyout'));
  ok(items > 0, 'Notes flyout has ' + items + ' buttons'); ok(inFly, 'Tab moves focus into the flyout');
  await pg.keyboard.press('Escape'); await sleep(100); ok(await ev(() => !document.querySelector('.flyout')), 'Escape closes the flyout from inside it'); ok(await ev(() => document.activeElement.id === 'tNote'), 'focus returns to the Notes button after Escape');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
