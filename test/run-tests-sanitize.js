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
