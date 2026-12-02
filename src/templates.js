/* Diagram templates for papers and teaching: protocol sequence diagrams (lifelines + numbered messages), block / architecture diagrams and layered stacks.
   Everything is made of normal objects (rectangles, lines, arrows), so it can be edited, recoloured and exported like anything drawn by hand. */
(function () {
  const BLACK = '#111111', WHITE = '#ffffff';
  const rect = (x, y, w, h, text, o) => Object.assign({ t: 'shape', kind: 'rect', x, y, w, h, fill: WHITE, stroke: BLACK, lw: 1.5, tc: BLACK, fs: 16, text }, o || {});
  const line = (kind, x1, y1, x2, y2, o) => Object.assign({ t: 'shape', kind, x: x1, y: y1, w: x2 - x1, h: y2 - y1, stroke: BLACK, lw: 1.5 }, o || {});
  /* names: lifeline titles. msgs: {from,to,label,dashed,note,self,head}. A message with only {note} is a box over a lifeline; {gap:n} adds space. */
  function sequence(names, msgs, opt) {
    opt = opt || {}; let need = 0; for (const m of msgs) if (!m.self && !m.note && m.from != null && Math.abs(names.indexOf(m.from) - names.indexOf(m.to)) === 1) need = Math.max(need, (m.label || '').length * 8.6 + 70); const gx = Math.max(opt.gap || 230, need), hw = opt.boxW || 130, hh = 44, top = 0, objs = [], step = opt.step || 58, numbered = opt.numbered !== false;
    const cx = (i) => i * gx + hw / 2; let y = top + hh + 36, n = 0; const ys = [];
    const rows = []; for (const m of msgs) { if (m.gap) { y += m.gap; continue; } rows.push([m, y]); y += m.self ? step + 18 : step; }
    const bottom = y + 6;
    names.forEach((nm, i) => { objs.push(line('line', cx(i), top + hh, cx(i), bottom, { dash: [6, 4], lw: 1, head: 'none', lifeline: true })); });
    names.forEach((nm, i) => objs.push(rect(i * gx, top, hw, hh, nm, { bold: true, fill: opt.headFill || '#e9eef5' })));
    for (const [m, yy] of rows) {
      if (m.note) { const i = names.indexOf(m.at != null ? m.at : m.from), w = (m.w || 170); objs.push(rect(cx(i) - w / 2, yy - 18, w, 36, m.note, { fill: '#fff7d6', fs: 14, lw: 1 })); continue; }
      const a = names.indexOf(m.from), b = names.indexOf(m.to), label = (numbered && !m.nonum ? ++n + '. ' : '') + (m.label || '');
      if (m.self) { const x = cx(a); objs.push(line('line', x, yy - 8, x + 50, yy - 8, { head: 'none' }), line('line', x + 50, yy - 8, x + 50, yy + 14, { head: 'none' }), line('arrow', x + 50, yy + 14, x, yy + 14, { head: m.head || 'filled' })); objs.push({ t: 'text', x: x + 58, y: yy - 10, w: 330, text: label, size: 15, color: BLACK }); continue; }
      objs.push(line('arrow', cx(a), yy, cx(b), yy, { head: m.head || (m.dashed ? 'open' : 'filled'), dash: m.dashed ? [5, 3] : null, label: label, lfs: opt.lfs || 15, lff: opt.lff }));
    }
    for (const o of objs) { if (o.dash == null) delete o.dash; }
    return objs;
  }
  /* boxes in a row (or column) joined by arrows that follow the shapes. items: strings or {text,fill}. */
  function chain(items, opt) {
    opt = opt || {}; const w = opt.w || 150, h = opt.h || 64, gap = opt.gap || 70, vert = !!opt.vertical, objs = [];
    items.forEach((it, i) => { const t = typeof it === 'string' ? { text: it } : it; objs.push(rect(vert ? 0 : i * (w + gap), vert ? i * (h + gap) : 0, w, h, t.text, Object.assign({ id: WB.uid(), fill: t.fill || WHITE }, t.o || {}))); });
    const nb = objs.length; for (let i = 0; i + 1 < nb; i++) { const a = objs[i], b = objs[i + 1]; objs.push(Object.assign(vert ? line('arrow', a.x + w / 2, a.y + h, b.x + w / 2, b.y) : line('arrow', a.x + w, a.y + h / 2, b.x, b.y / 1 + h / 2), { head: 'filled', a1: a.id, s1: vert ? 1 : 0, a2: b.id, s2: vert ? 2 : 3, label: (opt.labels || [])[i] || '' })); }
    return objs;
  }
  function layers(names, opt) { opt = opt || {}; const w = opt.w || 360, h = opt.h || 46; return names.map((n, i) => rect(0, i * (h - 1.5), w, h, n, { fill: (opt.fills || [])[i] || WHITE })); }

  /* graph helper: nodes {id,x,y,w,h,text,kind,dev,fill}, edges {a,b,label,head,tail,dash}. Edges are glued to node sides so they follow when nodes move. */
  function graph(nodes, edges) {
    const objs = [], idOf = {}; nodes.forEach((n) => { const id = WB.uid(); idOf[n.id] = { id, n };
      objs.push(n.dev ? { id, t: 'shape', kind: 'dev', dev: n.dev, x: n.x, y: n.y, w: n.w || 72, h: n.h || 72, fill: n.fill || '#e6eef7', stroke: BLACK, lw: 1.5, tc: BLACK, fs: 14, text: n.text || '' } : rect(n.x, n.y, n.w || 150, n.h || 54, n.text || '', Object.assign({ id, kind: n.kind || 'rect', fill: n.fill || WHITE }, n.o || {}))); });
    const ctr = (q) => [q.n.x + (q.n.w || (q.n.dev ? 72 : 150)) / 2, q.n.y + (q.n.h || (q.n.dev ? 72 : 54)) / 2];
    const site = (q, tx, ty) => { const [cx, cy] = ctr(q), w = (q.n.w || (q.n.dev ? 72 : 150)) / 2, h = (q.n.h || (q.n.dev ? 72 : 54)) / 2, dx = tx - cx, dy = ty - cy; return Math.abs(dx) * h > Math.abs(dy) * w ? (dx > 0 ? { s: 0, p: [cx + w, cy] } : { s: 3, p: [cx - w, cy] }) : (dy > 0 ? { s: 1, p: [cx, cy + h] } : { s: 2, p: [cx, cy - h] }); };
    edges.forEach((e) => { const A = idOf[e.a], B = idOf[e.b], ca = ctr(A), cb = ctr(B), sa = site(A, cb[0], cb[1]), sb = site(B, ca[0], ca[1]);
      objs.push(Object.assign(line(e.elbow ? 'elbow' : 'arrow', sa.p[0], sa.p[1], sb.p[0], sb.p[1]), { head: e.head || 'none', tail: e.tail, dash: e.dash ? [5, 4] : undefined, label: e.label, a1: A.id, s1: sa.s, a2: B.id, s2: sb.s })); });
    return objs;
  }
  const cls = (id, x, y, name, attrs, meths) => { const w = 170, o = []; const hN = 34, hA = 22 * Math.max(1, attrs.length) + 10, hM = 22 * Math.max(1, meths.length) + 10; return { nodes: [{ id, x, y, w, h: hN + hA + hM, text: '', o: { fill: '#ffffff' } }], parts: [rect(x, y, w, hN, name, { fill: '#dfe6ee', fs: 16 }), rect(x, y + hN, w, hA, attrs.join('\n'), { fs: 13 }), rect(x, y + hN + hA, w, hM, meths.join('\n'), { fs: 13 })] }; };

  /* swimlane: lanes (horizontal bands with a title column) and steps placed in lanes, connected by arrows glued to the steps */
  function swimlane(lanes, steps, links, opt) {
    opt = opt || {}; const LH = opt.laneH || 130, TW = 100, CW = opt.colW || 170, W = TW + CW * (1 + Math.max(...steps.map((s) => s.col))), o = [];
    lanes.forEach((n, i) => { o.push(rect(0, i * LH, W, LH, '', { fill: i % 2 ? '#f6f8fb' : '#ffffff' })); o.push(rect(0, i * LH, TW, LH, n, { fill: '#dfe6ee', fs: 14 })); });
    const nodes = steps.map((s) => ({ id: s.id, x: TW + s.col * CW + 15, y: s.lane * LH + (LH - 54) / 2, w: CW - 30, h: 54, text: s.text, kind: s.kind || 'rect', fill: s.fill || '#ffffff' }));
    return o.concat(graph(nodes, links.map((l) => ({ a: l[0], b: l[1], head: 'filled', label: l[2] }))));
  }
  /* container: a titled dashed frame to group related shapes (move/resize it like any rectangle, send it to back) */
  const container = (x, y, w, h, title, fill) => [rect(x, y, w, h, '', { fill: fill || '#f4f7fb', stroke: '#6b7a8a', lw: 1.5, dash: [8, 5] }), { t: 'text', x: x + 10, y: y + 6, w: w - 20, text: title, size: 16, bold: true }];
  function umlClasses() {
    const A = cls('a', 150, 0, 'Shape', ['- name: String', '# color: Color'], ['+ area(): double', '+ draw()']), B = cls('b', 0, 230, 'Circle', ['- radius: double'], ['+ area(): double']), C = cls('c', 300, 230, 'Rectangle', ['- width: double', '- height: double'], ['+ area(): double']), D = cls('d', 520, 0, 'Canvas', ['- shapes: List'], ['+ add(s: Shape)', '+ render()']);
    const ns = [].concat(A.nodes, B.nodes, C.nodes, D.nodes).map((n) => Object.assign(n, { fill: 'none', o: { fill: 'none', lw: 0.1, stroke: 'transparent' } }));
    const g = graph(ns, [{ a: 'b', b: 'a', head: 'hollow' }, { a: 'c', b: 'a', head: 'hollow' }, { a: 'd', b: 'a', head: 'open', label: '0..*', dash: false }]);
    return g.concat(A.parts, B.parts, C.parts, D.parts);
  }
  function erDiagram() {
    const E = (id, x, y, t) => ({ id, x, y, w: 150, h: 54, text: t, fill: '#dfe6ee' }), R = (id, x, y, t) => ({ id, x, y, w: 130, h: 70, text: t, kind: 'diamond', fill: '#ffffff' });
    return graph([E('s', 0, 60, 'Student'), R('r', 260, 50, 'enrols in'), E('c', 520, 60, 'Course'), E('t', 520, 240, 'Teacher'), R('r2', 260, 230, 'teaches'), E('d', 0, 240, 'Department')],
      [{ a: 'r', b: 's', head: 'crow', label: 'N' }, { a: 'r', b: 'c', head: 'crow', label: 'M' }, { a: 'r2', b: 't', head: 'bar', label: '1' }, { a: 'r2', b: 'c', head: 'crow', label: 'N' }, { a: 'd', b: 's', head: 'crow' }]);
  }
  function orgChart() {
    const n = (id, x, y, t, f) => ({ id, x, y, w: 150, h: 50, text: t, fill: f || WHITE, kind: 'round' });
    return graph([n('a', 280, 0, 'Head', '#dfe6ee'), n('b', 60, 120, 'Manager A'), n('c', 500, 120, 'Manager B'), n('d', 0, 240, 'Team 1'), n('e', 170, 240, 'Team 2'), n('f', 440, 240, 'Team 3'), n('g', 610, 240, 'Team 4')],
      [{ a: 'a', b: 'b' }, { a: 'a', b: 'c' }, { a: 'b', b: 'd' }, { a: 'b', b: 'e' }, { a: 'c', b: 'f' }, { a: 'c', b: 'g' }]);
  }
  function mindMap() {
    const c = { id: 'c', x: 260, y: 150, w: 180, h: 80, text: 'Main idea', kind: 'ellipse', fill: '#fff2b8' }, br = [['Topic 1', 20, 0, '#cfe3f7'], ['Topic 2', 520, 0, '#d3ecd1'], ['Topic 3', 20, 300, '#fbdcc0'], ['Topic 4', 520, 300, '#f4d1e4'], ['Topic 5', 270, 330, '#e2dcf5']];
    const ns = [c].concat(br.map((b, i) => ({ id: 'b' + i, x: b[1], y: b[2], w: 160, h: 54, text: b[0], kind: 'ellipse', fill: b[3] })));
    return graph(ns, br.map((b, i) => ({ a: 'c', b: 'b' + i })));
  }
  function topology(kind) {
    const D = (id, x, y, dev, t) => ({ id, x, y, dev, text: t });
    if (kind === 'star') return graph([D('s', 200, 140, 'switch', 'Switch'), D('a', 20, 20, 'pc', 'PC 1'), D('b', 380, 20, 'pc', 'PC 2'), D('c', 20, 270, 'laptop', 'Laptop'), D('d', 380, 270, 'server', 'Server')], ['a', 'b', 'c', 'd'].map((x) => ({ a: 's', b: x })));
    if (kind === 'bus') return graph([D('a', 0, 150, 'pc', 'PC 1'), D('b', 170, 150, 'pc', 'PC 2'), D('c', 340, 150, 'server', 'Server'), D('d', 510, 150, 'laptop', 'Laptop')], []).concat([line('line', -20, 120, 610, 120, { lw: 3, head: 'none' })], [0, 170, 340, 510].map((x) => line('line', x + 36, 120, x + 36, 150, { head: 'none' })));
    if (kind === 'ring') return graph([D('a', 180, 0, 'pc', 'A'), D('b', 360, 120, 'pc', 'B'), D('c', 290, 300, 'pc', 'C'), D('d', 70, 300, 'pc', 'D'), D('e', 0, 120, 'pc', 'E')], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'a']].map(([a, b]) => ({ a, b, head: 'filled' })));
    const pos = [[100, 0], [350, 0], [450, 180], [225, 330], [0, 180]], ids = ['a', 'b', 'c', 'd', 'e'], ed = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) ed.push({ a: ids[i], b: ids[j] });
    return graph(pos.map((p, i) => D(ids[i], p[0], p[1], i === 3 ? 'server' : 'router', 'Node ' + (i + 1))), ed);
  }
  function threeTier() { return graph([{ id: 'u', x: 0, y: 70, dev: 'user', text: 'Client' }, { id: 'w', x: 200, y: 70, dev: 'server', text: 'Web server' }, { id: 'a', x: 400, y: 70, dev: 'server', text: 'App server' }, { id: 'd', x: 600, y: 70, dev: 'database', text: 'Database' }], [{ a: 'u', b: 'w', head: 'filled', label: 'HTTPS' }, { a: 'w', b: 'a', head: 'filled', label: 'API' }, { a: 'a', b: 'd', head: 'filled', label: 'SQL' }]); }
  function sdn() { const ys = [['Application plane  (apps: routing, firewall, load balancing)', '#e2dcf5'], ['Control plane  (SDN controller)', '#cfe3f7'], ['Data plane  (switches and routers forwarding packets)', '#d3ecd1']]; const o = ys.map((y, i) => rect(0, i * 90, 520, 70, y[0], { fill: y[1] })); o.push(line('arrow', 130, 70, 130, 90, { head: 'filled', label: 'northbound API' }), line('arrow', 130, 160, 130, 180, { head: 'filled', label: 'southbound (e.g. OpenFlow)' })); return o; }
  const P = { A: 'Alice', B: 'Bob', S: 'Server' };
  const T = [
    { id: 'seq-auth', name: 'Authentication protocol (Alice, Bob, Server)', tags: 'sequence protocol alice bob server auth', make: () => sequence(['Alice', 'Server', 'Bob'], [
      { from: 'Alice', to: 'Server', label: 'ID_A, ID_B, N_A' }, { from: 'Server', to: 'Alice', label: '{K_AB, N_A, ID_B, T}_{K_A}' }, { from: 'Server', to: 'Bob', label: '{K_AB, ID_A, T}_{K_B}' },
      { from: 'Alice', to: 'Bob', label: 'T, {N_A}_{K_AB}' }, { from: 'Bob', to: 'Alice', label: '{N_A + 1}_{K_AB}', dashed: true }, { note: 'Session key K_AB established', at: 'Alice', w: 200 }]) },
    { id: 'seq-tls', name: 'TLS 1.3 handshake (textbook, Client / Server)', tags: 'tls handshake key exchange certificate client server', make: () => sequence(['Client', 'Server'], [
      { from: 'Client', to: 'Server', label: 'ClientHello, key_share' }, { from: 'Server', to: 'Client', label: 'ServerHello, key_share' }, { self: true, from: 'Server', to: 'Server', label: 'derive handshake keys' },
      { from: 'Server', to: 'Client', label: '{Certificate, Finished}', dashed: true }, { self: true, from: 'Client', to: 'Client', label: 'verify certificate' }, { from: 'Client', to: 'Server', label: '{Finished}', dashed: true }, { gap: 8 }, { from: 'Client', to: 'Server', label: 'Application data', head: 'open' }], { gap: 280 }) },
    { id: 'seq-tcp', name: 'TCP three-way handshake', tags: 'tcp syn ack handshake connection', make: () => sequence(['Client', 'Server'], [
      { from: 'Client', to: 'Server', label: 'SYN, seq = x' }, { from: 'Server', to: 'Client', label: 'SYN-ACK, seq = y, ack = x+1' }, { from: 'Client', to: 'Server', label: 'ACK, ack = y+1' }, { note: 'Connection established', at: 'Client', w: 190 }], { gap: 280 }) },
    { id: 'seq-dh', name: 'Diffie-Hellman key exchange (Alice / Bob)', tags: 'diffie hellman key exchange alice bob', make: () => sequence(['Alice', 'Bob'], [
      { self: true, from: 'Alice', to: 'Alice', label: 'choose a, A = g^a mod p' }, { from: 'Alice', to: 'Bob', label: 'g, p, A' }, { self: true, from: 'Bob', to: 'Bob', label: 'choose b, B = g^b mod p' }, { from: 'Bob', to: 'Alice', label: 'B' }, { note: 'Both compute K = g^(ab) mod p', at: 'Alice', w: 230 }], { gap: 260 }) },
    { id: 'seq-blank', name: 'Blank protocol diagram (3 lifelines, 4 messages)', tags: 'sequence blank empty', make: () => sequence(['Alice', 'Server', 'Bob'], [{ from: 'Alice', to: 'Server', label: 'message' }, { from: 'Server', to: 'Bob', label: 'message' }, { from: 'Bob', to: 'Server', label: 'reply', dashed: true }, { from: 'Server', to: 'Alice', label: 'reply', dashed: true }]) },
    { id: 'fig-scalebar', name: 'Scale bar (edit the text)', tags: 'scale bar figure legend length', make: () => [line('line', 0, 0, 120, 0, { head: 'none', lw: 2 }), line('line', 0, -7, 0, 7, { head: 'none', lw: 2 }), line('line', 120, -7, 120, 7, { head: 'none', lw: 2 }), { t: 'text', x: 20, y: -34, w: 100, size: 18, color: BLACK, text: '10 mm' }] },
    { id: 'fig-legend', name: 'Legend (colour-blind safe swatches)', tags: 'legend key figure colour blind okabe', make: () => { const c = ['#0072B2', '#E69F00', '#009E73', '#D55E00'], o = []; c.forEach((col, i) => { o.push(rect(0, i * 34, 26, 22, '', { fill: col, lw: 1 })); o.push({ t: 'text', x: 36, y: i * 34 - 2, w: 160, size: 18, color: BLACK, text: 'Series ' + (i + 1) }); }); return o; } },
    { id: 'blk-iot', name: 'Generic IoT architecture (sensors, gateway, cloud, storage)', tags: 'iot architecture block diagram sensor gateway cloud storage', make: () => chain(['Sensors', 'Gateway', 'Cloud', 'Storage / ledger'], { labels: ['readings', 'MQTT / TLS', 'records'] }) },
    { id: 'blk-pipeline', name: 'Processing pipeline (vertical block diagram)', tags: 'block diagram pipeline flow vertical', make: () => chain(['Input', 'Pre-processing', 'Model / protocol', 'Output'], { vertical: true, gap: 40 }) },
    { id: 'uml-class', name: 'UML class diagram (inheritance, association)', tags: 'uml class diagram inheritance object oriented', make: () => umlClasses() },
    { id: 'er-basic', name: 'ER diagram (entities, relationships, crow\'s foot)', tags: 'er entity relationship database crow foot', make: () => erDiagram() },
    { id: 'org-chart', name: 'Organisation chart', tags: 'org chart hierarchy tree', make: () => orgChart() },
    { id: 'mindmap', name: 'Mind map (1 centre, 5 topics)', tags: 'mind map brainstorm', make: () => mindMap() },
    { id: 'topo-star', name: 'Star topology', tags: 'network topology star switch', make: () => topology('star') },
    { id: 'topo-bus', name: 'Bus topology', tags: 'network topology bus', make: () => topology('bus') },
    { id: 'topo-ring', name: 'Ring topology', tags: 'network topology ring', make: () => topology('ring') },
    { id: 'topo-mesh', name: 'Full mesh topology', tags: 'network topology mesh', make: () => topology('mesh') },
    { id: 'arch-3tier', name: 'Three-tier web architecture', tags: 'web architecture client server database tier', make: () => threeTier() },
    { id: 'arch-sdn', name: 'SDN planes (application, control, data)', tags: 'sdn software defined network control plane data plane', make: () => sdn() },
    { id: 'swim-order', name: 'Swimlane process (Customer, Sales, Warehouse)', tags: 'swimlane process flow lanes business bpmn', make: () => swimlane(['Customer', 'Sales', 'Warehouse'], [{ id: 'a', lane: 0, col: 0, text: 'Place order', kind: 'round' }, { id: 'b', lane: 1, col: 1, text: 'Check order' }, { id: 'c', lane: 1, col: 2, text: 'In stock?', kind: 'diamond' }, { id: 'd', lane: 2, col: 3, text: 'Pack and ship' }, { id: 'e', lane: 0, col: 4, text: 'Receive goods', kind: 'round' }], [['a', 'b'], ['b', 'c'], ['c', 'd', 'yes'], ['d', 'e']]) },
    { id: 'container-tiers', name: 'Containers: network zones (Internet, DMZ, Internal)', tags: 'container group zone frame dmz network boundary', make: () => [].concat(container(0, 0, 620, 120, 'Internet', '#fdf0e3'), container(0, 150, 620, 140, 'DMZ', '#fff8d9'), container(0, 320, 620, 140, 'Internal network', '#e8f4ea'), graph([{ id: 'u', x: 40, y: 40, dev: 'user', text: 'User' }, { id: 'f', x: 270, y: 190, dev: 'firewall', text: 'Firewall' }, { id: 'w', x: 480, y: 190, dev: 'server', text: 'Web server' }, { id: 'd', x: 400, y: 360, dev: 'database', text: 'Database' }], [{ a: 'u', b: 'f', head: 'filled' }, { a: 'f', b: 'w', head: 'filled' }, { a: 'w', b: 'd', head: 'filled' }])) },
    { id: 'flow-elbow', name: 'Flowchart with elbow connectors (routes follow the glued sides)', tags: 'flowchart elbow orthogonal connector decision process', make: () => graph([{ id: 's', x: 240, y: 0, w: 140, h: 50, text: 'Start', kind: 'round' }, { id: 'a', x: 240, y: 100, w: 140, h: 54, text: 'Read input' }, { id: 'd', x: 240, y: 210, w: 140, h: 80, text: 'Valid?', kind: 'diamond' }, { id: 'e', x: 0, y: 223, w: 140, h: 54, text: 'Show error' }, { id: 'p', x: 480, y: 223, w: 140, h: 54, text: 'Process' }, { id: 'o', x: 240, y: 350, w: 140, h: 50, text: 'End', kind: 'round' }], [{ a: 's', b: 'a', head: 'filled', elbow: 1 }, { a: 'a', b: 'd', head: 'filled', elbow: 1 }, { a: 'd', b: 'e', head: 'filled', elbow: 1, label: 'no' }, { a: 'd', b: 'p', head: 'filled', elbow: 1, label: 'yes' }, { a: 'p', b: 'o', head: 'filled', elbow: 1 }]) },
    { id: 'stack-osi', name: 'OSI model (7 layers)', tags: 'osi layers network model', make: () => layers(['7  Application', '6  Presentation', '5  Session', '4  Transport', '3  Network', '2  Data link', '1  Physical'], { fills: ['#f2f2f2', '#e6e6e6', '#f2f2f2', '#e6e6e6', '#f2f2f2', '#e6e6e6', '#f2f2f2'] }) },
    { id: 'stack-tcpip', name: 'TCP/IP model (4 layers)', tags: 'tcp ip layers network model', make: () => layers(['Application (HTTP, MQTT, CoAP, TLS)', 'Transport (TCP, UDP)', 'Internet (IP, ICMP)', 'Link (Ethernet, Wi-Fi, 802.15.4)'], { w: 400 }) }
  ];
  const PALETTES = { okabe: ['#000000', '#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7'], grey: ['#000000', '#262626', '#4d4d4d', '#737373', '#999999', '#bfbfbf', '#e6e6e6', '#ffffff'] };
  window.WB_TEMPLATES = { palettes: PALETTES, list: T, sequence, chain, layers };
})();
