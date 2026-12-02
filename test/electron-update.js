// Real Electron: the update bridge over IPC against a local mock of the GitHub Releases API (test hook, ignored when packaged).
// Also confirms the page itself still cannot reach the network. Usage: xvfb-run -a node test/electron-update.js
const puppeteer = require('puppeteer-core'), { spawn } = require('child_process'), http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const electron = require('electron'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', m); }; const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const payload = crypto.randomBytes(200000), sha = crypto.createHash('sha256').update(payload).digest('hex'); let apiHits = 0, wrong = false;
  const srv = http.createServer((q, s) => { if (q.url === '/repos/AbdulRahman-Whale/WhiteBoard_Clone/releases/latest') { apiHits++; s.writeHead(200); return s.end(JSON.stringify({ tag_name: 'v9.0.0', html_url: 'x', body: 'n', assets: [{ name: 'Whiteboard-Setup-9.0.0.exe', browser_download_url: 'http://127.0.0.1:' + srv.address().port + '/f', size: payload.length, digest: wrong ? 'sha256:' + '1'.repeat(64) : 'sha256:' + sha }] })); } if (q.url === '/f') { s.writeHead(200, { 'Content-Length': payload.length }); return s.end(payload); } s.writeHead(404); s.end(); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const udata = fs.mkdtempSync('/tmp/wbup-');
  const p = spawn(electron, ['--no-sandbox', '--disable-gpu', '--remote-debugging-port=9344', '--user-data-dir=' + udata, path.join(__dirname, '..')], { env: Object.assign({}, process.env, { WB_TEST_UPDATE_API: 'http://127.0.0.1:' + srv.address().port, WB_TEST_UPDATE_PLATFORM: 'win32' }), stdio: 'ignore' });
  let br; for (let i = 0; i < 40; i++) { try { br = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9344', defaultViewport: null }); break; } catch (e) { await sleep(500); } }
  const pg = (await br.pages()).find(x => x.url().startsWith('app://local/')) || (await br.pages())[0]; await pg.waitForSelector('body[data-ready]');
  ok(await pg.evaluate(async () => (await nativeStore.updateInfo()).version === '1.2.5'), 'app reports version 1.2.5 from package.json via IPC');
  const r = await pg.evaluate(() => nativeStore.checkUpdate()); ok(r.status === 'available' && r.version === '9.0.0' && r.asset.sha256, 'real main process: update check against the mock API finds 9.0.0');
  await pg.waitForSelector('#updateModal', { timeout: 12000 }).catch(() => { }); ok(await pg.evaluate(() => !!document.querySelector('#updateModal')), 'the automatic check at start opened the "Update available" prompt in the real window');
  await pg.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/update-electron.png' : '/tmp/al/update-electron.png' });
  let prog = 0; await pg.evaluate(() => { window.__g = 0; nativeStore.onUpdateProgress((g) => { window.__g = g; }); });
  const d = await pg.evaluate(() => nativeStore.downloadUpdate()); ok(d.verified && d.sha256 === sha, 'download through IPC verified against the release digest'); ok(await pg.evaluate(() => window.__g) === payload.length, 'progress events reached the page');
  const f = path.join(require('os').tmpdir(), 'whiteboard-update', 'Whiteboard-Setup-9.0.0.exe'); ok(fs.existsSync(f) && fs.statSync(f).size === payload.length, 'installer file saved in the temp update folder');
  const ins = await pg.evaluate(() => nativeStore.installUpdate()); ok(ins.launched === false && ins.path === f, 'install step under test hook returns the path and does not run anything');
  wrong = true; await pg.evaluate(() => nativeStore.checkUpdate()); const bad = await pg.evaluate(() => nativeStore.downloadUpdate().then(() => 'ok', (e) => String(e.message))); ok(/Checksum/.test(bad), 'wrong digest is refused in the real app');
  const net = await pg.evaluate(async () => { try { await fetch('https://api.github.com/'); return 'reached'; } catch (e) { return 'blocked'; } }); ok(net === 'blocked', 'the page itself still cannot reach GitHub or any site (only the main-process update check can)');
  ok(await pg.evaluate(() => typeof require === 'undefined' && !Object.keys(nativeStore).some(k => /path|url|repo$/i.test(k))), 'renderer has no Node, and the bridge exposes no way to choose a URL or file path');
  ok(apiHits >= 1, 'mock API was hit ' + apiHits + ' times');
  await br.disconnect(); p.kill('SIGINT'); await sleep(1500); p.kill(); srv.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
