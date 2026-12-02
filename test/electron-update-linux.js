// Real Electron, Linux update path: against a mock GitHub Releases API the app must report the newer release, offer the
// release page (never a download), open it through the main-process bridge, and refuse update:download. Usage: xvfb-run -a node test/electron-update-linux.js
const puppeteer = require('puppeteer-core'), { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const electron = require('electron'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); }; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const pageUrl = 'https://github.com/AbdulRahman-Whale/WhiteBoard_Clone/releases/tag/v9.0.0';
  const srv = http.createServer((q, s) => {
    if (q.url === '/repos/AbdulRahman-Whale/WhiteBoard_Clone/releases/latest') {
      s.writeHead(200); return s.end(JSON.stringify({
        tag_name: 'v9.0.0', html_url: pageUrl, body: 'Linux and Windows',
        assets: [
          { name: 'Whiteboard-Setup-9.0.0.exe', browser_download_url: pageUrl + '/x', size: 10, digest: null },
          { name: 'Whiteboard-9.0.0.AppImage', browser_download_url: pageUrl + '/a', size: 100, digest: null },
          { name: 'whiteboard-offline_9.0.0_amd64.deb', browser_download_url: pageUrl + '/d', size: 100, digest: null }
        ]
      }));
    }
    s.writeHead(404); s.end();
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const udata = fs.mkdtempSync('/tmp/wbupl-');
  const p = spawn(electron, ['--no-sandbox', '--disable-gpu', '--remote-debugging-port=9345', '--user-data-dir=' + udata, path.join(__dirname, '..')], { env: Object.assign({}, process.env, { WB_TEST_UPDATE_API: 'http://127.0.0.1:' + srv.address().port, WB_TEST_UPDATE_PLATFORM: 'linux' }), stdio: 'ignore' });
  let br; for (let i = 0; i < 40; i++) { try { br = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9345', defaultViewport: null }); break; } catch (e) { await sleep(500); } }
  const pg = (await br.pages()).find(x => x.url().startsWith('app://local/')) || (await br.pages())[0]; await pg.waitForSelector('body[data-ready]');
  ok(await pg.evaluate(async () => (await nativeStore.updateInfo()).repo === 'AbdulRahman-Whale/WhiteBoard_Clone'), 'app reports the WhiteBoard_Clone repository');
  const r = await pg.evaluate(() => nativeStore.checkUpdate());
  ok(r.status === 'available' && r.openInBrowser === true && r.asset === null && r.page === pageUrl, 'linux check: newer release reported as open-the-page, no downloadable asset');
  ok(Array.isArray(r.downloads) && r.downloads.length === 2 && r.downloads.some(d => /\.AppImage$/.test(d.name)) && r.downloads.some(d => /\.deb$/.test(d.name)) && !r.downloads.some(d => /\.exe$/.test(d.name)), 'linux check: AppImage and deb listed, the Windows exe is not');
  await pg.waitForSelector('#updateModal', { timeout: 12000 }).catch(() => { });
  const btns = await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].map(b => b.textContent).join());
  ok(btns === 'Later,Open download page', 'real window: the prompt offers "Open download page", not "Update now"');
  await pg.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/update-linux-electron.png' : '/tmp/al/update-linux-electron.png' });
  const d = await pg.evaluate(() => nativeStore.downloadUpdate().then(() => 'ok', (e) => String(e.message)));
  ok(/opens the release page/.test(d), 'update:download is refused on the linux path');
  const ins = await pg.evaluate(() => nativeStore.installUpdate().then(() => 'ok', (e) => String(e.message)));
  ok(/Nothing downloaded/.test(ins), 'update:install still refuses: nothing was downloaded');
  const op = await pg.evaluate(() => nativeStore.openUpdatePage());
  ok(op.opened === false && op.url === pageUrl, 'open-page bridge returns the exact release page URL (test hook opens nothing)');
  await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].find(b => b.textContent === 'Open download page').click()); await sleep(800);
  ok(await pg.evaluate(() => /opened in your browser/.test((document.querySelector('#updateModal .upd-status') || {}).textContent || '')), 'clicking Open download page confirms in the modal that the release page was opened');
  await br.disconnect(); p.kill('SIGINT'); await sleep(1500); p.kill(); srv.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
