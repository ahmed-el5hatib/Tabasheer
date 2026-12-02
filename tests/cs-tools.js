const C = require('../src/cs-tools.js'); let ok = 0, bad = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { bad++; console.log('FAIL', n, JSON.stringify(a), '!=', JSON.stringify(b)); } };
const s = C.subnet('192.168.10.37', 26); eq('net', s.network, '192.168.10.0'); eq('bc', s.broadcast, '192.168.10.63'); eq('mask', s.mask, '255.255.255.192'); eq('hosts', s.hosts, 62); eq('first', s.first, '192.168.10.1'); eq('last', s.last, '192.168.10.62'); eq('cls', s.cls, 'C'); eq('wild', s.wildcard, '0.0.0.63');
const a = C.subnet('10.1.2.3', 8); eq('a', [a.network, a.broadcast, a.hosts, a.cls], ['10.0.0.0', '10.255.255.255', 16777214, 'A']); eq('/31', C.subnet('10.0.0.4', 31).hosts, 2); eq('/32', C.subnet('1.2.3.4', 32).hosts, 1); eq('/0', C.subnet('1.2.3.4', 0).mask, '0.0.0.0');
const sp = C.splitSubnets('192.168.1.0', 24, 4); eq('split', sp.map((x) => x.network + '/' + x.prefix), ['192.168.1.0/26', '192.168.1.64/26', '192.168.1.128/26', '192.168.1.192/26']);
let threw = 0; try { C.subnet('300.1.1.1', 8); } catch (e) { threw++; } try { C.subnet('1.1.1.1', 40); } catch (e) { threw++; } eq('bad', threw, 2);
/* classic textbook sets */
const P = [['P1', 0, 8], ['P2', 1, 4], ['P3', 2, 9], ['P4', 3, 5]].map(([name, at, bt]) => ({ name, at, bt }));
const f = C.schedule(P, 'FCFS'); eq('fcfs wait', f.avgWait, 8.75); eq('fcfs end', f.end, 26);
const j = C.schedule(P, 'SJF'); eq('sjf wait', j.avgWait, 7.75);
const r = C.schedule(P, 'SRTF'); eq('srtf wait', r.avgWait, 6.5);
const P2 = [['P1', 0, 24], ['P2', 0, 3], ['P3', 0, 3]].map(([name, at, bt]) => ({ name, at, bt })); const rr = C.schedule(P2, 'RR', 4); eq('rr wait', rr.avgWait, 5.666666666666667); eq('rr turn', rr.avgTurn, 15.666666666666666);
eq('idle gap', C.schedule([{ name: 'A', at: 0, bt: 2 }, { name: 'B', at: 5, bt: 1 }], 'FCFS').seg.map((x) => x.name), ['A', 'idle', 'B']);
const pr = C.schedule([{ name: 'A', at: 0, bt: 5, pr: 3 }, { name: 'B', at: 0, bt: 2, pr: 1 }], 'PRIORITY'); eq('prio', pr.seg.map((x) => x.name), ['B', 'A']);
/* logic */
const t = C.truthTable('A & B'); eq('and', t.rows.map((x) => x.out[0]), [0, 0, 0, 1]); eq('vars', t.vars, ['A', 'B']);
eq('xor', C.truthTable('A ^ B').rows.map((x) => x.out[0]), [0, 1, 1, 0]); eq('imp', C.truthTable('A -> B').rows.map((x) => x.out[0]), [1, 1, 0, 1]); eq('iff', C.truthTable('A <-> B').rows.map((x) => x.out[0]), [1, 0, 0, 1]);
eq('prec', C.truthTable('A | B & C').rows.map((x) => x.out[0]), [0, 0, 0, 1, 1, 1, 1, 1]); eq('not', C.truthTable('!(A|B)').rows.map((x) => x.out[0]), [1, 0, 0, 0]); eq('words', C.truthTable('A and not B').rows.map((x) => x.out[0]), [0, 0, 1, 0]); eq('prime', C.truthTable("A'").rows.map((x) => x.out[0]), [1, 0]);
eq('multi', C.truthTable(['A ^ B', 'A & B']).rows.map((x) => x.out.join('')), ['00', '10', '10', '01']); eq('nand', C.truthTable('A nand B').rows.map((x) => x.out[0]), [1, 1, 1, 0]);
let th = 0; for (const bad of ['A &', '(A', 'A $ B', '']) { try { C.truthTable(bad); } catch (e) { th++; } } eq('errors', th, 4);
eq('objs', C.truthObjs(C.truthTable('A&B')).length, 3 * 5); eq('gantt objs>0', C.ganttObjs(f).length > 10, true);
console.log('cs-tools tests: ' + ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
