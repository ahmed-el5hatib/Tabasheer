// Tiny static server for browser-mode tests (ES modules need http, not file://). Serves ./src on 127.0.0.1 only.
const http = require('http'), fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png' };
module.exports = function serve(port) {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); const full = path.resolve(SRC, '.' + (rel === '/' ? '/index.html' : rel));
    if (full !== SRC && !full.startsWith(SRC + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(full, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' }); res.end(d); });
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
};
