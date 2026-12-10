// Two connectors dropped on the same point of a lane edge land at different points along that edge.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const ctx = { window: { crypto: require('crypto').webcrypto }, crypto: require('crypto').webcrypto, console };
ctx.window.window = ctx.window; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8') + '\nthis.WB = WB;', ctx);
const WB = ctx.WB;
const lane = { id: 'L', t: 'swimlane', kind: 'h', x: 0, y: 0, w: 400, h: 200, band: 30, text: 'Stage' };
const A = { id: 'A', t: 'shape', kind: 'rect', x: -300, y: 80, w: 100, h: 50 };
const B = { id: 'B', t: 'shape', kind: 'rect', x: -300, y: 160, w: 100, h: 50 };
const line = (id) => ({ id, t: 'shape', kind: 'arrow', x: 0, y: 0, w: 0, h: 0 });
const objs = [lane, A, B];
const drop = { x: 200, y: 0 };            // dead centre of the lane's top edge
const l1 = line('l1'), l2 = line('l2'), l3 = line('l3');
objs.push(l1); assert.ok(WB.attachAt(objs, l1, 'p2', drop, 12), 'first connector attaches to the lane');
assert.strictEqual(l1.a2, 'L'); assert.strictEqual(l1.s2, 2);
assert.ok(Math.abs(l1.f2 - 0.5) < 1e-9, 'the first connector keeps the point it was dropped on (' + l1.f2 + ')');
objs.push(l2); WB.attachAt(objs, l2, 'p2', drop, 12);
assert.ok(Math.abs(l2.f2 - 0.59) < 1e-9, 'a second connector steps along the edge instead of stacking on the first (' + l2.f2 + ')');
objs.push(l3); WB.attachAt(objs, l3, 'p2', drop, 12);
assert.ok(Math.abs(l3.f2 - 0.41) < 1e-9, 'a third connector takes the free point on the other side (' + l3.f2 + ')');
const pts = [l1, l2, l3].map((l) => Math.round(WB.laneEdgePt(lane, l.s2, l.f2)[0]));
assert.strictEqual(new Set(pts).size, 3, 'the three ends are at three different places along the edge (' + pts.join(',') + ')');
// a link dropped well away from the others keeps its own point exactly
const l4 = line('l4'); objs.push(l4);
WB.attachAt(objs, l4, 'p2', { x: 100, y: 0 }, 12);
assert.ok(Math.abs(l4.f2 - 0.25) < 1e-9, 'a connector dropped elsewhere keeps its own point (' + l4.f2 + ')');
// and a connector that ends on a box is unaffected
const l5 = line('l5'); objs.push(l5);
WB.attachAt(objs, l5, 'p2', { x: -250, y: 130 }, 12);
assert.strictEqual(l5.a2, 'A'); assert.strictEqual('f2' in l5, false, 'a box end carries no edge fraction');
// relink puts each end on its own point
WB.relink(objs);
assert.ok(Math.abs(l1.x + l1.w - 200) < 1e-6, 'the first end sits at the middle of the top edge');
assert.ok(Math.abs(l2.x + l2.w - 236) < 1e-6, 'the second end sits 36 px along it (' + (l2.x + l2.w) + ')');
console.log('lane edge points stay apart');
