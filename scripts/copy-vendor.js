// Copies PDF.js from node_modules into src/vendor (runs automatically after `npm install`).
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist'), to = path.join(__dirname, '..', 'src', 'vendor');
if (!fs.existsSync(from)) { console.log('pdfjs-dist not installed, skipping'); process.exit(0); }
fs.mkdirSync(to, { recursive: true });
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.copyFileSync(path.join(from, 'build', f), path.join(to, f));
for (const d of ['wasm', 'cmaps', 'standard_fonts', 'iccs']) fs.cpSync(path.join(from, d), path.join(to, d), { recursive: true });
fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'PDFJS-LICENSE.txt'));
console.log('PDF.js copied to src/vendor');
