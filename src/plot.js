/* Function plotting and CSV charts as board objects. Pure logic first (tested in Node). Original code. */
(function (g) {
  function compile(src) { /* safe expression compiler: numbers, x, + - * / ^ ( ), constants and a few functions */
    const toks = String(src).replace(/\s+/g, '').match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z]+|[-+*/^(),]/gi); if (!toks || toks.join('') !== String(src).replace(/\s+/g, '')) throw new Error('Bad expression');
    const F = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, asin: Math.asin, acos: Math.acos, atan: Math.atan }, K = { pi: Math.PI, e: Math.E }; let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    function add() { let l = mul(); while (peek() === '+' || peek() === '-') { const o = next(), r = mul(), a = l; l = o === '+' ? (x) => a(x) + r(x) : (x) => a(x) - r(x); } return l; }
    function mul() { let l = unary(); while (peek() === '*' || peek() === '/' || (peek() !== undefined && /^[a-z(\d.]/i.test(peek()) && peek() !== ')' )) { let o = '*'; if (peek() === '*' || peek() === '/') o = next(); const r = unary(), a = l; l = o === '*' ? (x) => a(x) * r(x) : (x) => a(x) / r(x); } return l; }
    function unary() { if (peek() === '-') { next(); const u = unary(); return (x) => -u(x); } if (peek() === '+') { next(); return unary(); } return pow(); }
    function pow() { const b = atom(); if (peek() === '^') { next(); const e = unary(); return (x) => Math.pow(b(x), e(x)); } return b; }
    function atom() { const t = next(); if (t === undefined) throw new Error('Expression ended early'); if (t === '(') { const v = add(); if (next() !== ')') throw new Error('Missing )'); return v; } if (/^[\d.]/.test(t)) return () => parseFloat(t); const n = t.toLowerCase(); if (n === 'x') return (x) => x; if (K[n] !== undefined) return () => K[n]; if (F[n]) { if (next() !== '(') throw new Error('Missing ( after ' + t); const a = add(); if (next() !== ')') throw new Error('Missing )'); return (x) => F[n](a(x)); } throw new Error('Unknown name: ' + t); }
    const f = add(); if (i < toks.length) throw new Error('Unexpected ' + toks[i]); return f;
  }
  function sample(f, x0, x1, n) { const pts = []; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = f(x); pts.push([x, Number.isFinite(y) ? y : null]); } return pts; }
  function niceStep(span, n) { const raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
  const COLS = ['#0072B2', '#D55E00', '#009E73', '#CC79A7', '#E69F00'];
  function plotObjs(exprs, x0, x1, opt) {
    opt = opt || {}; const W = opt.w || 520, H = opt.h || 340, fs = exprs.map(compile), series = fs.map((f) => sample(f, x0, x1, 240));
    let lo = Infinity, hi = -Infinity; series.forEach((s) => s.forEach((p) => { if (p[1] !== null && Math.abs(p[1]) < 1e6) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } })); if (!(lo < hi)) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
    const X = (x) => (x - x0) / (x1 - x0) * W, Y = (y) => H - (y - lo) / (hi - lo) * H, o = [], L = (x1_, y1, x2, y2, extra) => Object.assign({ t: 'shape', kind: 'line', x: x1_, y: y1, w: x2 - x1_, h: y2 - y1, stroke: '#111111', lw: 1.2, head: 'none' }, extra || {});
    const sx = niceStep(x1 - x0, 6), sy = niceStep(hi - lo, 5);
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) { o.push(L(X(v), 0, X(v), H, { stroke: '#d9d9d9', lw: 1 })); o.push({ t: 'text', x: X(v) - 4, y: H + 6, w: 50, text: String(+v.toFixed(6)), size: 13 }); }
    for (let v = Math.ceil(lo / sy) * sy; v <= hi + 1e-9; v += sy) { o.push(L(0, Y(v), W, Y(v), { stroke: '#d9d9d9', lw: 1 })); o.push({ t: 'text', x: -46, y: Y(v) - 9, w: 42, text: String(+v.toFixed(6)), size: 13 }); }
    o.push(L(0, H, W, H, { lw: 2 }), L(0, 0, 0, H, { lw: 2 })); if (lo < 0 && hi > 0) o.push(L(0, Y(0), W, Y(0), { lw: 1.5 })); if (x0 < 0 && x1 > 0) o.push(L(X(0), 0, X(0), H, { lw: 1.5 }));
    series.forEach((s, si) => { let seg = []; const flush = () => { if (seg.length > 1) { const pts = seg.map((p) => [X(p[0]), Y(p[1])]); o.push({ t: 'stroke', pts: pts.map((q) => [q[0], q[1], 1]), color: COLS[si % COLS.length], w: 3, hl: false, arrow: 0, alpha: 100 }); } seg = []; }; s.forEach((p) => { if (p[1] === null || Math.abs(p[1]) > 1e6 || p[1] < lo - (hi - lo) || p[1] > hi + (hi - lo)) flush(); else seg.push(p); }); flush(); o.push({ t: 'text', x: W + 14, y: si * 24, w: 200, text: 'y = ' + exprs[si], size: 15, color: COLS[si % COLS.length] }); });
    return { objs: o, lo, hi };
  }
  function parseCsv(txt) { return String(txt).trim().split(/\r?\n/).map((l) => l.split(/[,\t;]/).map((c) => c.trim())); }
  function barObjs(rows, opt) { const data = rows.filter((r) => r.length >= 2 && !isNaN(parseFloat(r[1]))); if (!data.length) throw new Error('Need rows like: label,value'); const W = 520, H = 300, mx = Math.max(...data.map((r) => parseFloat(r[1])), 1e-9), bw = W / data.length, o = [{ t: 'shape', kind: 'line', x: 0, y: H, w: W, h: 0, stroke: '#111111', lw: 2, head: 'none' }];
    data.forEach((r, i) => { const v = parseFloat(r[1]), h = Math.max(1, v / mx * H * 0.92); o.push({ t: 'shape', kind: 'rect', x: i * bw + bw * 0.15, y: H - h, w: bw * 0.7, h, fill: COLS[i % COLS.length], stroke: '#111111', lw: 1.2, text: '' }); o.push({ t: 'text', x: i * bw + bw * 0.1, y: H + 6, w: bw * 0.8, text: r[0], size: 13 }); o.push({ t: 'text', x: i * bw + bw * 0.15, y: H - h - 22, w: bw * 0.7, text: String(v), size: 13 }); }); return o; }
  const api = { compile, sample, plotObjs, parseCsv, barObjs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.WB_PLOT = api;
})(typeof window !== 'undefined' ? window : globalThis);
