/* Suite 12: gallery header (Present now picker), dense generated gallery, thumbnails, layout at the reference viewport. */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const serve = require('./serve');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome'; const PORT = 8212; const URL = 'http://127.0.0.1:' + PORT + '/';
let pass = 0, fail = 0; const errors = []; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = await serve(PORT); const prof = fs.mkdtempSync('/tmp/wbprof12-');
  const br = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + prof], defaultViewport: { width: 1280, height: 702, deviceScaleFactor: 1.25 } });
  const pg = await br.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(URL); await pg.waitForSelector('body[data-ready]');
  const ev = (f, ...a) => pg.evaluate(f, ...a);
  await pg.click('#galPresent'); await sleep(150);
  ok(await ev(() => /no whiteboards yet/i.test(document.querySelector('.modal').textContent)), 'Present now with no boards says so');
  await pg.keyboard.press('Escape'); await sleep(100); ok(!(await pg.$('.modal')), 'Escape closes the Present picker');
  await ev(() => { const S = WB.app, cols = ['#e81123', '#0063b1', '#00a651', '#f26522', '#5c2d91']; for (let k = 0; k < 9; k++) { const b = WB.newBoard('Generated board ' + (k + 1)); b.edited = Date.now() - k * 172800000; for (let i = 0; i < 14; i++) { const pts = []; for (let j = 0; j < 25; j++) pts.push([(i * 53) % 700 + j * 12, (i * 71) % 400 + Math.sin(j / 3 + i) * 40 + j * 3, 1]); b.objs.push({ id: WB.uid(), t: 'stroke', color: cols[(i + k) % 5], w: 6, pts }); } S.data.boards[b.id] = b; S.data.order.push(b.id); } S.saveNow(); });
  await pg.reload(); await pg.waitForSelector('.card'); await sleep(600);
  const m = await ev(() => { const g = document.querySelector('.gallery'), t = document.querySelector('.tile-new').getBoundingClientRect(), c = document.querySelectorAll('.card'), r0 = c[0].getBoundingClientRect(); return { cards: c.length, thumbs: [...document.querySelectorAll('.thumb')].filter(e => e.style.backgroundImage.includes('data:image')).length, scroll: g.scrollHeight > g.clientHeight, tw: t.width, th: t.height, cw: r0.width, ch: r0.height, cols: new Set([...c].map(e => Math.round(e.getBoundingClientRect().left))).size, overflowX: g.scrollWidth > g.clientWidth }; });
  ok(m.cards === 9 && m.thumbs === 9, 'all 9 generated boards show a generated thumbnail (' + m.thumbs + ')');
  ok(m.tw === 246 && m.th === 192 && m.cw === 246 && m.ch === 192, 'tile and cards are 246x192 css px (= 307x240 device px at 125%, matching the reference at the same pixel scale)');
  ok(m.cols === 3 || m.cols === 4, 'cards flow in ' + m.cols + ' columns at 1280 px wide'); ok(m.scroll && !m.overflowX, 'gallery scrolls vertically only');
  await pg.click('#galPresent'); await sleep(150); const items = await ev(() => document.querySelectorAll('.modal .mi').length); ok(items === 9, 'Present picker lists all 9 boards');
  await pg.click('.modal .mi:nth-child(3)'); await pg.waitForSelector('#board', { timeout: 3000 }); ok(await ev(() => WB.app.board.name === 'Generated board 3'), 'choosing a board opens that board (' + await ev(() => WB.app.board.name) + ')');
  ok(errors.length === 0, 'no console errors ' + JSON.stringify(errors).slice(0, 200));
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); await br.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
