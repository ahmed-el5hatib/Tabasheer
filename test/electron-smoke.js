/* Electron runtime smoke test: launches the real app, draws, closes, relaunches, verifies disk persistence via IPC.
   Usage (Linux): xvfb-run -a node test/electron-smoke.js     (needs: npm i electron puppeteer-core) */
const puppeteer = require('puppeteer-core'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const electron = require('electron'); const SHOTS = process.env.SHOTS || path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const udata = fs.mkdtempSync('/tmp/wbel-'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); };
const dl = fs.mkdtempSync('/tmp/wbdl-'); process.env.WB_TEST_DOWNLOAD_DIR = dl; const netlogs = []; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function run(port, fn) {
  const p = spawn(electron, ['--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + udata, '--log-net-log=' + (netlogs[netlogs.push('/tmp/wbnet-' + port + '.json') - 1]), '--net-log-capture-mode=Everything', path.join(__dirname, '..')], { stdio: 'ignore' });
  let br; for (let i = 0; i < 40; i++) { try { br = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + port, defaultViewport: null }); break; } catch (e) { await sleep(500); } }
  if (!br) { p.kill(); throw new Error('could not attach to electron'); }
  const pages = await br.pages(); const pg = pages.find(x => x.url().startsWith('app://local/')) || pages[0];
  await pg.waitForSelector('body[data-ready]'); try { await fn(pg); } finally { await br.disconnect(); await new Promise((res) => { p.once('exit', res); p.kill('SIGINT'); setTimeout(() => { p.kill(); res(); }, 6000); }); await sleep(500); }
}
(async () => {
  await run(9333, async (pg) => {
    ok(await pg.evaluate(() => typeof window.nativeStore === 'object'), 'preload exposes nativeStore IPC bridge');
    await pg.setViewport({ width: 1280, height: 800 });
    ok(pg.url() === 'app://local/index.html', 'UI is served from the app:// protocol (' + pg.url() + ')');
    ok(await pg.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'), 'renderer has no Node access (nodeIntegration off, sandbox on)');
    const sec = await pg.evaluate(async () => {
      const get = async (u) => { try { const r = await fetch(u); return r.status; } catch (e) { return 'blocked'; } };
      let win = 'x'; try { win = window.open('https://example.com') === null ? 'denied' : 'opened'; } catch (e) { win = 'denied'; }
      return { trav: await get('app://local/../main.js'), trav2: await get('app://local/%2e%2e/main.js'), ok: await get('app://local/style.css'), file: await get('file:///etc/passwd'), net: await get('https://example.com/'), win };
    });
    ok(sec.ok === 200, 'app:// serves files inside src (style.css 200)');
    ok(sec.trav !== 200 && sec.trav2 !== 200, 'app:// path traversal to ../main.js is not served (' + sec.trav + '/' + sec.trav2 + ')');
    ok(sec.file === 'blocked' && sec.net === 'blocked', 'renderer cannot fetch file:// or the internet (CSP)');
    ok(sec.win === 'denied', 'window.open is denied');
    await pg.click('#newBoard'); await pg.waitForSelector('#board');
    console.log('versions', JSON.stringify(await pg.evaluate(() => navigator.userAgent)));
    await pg.evaluate(() => { WB.app.setTool('ink'); });
    const r = await pg.evaluate(() => { const b = document.getElementById('board').getBoundingClientRect(); return { x: b.x, y: b.y }; });
    await pg.mouse.move(r.x + 400, r.y + 300); await pg.mouse.down(); await pg.mouse.move(r.x + 600, r.y + 380, { steps: 8 }); await pg.mouse.up();
    await pg.screenshot({ path: path.join(SHOTS, 'electron-1-drawn.png') });
    await pg.evaluate(() => WB.app.renameBoard('Electron Board'));
    await pg.evaluate(() => WB.app.saveNow());
    ok(fs.existsSync(path.join(udata, 'boards.json')), 'boards.json written to userData by main process');
  });
  await run(9334, async (pg) => {
    ok(await pg.evaluate(() => document.querySelectorAll('.card').length === 1), 'after full app restart the board is listed');
    await pg.click('.card'); await pg.waitForSelector('#board');
    ok(await pg.evaluate(() => WB.app.board.name === 'Electron Board' && WB.app.board.objs.length === 1 && WB.app.board.objs[0].t === 'stroke'), 'stroke + name restored from disk after restart');
    await pg.screenshot({ path: path.join(SHOTS, 'electron-2-restored.png') });
    // PDF import inside real Electron (pdf.js worker under file:// + CSP)
    const pdf = await pg.evaluate(() => null); const fsx = require('fs'); fsx.writeFileSync('/tmp/wbel.pdf', fs.readFileSync('/tmp/wbtest.pdf'));
    await (await pg.$('#fileDoc')).uploadFile('/tmp/wbel.pdf'); await pg.waitForSelector('#pdfInsert'); await new Promise(r => setTimeout(r, 300)); await pg.click('#pdfInsert');
    for (let i = 0; i < 40 && (await pg.evaluate(() => WB.app.board.objs.length)) < 3; i++) await sleep(250);
    ok(await pg.evaluate(() => WB.app.board.objs.filter(o => o.t === 'image').length === 2), 'PDF import works in Electron 45 with PDF.js 6 worker over app:// (2 page images)');
    await pg.evaluate(() => WB.app.saveNow()); await pg.evaluate(() => WB.app.saveNow());
    ok(fs.existsSync(path.join(udata, 'boards.json.bak')), 'previous version kept as boards.json.bak');
    // export download inside real Electron: menu click -> anchor download -> file on disk (Save As dialog skipped by the test hook)
    const cp = require('child_process');
    for (const [label, ext] of [['Export as PDF', '.pdf'], ['Export as image (PNG)', '.png']]) {
      await pg.evaluate(() => { document.body.click(); }); await sleep(200);
      await pg.click('#bSettings'); await sleep(300);
      await pg.evaluate(() => [...document.querySelectorAll('#menu .mi')].find(b => /^Export/.test(b.textContent.trim())).click()); await sleep(300);
      await pg.evaluate((l) => [...document.querySelectorAll('#menu .mi')].find(b => b.textContent.trim() === l).click(), label);
      let f = null; for (let i = 0; i < 40 && !f; i++) { await sleep(250); f = fs.readdirSync(dl).find(x => x.endsWith(ext) && !x.endsWith('.crdownload')); }
      ok(!!f, label + ' in real Electron wrote a file: ' + f);
      if (f && ext === '.pdf') {
        const full = path.join(dl, f), buf = fs.readFileSync(full); const info = cp.spawnSync('pdfinfo', [full], { encoding: 'utf8' });
        ok(buf.slice(0, 5).toString() === '%PDF-' && buf.slice(-6).toString().includes('%%EOF'), 'Electron PDF export is a complete PDF file (' + buf.length + ' bytes)');
        ok(/Pages:\s+1/.test(info.stdout) && /A4/.test(info.stdout), 'pdfinfo reads the Electron export: ' + (info.stdout.match(/Page size:.*/) || [''])[0].trim());
        cp.execFileSync('pdftoppm', ['-r', '60', '-png', full, path.join(dl, 'page')]);
        const png = fs.readdirSync(dl).find(x => x.startsWith('page') && x.endsWith('.png'));
        const nonwhite = cp.spawnSync('python3', ['-c', 'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("L");print(sum(1 for p in im.getdata() if p<250))', path.join(dl, png)], { encoding: 'utf8' }).stdout.trim();
        ok(Number(nonwhite) > 500, 'rendered Electron PDF page has content (' + nonwhite + ' non-white px)');
        fs.copyFileSync(path.join(dl, png), '/tmp/electron-pdf-page.png'); fs.copyFileSync(full, '/tmp/electron-export.pdf');
      }
      if (f && ext === '.png') ok(fs.readFileSync(path.join(dl, f)).slice(1, 4).toString() === 'PNG', 'Electron PNG export is a PNG file');
    }
  });
  fs.writeFileSync(path.join(udata, 'boards.json'), '{ this is corrupt');
  await run(9335, async (pg) => {
    ok(await pg.evaluate(() => document.querySelectorAll('.card').length === 1), 'corrupt boards.json: board recovered from .bak');
    ok(fs.readdirSync(udata).some(f => f.startsWith('boards.json.corrupt-')), 'corrupt file preserved as boards.json.corrupt-*');
    await pg.click('.card'); await pg.waitForSelector('#board');
    ok(await pg.evaluate(() => WB.app.board.objs.length === 3), 'recovered board has all 3 objects');
  });
  { // network audit: every attempt Chromium's network stack made in all runs (normal use incl. PDF import, save, restart)
    const bad = new Set(); let events = 0;
    for (const f of netlogs) { let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { bad.add('unreadable netlog ' + f); continue; }
      for (const e of d.events) { events++; const p = e.params || {}; const v = String(p.url || p.host || p.address || p.hostname || ''); if (v && !/^(127\.0\.0\.1|\[::1\]|localhost)(:|$)/.test(v) && !/^(app|data|blob):/.test(v)) bad.add(v); } }
    ok(bad.size === 0, 'network audit: zero URL/DNS/socket attempts beyond localhost in ' + netlogs.length + ' real runs (' + events + ' net-log events) ' + JSON.stringify([...bad].slice(0, 5)));
  }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
