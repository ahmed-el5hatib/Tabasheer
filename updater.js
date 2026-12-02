// Update check against GitHub Releases. Runs only in the main process, only to the one repository in update-config.json,
// only to api.github.com and the release download hosts. Nothing is sent except a plain GET with a User-Agent header.
const https = require('https'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const HOSTS = /^(api\.github\.com|github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com|github-releases\.githubusercontent\.com)$/;

function parseVersion(t) { const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(t || '').trim()); return m ? { n: [+m[1], +m[2], +m[3]], pre: m[4] || '' } : null; }
// >0 when a is newer than b. A pre-release is older than the same number without one.
function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b); if (!x || !y) return NaN;
  for (let i = 0; i < 3; i++) if (x.n[i] !== y.n[i]) return x.n[i] > y.n[i] ? 1 : -1;
  if (x.pre === y.pre) return 0; if (!x.pre) return 1; if (!y.pre) return -1; return x.pre > y.pre ? 1 : -1;
}
function configRepo(cfg) { const m = /^([\w.-]+)\/([\w.-]+)$/.exec(String(cfg.repo || '')); if (!m) throw new Error('Bad repository in update-config.json'); return m[1] + '/' + m[2]; }
// Per-platform overrides live in cfg.platforms[process.platform]. A config without "platforms" behaves exactly as before
// (Windows: find the Setup exe, verify, install). A platform entry with openReleasePage never downloads or runs an
// installer: the app opens the release page in the system browser instead.
function platformConfig(cfg, platform) { const p = cfg && cfg.platforms && cfg.platforms[platform]; return p && typeof p === 'object' ? p : null; }

function get(url, opts = {}, hops = 0) {
  return new Promise((resolve, reject) => {
    let u; try { u = new URL(url); } catch (e) { return reject(new Error('Bad URL')); }
    if (!opts.test && (u.protocol !== 'https:' || !HOSTS.test(u.hostname))) return reject(new Error('Blocked host ' + u.hostname));
    const req = (opts.https || https).get(u, { headers: Object.assign({ 'User-Agent': 'Whiteboard-offline-updater', Accept: 'application/vnd.github+json' }, opts.headers || {}) }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); if (hops > 5) return reject(new Error('Too many redirects')); return resolve(get(new URL(res.headers.location, u).toString(), opts, hops + 1)); }
      resolve(res);
    });
    req.setTimeout(opts.timeout || 15000, () => req.destroy(new Error('Timed out')));
    req.on('error', reject);
  });
}
async function readJson(res) { let s = ''; for await (const c of res) { s += c; if (s.length > 2e6) throw new Error('Response too large'); } if (res.statusCode === 404) return null; if (res.statusCode !== 200) throw new Error('GitHub answered ' + res.statusCode); return JSON.parse(s); }

// Returns {status:'none'|'current'|'available'|'error', ...}. Never throws.
async function checkForUpdate(currentVersion, cfg, opts = {}) {
  try {
    const repo = configRepo(cfg), base = (opts.apiBase || 'https://api.github.com');
    const rel = await readJson(await get(base + '/repos/' + repo + '/releases/latest', opts));
    if (!rel) return { status: 'none', message: 'No release has been published yet.' };
    if (rel.draft || rel.prerelease) return { status: 'none', message: 'No stable release found.' };
    const cmp = compareVersions(rel.tag_name, currentVersion);
    if (Number.isNaN(cmp)) return { status: 'error', message: 'Release tag "' + rel.tag_name + '" is not a version number.' };
    if (cmp <= 0) return { status: 'current', version: String(rel.tag_name).replace(/^v/, '') };
    const ver = String(rel.tag_name).replace(/^v/, ''), plat = platformConfig(cfg, opts.platform || process.platform);
    if (plat && plat.openReleasePage) {
      let pat = null; try { pat = plat.assetPattern ? new RegExp(plat.assetPattern) : null; } catch (e) { }
      if (!pat) pat = /\.(AppImage|deb)$/i;
      const matched = (rel.assets || []).filter((x) => pat.test(String(x.name || '')));
      const info = { status: 'available', version: ver, notes: String(rel.body || '').slice(0, 1500), page: rel.html_url, openInBrowser: true, asset: null, downloads: matched.map((x) => ({ name: x.name, url: x.browser_download_url, size: x.size })) };
      if (!matched.length) info.problem = 'This release has no Linux download (AppImage or .deb) attached.';
      return info;
    }
    const want = 'Whiteboard-Setup-' + ver + '.exe';
    const prefix = 'https://github.com/' + repo + '/releases/download/' + encodeURIComponent(rel.tag_name) + '/';
    // exact asset only: the Setup file named for this very version, served from this repository's own release path
    const a = (rel.assets || []).find((x) => x.name === want && (opts.test || String(x.browser_download_url || '') === prefix + encodeURIComponent(want)));
    const sha = a && /^sha256:([0-9a-f]{64})$/i.test(a.digest || '') ? a.digest.slice(7).toLowerCase() : null;
    const info = { status: 'available', version: ver, notes: String(rel.body || '').slice(0, 1500), page: rel.html_url, asset: a ? { name: a.name, url: a.browser_download_url, size: a.size, sha256: sha } : null };
    if (!a) info.problem = 'This release has no "' + want + '" file attached.';
    else if (!sha) info.problem = 'GitHub shows no SHA-256 for the Setup file, so the app will not install it automatically.';
    return info;
  } catch (e) { return { status: 'error', message: String(e.message || e) }; }
}

// Downloads the Setup asset to dir, checks the size and (when GitHub gives one) the sha256, returns the file path.
async function downloadAsset(asset, dir, opts = {}) {
  if (!asset || !/^Whiteboard-Setup-\d+\.\d+\.\d+\.exe$/.test(asset.name)) throw new Error('No installer in this release');
  if (!/^[0-9a-f]{64}$/.test(asset.sha256 || '')) throw new Error('No SHA-256 published for this file; refusing to install it');
  if (!(asset.size > 0)) throw new Error('Release gives no file size');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, asset.name), part = dest + '.part';
  const res = await get(asset.url, Object.assign({}, opts, { headers: { Accept: 'application/octet-stream' }, timeout: 30000 }));
  if (res.statusCode !== 200) { res.resume(); throw new Error('Download failed (' + res.statusCode + ')'); }
  const hash = crypto.createHash('sha256'), out = fs.createWriteStream(part); let got = 0;
  try {
    for await (const c of res) { hash.update(c); got += c.length; if (!out.write(c)) await new Promise((r) => out.once('drain', r)); if (opts.onProgress) opts.onProgress(got, asset.size); }
    await new Promise((r, j) => out.end((e) => e ? j(e) : r()));
  } catch (e) { out.destroy(); try { fs.unlinkSync(part); } catch (x) { } throw e; }
  const digest = hash.digest('hex');
  if (got !== asset.size) { fs.unlinkSync(part); throw new Error('Downloaded size ' + got + ' does not match ' + asset.size); }
  if (digest !== asset.sha256) { fs.unlinkSync(part); throw new Error('Checksum does not match the release'); }
  fs.renameSync(part, dest);
  return { path: dest, sha256: digest, verified: true };
}
module.exports = { parseVersion, compareVersions, checkForUpdate, downloadAsset, configRepo, platformConfig };
