// Builds the single Windows installer: Whiteboard-Setup-<version>.exe in dist/.
// Step 1: electron-builder produces dist/win-unpacked only (target "dir"); scripts/after-pack.js sets the exe icon and version text.
// Step 2: makensis (NSIS 3.13 or newer; installer/whiteboard.nsi) wraps it. electron-builder's own NSIS target is NOT used, because it
// pulls a separately cached NSIS whose version is not pinned here.
// Needs: Node 22.12+, `npm ci` done, and makensis 3.13+ (set MAKENSIS to its full path, or put it on PATH).
// No shell is used: every argument is passed as one argv entry, so folders with spaces (C:\Users\Some Name\..., Program Files) work
// without hand-written quoting. Node quotes such arguments for Windows itself.
const cp = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), ver = require('../package.json').version;
function run(cmd, args) {
  const r = cp.spawnSync(cmd, args, { cwd: root, stdio: 'inherit' });
  if (r.error || r.status !== 0) { console.error('Failed: ' + cmd + ' ' + args.join(' ') + (r.error ? ' (' + r.error.message + ')' : '')); process.exit(1); }
}
const mk = process.env.MAKENSIS || 'makensis';
const probe = cp.spawnSync(mk, ['-VERSION'], { encoding: 'utf8' });
// Official NSIS builds print e.g. v3.13. A self-compiled makensis may print a date instead; then set NSIS_VERSION_ASSERT=3.13
// (or newer) to state which source version you built it from.
const m = /v?(\d+)\.(\d+)/.exec(process.env.NSIS_VERSION_ASSERT || ((probe.stdout || '') + (probe.stderr || '')));
if (probe.error || probe.status !== 0 || !m) { console.error('makensis not found or its version is unreadable. Install NSIS 3.13 or newer (https://nsis.sourceforge.io/Download) and set MAKENSIS to the full path of makensis.exe.'); process.exit(1); }
if (Number(m[1]) < 3 || (Number(m[1]) === 3 && Number(m[2]) < 13)) { console.error('NSIS ' + m[0] + ' is older than 3.13, the minimum chosen for this project (CVE-2023-37378 was fixed in 3.09; 3.13 is the version used for the tested build). Install 3.13 or newer.'); process.exit(1); }
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
run(process.execPath, [path.join(root, 'node_modules', 'electron-builder', 'cli.js'), '--win', 'dir', '--x64']);
const out = path.join(root, 'dist', 'Whiteboard-Setup-' + ver + '.exe');
run(mk, ['-V2', '-DSRC=' + path.join(root, 'dist', 'win-unpacked'), '-DVER=' + ver, '-DOUT=' + out, '-DICON=' + path.join(root, 'installer', 'icon.ico'), path.join(root, 'installer', 'whiteboard.nsi')]);
console.log('\nDone: ' + out);
