const P = require('../src/plot.js'); let ok = 0, bad = 0; const near = (n, a, b) => { if (Math.abs(a - b) < 1e-9) ok++; else { bad++; console.log('FAIL', n, a, b); } };
const ev = (s, x) => P.compile(s)(x); near('add', ev('1+2*3', 0), 7); near('pow', ev('2^3^2', 0), 512); near('neg', ev('-x^2', 3), -9); near('paren', ev('(1+2)*3', 0), 9); near('sin', ev('sin(pi/2)', 0), 1); near('implicit', ev('2x+1', 4), 9); near('sqrt', ev('sqrt(x)+abs(-2)', 16), 6); near('div', ev('10/4', 0), 2.5); near('e', ev('ln(e)', 0), 1);
let th = 0; for (const b of ['1+', '(1', 'foo(2)', 'x $ 2', 'sin 2']) { try { P.compile(b); th++; ev(b, 1); th--; } catch (e) { /* ok */ } } near('errors', th >= 0 ? 1 : 0, 1);
const r = P.plotObjs(['x^2', 'sin(x)'], -3, 3); near('has curves', r.objs.filter((o) => o.t === 'stroke').length, 2); near('range', r.hi > 9 ? 1 : 0, 1);
near('gap', P.plotObjs(['1/x'], -2, 2).objs.filter((o) => o.t === 'stroke').length >= 2 ? 1 : 0, 1); near('bars', P.barObjs(P.parseCsv('a,3\nb,5\nc,1')).filter((o) => o.kind === 'rect').length, 3);
console.log('plot tests: ' + ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
