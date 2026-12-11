// A pair of connectors between a box and a lane still meets the lane's edge, even when the run is diagonal.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const ctx = { window: { crypto: require('crypto').webcrypto }, crypto: require('crypto').webcrypto, console };
ctx.window.window = ctx.window; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8') + '\nthis.WB = WB;', ctx);
const WB = ctx.WB;
const eps = 1e-6;
const A = { id: 'A', t: 'shape', kind: 'rect', x: 60, y: 90, w: 180, h: 90 };
const L = { id: 'L', t: 'swimlane', kind: 'h', x: 420, y: 300, w: 400, h: 200, band: 30, text: 'Stage' };
const l1 = { id: 'l1', t: 'shape', kind: 'arrow', x: 0, y: 0, w: 0, h: 0, a1: 'A', s1: 0, a2: 'L', s2: 3, f2: 0.5, lw: 3 };
const l2 = { id: 'l2', t: 'shape', kind: 'arrow', x: 0, y: 0, w: 0, h: 0, a1: 'L', s1: 3, f1: 0.5, a2: 'A', s2: 0, lw: 3 };
const objs = [A, L, l1, l2];
WB.relink(objs);
const edgeY = (o) => (o.a2 === 'L' ? o.y + o.h : o.y);
assert.ok(Math.abs(l1.x + l1.w - L.x) < eps, 'the first connector still stops on the lane edge (x ' + (l1.x + l1.w) + ' against ' + L.x + ')');
assert.ok(Math.abs(l2.x - L.x) < eps, 'the second connector still starts on the lane edge (x ' + l2.x + ' against ' + L.x + ')');
assert.ok(Math.abs(edgeY(l1) - edgeY(l2)) > 10, 'the two lane ends are apart along the edge (' + edgeY(l1).toFixed(1) + ' and ' + edgeY(l2).toFixed(1) + ')');
for (const o of [l1, l2]) assert.ok(edgeY(o) >= L.y && edgeY(o) <= L.y + L.h, 'each lane end stays within the lane');
// the box ends are on the box too
assert.ok(Math.abs(l1.x - (A.x + A.w)) < eps && l1.y > A.y && l1.y < A.y + A.h, 'the first connector starts on the box (' + l1.x + ',' + l1.y + ')');
assert.ok(Math.abs(l2.x + l2.w - (A.x + A.w)) < eps && l2.y + l2.h > A.y && l2.y + l2.h < A.y + A.h, 'the second connector stops on the box (' + (l2.x + l2.w) + ',' + (l2.y + l2.h) + ')');
// a lone connector is untouched: it keeps the point it was dropped on
const solo = { id: 's1', t: 'shape', kind: 'arrow', x: 0, y: 0, w: 0, h: 0, a1: 'A', s1: 0, a2: 'L', s2: 3, f2: 0.5 };
WB.relink([A, L, solo]);
const want = WB.laneEdgePt(L, 3, 0.5);
assert.ok(Math.abs(solo.x + solo.w - want[0]) < eps && Math.abs(solo.y + solo.h - want[1]) < eps, 'a single connector keeps the point on the edge');
// relink runs on every render, so a second pass must not creep
const snap = () => [l1.x, l1.y, l1.x + l1.w, l1.y + l1.h, l2.x, l2.y, l2.x + l2.w, l2.y + l2.h].map((v) => +v.toFixed(6));
const once = snap(); WB.relink(objs);
assert.deepStrictEqual(snap(), once, 'a second relink leaves both connectors where they were');
console.log('box to lane pairs stay on the lane edge');
