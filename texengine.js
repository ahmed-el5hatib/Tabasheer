/* Optional TeX engine support (main process). The TeX engine is NOT bundled with the app: it is a separate component the user installs.
   detect(): looks for tectonic, xelatex, lualatex, pdflatex, latexmk on PATH and in the usual install folders.
   compile(): writes the files to a temp folder and runs the engine with shell escape disabled. */
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFile } = require('child_process');
const WIN = process.platform === 'win32';
const OFFICIAL = {
  tectonic: { name: 'Tectonic 0.17.0 (MIT licence, small, XeTeX-based, downloads TeX support files on first compile)', page: 'https://github.com/tectonic-typesetting/tectonic/releases/tag/tectonic%400.17.0', win: 'https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.17.0/tectonic-0.17.0-x86_64-pc-windows-msvc.zip', sizeMB: 21.1 },
  texlive: { name: 'TeX Live (full distribution, several GB)', page: 'https://tug.org/texlive/windows.html', win: 'https://mirror.ctan.org/systems/texlive/tlnet/install-tl-windows.exe', sizeMB: 19.8 },
  miktex: { name: 'MiKTeX (installs packages on demand)', page: 'https://miktex.org/download' }
};
const ALLOWED_URLS = new Set(Object.values(OFFICIAL).flatMap((o) => [o.page, o.win].filter(Boolean)));
const extraDirs = (userData) => { const d = [path.join(userData || '', 'tex')]; if (WIN) { const la = process.env.LOCALAPPDATA || '', pf = process.env.ProgramFiles || 'C:\\Program Files'; d.push(path.join(la, 'Programs', 'MiKTeX', 'miktex', 'bin', 'x64'), path.join(pf, 'MiKTeX', 'miktex', 'bin', 'x64')); try { for (const y of fs.readdirSync('C:\\texlive')) d.push(path.join('C:\\texlive', y, 'bin', 'windows'), path.join('C:\\texlive', y, 'bin', 'win64')); } catch (e) { } } else d.push('/usr/local/texlive/bin', '/Library/TeX/texbin', '/usr/bin', '/usr/local/bin', path.join(os.homedir(), '.cargo', 'bin')); return d; };
function which(cmd, dirs) { const exts = WIN ? ['.exe', '.cmd', '.bat', ''] : ['']; const all = (process.env.PATH || '').split(path.delimiter).concat(dirs || []); for (const d of all) { if (!d) continue; for (const e of exts) { const f = path.join(d, cmd + e); try { if (fs.statSync(f).isFile()) return f; } catch (x) { } } } return null; }
function version(file) { return new Promise((res) => { execFile(file, ['--version'], { timeout: 8000, windowsHide: true }, (err, out, errout) => res(err ? '' : String(out || errout).split('\n')[0].trim().slice(0, 120))); }); }
async function detect(userData, custom) {
  const found = []; const dirs = extraDirs(userData);
  for (const n of ['tectonic', 'xelatex', 'lualatex', 'pdflatex', 'latexmk']) { const f = which(n, dirs); if (f) found.push({ name: n, path: f, version: await version(f) }); }
  if (custom && fs.existsSync(custom)) found.unshift({ name: path.basename(custom).replace(/\.exe$/i, ''), path: custom, version: await version(custom), custom: true });
  return { found, official: OFFICIAL, platform: process.platform };
}
const safe = (n) => /^[\w.\-]+$/.test(n) && !n.startsWith('.');
async function compile(userData, opts) {
  const { files, main, engine, needUnicode } = opts; if (!files || !safe(main || '')) throw new Error('bad request');
  const det = await detect(userData, opts.custom); const pref = needUnicode ? ['tectonic', 'xelatex', 'lualatex'] : ['tectonic', 'xelatex', 'pdflatex', 'lualatex'];
  const eng = (engine && det.found.find((f) => f.path === engine)) || pref.map((n) => det.found.find((f) => f.name === n)).find(Boolean); if (!eng) throw new Error('No TeX engine found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-tex-')); let total = 0;
  try {
    for (const f of files) { if (!safe(f.name)) continue; const buf = Buffer.from(f.data, f.b64 ? 'base64' : 'utf8'); total += buf.length; if (total > 200e6) throw new Error('too large'); fs.writeFileSync(path.join(dir, f.name), buf); }
    const run = (cmd, args) => new Promise((res) => { const p = spawn(cmd, args, { cwd: dir, windowsHide: true }); let log = ''; const t = setTimeout(() => { try { p.kill(); } catch (e) { } log += '\n[timeout]'; }, 180000); p.stdout.on('data', (d) => { log += d; }); p.stderr.on('data', (d) => { log += d; }); p.on('error', (e) => { clearTimeout(t); res({ code: -1, log: log + String(e) }); }); p.on('close', (c) => { clearTimeout(t); res({ code: c, log: log.slice(-60000) }); }); });
    let r, log = '';
    if (eng.name === 'tectonic') { r = await run(eng.path, ['--untrusted', main]); log = r.log; }
    else { const base = ['-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', main]; r = await run(eng.path, base); log = r.log; if (opts.bib && r.code === 0) { const bt = which('bibtex', extraDirs(userData)); if (bt) { const b = await run(bt, [main.replace(/\.tex$/, '')]); log += '\n' + b.log; r = await run(eng.path, base); log += '\n' + r.log; r = await run(eng.path, base); log += '\n' + r.log; } } }
    const pdf = path.join(dir, main.replace(/\.tex$/, '.pdf')); const ok = fs.existsSync(pdf);
    return { ok, engine: eng.name, version: eng.version, log: log.slice(-60000), pdf: ok ? fs.readFileSync(pdf) : null };
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { } }
}
module.exports = { detect, compile, OFFICIAL, ALLOWED_URLS };
