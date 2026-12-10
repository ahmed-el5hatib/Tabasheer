// Updater + release script: version compare, GitHub Releases API handling against a local mock, download checks (size, sha256),
// blocked hosts, publish script (dry run, real push to a local bare repo with a stand-in gh), and the in-app update UI with a stubbed bridge.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const U = require('../updater.js'), P = require('../scripts/publish-release.js');
/* the release tooling names the Setup exe and the source zip after the package version, so the fixtures follow it instead of pinning one */
const VER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version, VRE = VER.replace(/\./g, '\\.');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  // ---- version compare
  ok(U.compareVersions('v1.2.0', '1.1.1') > 0 && U.compareVersions('1.1.1', 'v1.1.1') === 0 && U.compareVersions('1.1.9', '1.2.0') < 0 && U.compareVersions('1.10.0', '1.9.0') > 0, 'versions compare numerically (1.10.0 > 1.9.0)');
  ok(U.compareVersions('1.2.0-rc.1', '1.2.0') < 0 && Number.isNaN(U.compareVersions('latest', '1.0.0')), 'pre-release is older than final; non-version tags are rejected');
  ok(U.configRepo({ repo: 'AbdulRahman-Whale/WhiteBoard_Clone' }) === 'AbdulRahman-Whale/WhiteBoard_Clone', 'repo from update-config.json');
  let bad = false; try { U.configRepo({ repo: 'x; rm -rf /' }); } catch (e) { bad = true; } ok(bad, 'malformed repo in config is rejected');
  const cfgFile = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'update-config.json'), 'utf8'));
  /* the same test ships in both repositories, which point their updater at different remotes, so compare with this checkout's origin instead of a fixed slug */
  const originSlug = (() => { try { const u = cp.execSync('git config --get remote.origin.url', { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).trim(); const m = /github\.com[:/]([^/]+)\/([^/.]+)/.exec(u); return m ? m[1] + '/' + m[2] : ''; } catch (e) { return ''; } })();
  ok(/^[\w.-]+\/[\w.-]+$/.test(String(cfgFile.repo || '')) && (!originSlug || cfgFile.repo === originSlug) && cfgFile.platforms && cfgFile.platforms.linux && cfgFile.platforms.linux.openReleasePage === true, 'shipped config points at this repository (' + cfgFile.repo + ', origin ' + (originSlug || 'unknown') + '), with a Linux entry that opens the release page');
  ok(/^\d+\.\d+\.\d+$/.test(VER), 'package version is a release version: ' + VER);

  // ---- mock GitHub
  const payload = crypto.randomBytes(300000), sha = crypto.createHash('sha256').update(payload).digest('hex');
  let mode = 'available', hits = [];
  const srv = http.createServer((req, res) => {
    hits.push(req.url); const base = 'http://127.0.0.1:' + srv.address().port;
    if (req.url === '/dl/Whiteboard-Setup-9.9.9.exe') { res.writeHead(mode === 'trunc' ? 200 : 200, { 'Content-Length': payload.length }); return res.end(mode === 'trunc' ? payload.subarray(0, 1000) : payload); }
    if (req.url === '/redir') { res.writeHead(302, { Location: '/dl/Whiteboard-Setup-9.9.9.exe' }); return res.end(); }
    if (req.url === '/repos/o/r/releases/latest') {
      if (mode === 'none') { res.writeHead(404); return res.end('{}'); }
      if (mode === 'err') { res.writeHead(500); return res.end('x'); }
      const tag = mode === 'current' ? 'v1.2.4' : mode === 'badtag' ? 'nightly' : 'v9.9.9';
      const rel = { tag_name: tag, draft: mode === 'draft', prerelease: mode === 'pre', html_url: 'https://github.com/o/r/releases/tag/' + tag, body: 'Notes here', assets: mode === 'noasset' ? [] : [{ name: 'Whiteboard-Setup-9.9.9.exe', browser_download_url: base + '/redir', size: payload.length, digest: mode === 'nodigest' ? null : (mode === 'wrongdigest' ? 'sha256:' + '0'.repeat(64) : 'sha256:' + sha) }] };
      if (mode === 'linuxassets') rel.assets.push({ name: 'Whiteboard-9.9.9.AppImage', browser_download_url: base + '/dl/Whiteboard-9.9.9.AppImage', size: 100, digest: null }, { name: 'whiteboard-offline_9.9.9_amd64.deb', browser_download_url: base + '/dl/whiteboard-offline_9.9.9_amd64.deb', size: 100, digest: null });
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(rel));
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const T = { https: http, test: true, apiBase: 'http://127.0.0.1:' + srv.address().port }, cfg = { repo: 'o/r' };
  const chk = async (m) => { mode = m; return U.checkForUpdate('1.2.4', cfg, T); };
  let r = await chk('available'); ok(r.status === 'available' && r.version === '9.9.9' && r.asset.name === 'Whiteboard-Setup-9.9.9.exe' && r.asset.sha256 === sha && r.notes === 'Notes here', 'newer release is reported with asset, size, sha256 and notes');
  r = await chk('current'); ok(r.status === 'current', 'same version: current');
  r = await chk('none'); ok(r.status === 'none', 'no release yet (404): reported calmly, no error');
  r = await chk('draft'); ok(r.status === 'none', 'draft release ignored'); r = await chk('pre'); ok(r.status === 'none', 'pre-release ignored');
  r = await chk('badtag'); ok(r.status === 'error', 'non-version tag: error message, no crash');
  r = await chk('err'); ok(r.status === 'error' && /500/.test(r.message), 'GitHub 500: error status');
  r = await chk('noasset'); ok(r.status === 'available' && r.asset === null, 'release without Setup file: available but no asset (UI shows the page hint)');
  r = await chk('nodigest'); ok(r.status === 'available' && r.asset.sha256 === null && /SHA-256/.test(r.problem), 'release whose asset has no SHA-256: flagged, not installable');
  // ---- Linux platform entry: open the release page, never download
  mode = 'available';
  const linuxCfg = { repo: 'o/r', platforms: { linux: { assetPattern: '\\.(AppImage|deb)$', openReleasePage: true } } };
  const TL = Object.assign({ platform: 'linux' }, T);
  r = await U.checkForUpdate('1.2.4', linuxCfg, TL); ok(r.status === 'available' && r.openInBrowser === true && r.asset === null && Array.isArray(r.downloads) && r.downloads.length === 0 && /Linux/.test(r.problem || ''), 'linux entry, release with only the exe: available, points at the page, no asset, explains there is no Linux download');
  r = await chk('linuxassets'); r = await U.checkForUpdate('1.2.4', linuxCfg, TL); ok(r.status === 'available' && r.openInBrowser === true && r.downloads.length === 2 && r.downloads.some((d) => /\.AppImage$/.test(d.name)) && r.downloads.some((d) => /\.deb$/.test(d.name)) && !r.problem && r.page === 'https://github.com/o/r/releases/tag/v9.9.9', 'linux entry, release with AppImage + deb: both listed as downloads, page is the release URL');
  r = await U.checkForUpdate('1.2.4', linuxCfg, Object.assign({ platform: 'win32' }, T)); ok(r.status === 'available' && !r.openInBrowser && r.asset && r.asset.name === 'Whiteboard-Setup-9.9.9.exe', 'same release as win32: Windows flow untouched (exact Setup exe, installable)');
  r = await U.checkForUpdate('1.2.4', cfg, TL); ok(r.status === 'available' && !r.openInBrowser && r.asset && r.asset.name === 'Whiteboard-Setup-9.9.9.exe', 'old config without "platforms" on Linux keeps the previous behaviour (backwards compatible)');
  r = await U.checkForUpdate('1.2.4', { repo: 'o/r', platforms: { linux: { openReleasePage: true } } }, TL); ok(r.status === 'available' && r.openInBrowser === true, 'linux entry without assetPattern falls back to AppImage/deb matching');
  const dead = await U.checkForUpdate('1.2.4', cfg, { https: http, test: true, apiBase: 'http://127.0.0.1:1' }); ok(dead.status === 'error', 'offline / unreachable: error status, no throw');
  const real = await U.checkForUpdate('1.2.4', cfg, { timeout: 500, https: { get: () => { throw new Error('should not be called'); } } }); ok(real.status === 'error', 'without the test flag a plain-http/mock host is refused (https + GitHub hosts only)');
  // ---- download
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wbupd-')); mode = 'available'; const asset = (await chk('available')).asset; let prog = 0;
  let d = await U.downloadAsset(asset, dir, Object.assign({ onProgress: (g) => { prog = g; } }, T)); ok(d.verified && d.sha256 === sha && fs.statSync(d.path).size === payload.length && prog === payload.length, 'download follows the redirect, size and sha256 verified, progress reported');
  fs.unlinkSync(d.path);
  let e0 = null; try { await U.downloadAsset(Object.assign({}, asset, { sha256: null }), dir, T); } catch (e) { e0 = e; } ok(e0 && /SHA-256/.test(e0.message) && !fs.existsSync(path.join(dir, asset.name)), 'download without a published SHA-256 is refused');
  mode = 'trunc'; let e1 = null; try { await U.downloadAsset(asset, dir, T); } catch (e) { e1 = e; } ok(e1 && !fs.existsSync(path.join(dir, asset.name)) && !fs.existsSync(path.join(dir, asset.name + '.part')), 'truncated download rejected, nothing left behind');
  mode = 'available'; let e2 = null; try { await U.downloadAsset(Object.assign({}, asset, { sha256: '0'.repeat(64) }), dir, T); } catch (e) { e2 = e; } ok(e2 && /Checksum/.test(e2.message) && !fs.existsSync(path.join(dir, asset.name)), 'checksum mismatch rejected, file deleted');
  let e3 = null; try { await U.downloadAsset({ name: '../evil.exe', url: asset.url }, dir, T); } catch (e) { e3 = e; } ok(!!e3, 'path-traversal asset name rejected');
  let e4 = null; try { await U.downloadAsset({ name: 'Whiteboard-Setup-1.0.0.sh', url: asset.url }, dir, T); } catch (e) { e4 = e; } ok(!!e4, 'non-exe asset rejected');
  srv.close();

  // ---- publish script
  ok(JSON.stringify(P.parseRepo('https://github.com/AbdulRahman-Whale/WhiteBoard_Clone.git')) === JSON.stringify({ owner: 'AbdulRahman-Whale', name: 'WhiteBoard_Clone', slug: 'AbdulRahman-Whale/WhiteBoard_Clone', url: 'https://github.com/AbdulRahman-Whale/WhiteBoard_Clone.git' }), 'repo URL (.git) parsed');
  ok(P.parseRepo('git@github.com:o/r.git').slug === 'o/r' && P.parseRepo('o/r').slug === 'o/r' && P.parseRepo('https://github.com/o/r/').slug === 'o/r' && !P.parseRepo('https://evil.example/o/r') && !P.parseRepo('') , 'other URL shapes parsed, foreign hosts and empty rejected');
  const files = P.listSource(path.join(__dirname, '..')); ok(files.length > 100 && !files.some((f) => /^(node_modules|dist|assets-original|test\/shots|scripts\/web-r)/.test(f) || /\.(exe|log)$/.test(f) || f === 'scripts/gen-webicons.py') && files.includes('updater.js') && files.includes('scripts/publish-release.js') && files.includes('src/app.js'), 'source list: ' + files.length + ' files, no node_modules / dist / captured reference data / exe / logs');
  // stand-in gh + local bare repo
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wbpub-')), sp = path.join(tmp, 'dir with space'); fs.mkdirSync(sp); const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin);
  const bare = path.join(tmp, 'remote.git'); cp.execSync('git init -q --bare -b main ' + bare); const seed = path.join(tmp, 'seed'); cp.execSync('git init -q -b main ' + seed + ' && cd ' + seed + ' && echo "# r" > README.md && mkdir notes && echo keep > notes/keep.txt && git add . && git -c user.name=a -c user.email=a@b commit -qm init && git push -q ' + bare + ' main');
  const log = path.join(tmp, 'gh.log'), made = path.join(tmp, 'made');
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\necho "$@" >> ${log}\ncase "$1 $2" in\n"auth status") [ -f ${tmp}/noauth ] && exit 1; exit 0;;\n"release view") [ -f ${made} ] && exit 0; exit 1;;\n"release create") cp "$5" ${tmp}/asset.zip; touch ${made}; echo "https://github.com/o/r/releases/tag/$3"; exit 0;;\nesac\nexit 0\n`, { mode: 0o755 });
  const setup = path.join(sp, 'Whiteboard-Setup-' + VER + '.exe'); fs.writeFileSync(setup, 'x');
  const env = Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, WB_TEST_CLONE_URL: bare, TMPDIR: sp }), script = path.join(__dirname, '..', 'scripts', 'publish-release.js');
  const sh = (a, input) => cp.spawnSync('node', [script, ...a], { env, encoding: 'utf8', input: input || '' });
  let o = sh(['o/r', '--dry-run', '--setup', setup]); const heads0 = cp.execSync('git --git-dir=' + bare + ' rev-parse main').toString();
  ok(o.status === 0 && /DRY RUN/.test(o.stdout) && cp.execSync('git --git-dir=' + bare + ' rev-parse main').toString() === heads0 && !fs.existsSync(made), 'dry run: plan printed, remote branch unchanged, no release created');
  o = sh(['o/r', '--setup', path.join(tmp, 'missing.exe')]); ok(o.status === 1 && /not found/.test(o.stderr), 'missing Setup file: clear error, exit 1');
  o = sh(['o/r', '--tag', 'v1.2', '--setup', setup]); ok(o.status === 1 && /Tag must/.test(o.stderr), 'bad tag format refused');
  o = sh(['https://evil.example/o/r', '--setup', setup]); ok(o.status === 1, 'non-GitHub URL refused');
  fs.writeFileSync(path.join(tmp, 'noauth'), ''); o = sh(['o/r', '--setup', setup]); ok(o.status === 3 && /gh auth login/.test(o.stderr) && cp.execSync('git --git-dir=' + bare + ' rev-parse main').toString() === heads0, 'not signed in: tells the user to run gh auth login, pushes nothing'); fs.unlinkSync(path.join(tmp, 'noauth'));
  o = sh(['o/r', '--setup', setup], 'no\n'); ok(o.status === 7 && /Cancelled/.test(o.stderr) && /overwritten/.test(o.stdout) && cp.execSync('git --git-dir=' + bare + ' rev-parse main').toString() === heads0 && !fs.existsSync(made), 'preview shown (new/overwritten/untouched counts); answering no changes nothing');
  o = sh(['o/r', '--setup', setup]); ok(o.status === 7, 'no --yes and no typed yes (empty stdin): cancelled');
  o = sh(['o/r', '--setup', setup], 'yes\n'); const gl = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
  ok(o.status === 0 && /Release created/.test(o.stdout), 'publish run succeeds after typing yes (' + (o.stderr || '').slice(0, 120) + ')');
  const chk2 = path.join(tmp, 'chk'); cp.execSync('git clone -q ' + bare + ' ' + chk2);
  ok(fs.existsSync(path.join(chk2, 'src/app.js')) && fs.existsSync(path.join(chk2, 'updater.js')) && !fs.existsSync(path.join(chk2, 'node_modules')) && !fs.existsSync(path.join(chk2, 'dist')) && /Whiteboard/.test(fs.readFileSync(path.join(chk2, 'README.md'), 'utf8')), 'source pushed to the repository (README replaced by the project README, no node_modules/dist)');
  ok(new RegExp('release create v' + VRE + ' .*Whiteboard-Setup-' + VRE + '\\.exe .*Whiteboard-Source-' + VRE + '\\.zip --repo o/r --title Whiteboard ' + VRE).test(gl) && /--target [0-9a-f]{40}/.test(gl), 'release v' + VER + ' created with BOTH the Setup exe and the source zip attached (paths with spaces), pinned to the pushed commit');
  ok(fs.existsSync(path.join(chk2, 'notes/keep.txt')), 'unrelated file already in the repository is preserved');
  const zt = cp.spawnSync('unzip', ['-t', path.join(tmp, 'asset.zip')], { encoding: 'utf8' }); ok(zt.status === 0 && /No errors/.test(zt.stdout), 'source zip asset is a valid zip (unzip -t)'); const zl = cp.spawnSync('unzip', ['-l', path.join(tmp, 'asset.zip')], { encoding: 'utf8' }).stdout; ok(/src\/app\.js/.test(zl) && /updater\.js/.test(zl) && !/node_modules|\.exe/.test(zl), 'source zip lists the app source, no node_modules or exe');
  o = sh(['o/r', '--setup', setup, '--yes']); ok(o.status === 4 && /already exists/.test(o.stderr), 'second run with the same tag refuses (no overwrite)');
  console.log('-- UI');
  const puppeteer = require(process.env.PUPPETEER_CORE || '/tmp/pt/node_modules/puppeteer-core'), serve = require('./serve.js');
  const s2 = await serve(8900 + Math.floor(Math.random() * 90));
  const br = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--user-data-dir=' + fs.mkdtempSync('/tmp/pq-')], defaultViewport: { width: 1280, height: 800 } });
  const open = async (stubResult, pre) => {
    const pg = await br.newPage();
    await pg.evaluateOnNewDocument((res, pre) => { window.__calls = []; const real = null; const ns = { load: async () => (pre ? JSON.stringify({ boards: {}, order: [], settings: { autoUpdate: false } }) : null), save: async () => true, updateInfo: async () => ({ version: '1.2.5', repo: 'o/r' }), checkUpdate: async () => { window.__calls.push('check'); return res; }, downloadUpdate: async () => { window.__calls.push('download'); await new Promise((r) => setTimeout(r, 200)); return { verified: true }; }, installUpdate: async () => { window.__calls.push('install'); return { launched: true }; }, openUpdatePage: async () => { window.__calls.push('openpage'); return { opened: true }; }, onUpdateProgress: (fn) => { window.__prog = fn; } }; Object.defineProperty(window, 'nativeStore', { value: ns }); if (pre) localStorage.setItem('wb.boards.v1', JSON.stringify({ boards: {}, order: [], settings: { autoUpdate: false } })); }, stubResult, !!pre);
    await pg.goto('http://127.0.0.1:' + s2.address().port + '/'); await pg.waitForSelector('body[data-ready]'); return pg;
  };
  const avail = { status: 'available', version: '9.9.9', notes: 'Fixes', page: 'x', asset: { name: 'Whiteboard-Setup-9.9.9.exe', url: 'u', size: 1, sha256: 'a'.repeat(64) } };
  let pg = await open(avail); await pg.waitForSelector('#updateModal', { timeout: 9000 }).catch(() => { });
  ok(await pg.evaluate(() => !!document.querySelector('#updateModal') && /9\.9\.9/.test(document.querySelector('#updateModal').textContent) && /1\.2\.5/.test(document.querySelector('#updateModal').textContent)), 'automatic check at start shows the "Update available" prompt with both versions');
  await pg.screenshot({ path: '/tmp/al/update-prompt.png' });
  const lb = await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].map((b) => b.textContent)); ok(lb.join() === 'Later,Update now', 'prompt has Later and Update now');
  await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].find((b) => b.textContent === 'Later').click()); ok(await pg.evaluate(() => !document.querySelector('#updateModal') && !window.__calls.includes('download')), 'Later closes it and downloads nothing');
  pg = await open(avail); await pg.waitForSelector('#updateModal', { timeout: 9000 }).catch(() => { }); await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].find((b) => b.textContent === 'Update now').click()); await sleep(900);
  ok(await pg.evaluate(() => window.__calls.join() === 'check,download,install'), 'Update now: download then install, in that order');
  pg = await open({ status: 'current', version: '1.2.5' }); await sleep(7500); ok(await pg.evaluate(() => !document.querySelector('#updateModal') && !document.querySelector('.toast') && window.__calls.length === 1), 'auto check with nothing new stays silent');
  pg = await open({ status: 'error', message: 'offline' }); await sleep(7500); ok(await pg.evaluate(() => !document.querySelector('#updateModal') && !document.querySelector('.toast')), 'auto check failing (offline) stays silent');
  pg = await open(avail, true); await sleep(7500); ok(await pg.evaluate(() => window.__calls.length === 0 && !document.querySelector('#updateModal')), 'with "Check for updates at start" off, no check is made at all');
  // manual item via the gear menu
  await pg.click('#newBoard'); await pg.waitForSelector('#board'); await sleep(400);
  const gear = await pg.evaluate(() => { const g = document.querySelector('[title="Settings"], #bGear, .gear'); return g ? (g.id || g.className) : null; });
  const opened = await pg.evaluate(() => { const c = [...document.querySelectorAll('button,div')].find((e) => /settings/i.test(e.title || e.getAttribute('aria-label') || '')); if (c) { c.click(); return true; } return false; }); await sleep(300);
  const items = await pg.evaluate(() => [...document.querySelectorAll('.menu *')].filter((e) => !e.children.length).map((e) => e.textContent).filter(Boolean));
  ok(opened && items.includes('Check for updates') && items.includes('Check for updates at start'), 'Settings menu lists "Check for updates" and the "at start" switch (' + items.length + ' menu texts)');
  await pg.evaluate(() => { const e = [...document.querySelectorAll('.menu *')].find((x) => !x.children.length && x.textContent === 'Check for updates'); e.click(); }); await sleep(500);
  ok(await pg.evaluate(() => window.__calls.length === 1 && !!document.querySelector('#updateModal')), 'manual "Check for updates" asks and shows the prompt even with auto-check off');
  pg = await open({ status: 'available', version: '9.9.9', notes: 'Fixes', page: 'https://github.com/o/r/releases/tag/v9.9.9', openInBrowser: true, asset: null, downloads: [{ name: 'Whiteboard-9.9.9.AppImage', url: 'u2', size: 1 }, { name: 'whiteboard-offline_9.9.9_amd64.deb', url: 'u3', size: 1 }] });
  await pg.waitForSelector('#updateModal', { timeout: 9000 }).catch(() => { });
  const lb2 = await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].map((b) => b.textContent)); ok(lb2.join() === 'Later,Open download page', 'Linux-style result: prompt offers "Open download page", not "Update now"');
  await pg.evaluate(() => [...document.querySelectorAll('#updateModal .btn')].find((b) => b.textContent === 'Open download page').click()); await sleep(600);
  ok(await pg.evaluate(() => window.__calls.join() === 'check,openpage'), 'Open download page asks the bridge to open the page; nothing is downloaded or installed');
  await br.close(); s2.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
