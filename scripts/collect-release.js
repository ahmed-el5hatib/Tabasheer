// Copies finished build artifacts from dist/ into Releases/ (Setup exe, AppImage, deb).
// Run after `npm run dist` (Windows) or `npm run dist:linux` (Linux). Releases/ is gitignored except .gitkeep.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), out = path.join(root, 'Releases');
const pat = /^Whiteboard-Setup-.*\.exe$|\.(AppImage|deb)$/;
if (!fs.existsSync(dist)) { console.error('No dist folder. Build first (npm run dist, or npm run dist:linux).'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(dist).filter((f) => pat.test(f) && fs.statSync(path.join(dist, f)).isFile());
if (!files.length) { console.error('No Setup exe, AppImage or deb found in dist.'); process.exit(1); }
for (const f of files) { fs.copyFileSync(path.join(dist, f), path.join(out, f)); console.log('Copied to ' + path.join(out, f)); }
