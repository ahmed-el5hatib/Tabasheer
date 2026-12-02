/* Teaching calculators that draw onto the board: IPv4 subnetting, CPU scheduling Gantt charts, truth tables.
   Pure logic first (tested in Node), then board objects, then a small dialog. Original code. */
(function (g) {
  /* ---------- IPv4 subnet ---------- */
  const ip2n = (s) => { const p = String(s).trim().split('.'); if (p.length !== 4 || p.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) throw new Error('Not an IPv4 address'); return ((+p[0] << 24) >>> 0) + (+p[1] << 16) + (+p[2] << 8) + +p[3]; };
  const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  function subnet(ip, prefix) {
    prefix = +prefix; if (!(prefix >= 0 && prefix <= 32)) throw new Error('Prefix must be 0 to 32');
    const a = ip2n(ip), mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0, net = (a & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0, size = Math.pow(2, 32 - prefix);
    const hosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : size - 2, first = prefix >= 31 ? net : net + 1, last = prefix >= 31 ? bc : bc - 1, f = a >>> 24;
    return { ip: n2ip(a), prefix, mask: n2ip(mask), wildcard: n2ip(~mask >>> 0), network: n2ip(net), broadcast: n2ip(bc), first: n2ip(first), last: n2ip(last), hosts, size, cls: f < 128 ? 'A' : f < 192 ? 'B' : f < 224 ? 'C' : f < 240 ? 'D (multicast)' : 'E (reserved)', binaryMask: n2ip(mask).split('.').map((x) => (+x).toString(2).padStart(8, '0')).join('.') };
  }
  function splitSubnets(ip, prefix, parts) {
    const base = subnet(ip, prefix), bits = Math.ceil(Math.log2(Math.max(1, parts))), np = base.prefix + bits; if (np > 32) throw new Error('Too many subnets for this prefix');
    const out = [], start = ip2n(base.network), sz = Math.pow(2, 32 - np); for (let i = 0; i < parts; i++) out.push(subnet(n2ip(start + i * sz), np)); return out;
  }
  /* ---------- CPU scheduling ---------- */
  function schedule(procs, algo, q) {
    const P = procs.map((p, i) => ({ name: p.name || 'P' + (i + 1), at: +p.at || 0, bt: +p.bt || 1, pr: +p.pr || 0, rem: +p.bt || 1, i, done: -1, start: -1 })); const seg = []; let t = 0, left = P.length;
    const push = (n, a, b) => { if (b <= a) return; const l = seg[seg.length - 1]; if (l && l.name === n && l.end === a) l.end = b; else seg.push({ name: n, start: a, end: b }); };
    const ready = () => P.filter((p) => p.at <= t && p.rem > 0);
    if (algo === 'RR') { q = Math.max(1, +q || 2); const queue = []; const seen = new Set(); const admit = () => P.filter((p) => p.at <= t && !seen.has(p.i)).sort((a, b) => a.at - b.at || a.i - b.i).forEach((p) => { seen.add(p.i); queue.push(p); });
      admit(); while (left) { if (!queue.length) { const nx = Math.min(...P.filter((p) => p.rem > 0 && !seen.has(p.i)).map((p) => p.at)); push('idle', t, nx); t = nx; admit(); continue; } const p = queue.shift(); if (p.start < 0) p.start = t; const run = Math.min(q, p.rem); push(p.name, t, t + run); t += run; p.rem -= run; admit(); if (p.rem > 0) queue.push(p); else { p.done = t; left--; } } }
    else if (algo === 'SRTF') { while (left) { const r = ready(); if (!r.length) { const nx = Math.min(...P.filter((p) => p.rem > 0).map((p) => p.at)); push('idle', t, nx); t = nx; continue; } r.sort((a, b) => a.rem - b.rem || a.at - b.at || a.i - b.i); const p = r[0]; if (p.start < 0) p.start = t; push(p.name, t, t + 1); t++; p.rem--; if (p.rem === 0) { p.done = t; left--; } } }
    else { while (left) { const r = ready(); if (!r.length) { const nx = Math.min(...P.filter((p) => p.rem > 0).map((p) => p.at)); push('idle', t, nx); t = nx; continue; } r.sort((a, b) => (algo === 'SJF' ? a.bt - b.bt : algo === 'PRIORITY' ? a.pr - b.pr : 0) || a.at - b.at || a.i - b.i); const p = r[0]; p.start = t; push(p.name, t, t + p.bt); t += p.bt; p.rem = 0; p.done = t; left--; } }
    const rows = P.map((p) => ({ name: p.name, at: p.at, bt: p.bt, pr: p.pr, finish: p.done, turnaround: p.done - p.at, waiting: p.done - p.at - p.bt, response: p.start - p.at }));
    const avg = (k) => rows.reduce((s, r) => s + r[k], 0) / rows.length; return { seg, rows, avgWait: avg('waiting'), avgTurn: avg('turnaround'), avgResp: avg('response'), end: t };
  }
  /* ---------- truth table ---------- */
  function parseBool(src) {
    const toks = []; const re = /\s*(<->|<=>|->|=>|&&|\|\||[()!~&|^+*']|[A-Za-z_]\w*|[01])/y; let m; re.lastIndex = 0; const s = String(src).trim(); let pos = 0;
    while (pos < s.length) { re.lastIndex = pos; m = re.exec(s); if (!m) throw new Error('Unexpected character: ' + s[pos]); toks.push(m[1]); pos = re.lastIndex; while (s[pos] === ' ') pos++; }
    let i = 0; const peek = () => toks[i], next = () => toks[i++]; const kw = { and: '&', or: '|', not: '!', xor: '^', nand: 'nand', nor: 'nor' };
    toks.forEach((t, k) => { if (kw[t.toLowerCase()] && /^[A-Za-z]/.test(t)) toks[k] = kw[t.toLowerCase()]; });
    const vars = []; const isOp = (t) => /^(<->|<=>|->|=>|&&|\|\||[()!~&|^+*'])$|^(nand|nor)$/.test(t);
    function iff() { let l = imp(); while (peek() === '<->' || peek() === '<=>') { next(); const r = imp(); const a = l; l = (e) => a(e) === r(e); } return l; }
    function imp() { const l = or(); if (peek() === '->' || peek() === '=>') { next(); const r = imp(); return (e) => !l(e) || r(e); } return l; }
    function or() { let l = xor(); while (['|', '||', '+', 'nor'].includes(peek())) { const o = next(); const r = xor(), a = l; l = o === 'nor' ? (e) => !(a(e) || r(e)) : (e) => a(e) || r(e); } return l; }
    function xor() { let l = and(); while (peek() === '^') { next(); const r = and(), a = l; l = (e) => a(e) !== r(e); } return l; }
    function and() { let l = un(); while (['&', '&&', '*', 'nand'].includes(peek())) { const o = next(); const r = un(), a = l; l = o === 'nand' ? (e) => !(a(e) && r(e)) : (e) => a(e) && r(e); } return l; }
    function un() { let t = peek(); if (t === '!' || t === '~') { next(); const x = un(); return (e) => !x(e); } let v = at(); while (peek() === "'") { next(); const a = v; v = (e) => !a(e); } return v; }
    function at() { const t = next(); if (t === undefined) throw new Error('Expression ended early'); if (t === '(') { const x = iff(); if (next() !== ')') throw new Error('Missing )'); return x; } if (t === '0' || t === '1') return () => t === '1'; if (isOp(t)) throw new Error('Unexpected ' + t); if (!vars.includes(t)) vars.push(t); return (e) => e[t]; }
    const f = iff(); if (i < toks.length) throw new Error('Unexpected ' + toks[i]); return { f, vars };
  }
  function truthTable(exprs) {
    const list = (Array.isArray(exprs) ? exprs : [exprs]).map((s) => String(s).trim()).filter(Boolean); if (!list.length) throw new Error('Type an expression'); const ps = list.map(parseBool); const vars = []; ps.forEach((p) => p.vars.forEach((v) => { if (!vars.includes(v)) vars.push(v); }));
    if (vars.length > 6) throw new Error('At most 6 variables'); const rows = []; for (let k = 0; k < (1 << vars.length); k++) { const e = {}; vars.forEach((v, j) => { e[v] = !!(k >> (vars.length - 1 - j) & 1); }); rows.push({ in: vars.map((v) => +e[v]), out: ps.map((p) => +p.f(e)) }); }
    return { vars, exprs: list, rows };
  }
  /* ---------- board objects ---------- */
  const BLK = '#1f2a30', COLS = ['#cfe3f7', '#fbdcc0', '#d3ecd1', '#f4d1e4', '#e2dcf5', '#fff2b8', '#cdeee8', '#e8e8e8'];
  const cell = (x, y, w, h, text, o) => Object.assign({ t: 'shape', kind: 'rect', x, y, w, h, fill: '#ffffff', stroke: BLK, lw: 1.5, tc: BLK, fs: 15, text: String(text) }, o || {});
  function gridObjs(head, rows, cw, ch) { const o = []; head.forEach((x, i) => o.push(cell(i * cw, 0, cw, ch, x, { fill: '#dfe6ee', b: true }))); rows.forEach((r, j) => r.forEach((x, i) => o.push(cell(i * cw, (j + 1) * ch, cw, ch, x)))); return o; }
  function ganttObjs(res) {
    const unit = Math.max(26, Math.min(60, 900 / Math.max(res.end, 1))), o = [], names = [...new Set(res.rows.map((r) => r.name))];
    res.seg.forEach((s) => { const idle = s.name === 'idle'; o.push(cell(s.start * unit, 0, (s.end - s.start) * unit, 46, idle ? '' : s.name, { fill: idle ? '#f2f2f2' : COLS[names.indexOf(s.name) % COLS.length], lw: 1.5 })); });
    const ticks = [...new Set(res.seg.flatMap((s) => [s.start, s.end]))]; ticks.forEach((t) => o.push({ t: 'text', x: t * unit - 4, y: 52, w: 44, text: String(t), size: 14, align: 'center' }));
    const tbl = gridObjs(['Process', 'Arrival', 'Burst', 'Finish', 'Turnaround', 'Waiting'], res.rows.map((r) => [r.name, r.at, r.bt, r.finish, r.turnaround, r.waiting]), 112, 32); tbl.forEach((x) => { x.y += 96; o.push(x); });
    o.push({ t: 'text', x: 0, y: 96 + 32 * (res.rows.length + 1) + 10, w: 980, text: 'Average waiting = ' + res.avgWait.toFixed(2) + '    Average turnaround = ' + res.avgTurn.toFixed(2) + '    Average response = ' + res.avgResp.toFixed(2), size: 16 }); return o;
  }
  function subnetObjs(r) { const rows = [['IP address', r.ip + '/' + r.prefix], ['Subnet mask', r.mask], ['Mask (binary)', r.binaryMask], ['Wildcard', r.wildcard], ['Network', r.network], ['Broadcast', r.broadcast], ['First host', r.first], ['Last host', r.last], ['Usable hosts', r.hosts], ['Class', r.cls]]; const o = []; rows.forEach((x, j) => { o.push(cell(0, j * 32, 150, 32, x[0], { fill: '#dfe6ee' })); o.push(cell(150, j * 32, 300, 32, x[1])); }); return o; }
  function truthObjs(t) { const head = t.vars.concat(t.exprs), body = t.rows.map((r) => r.in.concat(r.out)); const w = Math.max(54, Math.min(170, Math.max(...t.exprs.map((e) => e.length)) * 9 + 20)); const xs = []; let x = 0; head.forEach((_, i) => { xs.push(x); x += i < t.vars.length ? 54 : w; }); const out = [];
    head.forEach((hd, i) => out.push(cell(xs[i], 0, i < t.vars.length ? 54 : w, 32, hd, { fill: i < t.vars.length ? '#dfe6ee' : '#f6e3c8' })));
    body.forEach((r, j) => r.forEach((v, i) => out.push(cell(xs[i], (j + 1) * 32, i < t.vars.length ? 54 : w, 32, v, { fill: i >= t.vars.length ? (v ? '#d3ecd1' : '#ffffff') : '#ffffff' })))); return out; }
  const api = { ip2n, n2ip, subnet, splitSubnets, schedule, parseBool, truthTable, ganttObjs, subnetObjs, truthObjs, gridObjs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.WB_CS = api;

  /* ---------- dialog ---------- */
  if (typeof document === 'undefined') return;
  g.WB_CSUI = { open(ctx) {
    const { h, addObjs, toast, root } = ctx; const ar = document.documentElement.lang === 'ar', L = (a, b) => (ar ? b : a);
    const inp = (v, w, id) => h('input', { value: v, id, dir: 'ltr', style: 'height:30px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 8px;font:inherit;width:' + (w || 140) + 'px' });
    const msg = h('div', { id: 'csMsg', style: 'min-height:20px;margin-top:6px;font-size:12px;color:var(--text-2);white-space:pre-wrap' }); const body = h('div'); let tab = 'subnet';
    const tabs = h('div', { style: 'display:flex;gap:6px;margin-bottom:10px' });
    const draw = () => { tabs.replaceChildren(...[['subnet', L('IP subnet', 'شبكة فرعية IP')], ['cpu', L('CPU scheduling', 'جدولة المعالج')], ['truth', L('Truth table', 'جدول الحقيقة')], ['plot', L('Plot / chart', 'رسم دالة / مخطط')]].map(([k, t]) => h('button', { class: 'btn' + (k === tab ? ' primary' : ''), onclick: () => { tab = k; draw(); } }, t))); body.replaceChildren(); msg.textContent = ''; msg.style.color = '';
      if (tab === 'subnet') { const ip = inp('192.168.10.37', 150, 'csIp'), pf = inp('26', 60, 'csPf'), parts = inp('4', 60, 'csParts'); const show = () => { try { const r = subnet(ip.value, pf.value); msg.style.color = ''; msg.textContent = r.network + '/' + r.prefix + '  ' + r.first + ' - ' + r.last + '  broadcast ' + r.broadcast + '  hosts ' + r.hosts; return r; } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } };
        body.append(h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, L('Address', 'العنوان'), ip, '/', pf, h('button', { class: 'btn', onclick: show }, L('Calculate', 'احسب')), h('button', { class: 'btn primary', id: 'csDraw', onclick: () => { const r = show(); if (r) { addObjs(subnetObjs(r)); } } }, L('Draw table', 'ارسم الجدول'))), h('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:8px' }, L('Split into', 'قسّم إلى'), parts, L('equal subnets', 'شبكات متساوية'), h('button', { class: 'btn', id: 'csSplit', onclick: () => { try { const s = splitSubnets(ip.value, pf.value, +parts.value); addObjs(gridObjs(['#', 'Network', 'Mask', 'First', 'Last', 'Broadcast', 'Hosts'], s.map((r, i) => [i + 1, r.network + '/' + r.prefix, r.mask, r.first, r.last, r.broadcast, r.hosts]), 130, 32)); } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } } }, L('Draw subnet table', 'ارسم جدول الشبكات')))); show(); }
      else if (tab === 'cpu') { const ta = h('textarea', { id: 'csProcs', dir: 'ltr', style: 'width:100%;height:110px;font:13px Consolas,monospace;background:var(--surface-2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:6px' }); ta.value = 'P1 0 8\nP2 1 4\nP3 2 9\nP4 3 5'; const al = h('select', { id: 'csAlgo', style: 'height:30px' }, [['FCFS', 'FCFS'], ['SJF', 'SJF (non-preemptive)'], ['SRTF', 'SRTF (preemptive SJF)'], ['RR', 'Round robin'], ['PRIORITY', 'Priority (lower = first)']].map(([v, t]) => h('option', { value: v }, t))); const qn = inp('3', 50, 'csQ');
        body.append(h('div', { class: 'pe-small', style: 'margin-bottom:4px' }, L('One process per line: name arrival burst [priority]', 'عملية في كل سطر: الاسم الوصول الزمن [الأولوية]')), ta, h('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:8px' }, al, L('quantum', 'الكم'), qn, h('button', { class: 'btn primary', id: 'csGantt', onclick: () => { try { const ps = ta.value.split('\n').map((l) => l.trim().split(/[\s,]+/)).filter((p) => p[0]).map((p) => ({ name: p[0], at: p[1], bt: p[2], pr: p[3] })); const r = schedule(ps, al.value, qn.value); addObjs(ganttObjs(r)); msg.textContent = 'avg waiting ' + r.avgWait.toFixed(2) + ', avg turnaround ' + r.avgTurn.toFixed(2); } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } } }, L('Draw Gantt chart', 'ارسم مخطط جانت')))); }
      else if (tab === 'plot') { const fx = inp('sin(x); x^2/4', 300, 'csFx'), a = inp('-6', 60, 'csX0'), b2 = inp('6', 60, 'csX1'), ta = h('textarea', { id: 'csCsv', dir: 'ltr', style: 'width:100%;height:80px;font:13px Consolas,monospace;background:var(--surface-2);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:6px;margin-top:6px' }); ta.value = 'Q1,12\nQ2,19\nQ3,7\nQ4,15';
        body.append(h('div', { class: 'pe-small' }, L('Functions of x, separated by semicolons: + - * / ^ sin cos tan sqrt abs ln log exp pi e', 'دوال في x مفصولة بفاصلة منقوطة')), h('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:4px' }, fx, 'x from', a, 'to', b2, h('button', { class: 'btn primary', id: 'csPlot', onclick: () => { try { const r = WB_PLOT.plotObjs(fx.value.split(';').map((s) => s.trim()).filter(Boolean), +a.value, +b2.value); addObjs(r.objs); msg.textContent = 'y range ' + r.lo.toFixed(2) + ' to ' + r.hi.toFixed(2); } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } } }, L('Plot', 'ارسم'))), h('div', { class: 'pe-small', style: 'margin-top:10px' }, L('Bar chart from CSV (label,value per line)', 'مخطط أعمدة من CSV (الاسم,القيمة في كل سطر)')), ta, h('button', { class: 'btn', id: 'csBars', style: 'margin-top:6px', onclick: () => { try { addObjs(WB_PLOT.barObjs(WB_PLOT.parseCsv(ta.value))); } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } } }, L('Draw bar chart', 'ارسم المخطط'))); }
      else { const ex = inp('(A & B) | !C', 360, 'csExpr'); body.append(h('div', { class: 'pe-small', style: 'margin-bottom:4px' }, L('Operators: ! ~ & | ^ -> <->  or  and or not xor nand nor. Separate several outputs with a semicolon.', 'العوامل: ! & | ^ -> <-> أو and or not xor nand nor. افصل المخرجات بفاصلة منقوطة.')), h('div', { style: 'display:flex;gap:8px;align-items:center' }, ex, h('button', { class: 'btn primary', id: 'csTruth', onclick: () => { try { const t = truthTable(ex.value.split(';')); addObjs(truthObjs(t)); msg.textContent = t.rows.length + ' rows'; } catch (e) { msg.style.color = '#a4262c'; msg.textContent = e.message; } } }, L('Draw table', 'ارسم الجدول')))); } };
    draw(); const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal', style: 'width:680px;max-width:94vw' }, h('h2', null, L('Teaching calculators', 'حاسبات تعليمية')), tabs, body, msg, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, L('Close', 'إغلاق'))))); root.append(bg);
  } };
})(typeof window !== 'undefined' ? window : globalThis);
