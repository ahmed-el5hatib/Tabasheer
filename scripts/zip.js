// Minimal zip writer (deflate, UTF-8 names, no dependencies) so the publish script works on Windows without zip/tar tools.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function writeZip(rootDir, rels, out, prefix) {
  const fd = fs.openSync(out, 'w'); let off = 0; const cd = [];
  const put = (buf) => { fs.writeSync(fd, buf); off += buf.length; };
  for (const rel of rels) {
    const data = fs.readFileSync(path.join(rootDir, rel)), name = Buffer.from((prefix ? prefix + '/' : '') + rel, 'utf8'), def = zlib.deflateRawSync(data, { level: 9 }), useDef = def.length < data.length, body = useDef ? def : data, crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(useDef ? 8 : 0, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    const start = off; put(lh); put(name); put(body); cd.push({ name, crc, csize: body.length, size: data.length, method: useDef ? 8 : 0, start });
  }
  const cdStart = off;
  for (const e of cd) { const h = Buffer.alloc(46); h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6); h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(e.method, 10); h.writeUInt16LE(0, 12); h.writeUInt16LE(0x21, 14); h.writeUInt32LE(e.crc, 16); h.writeUInt32LE(e.csize, 20); h.writeUInt32LE(e.size, 24); h.writeUInt16LE(e.name.length, 28); h.writeUInt32LE(e.start, 42); put(h); put(e.name); }
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(cd.length, 8); end.writeUInt16LE(cd.length, 10); end.writeUInt32LE(off - cdStart, 12); end.writeUInt32LE(cdStart, 16); put(end);
  fs.closeSync(fd); return cd.length;
}
module.exports = { writeZip };
