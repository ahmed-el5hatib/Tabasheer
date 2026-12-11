// A pair of connectors between the same two boxes still meets both boxes when the run is diagonal.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const ctx = { window: { crypto: require('crypto').webcrypto }, crypto: require('crypto').webcrypto, console };
ctx.window.window = ctx.window; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'core.js'), 'utf8') + '\nthis.WB = WB;', ctx);
const WB = ctx.WB;
const line = (id, a, sa, b, sb) => ({ id, t: 'shape', kind: 'arrow', x: 0, y: 0, w: 0, h: 0, a1: a, s1: sa, a2: b, s2: sb, lw: 3 });
const ends = (o) => [[o.x, o.y], [o.x + o.w, o.y + o.h]];
const onBorder = (p, s, eps) => {
  const inX = p[0] >= s.x - eps && p[0] <= s.x + s.w + eps, inY = p[1] >= s.y - eps && p[1] <= s.y + s.h + eps;
  return inX && inY && (Math.abs(p[0] - s.x) < eps || Math.abs(p[0] - (s.x + s.w)) < eps || Math.abs(p[1] - s.y) < eps || Math.abs(p[1] - (s.y + s.h)) < eps);
};
// a diagonal pair: right edge of Client down to the left edge of Cache
const A = { id: 'A', t: 'shape', kind: 'rect', x: 60, y: 90, w: 180, h: 90 };
const C = { id: 'C', t: 'shape', kind: 'rect', x: 420, y: 300, w: 180, h: 90 };
const l1 = line('l1', 'A', 0, 'C', 3), l2 = line('l2', 'C', 3, 'A', 0);
const objs = [A, C, l1, l2];
WB.relink(objs);
const eps = 1e-6;
for (const [o, s1, s2] of [[l1, A, C], [l2, C, A]]) {
  const [p0, p1] = ends(o);
  assert.ok(onBorder(p0, s1, eps), o.id + ' starts on the border of ' + s1.id + ' (' + p0.map((v) => v.toFixed(2)).join(',') + ')');
  assert.ok(onBorder(p1, s2, eps), o.id + ' stops on the border of ' + s2.id + ' (' + p1.map((v) => v.toFixed(2)).join(',') + ')');
}
// relink runs on every render, so a second pass must not creep
const snap = () => [l1.x, l1.y, l1.x + l1.w, l1.y + l1.h, l2.x, l2.y, l2.x + l2.w, l2.y + l2.h].map((v) => +v.toFixed(6));
const once = snap(); WB.relink(objs);
assert.deepStrictEqual(snap(), once, 'a second relink leaves both runs where they were');
// the two runs are still a pair: parallel and 28 px apart at the default stroke
const d1 = [l1.w, l1.h], d2 = [l2.w, l2.h], L1 = Math.hypot(d1[0], d1[1]), L2 = Math.hypot(d2[0], d2[1]);
const cross = Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) / (L1 * L2);
assert.ok(cross < 1e-6, 'the two runs stay parallel (' + cross + ')');
const gap = Math.abs((l2.x - l1.x) * d1[1] - (l2.y - l1.y) * d1[0]) / L1;
assert.ok(Math.abs(gap - 28) < 1.5, 'the two runs are 28 px apart (' + gap.toFixed(1) + ')');
// a horizontal pair is unchanged: each end slides along the side it was dropped on
const B = { id: 'B', t: 'shape', kind: 'rect', x: 420, y: 90, w: 180, h: 90 };
const h1 = line('h1', 'A', 0, 'B', 3), h2 = line('h2', 'B', 3, 'A', 0);
WB.relink([A, B, h1, h2]);
assert.ok(Math.abs(h1.x - 240) < 1e-6 && Math.abs(h1.y - 121) < 1e-6, 'the top run starts on the right edge of the left box (' + h1.x + ',' + h1.y + ')');
assert.ok(Math.abs(h2.x + h2.w - 240) < 1e-6 && Math.abs(h2.y + h2.h - 149) < 1e-6, 'the bottom run ends on the same edge (' + (h2.x + h2.w) + ',' + (h2.y + h2.h) + ')');
// a four-link fan keeps its order on every kind of side, so no two of its runs cross
const fan = (a, sa, b, sb) => [1, 2, 3, 4].map((n) => line('f' + n, a, sa, b, sb));
const cross2 = (p, q, r, s) => {
  const d = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  const d1 = d(r, s, p), d2 = d(r, s, q), d3 = d(p, q, r), d4 = d(p, q, s);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
};
const noCross = (list, tag) => {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const o = list[i], q = list[j];
    assert.ok(!cross2([o.x, o.y], [o.x + o.w, o.y + o.h], [q.x, q.y], [q.x + q.w, q.y + q.h]), tag + ': ' + o.id + ' and ' + q.id + ' do not cross');
  }
};
// stacked boxes: the fan slides along the two horizontal sides
const S = { id: 'S', t: 'shape', kind: 'rect', x: 60, y: 400, w: 180, h: 90 };
const vf = fan('A', 1, 'S', 2);
WB.relink([A, S, ...vf]);
const vx = vf.map((o) => +(o.a1 === 'A' ? o.x : o.x + o.w).toFixed(3));
assert.strictEqual(new Set(vx).size, 4, 'the four ends sit at four places along the horizontal sides (' + vx.join(',') + ')');
noCross(vf, 'stacked boxes');
// side by side but attached to a side and a top: still no crossing
const T = { id: 'T', t: 'shape', kind: 'rect', x: 420, y: 330, w: 180, h: 90 };
const mf = fan('A', 0, 'T', 2);
WB.relink([A, T, ...mf]);
noCross(mf, 'right side to top side');
const my = mf.map((o) => +(o.a1 === 'A' ? o.y : o.y + o.h).toFixed(3));
assert.strictEqual(new Set(my).size, 4, 'the four ends sit at four places along the vertical sides (' + my.join(',') + ')');
// a lone connector is untouched
const solo = line('s1', 'A', 0, 'C', 3); WB.relink([A, C, solo]);
assert.ok(Math.abs(solo.x - 240) < 1e-6 && Math.abs(solo.y - 135) < 1e-6, 'a single connector still leaves the middle of the side');
console.log('diagonal connector pairs stay on the boxes');
