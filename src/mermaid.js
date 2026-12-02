/* Text to diagram: a practical subset of Mermaid syntax (flowcharts and sequence diagrams) is parsed and laid out automatically.
   Original implementation (parser, layered auto-layout), no Mermaid code is used. Also exports a flowchart on the board back to text. */
(function () {
  const clean = (s) => String(s || '').replace(/^["']|["']$/g, '').replace(/<br\s*\/?>/gi, '\n').trim();
  /* ---------- flowchart ---------- */
  const SHAPES = [[/^\(\((.*)\)\)$/s, 'ellipse'], [/^\(\[(.*)\]\)$/s, 'round'], [/^\[\((.*)\)\]$/s, 'round'], [/^\[\[(.*)\]\]$/s, 'rect'], [/^\{\{(.*)\}\}$/s, 'hexagon'], [/^\[\/(.*)\/\]$/s, 'para'], [/^\{(.*)\}$/s, 'diamond'], [/^\((.*)\)$/s, 'round'], [/^\[(.*)\]$/s, 'rect'], [/^>(.*)\]$/s, 'rarrow']];
  function parseFlow(src) {
    const lines = src.split(/\r?\n|;/).map(l => l.replace(/%%.*$/, '').trim()).filter(Boolean); const head = /^(?:graph|flowchart)\s*(TD|TB|BT|LR|RL)?/i.exec(lines[0] || ''); if (!head) throw new Error('Start with "graph TD" or "flowchart LR"');
    const dir = (head[1] || 'TD').toUpperCase().replace('TB', 'TD'), nodes = new Map(), edges = [], warn = [];
    const node = (tok) => { const m = /^([A-Za-z_][\w-]*)\s*(.*)$/s.exec(tok.trim()); if (!m) throw new Error('Cannot read node: ' + tok); let n = nodes.get(m[1]); if (!n) { n = { id: m[1], text: m[1], kind: 'rect' }; nodes.set(m[1], n); } const rest = m[2].trim(); if (rest) { let ok = false; for (const [re, k] of SHAPES) { const mm = re.exec(rest); if (mm) { n.text = clean(mm[1]); n.kind = k; ok = true; break; } } if (!ok) warn.push('Ignored: ' + rest.slice(0, 30)); } return n; };
    const ARROW = /(<?(?:-->|---|-\.->|-\.-|==>|===|--[ox>]|-{2,}>?))(?:\|([^|]*)\|)?/;
    for (const raw of lines.slice(1)) {
      const l = raw; if (/^(subgraph|end|classDef|class|style|linkStyle|click|direction)\b/.test(l)) { if (!/^end$/.test(l)) warn.push('Skipped: ' + l.slice(0, 30)); continue; }
      /* split a chain "A --> B -.-> C" into tokens: node, arrow, node ... */
      const re = /\s*(<?-->|<?---|-\.->|-\.-|==>|===|<?--[ox]|--\s[^>-]*?\s-->|--\s[^>-]*?\s---)\s*(?:\|([^|]*)\|)?\s*/g; const parts = []; let last = 0, m; const arrows = [];
      while ((m = re.exec(l))) { parts.push(l.slice(last, m.index)); let lab = m[2]; const am = m[1]; if (/^--\s/.test(am)) { lab = am.replace(/^--\s/, '').replace(/\s--->?$/, ''); } arrows.push({ dashed: /-\./.test(am), thick: /==/.test(am), arrow: /(>|o|x)$/.test(am) ? 1 : 0, label: clean(lab) }); last = m.index + m[0].length; }
      parts.push(l.slice(last)); if (parts.length === 1) { if (parts[0].trim()) node(parts[0]); continue; }
      const groups = parts.map(p => p.split('&').map(x => x.trim()).filter(Boolean).map(node));
      for (let i = 0; i < arrows.length; i++) for (const a of groups[i]) for (const b of groups[i + 1]) edges.push({ from: a.id, to: b.id, ...arrows[i] });
    }
    return { type: 'flow', dir, nodes: [...nodes.values()], edges, warn };
  }
  /* ---------- layered auto-layout (longest-path layering, barycentre ordering) ---------- */
  function layout(g) {
    const ids = g.nodes.map(n => n.id), idx = new Map(ids.map((d, i) => [d, i])), out = ids.map(() => []), inn = ids.map(() => []); const back = new Set();
    const state = ids.map(() => 0); const dfs = (u) => { state[u] = 1; for (const [v, ei] of out[u].map(v => v)) { } }; /* placeholder, replaced below */
    g.edges.forEach((e, i) => { const a = idx.get(e.from), b = idx.get(e.to); if (a == null || b == null) return; out[a].push([b, i]); });
    const st = ids.map(() => 0), stack = []; for (let s = 0; s < ids.length; s++) { if (st[s]) continue; stack.push([s, 0]); st[s] = 1; while (stack.length) { const top = stack[stack.length - 1], u = top[0]; if (top[1] < out[u].length) { const [v, ei] = out[u][top[1]++]; if (st[v] === 1) back.add(ei); else if (!st[v]) { st[v] = 1; stack.push([v, 0]); } } else { st[u] = 2; stack.pop(); } } }
    const fw = ids.map(() => []); g.edges.forEach((e, i) => { const a = idx.get(e.from), b = idx.get(e.to); if (a == null || b == null || back.has(i) || a === b) return; fw[a].push(b); inn[b].push(a); });
    const layer = ids.map(() => 0); let ch = true, guard = 0; while (ch && guard++ < ids.length + 2) { ch = false; for (let u = 0; u < ids.length; u++) for (const v of fw[u]) if (layer[v] < layer[u] + 1) { layer[v] = layer[u] + 1; ch = true; } }
    const L = []; ids.forEach((d, i) => { (L[layer[i]] = L[layer[i]] || []).push(i); }); const rows = L.filter(Boolean);
    const pos = ids.map(() => 0); rows.forEach(r => r.forEach((u, i) => pos[u] = i));
    for (let sw = 0; sw < 6; sw++) { const down = sw % 2 === 0; const seq = down ? rows.slice(1) : rows.slice(0, -1).reverse(); for (const r of seq) { const bc = (u) => { const ns = down ? inn[u] : fw[u]; return ns.length ? ns.reduce((s, v) => s + pos[v], 0) / ns.length : pos[u]; }; r.sort((p, q) => bc(p) - bc(q) || pos[p] - pos[q]); r.forEach((u, i) => pos[u] = i); } }
    const size = g.nodes.map(n => { const lines = n.text.split('\n'), w = Math.max(...lines.map(x => x.length)) * 9.5 + 34; const dia = n.kind === 'diamond'; return { w: Math.max(dia ? 130 : 100, w * (dia ? 1.5 : 1)), h: (dia ? 84 : 56) + (lines.length - 1) * 20 }; });
    const horiz = g.dir === 'LR' || g.dir === 'RL', GAP = 46, LG = 84; let off = 0; const place = ids.map(() => ({ x: 0, y: 0 })); const spans = rows.map(r => r.reduce((s, u) => s + (horiz ? size[u].h : size[u].w) + GAP, -GAP)); const maxSpan = Math.max(...spans);
    rows.forEach((r, li) => { const depth = Math.max(...r.map(u => horiz ? size[u].w : size[u].h)); let p = (maxSpan - spans[li]) / 2; for (const u of r) { const w = size[u].w, h = size[u].h; if (horiz) { place[u] = { x: off + (depth - w) / 2, y: p }; p += h + GAP; } else { place[u] = { x: p, y: off + (depth - h) / 2 }; p += w + GAP; } } off += depth + LG; });
    if (g.dir === 'BT') place.forEach((p, i) => { p.y = off - LG - p.y - size[i].h; }); if (g.dir === 'RL') place.forEach((p, i) => { p.x = off - LG - p.x - size[i].w; });
    return { place, size, back };
  }
  function flowObjs(g) {
    const { place, size, back } = layout(g), ids = new Map(g.nodes.map((n, i) => [n.id, i])), objs = [], horiz = g.dir === 'LR' || g.dir === 'RL', rev = g.dir === 'BT' || g.dir === 'RL';
    const site = (side) => ({ right: 0, bottom: 1, top: 2, left: 3 })[side];
    g.nodes.forEach((n, i) => objs.push({ id: 'mm_' + n.id, t: 'shape', kind: n.kind, x: place[i].x, y: place[i].y, w: size[i].w, h: size[i].h, fill: '#e9f1fb', stroke: '#1f2a30', lw: 2, tc: '#111111', text: n.text }));
    g.edges.forEach((e, i) => { const a = ids.get(e.from), b = ids.get(e.to); if (a == null || b == null) return; const pa = place[a], pb = place[b], sa = size[a], sb = size[b]; const bk = back.has(i) || a === b; let s1, s2; if (!bk) { if (horiz) { s1 = rev ? 'left' : 'right'; s2 = rev ? 'right' : 'left'; } else { s1 = rev ? 'top' : 'bottom'; s2 = rev ? 'bottom' : 'top'; } } else { if (horiz) { s1 = 'top'; s2 = 'top'; } else { s1 = 'right'; s2 = 'right'; } }
      const pt = (p, s, side) => side === 'top' ? [p.x + s.w / 2, p.y] : side === 'bottom' ? [p.x + s.w / 2, p.y + s.h] : side === 'left' ? [p.x, p.y + s.h / 2] : [p.x + s.w, p.y + s.h / 2];
      if (bk) { let best = 1e18; for (const x of ['top', 'right', 'bottom', 'left']) for (const y of ['top', 'right', 'bottom', 'left']) { const P = pt(pa, sa, x), Q = pt(pb, sb, y), d = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (d < best && a !== b) { best = d; s1 = x; s2 = y; } } if (a === b) { s1 = 'right'; s2 = 'top'; } }
      const A = pt(pa, sa, s1), B = pt(pb, sb, s2);
      objs.push({ t: 'shape', kind: 'arrow', x: A[0], y: A[1], w: B[0] - A[0], h: B[1] - A[1], stroke: '#1f2a30', lw: e.thick ? 4 : 2, head: e.arrow === 0 ? 'none' : 'filled', dash: e.dashed ? [4, 3] : undefined, label: e.label || undefined, a1: 'mm_' + e.from, s1: site(s1), a2: 'mm_' + e.to, s2: site(s2) }); });
    objs.forEach(o => { if (o.dash === undefined) delete o.dash; if (o.label === undefined) delete o.label; });
    return objs;
  }
  /* ---------- sequence diagram ---------- */
  function parseSeq(src) {
    const lines = src.split(/\r?\n/).map(l => l.replace(/%%.*$/, '').trim()).filter(Boolean); if (!/^sequenceDiagram/i.test(lines[0] || '')) throw new Error('Start with "sequenceDiagram"'); const names = [], alias = {}, msgs = [], warn = []; let auto = false;
    const add = (id) => { if (!(id in alias)) { alias[id] = id; names.push(id); } return id; };
    for (const l of lines.slice(1)) { let m;
      if ((m = /^(?:participant|actor)\s+(\S+)(?:\s+as\s+(.+))?$/i.exec(l))) { const id = m[1]; if (!(id in alias)) names.push(id); alias[id] = clean(m[2] || id); continue; }
      if (/^autonumber/i.test(l)) { auto = true; continue; }
      if ((m = /^Note\s+(?:over|left of|right of)\s+([^:,]+)(?:,[^:]+)?:\s*(.*)$/i.exec(l))) { add(m[1].trim()); msgs.push({ note: clean(m[2]), at: alias[m[1].trim()] || m[1].trim(), w: Math.max(120, m[2].length * 8 + 24) }); continue; }
      if ((m = /^([^\s-]+)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*([^\s:]+)\s*:\s*(.*)$/.exec(l))) { const a = add(m[1]), b = add(m[3]); msgs.push({ from: a, to: b, label: clean(m[4]), dashed: m[2].startsWith('--'), head: /x/.test(m[2]) ? 'bar' : /\)/.test(m[2]) ? 'half' : /^-+>$/.test(m[2]) ? 'open' : undefined, self: a === b }); continue; }
      if (/^(loop|alt|opt|par|else|end|rect|activate|deactivate|title)\b/i.test(l)) { warn.push('Skipped: ' + l.slice(0, 30)); continue; }
      warn.push('Not understood: ' + l.slice(0, 40)); }
    return { type: 'seq', names, alias, msgs, auto, warn };
  }
  function seqObjs(g) { const T = window.WB_TEMPLATES; const names = g.names.map(n => g.alias[n]); const msgs = g.msgs.map(m => m.note != null ? { note: m.note, at: g.alias[m.at] || m.at, w: m.w } : Object.assign({}, m, { from: g.alias[m.from], to: g.alias[m.to] })); return T.sequence(names, msgs, { numbered: g.auto }); }
  function parse(src) { const first = (src.split(/\r?\n/).find(l => l.trim() && !/^\s*%%/.test(l)) || '').trim(); if (/^sequenceDiagram/i.test(first)) return parseSeq(src); if (/^(graph|flowchart)\b/i.test(first)) return parseFlow(src); throw new Error('Supported: flowchart / graph (TD, LR, BT, RL) and sequenceDiagram'); }
  function toObjs(src) { const g = parse(src.replace(/^\s*%%.*$/gm, '')); const objs = g.type === 'flow' ? flowObjs(g) : seqObjs(g); return { objs, warn: g.warn, nodes: g.type === 'flow' ? g.nodes.length : g.names.length, edges: g.type === 'flow' ? g.edges.length : g.msgs.length, type: g.type }; }
  /* ---------- board to text (flowcharts) ---------- */
  function fromBoard(objs) {
    const sh = objs.filter(o => o.t === 'shape' && !WB.LINES.includes(o.kind) && o.text), by = new Map(sh.map((o, i) => [o.id, 'N' + (i + 1)])); const open = { rect: ['[', ']'], round: ['(', ')'], ellipse: ['((', '))'], diamond: ['{', '}'], hexagon: ['{{', '}}'], para: ['[/', '/]'] };
    const L = ['flowchart TD']; for (const o of sh) { const [a, b] = open[o.kind] || ['[', ']']; L.push('  ' + by.get(o.id) + a + '"' + String(o.text).replace(/"/g, "'").replace(/\n/g, '<br/>') + '"' + b); }
    for (const o of objs) { if (o.t !== 'shape' || !WB.LINES.includes(o.kind) || !by.has(o.a1) || !by.has(o.a2)) continue; const ar = o.kind === 'line' ? '---' : (o.dash || o.kind === 'dashed') ? '-.->' : '-->'; L.push('  ' + by.get(o.a1) + ' ' + ar + (o.label ? '|' + String(o.label).replace(/\|/g, '/') + '|' : '') + ' ' + by.get(o.a2)); }
    return L.join('\n');
  }
  window.WB_MERMAID = { parse, toObjs, fromBoard };
})();
