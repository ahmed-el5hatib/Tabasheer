// Unit test for board import validation and ids (runs in plain Node, no browser needed).
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const ctx = { window: { crypto: require('crypto').webcrypto }, crypto: require('crypto').webcrypto, console };
ctx.window.window = ctx.window; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8') + '\nthis.WB = WB;', ctx);
const WB = ctx.WB;
const ok = WB.sanitizeBoard({ name: 'x', objs: [{ t: 'shape', x: 1, y: 2, w: 3, h: 4 }, { t: 'evil' }, { t: 'image', src: 'javascript:1', x: 0, y: 0 }, { t: 'image', src: 'data:image/png;base64,AAA', x: 0, y: 0, w: 5, h: 5 }, { t: 'stroke', pts: [[1, 2, 1], ['a']] }, { t: 'note', x: NaN, y: 0 }], view: { z: 99 } });
assert.strictEqual(JSON.stringify(ok.objs.map(o => o.t)), JSON.stringify(['shape', 'image', 'stroke', 'note']));
assert.strictEqual(ok.objs[3].x, 0); assert.strictEqual(ok.view.z, 5); assert.strictEqual(ok.objs[2].pts.length, 1);
assert.throws(() => WB.sanitizeBoard({}));
assert.throws(() => WB.sanitizeBoard({ objs: new Array(20001).fill({ t: 'shape' }) }));
const ids = new Set(); for (let i = 0; i < 5000; i++) ids.add(WB.uid()); assert.strictEqual(ids.size, 5000);
console.log('sanitize + uid tests passed');
// lanes, stickers and connector endpoints survive an import, and their extra fields are bounded
const rt = WB.sanitizeBoard({ name: 'flow', objs: [
  { t: 'swimlane', kind: 'v', x: 10, y: 20, w: 200, h: 500, band: 9999, text: 'Stage', fill: '#fff', headfill: '#e8f1fb', layer: 'l1' },
  { t: 'swimlane', kind: 'bogus', x: 0, y: 0, w: 100, h: 100 },
  { t: 'sticker', char: 'rocket', x: 5, y: 5, w: 48, h: 48, alpha: 500 },
  { t: 'sticker', char: { evil: true }, x: 0, y: 0, w: 20, h: 20 },
  { t: 'shape', kind: 'rect', id: 'box', x: 0, y: 0, w: 40, h: 40, fill: 'x'.repeat(500) },
  { t: 'shape', kind: 'line', x: 0, y: 0, w: 10, h: 10, a1: 'lane', s1: 2, f1: 99, a2: 'box', s2: 9, f2: 'nope' }
], view: {} });
assert.strictEqual(JSON.stringify(rt.objs.map(o => o.t)), JSON.stringify(['swimlane', 'swimlane', 'sticker', 'sticker', 'shape', 'shape']));
assert.strictEqual(rt.objs[0].kind, 'v'); assert.strictEqual(rt.objs[0].band, 400); assert.strictEqual(rt.objs[0].text, 'Stage');
assert.strictEqual(rt.objs[1].kind, 'h');
assert.strictEqual(rt.objs[2].char, 'rocket'); assert.strictEqual(rt.objs[2].alpha, 100);
assert.strictEqual(rt.objs[3].char, '');
assert.strictEqual(rt.objs[4].fill.length, 64);
const ln = rt.objs[5];
assert.strictEqual(ln.a1, 'lane'); assert.strictEqual(ln.s1, 2); assert.strictEqual(ln.f1, 0.96);
assert.strictEqual(ln.a2, 'box'); assert.strictEqual('s2' in ln, false); assert.strictEqual('f2' in ln, false);
console.log('lanes, stickers and connector endpoints survive an import');
