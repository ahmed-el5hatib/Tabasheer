// Two elbow connectors between the same pair of boxes are drawn side by side instead of on top of each other.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const ctx = { window: { crypto: require('crypto').webcrypto }, crypto: require('crypto').webcrypto, console };
ctx.window.window = ctx.window; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8') + '\nthis.WB = WB;', ctx);
const WB = ctx.WB;
const line = (id, kind, a, sa, b, sb) => ({ id, t: 'shape', kind, x: 0, y: 0, w: 0, h: 0, a1: a, s1: sa, a2: b, s2: sb, lw: 3 });
const onBorder = (p, s, eps) => {
  const inX = p[0] >= s.x - eps && p[0] <= s.x + s.w + eps, inY = p[1] >= s.y - eps && p[1] <= s.y + s.h + eps;
  return inX && inY && (Math.abs(p[0] - s.x) < eps || Math.abs(p[0] - (s.x + s.w)) < eps || Math.abs(p[1] - s.y) < eps || Math.abs(p[1] - (s.y + s.h)) < eps);
};
const eps = 1e-6;
// sideways run: the pair moves up and down
const A = { id: 'A', t: 'shape', kind: 'rect', x: 60, y: 90, w: 180, h: 90 };
const B = { id: 'B', t: 'shape', kind: 'rect', x: 420, y: 90, w: 180, h: 90 };
const e1 = line('e1', 'elbow', 'A', 0, 'B', 3), e2 = line('e2', 'elbow', 'B', 3, 'A', 0);
const objs = [A, B, e1, e2];
WB.relink(objs);
assert.ok(Math.abs(e1.y - 121) < eps && Math.abs(e2.y - 149) < eps, 'the two elbow routes sit 28 px apart (' + e1.y + ', ' + e2.y + ')');
assert.ok(onBorder([e1.x, e1.y], A, eps) && onBorder([e1.x + e1.w, e1.y + e1.h], B, eps), 'the first route still starts and stops on the boxes');
assert.ok(onBorder([e2.x, e2.y], B, eps) && onBorder([e2.x + e2.w, e2.y + e2.h], A, eps), 'the second route still starts and stops on the boxes');
const h1 = WB.elbowPts(e1), h2 = WB.elbowPts(e2);
assert.ok(h1.every((p) => Math.abs(p[1] - 121) < eps) && h2.every((p) => Math.abs(p[1] - 149) < eps), 'both routes stay on their own line');
// upright run: the pair moves left and right
const C = { id: 'C', t: 'shape', kind: 'rect', x: 60, y: 330, w: 180, h: 90 };
const v1 = line('v1', 'elbow', 'A', 1, 'C', 2), v2 = line('v2', 'elbow', 'C', 2, 'A', 1);
WB.relink([A, C, v1, v2]);
assert.ok(Math.abs(v1.x - v2.x) - 28 < eps && Math.abs((v1.x + v2.x) / 2 - 150) < eps, 'an upright pair moves left and right, 28 px apart (' + v1.x + ', ' + v2.x + ')');
assert.ok(onBorder([v1.x, v1.y], A, eps) && onBorder([v1.x + v1.w, v1.y + v1.h], C, eps), 'the upright routes stay on the boxes');
// a lone elbow is untouched
const solo = line('s1', 'elbow', 'A', 0, 'B', 3); WB.relink([A, B, solo]);
assert.ok(Math.abs(solo.x - 240) < eps && Math.abs(solo.y - 135) < eps, 'a single elbow still leaves the middle of the side (' + solo.x + ', ' + solo.y + ')');
// a diagonal pair: both routes stay on the boxes and stay apart
const D = { id: 'D', t: 'shape', kind: 'rect', x: 420, y: 330, w: 180, h: 90 };
const d1 = line('d1', 'elbow', 'A', 0, 'D', 3), d2 = line('d2', 'elbow', 'D', 3, 'A', 0);
WB.relink([A, D, d1, d2]);
for (const [o, s1, s2] of [[d1, A, D], [d2, D, A]]) {
  assert.ok(onBorder([o.x, o.y], s1, eps), o.id + ' starts on the border of ' + s1.id + ' (' + o.x + ',' + o.y + ')');
  assert.ok(onBorder([o.x + o.w, o.y + o.h], s2, eps), o.id + ' stops on the border of ' + s2.id + ' (' + (o.x + o.w) + ',' + (o.y + o.h) + ')');
}
const q1 = WB.elbowPts(d1), q2 = WB.elbowPts(d2);
assert.ok(Math.abs(Math.abs(q1[1][0] - q2[1][0]) - 28) < eps, 'the two diagonal routes keep their own middle leg, 28 px apart (' + q1[1][0] + ' vs ' + q2[1][0] + ')');
assert.ok(Math.abs(Math.abs(q1[0][1] - q2[3][1]) - 28) < eps, 'their first legs are 28 px apart as well (' + q1[0][1] + ' vs ' + q2[3][1] + ')');
// relink runs on every render, so a second pass must not creep
const snap = () => [d1.x, d1.y, d1.x + d1.w, d1.y + d1.h, d2.x, d2.y, d2.x + d2.w, d2.y + d2.h].map((v) => +v.toFixed(6));
const once = snap(); WB.relink([A, D, d1, d2]);
assert.deepStrictEqual(snap(), once, 'a second relink leaves both routes where they were');
console.log('elbow connector pairs stay apart and on the boxes');
