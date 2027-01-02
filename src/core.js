'use strict';
/* Core: data model, storage, geometry, rendering. Shared global namespace WB. */
const WB = window.WB = {};

WB.uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, '').slice(0, 16) : Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
/* sampled from the web shape bar popups, 2026-11-25 */
WB.SHAPE_FILLS = ['#ffe997', '#fccd7a', '#f9c0a0', '#f4a3ab', '#ea99c7', '#cbe59c', '#9be0ba', '#99c9ef', '#9fb0fa', '#c7a3da', '#ebebeb', '#b6b6b6', '#ffffff'];
WB.SHAPE_STROKES = ['#ffc114', '#fbae17', '#f36323', '#e3182d', '#cf1278', '#7ec400', '#00b44b', '#0078d7', '#5b318d', '#914bb8', '#b6b6b6', '#1f1f1f', '#ffffff'];
WB.NOTE_COLORS = ['#ffe6a1', '#fccd7a', '#fbc19e', '#f18992', '#ed99c9', '#cbe799', '#9be0ba', '#99d9ef', '#9fb0fa', '#c9a3dd', '#ebebeb', '#b6b6b6'];
WB.INK_COLORS = ['#000000', '#e81123', '#0063b1', '#107c10', '#ffb900', '#8e24aa', '#ff8c00', '#00b7c3', '#e3008c', '#6b6b6b', '#ffffff', '#7a4a1e', '#00cc6a', '#4f6bed', '#bad80a'];
WB.HL_COLORS = ['#fff100', '#ff8c00', '#ff6ec7', '#7fff00', '#00e5ff', '#d0a9f5', '#ffd1dc', '#b5ffb5', '#ffffff', '#c0c0c0', '#ff4d4d', '#7fdbff', '#ffeb99', '#c3f0ca', '#e0b0ff'];
WB.SHAPES = ['rect', 'ellipse', 'triangle', 'pentagon', 'rarrow', 'para', 'diamond', 'round', 'hexagon', 'star'];
/* Measured on whiteboard.cloud.microsoft 2026-11-24 (red pen, mouse stroke, 100% zoom, 1x screenshot, coverage integrated across the stroke): visible widths for levels 1-6 */
WB.PEN_LEVELS = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 6.5, 8]; /* levels 1-6 measured on the web; 7-10 added at the user's request (11-25 15:43: thickness up to 10, not only 6) */
WB.HL_LEVELS = [2, 3, 4, 6, 7, 8, 10, 12, 14, 16]; /* highlighter visible widths, same measurement; colour yellow at ~0.6 opacity (254,254,153 on white) */
WB.LINES = ['line', 'arrow', 'darrow', 'dashed', 'elbow'];
/* Elbow routing follows the glued sides: a connector leaving a top/bottom side (site 1 or 2) starts vertical, one arriving at a top/bottom side ends vertical. Unglued ends keep the old horizontal-first Z shape. */
WB.elbowPts = (o) => { if (o.ep && o.ep.length === 4) return o.ep; const x2 = o.x + o.w, y2 = o.y + o.h, v1 = o.a1 && (o.s1 === 1 || o.s1 === 2), v2 = o.a2 && (o.s2 === 1 || o.s2 === 2);
  if (v1 && v2) { const my = o.y + o.h / 2; return [[o.x, o.y], [o.x, my], [x2, my], [x2, y2]]; }
  if (!v1 && v2) return [[o.x, o.y], [x2, o.y], [x2, y2], [x2, y2]];
  if (v1 && !v2) return [[o.x, o.y], [o.x, y2], [x2, y2], [x2, y2]];
  const mx = o.x + o.w / 2; return [[o.x, o.y], [mx, o.y], [mx, y2], [x2, y2]]; };
WB.elbowEnd = (o) => { const p = WB.elbowPts(o); let k = 2; while (k > 0 && Math.hypot(p[3][0] - p[k][0], p[3][1] - p[k][1]) < 1) k--; return [p[k][0], p[k][1], p[3][0], p[3][1]]; };
/* Points along a connector, for the packet animation: WB.connAt(o, u) gives [x, y] at fraction u of its length. Elbow routes follow their 4-point polyline. */
WB.connPts = (o) => (o.kind === 'elbow' ? WB.elbowPts(o) : [[o.x, o.y], [o.x + o.w, o.y + o.h]]);
WB.connAt = (o, u) => {
  const p = WB.connPts(o), seg = []; let total = 0;
  for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push(d); total += d; }
  if (total < 0.001) return [p[0][0], p[0][1]];
  let want = Math.max(0, Math.min(1, u)) * total;
  for (let i = 1; i < p.length; i++) {
    const d = seg[i - 1];
    if (want <= d || i === p.length - 1) { const k = d ? want / d : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; }
    want -= d;
  }
  return [p[p.length - 1][0], p[p.length - 1][1]];
};
WB.EMOJIS = ['⭐', '❤️', '✅', '❌', '👍', '❓', '😊', '👏'];
/* Sticker library: small vector drawings on a 24x24 grid, so they look the same everywhere, scale cleanly and export as vectors.
   Every sticker is a list of primitives: circle, rect, poly, line, text. */
WB.STICKERS = [
  { id: 'star', name: 'Star', group: 'Marks', shapes: [{ k: 'poly', pts: [[12,2.5],[14.9,8.6],[21.5,9.5],[16.7,14.1],[17.9,20.7],[12,17.6],[6.1,20.7],[7.3,14.1],[2.5,9.5],[9.1,8.6]], fill: '#ffb900' }] },
  { id: 'check', name: 'Correct', group: 'Marks', shapes: [{ k: 'line', pts: [[4.5,12.5],[9.5,18],[19.5,6.5]], stroke: '#107c10', sw: 3.4 }] },
  { id: 'cross', name: 'Wrong', group: 'Marks', shapes: [{ k: 'line', pts: [[6,6],[18,18]], stroke: '#d13438', sw: 3.4 }, { k: 'line', pts: [[18,6],[6,18]], stroke: '#d13438', sw: 3.4 }] },
  { id: 'question', name: 'Question', group: 'Marks', shapes: [{ k: 'text', x: 12, y: 19, t: '?', size: 21, fill: '#0f6cbd' }] },
  { id: 'bang', name: 'Important', group: 'Marks', shapes: [{ k: 'poly', pts: [[12,2.5],[22,20.5],[2,20.5]], fill: '#ffb900' }, { k: 'text', x: 12, y: 18.5, t: '!', size: 13, fill: '#201f1e' }] },
  { id: 'target', name: 'On target', group: 'Marks', shapes: [{ k: 'circle', cx: 12, cy: 12, r: 9.2, fill: '#fff', stroke: '#d13438', sw: 2 }, { k: 'circle', cx: 12, cy: 12, r: 5.6, fill: '#fff', stroke: '#d13438', sw: 2 }, { k: 'circle', cx: 12, cy: 12, r: 2.3, fill: '#d13438' }] },
  { id: 'heart', name: 'Heart', group: 'Marks', shapes: [{ k: 'circle', cx: 8.8, cy: 9.6, r: 4.3, fill: '#e81123' }, { k: 'circle', cx: 15.2, cy: 9.6, r: 4.3, fill: '#e81123' }, { k: 'poly', pts: [[4.6,11],[19.4,11],[12,20.5]], fill: '#e81123' }] },
  { id: 'medal', name: 'Medal', group: 'Marks', shapes: [{ k: 'poly', pts: [[8.5,13],[6,21.5],[12,18.6],[18,21.5],[15.5,13]], fill: '#0f6cbd' }, { k: 'circle', cx: 12, cy: 9, r: 5.8, fill: '#ffb900' }] },
  { id: 'trophy', name: 'Trophy', group: 'Marks', shapes: [{ k: 'poly', pts: [[7,3.5],[17,3.5],[16,10],[12,13],[8,10]], fill: '#ffb900' }, { k: 'rect', x: 11, y: 13, w: 2, h: 4, fill: '#ffb900' }, { k: 'rect', x: 7.5, y: 17.5, w: 9, h: 2.6, rx: 0.8, fill: '#8a8886' }] },
  { id: 'bulb', name: 'Idea', group: 'Teaching', shapes: [{ k: 'circle', cx: 12, cy: 9.5, r: 6, fill: '#ffb900' }, { k: 'rect', x: 9.6, y: 15, w: 4.8, h: 3.6, fill: '#8a8886' }, { k: 'rect', x: 10, y: 19.2, w: 4, h: 2, rx: 0.6, fill: '#605e5c' }] },
  { id: 'book', name: 'Book', group: 'Teaching', shapes: [{ k: 'rect', x: 4.5, y: 4, w: 15, h: 16, rx: 1.4, fill: '#0f6cbd' }, { k: 'rect', x: 7, y: 4, w: 1.3, h: 16, fill: '#fff' }] },
  { id: 'pencil', name: 'Pencil', group: 'Teaching', shapes: [{ k: 'poly', pts: [[6.5,17.5],[8.5,19.5],[18.5,9.5],[16.5,7.5]], fill: '#ffb900' }, { k: 'poly', pts: [[6.5,17.5],[8.5,19.5],[4.5,21.5]], fill: '#605e5c' }, { k: 'poly', pts: [[16.5,7.5],[18.5,9.5],[20.8,6.6],[18.4,5.2]], fill: '#d13438' }] },
  { id: 'teacher', name: 'Teacher', group: 'Teaching', shapes: [{ k: 'circle', cx: 12, cy: 9.5, r: 4.2, fill: '#f6d3b0' }, { k: 'poly', pts: [[3.6,6.2],[12,2.4],[20.4,6.2],[12,10]], fill: '#201f1e' }, { k: 'rect', x: 9.2, y: 12.5, w: 5.6, h: 7.5, rx: 1.6, fill: '#0f6cbd' }, { k: 'line', pts: [[18.6,6.6],[18.6,11.5]], stroke: '#ffb900', sw: 1.2 }] },
  { id: 'student', name: 'Student', group: 'Teaching', shapes: [{ k: 'circle', cx: 12, cy: 9.5, r: 4.2, fill: '#f6d3b0' }, { k: 'poly', pts: [[5,7.4],[12,4],[19,7.4],[12,10.6]], fill: '#0f6cbd' }, { k: 'rect', x: 9.2, y: 12.5, w: 5.6, h: 7.5, rx: 1.6, fill: '#107c10' }] },
  { id: 'robot', name: 'Robot', group: 'Fun', shapes: [{ k: 'rect', x: 5.5, y: 7, w: 13, h: 9.5, rx: 2, fill: '#8a8886' }, { k: 'circle', cx: 9.5, cy: 11.6, r: 1.7, fill: '#fff' }, { k: 'circle', cx: 14.5, cy: 11.6, r: 1.7, fill: '#fff' }, { k: 'rect', x: 10.2, y: 17, w: 3.6, h: 3.5, rx: 0.8, fill: '#605e5c' }, { k: 'line', pts: [[12,7],[12,4.2]], stroke: '#605e5c', sw: 1.4 }, { k: 'circle', cx: 12, cy: 3.2, r: 1.3, fill: '#d13438' }] },
  { id: 'rocket', name: 'Rocket', group: 'Fun', shapes: [{ k: 'circle', cx: 12, cy: 10, r: 4, fill: '#f3f2f1', stroke: '#605e5c', sw: 1.2 }, { k: 'poly', pts: [[8.6,12.5],[5,19.5],[8.8,18.2]], fill: '#d13438' }, { k: 'poly', pts: [[15.4,12.5],[19,19.5],[15.2,18.2]], fill: '#d13438' }, { k: 'circle', cx: 12, cy: 8.6, r: 1.7, fill: '#0f6cbd' }] },
  { id: 'coffee', name: 'Coffee', group: 'Fun', shapes: [{ k: 'rect', x: 5, y: 8, w: 10.5, h: 10, rx: 1.6, fill: '#fff', stroke: '#605e5c', sw: 1.4 }, { k: 'circle', cx: 17, cy: 12.5, r: 2.6, fill: '#fff', stroke: '#605e5c', sw: 1.4 }, { k: 'rect', x: 3.6, y: 19.2, w: 13.4, h: 1.9, rx: 0.9, fill: '#8a8886' }] }
];
/* Sticker markup for the picker, drawn from the same primitives so the preview always matches the board. */
WB.stickerSVG = (id, px) => {
  const st = WB.STICKERS.find(x => x.id === id); if (!st) return '';
  const f = (n) => Math.round(n * 100) / 100;
  const body = st.shapes.map(sh => {
    if (sh.k === 'circle') return `<circle cx="${f(sh.cx)}" cy="${f(sh.cy)}" r="${f(sh.r)}" fill="${sh.fill || 'none'}" stroke="${sh.stroke || 'none'}" stroke-width="${sh.sw || 0}"/>`;
    if (sh.k === 'rect') return `<rect x="${f(sh.x)}" y="${f(sh.y)}" width="${f(sh.w)}" height="${f(sh.h)}" rx="${sh.rx || 0}" fill="${sh.fill || 'none'}" stroke="${sh.stroke || 'none'}" stroke-width="${sh.sw || 0}"/>`;
    if (sh.k === 'poly') return `<polygon points="${sh.pts.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${sh.fill || 'none'}"/>`;
    if (sh.k === 'line') return `<polyline points="${sh.pts.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="none" stroke="${sh.stroke}" stroke-width="${sh.sw || 2}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<text x="${f(sh.x)}" y="${f(sh.y)}" font-size="${sh.size}" font-family="Segoe UI,system-ui,sans-serif" font-weight="bold" text-anchor="middle" fill="${sh.fill}">${sh.t}</text>`;
  }).join('');
  return `<svg viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true">${body}</svg>`;
};
/* Draw a sticker onto a board context. Coordinates are worked out in board space, so the vector export gets the same picture. */
WB.drawSticker = (ctx, o) => {
  const st = WB.STICKERS.find(x => x.id === o.char) || WB.STICKERS[0];
  const k = Math.min(Math.abs(o.w), Math.abs(o.h)) / 24, ox = o.x + (Math.abs(o.w) - 24 * k) / 2, oy = o.y + (Math.abs(o.h) - 24 * k) / 2;
  ctx.save();
  ctx.globalAlpha = (o.alpha == null ? 1 : o.alpha / 100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const X = (v) => ox + v * k, Y = (v) => oy + v * k;
  for (const sh of st.shapes) {
    if (sh.k === 'text') { ctx.font = 'bold ' + (sh.size * k) + 'px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = sh.fill; ctx.fillText(sh.t, X(sh.x), Y(sh.y)); continue; }
    ctx.beginPath();
    if (sh.k === 'circle') ctx.arc(X(sh.cx), Y(sh.cy), sh.r * k, 0, Math.PI * 2);
    else if (sh.k === 'rect') {
      const r = Math.min(sh.rx || 0, sh.w / 2, sh.h / 2) * k;
      if (ctx.roundRect) ctx.roundRect(X(sh.x), Y(sh.y), sh.w * k, sh.h * k, r); else ctx.rect(X(sh.x), Y(sh.y), sh.w * k, sh.h * k);
    }
    else if (sh.k === 'poly' || sh.k === 'line') { sh.pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); if (sh.k === 'poly') ctx.closePath(); }
    if (sh.fill) { ctx.fillStyle = sh.fill; ctx.fill(); }
    if (sh.stroke) { ctx.strokeStyle = sh.stroke; ctx.lineWidth = (sh.sw || 1) * k; ctx.stroke(); }
  }
  ctx.restore();
};

/* ---------- storage ---------- */
WB.store = {
  async load() {
    try {
      const txt = window.nativeStore ? await window.nativeStore.load() : localStorage.getItem('wb.boards.v1');
      if (!txt) return { boards: {}, order: [], settings: {} };
      const d = JSON.parse(txt);
      d.boards = d.boards || {}; d.order = d.order || Object.keys(d.boards); d.settings = d.settings || {};
      return d;
    } catch (e) { console.error('load failed', e); return { boards: {}, order: [], settings: {} }; }
  },
  async save(data) {
    const txt = JSON.stringify(data);
    if (window.nativeStore) return window.nativeStore.save(txt);
    localStorage.setItem('wb.boards.v1', txt);
  }
};

WB.newBoard = (name) => ({ id: WB.uid(), name: name || 'Untitled whiteboard', created: Date.now(), edited: Date.now(), objs: [], layers: [], activeLayer: '', bg: 'none', bgColor: '#ffffff', view: { x: 220, y: 90, z: 1 }, thumb: '' });

/* ---------- layers and groups ---------- */
/* Layers stack bottom to top in board.layers; every object names its layer in o.layer. A board saved before layers existed
   gets one layer holding everything, so old files open unchanged. A group is only a shared o.g id on its objects. */
WB.ensureLayers = function (b) {
  if (!b) return b;
  if (!Array.isArray(b.layers)) b.layers = [];
  b.layers = b.layers.filter(l => l && typeof l === 'object' && typeof l.id === 'string' && l.id).slice(0, 100).map((l, i) => ({
    id: l.id, name: typeof l.name === 'string' && l.name ? l.name.slice(0, 100) : 'Layer ' + (i + 1), visible: l.visible !== false, locked: !!l.locked
  }));
  if (!b.layers.length) b.layers = [{ id: WB.uid(), name: 'Layer 1', visible: true, locked: false }];
  const ids = new Set(b.layers.map(l => l.id));
  for (const o of b.objs || []) if (!ids.has(o.layer)) o.layer = b.layers[0].id;
  if (!ids.has(b.activeLayer)) b.activeLayer = b.layers[b.layers.length - 1].id;
  return b;
};
WB.layerOf = (b, o) => (b.layers.find(l => l.id === o.layer) || b.layers[0] || { visible: true, locked: false });
WB.layerHidden = (b, o) => WB.layerOf(b, o).visible === false;
WB.layerLocked = (b, o) => !!WB.layerOf(b, o).locked;
/* draw order: layers bottom to top, objects in their own order inside each layer; hidden layers are left out.
   An object whose layer id is unknown (pasted from another board) is drawn in the bottom layer instead of vanishing. */
WB.layerOrder = function (b) {
  if (!Array.isArray(b.layers) || !b.layers.length) return b.objs;
  const ids = new Set(b.layers.map(l => l.id)), base = b.layers[0].id, out = [];
  for (const l of b.layers) { if (l.visible === false) continue; for (const o of b.objs) if ((ids.has(o.layer) ? o.layer : base) === l.id) out.push(o); }
  return out;
};
WB.visibleObjs = (b) => (Array.isArray(b.layers) && b.layers.length ? WB.layerOrder(b) : b.objs);
WB.expandGroups = function (b, list) { const out = list.slice(); for (const o of list) if (o.g) for (const m of b.objs) if (m.g === o.g && !out.includes(m)) out.push(m); return out; };

/* ---------- board file validation ---------- */
/* A board opened from a .whiteboard.json file is untrusted input. This keeps only known object types, finite numbers, and
   image sources that are data:image/ URLs, caps sizes, and returns a clean board (or throws). It does not change valid boards. */
WB.OBJ_TYPES = ['stroke', 'shape', 'note', 'text', 'image', 'react', 'comment', 'doc', 'sticker', 'swimlane'];
WB.sanitizeBoard = (b) => {
  if (!b || typeof b !== 'object' || !Array.isArray(b.objs)) throw new Error('not a board file');
  if (b.objs.length > 20000) throw new Error('board has too many objects');
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const objs = [];
  for (const o of b.objs) {
    if (!o || typeof o !== 'object' || !WB.OBJ_TYPES.includes(o.t)) continue;
    const c = Object.assign({}, o);
    if (o.t === 'stroke') { if (!Array.isArray(o.pts) || o.pts.length > 200000) continue; c.pts = o.pts.filter(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])); if (!c.pts.length) continue; }
    else { for (const k of ['x', 'y']) c[k] = num(o[k], 0); if ('w' in o) c.w = Math.max(0, Math.min(1e6, num(o.w, 0))); if ('h' in o) c.h = Math.max(0, Math.min(1e6, num(o.h, 0))); }
    if (o.t === 'image') { if (typeof o.src !== 'string' || !/^data:image\/(png|jpeg|gif|webp|bmp|svg\+xml);/i.test(o.src)) continue; }
    for (const k of ['text', 'name', 'alt']) if (k in o) c[k] = str(o[k], 100000);
    for (const k of ['g', 'layer']) { if (typeof o[k] === 'string' && o[k]) c[k] = o[k].slice(0, 64); else delete c[k]; }
    for (const k of ['color', 'fill', 'headfill', 'stroke']) { if (k in o) c[k] = str(o[k], 64); else delete c[k]; }
    if (o.t === 'sticker') { c.char = typeof o.char === 'number' && isFinite(o.char) ? o.char : str(o.char, 32); if ('alpha' in o) c.alpha = Math.max(0, Math.min(100, num(o.alpha, 100))); }
    if (o.t === 'swimlane') { c.kind = o.kind === 'v' ? 'v' : 'h'; if ('band' in o) c.band = Math.max(6, Math.min(400, num(o.band, 30))); }
    /* a connector keeps the objects it ends on and, on a lane edge, the point along that edge */
    for (const k of ['a1', 'a2']) { if (typeof o[k] === 'string' && o[k] && o[k].length <= 64) c[k] = o[k]; else delete c[k]; }
    for (const k of ['s1', 's2']) { const n = num(o[k], NaN); if (n === 0 || n === 1 || n === 2 || n === 3) c[k] = n; else delete c[k]; }
    for (const k of ['f1', 'f2']) { const n = num(o[k], NaN); if (isFinite(n)) c[k] = Math.max(0.04, Math.min(0.96, n)); else delete c[k]; }
    c.id = typeof o.id === 'string' && o.id.length <= 64 ? o.id : WB.uid();
    objs.push(c);
  }
  const v = b.view && typeof b.view === 'object' ? b.view : {};
  const out = Object.assign({}, b, { objs, name: str(b.name, 200) || 'Imported whiteboard', view: { x: num(v.x, 220), y: num(v.y, 90), z: Math.max(0.01, Math.min(5, num(v.z, 1))) } });
  out.layers = Array.isArray(b.layers) ? b.layers.slice(0, 100) : [];
  out.activeLayer = typeof b.activeLayer === 'string' ? b.activeLayer.slice(0, 64) : '';
  return WB.ensureLayers(out);
};

/* ---------- geometry ---------- */
WB.bbox = function (o) {
  switch (o.t) {
    case 'stroke': {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of o.pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      const pad = o.w / 2 + 2; return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
    }
    case 'text': return { x: o.x, y: o.y, w: o.w || 200, h: o.h || Math.max(69, o.size * 1.3 + 30) };
    case 'react': return { x: o.x, y: o.y, w: o.size, h: o.size };
    case 'comment': return { x: o.x, y: o.y, w: o.text ? 250 : 34, h: o.text ? Math.max(56, o.h || 56) : 34 };
    case 'shape': if (WB.LINES.includes(o.kind)) return { x: Math.min(o.x, o.x + o.w) - 6, y: Math.min(o.y, o.y + o.h) - 6, w: Math.abs(o.w) + 12, h: Math.abs(o.h) + 12 };
    // fallthrough
    default: return { x: o.x, y: o.y, w: o.w, h: o.h };
  }
};
WB.hit = (o, x, y, tol) => {
  const b = WB.bbox(o);
  if (o.t === 'shape' && o.kind === 'elbow') { const p = WB.elbowPts(o); return [0, 1, 2].some(i => WB.distSeg(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) < 8 + tol); }
  if (o.t === 'shape' && WB.LINES.includes(o.kind)) return WB.distSeg(x, y, o.x, o.y, o.x + o.w, o.y + o.h) < 8 + tol;
  if (o.t === 'stroke') {
    if (x < b.x - tol || y < b.y - tol || x > b.x + b.w + tol || y > b.y + b.h + tol) return false;
    for (let i = 1; i < o.pts.length; i++) if (WB.distSeg(x, y, o.pts[i - 1][0], o.pts[i - 1][1], o.pts[i][0], o.pts[i][1]) < o.w / 2 + 6 + tol) return true;
    return o.pts.length === 1 && Math.hypot(x - o.pts[0][0], y - o.pts[0][1]) < o.w / 2 + 6 + tol;
  }
  return x >= b.x - tol && y >= b.y - tol && x <= b.x + b.w + tol && y <= b.y + b.h + tol;
};
WB.distSeg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};
WB.inPoly = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
WB.translate = (o, dx, dy) => {
  if (o.t === 'stroke') o.pts = o.pts.map(p => [p[0] + dx, p[1] + dy, p[2]]);
  else { o.x += dx; o.y += dy; }
};

/* ---------- ink beautification (Enhance inked shapes) ---------- */
WB.enhance = function (pts, color, w) {
  if (pts.length < 8) return null;
  const b = WB.bbox({ t: 'stroke', pts, w: 0 }); const bx = b.x + 2, by = b.y + 2, bw = b.w - 4, bh = b.h - 4;
  const first = pts[0], last = pts[pts.length - 1];
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const diag = Math.hypot(bw, bh);
  if (diag < 25) return null;
  // straight line
  const chord = Math.hypot(last[0] - first[0], last[1] - first[1]);
  if (len > 0 && chord / len > 0.95) {
    return { t: 'stroke', pts: [[first[0], first[1], 1], [last[0], last[1], 1]], color, w, hl: false, arrow: 0, snap: 1 };
  }
  // closed shape?
  if (chord > diag * 0.3 || bw < 25 || bh < 25) return null;
  const poly = WB.polyFromStroke(pts, diag);
  const polyStroke = (v) => { const c = v.concat([[v[0][0], v[0][1]]]); return { t: 'stroke', pts: c.map(p => [p[0], p[1], 1]), color, w, hl: false, arrow: 0, snap: 1 }; };
  if (poly && poly.length >= 5) return polyStroke(poly);
  // rectangle: points close to bbox edges; ellipse: points close to ellipse
  let eE = 0, eR = 0; const cx = bx + bw / 2, cy = by + bh / 2;
  for (const p of pts) {
    const nx = (p[0] - cx) / (bw / 2), ny = (p[1] - cy) / (bh / 2);
    eE += Math.abs(Math.hypot(nx, ny) - 1);
    eR += Math.min(Math.abs(Math.abs(nx) - 1), Math.abs(Math.abs(ny) - 1));
  }
  eE /= pts.length; eR /= pts.length;
  if (Math.min(eE, eR) > 0.12) { if (!poly) return null; return polyStroke(poly); }
  const out = [];
  if (eR < eE) { out.push([bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh], [bx, by]); }
  else { for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; out.push([cx + Math.cos(a) * bw / 2, cy + Math.sin(a) * bh / 2]); } }
  return { t: 'stroke', pts: out.map(p => [p[0], p[1], 1]), color, w, hl: false, arrow: 0, snap: 1 };
};

/* Simplest a stroke down to its corners (Ramer-Douglas-Peucker), for the polygon shapes ink recognition can snap to. */
WB.simplify = (pts, tol) => {
  if (pts.length < 3) return pts.slice();
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1, bd = tol;
    for (let i = a + 1; i < b; i++) { const d = WB.distSeg(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > bd) { bd = d; best = i; } }
    if (best > 0) { keep[best] = true; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, i) => keep[i]);
};
/* A closed stroke with 3 to 6 clean corners comes back as those corners; anything else returns null. */
WB.polyFromStroke = (pts, diag) => {
  const closed = pts.concat([[pts[0][0], pts[0][1]]]);
  const simp = WB.simplify(closed, Math.max(3, diag * 0.045));
  /* hand-drawn corners often come back twice a few pixels apart: keep one of each */
  const v = [];
  for (const p of simp) { const last = v[v.length - 1]; if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > diag * 0.1) v.push(p); }
  if (v.length > 1 && Math.hypot(v[0][0] - v[v.length - 1][0], v[0][1] - v[v.length - 1][1]) < diag * 0.12) v.pop();
  /* drop corners that are almost straight or almost on top of a neighbour: hand-drawn edges often pick up a stray one */
  const angAt = (a, p, b) => { const raw = Math.abs(Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0])); return (raw > Math.PI ? 2 * Math.PI - raw : raw) * 180 / Math.PI; };
  for (let guard = 0; guard < 4 && v.length > 3; guard++) {
    let cut = -1;
    for (let i = 0; i < v.length; i++) {
      const p = v[i], a = v[(i - 1 + v.length) % v.length], b = v[(i + 1) % v.length];
      if (angAt(a, p, b) > 165 || Math.hypot(p[0] - a[0], p[1] - a[1]) < diag * 0.06) { cut = i; break; }
    }
    if (cut < 0) break;
    v.splice(cut, 1);
  }
  if (v.length < 3 || v.length > 6) return null;
  for (let i = 0; i < v.length; i++) {
    const p = v[i], a = v[(i - 1 + v.length) % v.length], b = v[(i + 1) % v.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (l1 < diag * 0.08 || l2 < diag * 0.08) return null;
    const raw = Math.abs(Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]));
    const deg = (raw > Math.PI ? 2 * Math.PI - raw : raw) * 180 / Math.PI;
    if (deg < 20 || deg > 160) return null;
  }
  return v;
};

/* A recognised ink stroke turned into a real shape object (rect, ellipse, triangle, diamond, pentagon, hexagon), so it gets a fill and the shape tools. */
WB.shapeFromStroke = (o) => {
  const raw = o.pts.map(p => [p[0], p[1]]);
  const en = WB.enhance(raw, o.color, o.w);
  let pts;
  if (en && en.pts && en.pts.length >= 3) pts = en.pts.map(p => [p[0], p[1]]).slice(0, -1);
  else {
    /* a stroke that is already a clean closed outline (the pen's own shape enhancement ran first) is used as it is */
    const closed = raw.length >= 4 && raw.length <= 9 && Math.hypot(raw[0][0] - raw[raw.length - 1][0], raw[0][1] - raw[raw.length - 1][1]) < 2;
    if (!closed) return null;
    pts = raw.slice(0, -1);
  }
  if (pts.length < 3) return null;
  const b = WB.bbox({ t: 'stroke', pts, w: 0 });
  let kind = null;
  if (pts.length > 20) kind = 'ellipse';
  else if (pts.length === 3) kind = 'triangle';
  else if (pts.length === 4) { const dx = Math.abs(pts[1][0] - pts[0][0]), dy = Math.abs(pts[1][1] - pts[0][1]); kind = (dx > dy * 1.6 || dy > dx * 1.6) ? 'rect' : 'diamond'; }
  else if (pts.length === 5) kind = 'pentagon';
  else if (pts.length === 6) kind = 'hexagon';
  if (!kind) return null;
  return { kind, x: b.x, y: b.y, w: b.w, h: b.h };
};

/* ---------- shape paths ---------- */
WB.poly = (kind) => {
  const reg = (n, rot) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * Math.PI * 2; return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]; });
  switch (kind) {
    case 'triangle': return [[0.5, 0], [1, 1], [0, 1]];
    case 'para': return [[0.22, 0], [1, 0], [0.78, 1], [0, 1]];
    case 'rarrow': return [[0, 0.3], [0.55, 0.3], [0.55, 0], [1, 0.5], [0.55, 1], [0.55, 0.7], [0, 0.7]];
    case 'diamond': return [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];
    case 'pentagon': return reg(5, -Math.PI / 2);
    case 'hexagon': return reg(6, 0);
    case 'star': { const r = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI * 2, d = i % 2 ? 0.2 : 0.5; r.push([0.5 + d * 2 * 0.5 * Math.cos(a) * (i % 2 ? 1 : 1) * (i % 2 ? 1 : 1) * 1, 0.5 + d * 2 * 0.5 * Math.sin(a)]); } return r; }
  }
  return null;
};
WB.shapePath = (ctx, o) => {
  ctx.beginPath();
  if (o.kind === 'rect' || o.kind === 'dev') ctx.rect(o.x, o.y, o.w, o.h);
  else if (o.kind === 'round') { const r = Math.min(24, o.w / 2, o.h / 2); ctx.moveTo(o.x + r, o.y); ctx.arcTo(o.x + o.w, o.y, o.x + o.w, o.y + o.h, r); ctx.arcTo(o.x + o.w, o.y + o.h, o.x, o.y + o.h, r); ctx.arcTo(o.x, o.y + o.h, o.x, o.y, r); ctx.arcTo(o.x, o.y, o.x + o.w, o.y, r); ctx.closePath(); }
  else if (o.kind === 'ellipse') ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, Math.abs(o.w / 2), Math.abs(o.h / 2), 0, 0, Math.PI * 2);
  else { const p = WB.poly(o.kind); p.forEach((q, i) => { const X = o.x + q[0] * o.w, Y = o.y + q[1] * o.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); }
};

/* ---------- text direction (Arabic / Hebrew) ---------- */
/* A line is right-to-left when its first strong character is Arabic or Hebrew. Lines with no strong character use the fallback. */
WB.isRTL = (t, fallback) => { const m = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]|[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.exec(String(t || '')); return m ? /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(m[0]) : !!fallback; };
/* draws one line in its own direction; x0/x1 are the left and right edges of the text area, align is 'left' or 'center' */
WB.fillLine = (ctx, line, x0, x1, y, align, fb) => {
  const rtl = WB.isRTL(line, fb);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  if (align === 'center') { ctx.textAlign = 'center'; ctx.fillText(line, (x0 + x1) / 2, y); }
  else if (align === 'right') { ctx.textAlign = 'right'; ctx.fillText(line, x1, y); }
  else if (rtl) { ctx.textAlign = 'right'; ctx.fillText(line, x1, y); }
  else { ctx.textAlign = 'left'; ctx.fillText(line, x0, y); }
  ctx.direction = 'ltr';
};

/* ---------- text layout ---------- */
WB.wrap = (ctx, text, maxW) => {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    if (para === '') { lines.push(''); continue; }
    let cur = '';
    for (const word of para.split(/(\s+)/)) {
      const test = cur + word;
      if (ctx.measureText(test).width > maxW && cur.trim() !== '') { lines.push(cur.trimEnd()); cur = word.trimStart(); } else cur = test;
      /* a word too wide for the box has to be broken somewhere; a hyphen at the break says it is one word cut in two, instead of
         reading as two short words */
      while (ctx.measureText(cur).width > maxW && cur.length > 1) {
        let i = cur.length - 1; while (i > 1 && ctx.measureText(cur.slice(0, i) + '-').width > maxW) i--;
        lines.push(cur.slice(0, i) + '-'); cur = cur.slice(i);
      }
    }
    lines.push(cur);
  }
  return lines;
};
WB.FONT = '"Segoe UI", system-ui, sans-serif';

/* ---------- drawing ---------- */
WB.imgCache = {};
WB.getImg = (src, cb) => {
  let e = WB.imgCache[src];
  if (!e) { e = WB.imgCache[src] = { img: new Image(), ok: false }; e.img.onload = () => { e.ok = true; cb && cb(); }; e.img.src = src; }
  return e.ok ? e.img : null;
};

WB.drawStroke = (ctx, o) => {
  const pts = o.pts; if (!pts.length) return;
  ctx.save();
  ctx.lineCap = o.hl ? 'butt' : 'round'; ctx.lineJoin = 'round';
  const special = o.color === 'rainbow' || o.color === 'galaxy';
  ctx.strokeStyle = special ? '#888' : o.color; ctx.fillStyle = special ? '#888' : o.color; ctx.lineWidth = o.w;
  const alpha = (o.hl ? 0.4 : 1) * (o.alpha == null ? 1 : o.alpha / 100);
  ctx.globalAlpha = alpha;
  const colAt = (d) => o.color === 'rainbow' ? `hsl(${(d * 0.7) % 360},85%,50%)` : `hsl(${250 + 55 * Math.sin(d / 45)},60%,${52 + 12 * Math.sin(d / 70)}%)`;
  if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], o.w / 2, 0, Math.PI * 2); if (special) ctx.fillStyle = colAt(0); ctx.fill(); }
  else {
    if (special) {
      let d = 0; for (let i = 1; i < pts.length; i++) { d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ctx.strokeStyle = colAt(d); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
      ctx.strokeStyle = colAt(d);
    } else if (!o.hl && pts.some(p => p[2] != null && p[2] !== 1)) {
      /* pen pressure: width follows pressure (0.5 = nominal width) */
      for (let i = 1; i < pts.length; i++) { const p = ((pts[i][2] == null ? 0.5 : pts[i][2]) + (pts[i - 1][2] == null ? 0.5 : pts[i - 1][2])) / 2; ctx.lineWidth = Math.max(0.25, o.w * (0.3 + 1.4 * p)); ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
    } else if (o.snap) {
      /* a shape recognised from ink: straight segments between the corners, no freehand smoothing */
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke();
    }
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha / 100;
    const head = (from, to) => {
      const ang = Math.atan2(to[1] - from[1], to[0] - from[0]), L = Math.max(14, o.w * 4);
      ctx.beginPath(); ctx.moveTo(to[0], to[1]); ctx.lineTo(to[0] - L * Math.cos(ang - 0.45), to[1] - L * Math.sin(ang - 0.45));
      ctx.moveTo(to[0], to[1]); ctx.lineTo(to[0] - L * Math.cos(ang + 0.45), to[1] - L * Math.sin(ang + 0.45)); ctx.stroke();
    };
    const n = pts.length, back = pts[Math.max(0, n - 1 - Math.min(6, n - 1))];
    if (o.arrow >= 1) head(back, pts[n - 1]);
    if (o.arrow === 2) head(pts[Math.min(6, n - 1)], pts[0]);
  }
  ctx.restore();
};

/* Board colour of a note, measured at the centre of notes on whiteboard.cloud.microsoft (2026-11-24). Keys are the flyout icon colours.
   Colours marked est were not measured: they use the average lightening (40%) seen on the measured ones. */
WB.NOTE_MID = { '#ffe6a1': '#fee77b', '#fbc19e': '#ffbc97', '#ed99c9': '#eeaed2', '#9be0ba': '#c3edd5', '#99d9ef': '#aed4f2', '#9fb0fa': '#c6cffd', '#ebebeb': '#ebebeb', '#b6b6b6': '#d2d2d2', '#fccd7a': '#fdd795', '#f18992': '#f4a1a8', '#cbe799': '#d6eab0', '#c9a3dd': '#e3afff' };
WB.hex2rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
WB.noteMid = (c) => { if (WB.NOTE_MID[c]) return WB.hex2rgb(WB.NOTE_MID[c]); if (!/^#[0-9a-f]{6}$/i.test(c)) return null; return WB.hex2rgb(c).map(v => Math.round(v + 0.4 * (255 - v))); }; 
WB.noteGrad = (c, k) => { const m = WB.noteMid(c); if (!m) return c; const f = k > 0 ? m.map(v => v + k * (255 - v)) : m.map(v => v + k * (255 - v)); return 'rgb(' + f.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ')'; };
WB.drawObj = (ctx, o, redraw) => {
  switch (o.t) {
    case 'stroke': WB.drawStroke(ctx, o); break;
    case 'note': {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.36)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
      ctx.fillStyle = WB.noteGrad(o.color, 0); ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 4); ctx.fill(); ctx.restore();
      const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h); g.addColorStop(0, WB.noteGrad(o.color, 0.24)); g.addColorStop(1, WB.noteGrad(o.color, -0.24));
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 4); ctx.fill();
      { const fs = o.fs || 28, fam = WB.famOf(o.ff, WB.FONT), pre = (o.bold ? 'bold ' : '') + fs + 'px ';
        const saved = WB.FONT; WB.FONT = fam;
        if (o.text) { ctx.save(); ctx.font = pre + fam;
          /* a note grows to hold what is written on it: the label is clipped to the note, so a note that stayed 305 tall hid the rest of
             a long paragraph with nothing on screen to say there was more */
          const need = Math.round(WB.wrap(ctx, o.text, o.w - 24).length * fs * 1.3 + 24);
          if (o.h < need) o.h = need;
          WB.drawLabel(ctx, o.text, o.x + 12, o.y + 12, o.w - 24, o.h - 24, (o.bold ? 'bold ' : '') + fs, '#201f1e', 'left', 'top'); ctx.restore(); }
        else if (WB.placeholderFor === o) { WB.drawLabel(ctx, 'Add text', o.x + 12, o.y + 12, o.w - 24, o.h - 24, fs, 'rgba(0,0,0,.4)', 'left', 'top'); }
        WB.FONT = saved;
        if (o.liked) { ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3; ctx.beginPath(); ctx.roundRect(o.x + 17, o.y + o.h - 35, 36, 26, 13); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#201f1e'; ctx.font = '15px "Segoe UI Emoji","Segoe UI",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText('\u{1F44D} 1', o.x + 35, o.y + o.h - 22); ctx.restore(); } }
      break;
    }
    case 'sticker': { WB.drawSticker(ctx, o); break; }
    case 'text': {
      const fam = WB.famOf(o.ff, WB.FONT), fw = o.bold ? 'bold ' : '';
      ctx.font = `${fw}${o.size}px ${fam}`; const saved = WB.FONT; WB.FONT = fam;
      const lines = WB.wrap(ctx, o.text, (o.w || 400) - 24); WB.FONT = saved; ctx.font = `${fw}${o.size}px ${fam}`;
      ctx.fillStyle = o.color || '#201f1e'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      if (!o.text && WB.placeholderFor === o) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillText('Start typing', o.x + 12, o.y + 15); }
      else { const fb = WB.isRTL(o.text, false); lines.forEach((l, i) => WB.fillLine(ctx, l, o.x + 12, o.x + (o.w || 400) - 12, o.y + 15 + i * o.size * 1.3, o.align === 'center' || o.align === 'right' ? o.align : 'left', fb)); }
      o.h = Math.max(69, lines.length * o.size * 1.3 + 30);
      break;
    }
    case 'swimlane': {
      /* a lane for a swimlane flowchart: an outlined box with a title band along its top (horizontal) or its left (vertical) */
      const vert = o.kind === 'v', band = o.band || 30;
      ctx.save();
      ctx.fillStyle = o.fill || WB.laneBody || '#ffffff'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = o.headfill || '#e8f1fb';
      if (vert) ctx.fillRect(o.x, o.y, band, o.h); else ctx.fillRect(o.x, o.y, o.w, band);
      ctx.strokeStyle = o.stroke || '#b9b7b4'; ctx.lineWidth = 1.5; ctx.strokeRect(o.x, o.y, o.w, o.h);
      ctx.beginPath();
      if (vert) { ctx.moveTo(o.x + band, o.y); ctx.lineTo(o.x + band, o.y + o.h); } else { ctx.moveTo(o.x, o.y + band); ctx.lineTo(o.x + o.w, o.y + band); }
      ctx.stroke();
      if (o.text) {
        ctx.fillStyle = o.color || (WB.isDark(o.headfill || '#e8f1fb') ? '#ffffff' : '#201f1e'); /* the title follows the band: dark band, light title */
        if (vert) {
          ctx.save(); ctx.translate(o.x + band / 2, o.y + o.h / 2); ctx.rotate(-Math.PI / 2);
          ctx.font = 'bold 14px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          /* a long title shrinks to the band instead of running out of the lane, but only so far: past a third narrower it is cut with an
             ellipsis rather than squashed flat */
          { const room = Math.max(20, o.h - 16), tw = ctx.measureText(o.text).width;
            ctx.fillText(tw > room * 1.35 ? WB.ellipsis(ctx, o.text, room) : o.text, 0, 0, room); }
          ctx.restore();
        } else {
          ctx.font = 'bold 14px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          const room = Math.max(20, o.w - 24), tw = ctx.measureText(o.text).width;
          /* up to a third narrower reads fine condensed; past that the title would be squashed flat, so it is cut with an ellipsis */
          ctx.fillText(tw > room * 1.35 ? WB.ellipsis(ctx, o.text, room) : o.text, o.x + 12, o.y + band / 2, room);
        }
      }
      ctx.restore();
      break;
    }
    case 'shape': {
      ctx.save(); const LW = o.lw || 3; ctx.lineWidth = LW; ctx.strokeStyle = o.stroke || '#2b2b2b'; ctx.lineJoin = o.head && o.head !== 'open' ? 'miter' : 'round'; ctx.lineCap = o.dash || o.head ? 'butt' : 'round';
      if (WB.LINES.includes(o.kind)) {
        if (o.kind === 'dashed') ctx.setLineDash(o.dash ? o.dash.map(v => v * LW) : [10, 8]); else if (o.dash) ctx.setLineDash(o.dash.map(v => v * LW));
        const HS = o.head || 'open', hl = Math.max(10, LW * 4.5 + 6) * (o.hs || 1), hw = hl * 0.42;
        /* arrowhead styles: open V, filled triangle, hollow triangle (UML inheritance), half (sequence-diagram async), diamond, hollow diamond (UML aggregation), circle, crow's foot (ER), bar, none */
        const head = (fx, fy, tx, ty) => { if (HS === 'none') return; const a = Math.atan2(ty - fy, tx - fx), ca = Math.cos(a), sa = Math.sin(a), P = (l, w) => [tx - l * ca - w * sa, ty - l * sa + w * ca]; const L = (pts, close) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); };
          ctx.setLineDash([]);
          if (HS === 'open') { L([P(hl, -hw * 1.1), [tx, ty], P(hl, hw * 1.1)]); ctx.stroke(); }
          else if (HS === 'filled' || HS === 'hollow') { L([[tx, ty], P(hl, -hw), P(hl, hw)], true); ctx.save(); ctx.fillStyle = HS === 'filled' ? ctx.strokeStyle : (o.bgfill || '#ffffff'); ctx.fill(); ctx.restore(); ctx.stroke(); }
          else if (HS === 'half') { L([P(hl, -hw * 1.2), [tx, ty]]); ctx.stroke(); }
          else if (HS === 'diamond' || HS === 'hdiamond') { L([[tx, ty], P(hl * .6, -hw), P(hl * 1.2, 0), P(hl * .6, hw)], true); ctx.save(); ctx.fillStyle = HS === 'diamond' ? ctx.strokeStyle : (o.bgfill || '#ffffff'); ctx.fill(); ctx.restore(); ctx.stroke(); }
          else if (HS === 'circle') { const r = hl * .32; ctx.beginPath(); ctx.arc(tx - r * ca, ty - r * sa, r, 0, 7); ctx.save(); ctx.fillStyle = o.bgfill || '#ffffff'; ctx.fill(); ctx.restore(); ctx.stroke(); }
          else if (HS === 'crow') { L([P(hl, -hw * 1.2), [tx, ty], P(hl, hw * 1.2)]); ctx.stroke(); L([P(hl, 0), [tx, ty]]); ctx.stroke(); }
          else if (HS === 'bar') { L([P(0, -hw), P(0, hw)]); ctx.stroke(); } };
        if (o.kind === 'elbow') { const p = WB.elbowPts(o); ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1]); ctx.stroke(); }
        else { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + o.w, o.y + o.h); ctx.stroke(); } ctx.setLineDash([]);
        if (o.kind === 'elbow') { const e = WB.elbowEnd(o); head(e[0], e[1], e[2], e[3]); }
        if (o.kind === 'arrow' || o.kind === 'darrow') head(o.x, o.y, o.x + o.w, o.y + o.h);
        if (o.kind === 'darrow') head(o.x + o.w, o.y + o.h, o.x, o.y);
        if (o.label) { const mx = o.x + o.w / 2, my = o.y + o.h / 2, fs = o.lfs || 15; ctx.save(); ctx.setLineDash([]); ctx.font = fs + 'px ' + (o.lff || WB.FONT); const lines = String(o.label).split('\n'), tw = Math.max(...lines.map(l => ctx.measureText(l).width)); if (o.lbg !== false && (o.lbg || Math.abs(o.h) > Math.abs(o.w))) { ctx.fillStyle = o.lbg || '#ffffff'; ctx.fillRect(mx - tw / 2 - 3, my - fs * lines.length / 2 - 2, tw + 6, fs * lines.length + 4); } ctx.fillStyle = o.lcolor || ctx.strokeStyle; ctx.textAlign = 'center'; ctx.textBaseline = Math.abs(o.h) > Math.abs(o.w) ? 'middle' : 'alphabetic'; lines.forEach((l, i) => ctx.fillText(l, mx, Math.abs(o.h) > Math.abs(o.w) ? my - (lines.length - 1) * fs / 2 + i * fs : my - 6 - (lines.length - 1 - i) * fs * 1.15 - LW / 2)); ctx.restore(); }
      } else {
        if (o.kind === 'dev' && typeof WBDEV !== 'undefined') { /* device symbol: original artwork from devices.js, label under the icon */
          WBDEV.draw(ctx, o.dev, o.x, o.y, o.w, o.h, o.fill || '#cfeae4', o.stroke || '#1f2a30');
          if (o.text) WB.drawLabel(ctx, o.text, o.x - 30, o.y + o.h + 4, o.w + 60, 40, (o.bold ? 'bold ' : '') + (o.fs || 16), '#201f1e', 'center', 'top');
          ctx.restore(); break;
        }
        WB.shapePath(ctx, o); ctx.fillStyle = o.fill || '#99c9ef'; ctx.fill(); ctx.strokeStyle = o.stroke || '#1f1f1f'; ctx.lineWidth = o.lw || 2; ctx.stroke();
        if (o.text) WB.drawLabel(ctx, o.text, o.x + 8, o.y + 8, o.w - 16, o.h - 16, (o.bold ? 'bold ' : '') + (o.fs || 18), o.tc || (WB.isDark(o.fill || '#99c9ef') ? '#fff' : '#201f1e'), 'center', 'middle');
        else if (WB.placeholderFor === o) { ctx.font = 'bold 18px "Segoe UI",sans-serif'; ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Add text', o.x + o.w / 2, o.y + o.h / 2); }
      }
      ctx.restore(); break;
    }
    case 'react': { const rr = (typeof window !== 'undefined' && window.WEB_REACT || []).find(r => r.e === o.emoji); const im = rr && WB.getImg(rr.u, typeof redraw === 'function' ? redraw : null); if (im) { ctx.drawImage(im, o.x, o.y, o.size, o.size); break; } if (rr) break; }
    ctx.font = `${o.size * 0.82}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(o.emoji, o.x + o.size / 2, o.y + o.size / 2 + o.size * 0.04); ctx.textAlign = 'left'; break;
    case 'comment': {
      /* pin path: web comment hint SVG (34x34 bubble, gradient #3ECCFD..#0C34FB); the web fills it light grey while the composer is open */
      const g = ctx.createLinearGradient(o.x + 34, o.y + 34, o.x, o.y); g.addColorStop(0, '#0c34fb'); g.addColorStop(1, '#3eccfd');
      ctx.save(); ctx.translate(o.x, o.y); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      const pp = new Path2D('M17.0003 0.5C7.88757 0.5 0.500265 7.8873 0.500265 17C0.500265 19.7134 1.15635 22.2774 2.31948 24.5385L0.545052 31.6362C0.417261 32.1474 0.567034 32.6881 0.939605 33.0607C1.31218 33.4332 1.85291 33.583 2.36407 33.4552L9.46179 31.6808C11.7228 32.8439 14.2869 33.5 17.0003 33.5C26.113 33.5 33.5003 26.1127 33.5003 17C33.5003 7.8873 26.113 0.5 17.0003 0.5Z');
      ctx.fillStyle = WB.placeholderFor === o ? '#ebebeb' : '#fff'; ctx.fill(pp); ctx.shadowColor = 'transparent'; ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.stroke(pp); ctx.restore();
      if (o.text) {
        /* a comment grows to hold what it says: the text is clipped to the bubble, so a comment longer than two lines lost its end */
        ctx.save(); ctx.font = '14px ' + WB.FONT;
        const cl = WB.wrap(ctx, o.text, 194).length; ctx.restore();
        o.h = Math.max(56, Math.round(cl * 14 * 1.3 + 16));
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(o.x + 40, o.y, 210, o.h, 8); ctx.fill(); ctx.restore();
        WB.drawLabel(ctx, o.text, o.x + 48, o.y + 8, 194, o.h - 16, 14, '#201f1e', 'left', 'top');
      }
      break;
    }
    case 'image': { const im = WB.getImg(o.src, redraw); if (im) ctx.drawImage(im, o.x, o.y, o.w, o.h); else { ctx.fillStyle = '#ddd'; ctx.fillRect(o.x, o.y, o.w, o.h); } break; }
    case 'doc': {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; ctx.fillStyle = '#fff'; ctx.fillRect(o.x, o.y, o.w, o.h); ctx.restore();
      ctx.fillStyle = '#4f6bed'; ctx.fillRect(o.x, o.y, o.w, 34); ctx.font = `600 15px ${WB.FONT}`; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(WB.ellipsis(ctx, o.name, o.w - 20), o.x + 10, o.y + 17);
      /* the body is a preview inside a fixed card, so it is cut when it runs out of room - but the last line says so */
      { ctx.save(); ctx.font = '13px ' + WB.FONT;
        const lh = 13 * 1.3, boxH = o.h - 54, maxLines = Math.max(1, Math.floor(boxH / lh)), all = WB.wrap(ctx, o.text || '', o.w - 20);
        ctx.restore();
        const shown = all.slice(0, maxLines);
        if (all.length > maxLines) { ctx.save(); ctx.font = '13px ' + WB.FONT; shown[shown.length - 1] = WB.ellipsis(ctx, shown[shown.length - 1] + ' ' + all.slice(maxLines).join(' '), o.w - 20); ctx.restore(); }
        WB.drawLabel(ctx, shown.join('\n'), o.x + 10, o.y + 44, o.w - 20, boxH, 13, '#333', 'left', 'top'); }
      break;
    }
  }
};
WB.clip = (ctx, s, w) => { s = String(s); while (s.length > 3 && ctx.measureText(s).width > w) s = s.slice(0, -2); return s; };
/* text that has to be cut should say so: a name that fits comes back whole, one that does not ends in an ellipsis instead of stopping
   in the middle of a word with nothing to show it was cut */
WB.ellipsis = (ctx, s, w) => {
  s = String(s == null ? '' : s);
  if (ctx.measureText(s).width <= w) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (ctx.measureText(s.slice(0, mid) + '\u2026').width <= w) lo = mid; else hi = mid - 1; }
  return (lo > 0 ? s.slice(0, lo).replace(/\s+$/, '') : '') + '\u2026';
};
WB.drawLabel = (ctx, text, x, y, w, h, size, color, align, valign) => {
  if (!text) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 2, y - 2, w + 4, h + 4); ctx.clip();
  ctx.font = (typeof size === 'string' ? size.replace('bold ', '') * 1 : size) ? `${typeof size === 'string' && size.startsWith('bold') ? 'bold ' : ''}${parseFloat(String(size).replace('bold ', ''))}px ${WB.FONT}` : ''; ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = align; size = parseFloat(String(size).replace('bold ', ''));
  const lines = WB.wrap(ctx, text, w), lh = size * 1.3, th = lines.length * lh;
  let ty = valign === 'middle' ? y + Math.max(0, (h - th) / 2) : y;
  const fb = WB.isRTL(text, false);
  lines.forEach((l, i) => WB.fillLine(ctx, l, x, x + w, ty + i * lh, align, fb));
  ctx.restore();
};

// Patterns and colours seen in Microsoft's own animation of Format background (the 2021 "new Whiteboard" blog, see README):
// dots, horizontal lines, diagonal crosshatch, square grid; colours sampled from that animation. Pink, green and the
// charcoal board are NOT seen in it (unverified, my own picks). Black is the "dark mode" the same blog mentions.
WB.BG_PATTERNS = ['none', 'dots', 'lines', 'diagonal', 'grid', 'dots-lg', 'grid-lg', 'lines-wide', 'vlines']; // first five: seen in Microsoft's animation; last four: my extras, unverified
WB.BG_COLORS = ['#ffffff', '#ebebeb', '#e3cbeb', '#cbebf3', '#f3e393', '#f6d5dd', '#d4ecd6', '#2b2b2b', '#000000'];
WB.drawBackground = (ctx, W, H, board, v) => {
  ctx.fillStyle = board.bgColor || '#ffffff'; ctx.fillRect(0, 0, W, H);
  const pat = board.bg || 'none'; if (pat === 'none') return;
  const base = { dots: 20, lines: 48, diagonal: 24, grid: 20, 'dots-lg': 40, 'grid-lg': 40, 'lines-wide': 80, vlines: 48 }[pat] || 24;
  const step = base * v.z; if (step < 6) return;
  const ox = ((v.x % step) + step) % step, oy = ((v.y % step) + step) % step;
  const dark = WB.isDark(board.bgColor);
  ctx.fillStyle = ctx.strokeStyle = dark ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.13)'; ctx.lineWidth = Math.max(1, v.z);
  if (pat.startsWith('dots')) { for (let x = ox; x < W; x += step) for (let y = oy; y < H; y += step) { ctx.beginPath(); ctx.arc(x, y, Math.max(1, 1.3 * v.z), 0, 6.283); ctx.fill(); } return; }
  ctx.beginPath();
  if (pat.startsWith('grid') || pat === 'vlines') for (let x = ox; x < W; x += step) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, H); }
  if (pat.startsWith('grid') || pat.startsWith('lines')) for (let y = oy; y < H; y += step) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); }
  if (pat === 'diagonal') { for (let x = ox - H; x < W + H; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); } }
  ctx.stroke();
};
WB.isDark = (c) => { const n = parseInt((c || '#fff').slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 110; };
/* one visible step above a dark canvas, so a container (a swimlane) still reads as a box on a black board */
WB.stepUp = (c, amt) => { const n = parseInt((c || '#000').slice(1), 16), a = amt == null ? 22 : amt, up = (v) => Math.min(255, v + a); const h = (v) => ('0' + v.toString(16)).slice(-2); return '#' + h(up((n >> 16) & 255)) + h(up((n >> 8) & 255)) + h(up(n & 255)); };

/* font family stack for a text style key; Dune Rise has Latin letters, digits and basic punctuation only, other scripts (Arabic) fall back to the normal UI font */
WB.FONTPACK = [['Times (Tinos)', 0], ['Arial (Arimo)', 0], ['STIX Two Text', 0], ['Computer Modern', 0], ['Cairo', 1], ['Tajawal', 1], ['Amiri', 1], ['Almarai', 1], ['IBM Plex Sans Arabic', 1], ['Noto Naskh Arabic', 1], ['Noto Kufi Arabic', 1], ['Lateef', 1], ['Reem Kufi', 1], ['Harmattan', 1], ['Scheherazade New', 1], ['Inter', 0], ['Roboto', 0], ['Open Sans', 0], ['Lora', 0], ['Merriweather', 0], ['JetBrains Mono', 0], ['Caveat', 0], ['El Messiri', 1], ['Markazi Text', 1], ['Changa', 1], ['Mada', 1], ['Rakkas', 1], ['Lalezar', 1], ['Katibeh', 1], ['Aref Ruqaa', 1], ['Baloo Bhaijaan 2', 1], ['Mirza', 1], ['Playpen Sans Arabic', 1], ['Readex Pro', 1], ['Rubik', 1], ['Lemonada', 1], ['Alexandria', 1], ['Vazirmatn', 1], ['Noto Sans Arabic', 1], ['Kufam', 1], ['Poppins', 0], ['Montserrat', 0], ['Playfair Display', 0], ['Oswald', 0], ['Bebas Neue', 0], ['Pacifico', 0], ['Patrick Hand', 0], ['Fira Code', 0], ['Source Code Pro', 0], ['Nunito', 0], ['Raleway', 0], ['Dancing Script', 0], ['Permanent Marker', 0], ['Space Grotesk', 0], ['DM Serif Display', 0]]; /* [name, arabic]. Files: src/fontpack/, CSS: src/fontpack.css, licenses: src/fontpack/LICENSES.txt */
WB.famOf = (ff, dflt) => typeof ff === 'string' && ff.startsWith('f:') && WB.FONTPACK.some(f => 'f:' + f[0] === ff) ? '"' + ff.slice(2) + '",' + (dflt === 'inherit' ? WB.FONT : dflt) : ff === 'hand' ? '"Segoe Print","Comic Sans MS",cursive' : ff === 'serif' ? 'Georgia,"Times New Roman",serif' : ff === 'dune' ? '"Dune Rise",' + (dflt === 'inherit' ? WB.FONT : dflt) : dflt;

/* offscreen render of a whole board (export + thumbnails) */
WB.renderBoard = (board, maxW, maxH, pad, maxS) => { /* the Dune Rise font is loaded at startup, see app.js */
  const objs = WB.visibleObjs(board); let b = null;
  for (const o of objs) { const q = WB.bbox(o); if (!b) b = { x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }; else { b.x = Math.min(b.x, q.x); b.y = Math.min(b.y, q.y); b.x2 = Math.max(b.x2, q.x + q.w); b.y2 = Math.max(b.y2, q.y + q.h); } }
  if (!b) b = { x: 0, y: 0, x2: 400, y2: 260 };
  pad = pad || 0; const w = b.x2 - b.x + 2 * pad, h = b.y2 - b.y + 2 * pad;
  const s = Math.min(maxW / w, maxH / h, maxS || 2);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  const ctx = c.getContext('2d'); WB.drawBackground(ctx, c.width, c.height, board, { x: (-b.x + pad) * s, y: (-b.y + pad) * s, z: s });
  ctx.setTransform(s, 0, 0, s, (-b.x + pad) * s, (-b.y + pad) * s);
  /* an offscreen render (PNG, PDF, thumbnails) uses the board's real colours, not the on-screen dark-theme lane body step */
  const laneBody0 = WB.laneBody; WB.laneBody = '#ffffff';
  for (const o of objs) WB.drawObj(ctx, o);
  WB.laneBody = laneBody0;
  return c;
};


/* Board to PDF, fully offline, no library. One page (A4, portrait or landscape to match the board shape, 24 pt margin). The whole board
   content plus padding is rendered to one lossless raster (zlib/Flate RGB) and placed at natural size (1 CSS px = 0.75 pt), shrunk only
   if it does not fit, centred. Text is therefore not selectable in the PDF. Returns a Blob. */
WB.makePdf = async (board, title) => {
  /* up to 4 px per board unit (about 384 dpi at 100%), at most 8192 px on the long side and about 36 million pixels, so zooming in a PDF viewer stays sharp much longer than the old 2 px per unit. Still a raster: text is not selectable and zooming far enough will pixelate. */
  let b0 = null; for (const o of board.objs) { const q = WB.bbox(o); if (!b0) b0 = { x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }; else { b0.x = Math.min(b0.x, q.x); b0.y = Math.min(b0.y, q.y); b0.x2 = Math.max(b0.x2, q.x + q.w); b0.y2 = Math.max(b0.y2, q.y + q.h); } }
  const bw0 = b0 ? b0.x2 - b0.x + 60 : 460, bh0 = b0 ? b0.y2 - b0.y + 60 : 320, MAXPX = 8192, cap = Math.min(4, Math.sqrt(36e6 / (bw0 * bh0)));
  const c = WB.renderBoard(board, MAXPX, MAXPX, 30, Math.max(0.5, cap));
  const w = c.width, h = c.height, ctx = c.getContext('2d'), rgba = ctx.getImageData(0, 0, w, h).data;
  const rgb = new Uint8Array(w * h * 3); for (let i = 0, j = 0; i < rgba.length; i += 4) { rgb[j++] = rgba[i]; rgb[j++] = rgba[i + 1]; rgb[j++] = rgba[i + 2]; }
  const deflate = async (u8) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  // natural size in points: the canvas was rendered at scale s (<= 4) from board units, so 1 board unit = 0.75 pt
  let b = b0;
  if (!b) b = { x: 0, y: 0, x2: 400, y2: 260 };
  const bw = (b.x2 - b.x + 60) * 0.75, bh = (b.y2 - b.y + 60) * 0.75;
  const land = bw >= bh, PW = land ? 841.89 : 595.28, PH = land ? 595.28 : 841.89, M = 24, uw = PW - 2 * M, uh = PH - 2 * M;
  const k = Math.min(1, uw / bw, uh / bh);
  /* A board that would shrink below 60% on one page is split over several A4 pages at natural size (tiles read left to right, top to bottom; at most 36 pages). */
  const cols = Math.ceil(bw / uw), rows = Math.ceil(bh / uh), tiled = k < 0.6 && cols * rows <= 36 && cols * rows > 1;
  const pages = [];
  if (!tiled) { pages.push({ img: { rgb, w, h }, dx: (PW - bw * k) / 2, dy: (PH - bh * k) / 2, dw: bw * k, dh: bh * k }); }
  else {
    for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
      const tx0 = cI * uw, ty0 = r * uh, tw = Math.min(uw, bw - tx0), th = Math.min(uh, bh - ty0);
      const px0 = Math.floor(tx0 / bw * w), py0 = Math.floor(ty0 / bh * h), pw = Math.max(1, Math.min(w - px0, Math.round(tw / bw * w))), ph = Math.max(1, Math.min(h - py0, Math.round(th / bh * h)));
      const sl = new Uint8Array(pw * ph * 3); for (let y = 0; y < ph; y++) sl.set(rgb.subarray(((py0 + y) * w + px0) * 3, ((py0 + y) * w + px0 + pw) * 3), y * pw * 3);
      pages.push({ img: { rgb: sl, w: pw, h: ph }, dx: M, dy: PH - M - th, dw: tw, dh: th });
    }
  }
  return assemblePdf(pages, PW, PH, title);
};
/* One PDF from a list of page images: pages[] carries the already-placed image (rgb bytes plus its box on the page). Shared by the board PDF and the slide handout PDF. */
async function assemblePdf(pages, PW, PH, title) {
  const deflate = async (u8) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const put = (x) => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
  const obj = (n, body, stream) => { offs[n] = len; put(n + ' 0 obj\n' + body); if (stream) { put('\nstream\n'); put(stream); put('\nendstream'); } put('\nendobj\n'); };
  const f = (v) => v.toFixed(3).replace(/\.?0+$/, '');
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const t = String(title || 'Whiteboard').replace(/[^\x20-\x7E]/g, '?').replace(/[()\\]/g, '');
  const n = pages.length, infoNo = 3 + 3 * n;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + pages.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ') + '] /Count ' + n + ' >>');
  for (let i = 0; i < n; i++) {
    const pg = pages[i], base = 3 + 3 * i, comp = await deflate(pg.img.rgb);
    obj(base, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(PW) + ' ' + f(PH) + '] /Resources << /XObject << /Im0 ' + (base + 2) + ' 0 R >> >> /Contents ' + (base + 1) + ' 0 R >>');
    const cs = 'q ' + f(pg.dw) + ' 0 0 ' + f(pg.dh) + ' ' + f(pg.dx) + ' ' + f(pg.dy) + ' cm /Im0 Do Q';
    obj(base + 1, '<< /Length ' + cs.length + ' >>', enc.encode(cs));
    obj(base + 2, '<< /Type /XObject /Subtype /Image /Width ' + pg.img.w + ' /Height ' + pg.img.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ' + comp.length + ' >>', comp);
  }
  obj(infoNo, '<< /Title (' + t + ') /Producer (' + (window.APP_NAME || 'Whiteboard') + ' offline) >>');
  const xr = len; let x = 'xref\n0 ' + (infoNo + 1) + '\n0000000000 65535 f \n'; for (let i = 1; i <= infoNo; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  put(x + 'trailer\n<< /Size ' + (infoNo + 1) + ' /Root 1 0 R /Info ' + infoNo + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
/* A handout: one A4 page per picture, in the order given, each fitted inside the page margins and centred. Landscape pages when the pictures are wider than they are tall, so a 16:9 slide fills the sheet. */
WB.makePdfFromCanvases = async (canvases, title) => {
  const cs = (canvases || []).filter(c => c && c.width > 0 && c.height > 0);
  if (!cs.length) throw new Error('nothing to put on a page');
  const land = cs[0].width >= cs[0].height, PW = land ? 841.89 : 595.28, PH = land ? 595.28 : 841.89, M = 24;
  const uw = PW - 2 * M, uh = PH - 2 * M;
  const pages = cs.map(c => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const rgb = new Uint8Array(c.width * c.height * 3); for (let i = 0, j = 0; i < d.length; i += 4) { rgb[j++] = d[i]; rgb[j++] = d[i + 1]; rgb[j++] = d[i + 2]; }
    const k = Math.min(uw / c.width, uh / c.height), dw = c.width * k, dh = c.height * k;
    return { img: { rgb, w: c.width, h: c.height }, dx: (PW - dw) / 2, dy: (PH - dh) / 2, dw, dh };
  });
  return assemblePdf(pages, PW, PH, title);
};

/* Partial erase: cut points within radius r of w out of a stroke (resampled to <= r/2 spacing), keeping the pieces as separate strokes with the same style. */
WB.erasePartial = function (o, w, r) {
  const src = o.pts, pts = []; const step = Math.max(0.5, r / 2);
  for (let i = 0; i < src.length; i++) {
    if (i === 0) { pts.push(src[i].slice()); continue; }
    const a = src[i - 1], b = src[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) { const t = k / n; pts.push(b.map((v, j) => a[j] + (v - a[j]) * t)); }
  }
  const m = r + o.w / 2, pieces = []; let cur = [];
  for (const p of pts) { if (Math.hypot(p[0] - w.x, p[1] - w.y) <= m) { if (cur.length) pieces.push(cur); cur = []; } else cur.push(p); }
  if (cur.length) pieces.push(cur);
  return pieces.map(pp => { const c = JSON.parse(JSON.stringify(Object.assign({}, o, { pts: null }))); c.pts = pp; c.id = WB.uid(); return c; });
};

/* Connector glue (web 2026-11-25, one sample): a line end dropped on a closed shape attaches to the nearest of the 4 side midpoints and follows the shape when it moves. Only one web sample was observed (a straight connector onto a circle); other shapes, rotation and elbow routing are unverified. */
WB.sites = (s) => [[s.x + s.w, s.y + s.h / 2], [s.x + s.w / 2, s.y + s.h], [s.x + s.w / 2, s.y], [s.x, s.y + s.h / 2]];
WB.isClosed = (o) => o.t === 'shape' && !WB.LINES.includes(o.kind);
/* A connector can end on a lane as well as on a shape: a lane's edges are attachment sites, so a link into a stage lands on the stage border and follows the lane when it moves. */
WB.attachable = (o) => WB.isClosed(o) || (o && o.t === 'swimlane');
/* A lane is a long edge, so a connector keeps the point along it where it was dropped (f, 0..1) instead of always meeting the midpoint. Site order is the same as WB.sites: 0 right, 1 bottom, 2 top, 3 left. */
WB.laneEdgePt = (o, site, f) => { const k = Math.max(0.04, Math.min(0.96, f == null ? 0.5 : f)); const j = ((site | 0) % 4 + 4) % 4;
  if (j === 0) return [o.x + o.w, o.y + o.h * k]; if (j === 1) return [o.x + o.w * k, o.y + o.h];
  if (j === 2) return [o.x + o.w * k, o.y]; return [o.x, o.y + o.h * k]; };
WB.laneFrac = (o, site, pt) => { const j = ((site | 0) % 4 + 4) % 4;
  const raw = (j === 0 || j === 3) ? (pt.y - o.y) / (o.h || 1) : (pt.x - o.x) / (o.w || 1);
  return Math.max(0.04, Math.min(0.96, raw)); };
WB.attPt = (o, site, f) => (o && o.t === 'swimlane') ? WB.laneEdgePt(o, site, f) : WB.sites(o)[site || 0];
WB.attachAt = (objs, line, which, pt, tol) => {
  const k = which === 'p1' ? 'a1' : 'a2', sk = which === 'p1' ? 's1' : 's2', fk = which === 'p1' ? 'f1' : 'f2'; delete line[k]; delete line[sk]; delete line[fk];
  for (let i = objs.length - 1; i >= 0; i--) {
    const s = objs[i]; if (!WB.attachable(s) || s === line) continue;
    if (pt.x < s.x - tol || pt.x > s.x + s.w + tol || pt.y < s.y - tol || pt.y > s.y + s.h + tol) continue;
    let best = 0, bd = 1e18; WB.sites(s).forEach((p, j) => { const d = Math.hypot(p[0] - pt.x, p[1] - pt.y); if (d < bd) { bd = d; best = j; } });
    line[k] = s.id; line[sk] = best;
    if (s.t === 'swimlane') {
      /* a second link into the same stage should not land on the point the first one already uses, so step along the edge until the point is free */
      const used = [];
      for (const o of objs) {
        if (o === line || o.t !== 'shape' || !WB.LINES.includes(o.kind)) continue;
        if (o.a1 === s.id && o.s1 === best && typeof o.f1 === 'number') used.push(o.f1);
        if (o.a2 === s.id && o.s2 === best && typeof o.f2 === 'number') used.push(o.f2);
      }
      let f = WB.laneFrac(s, best, pt);
      if (used.some(v => Math.abs(v - f) < 0.07)) {
        for (let i = 1; i <= 5; i++) { const c = f + 0.09 * i; if (c <= 0.96 && !used.some(v => Math.abs(v - c) < 0.07)) { f = c; break; } const d = f - 0.09 * i; if (d >= 0.04 && !used.some(v => Math.abs(v - d) < 0.07)) { f = d; break; } }
      }
      line[fk] = f;
    }
    return true;
  }
  return false;
};
/* The point where the line through (x0,y0)-(x1,y1) crosses the border of shape s, nearest to the anchor `near`; null when the line misses the shape. */
WB.borderPt = (x0, y0, x1, y1, s, near) => {
  const dx = x1 - x0, dy = y1 - y0; let t0 = -1e9, t1 = 1e9;
  const slab = (p, d, lo, hi) => {
    if (Math.abs(d) < 1e-9) return p >= lo && p <= hi;
    const a = (lo - p) / d, b = (hi - p) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    return t0 <= t1;
  };
  if (!slab(x0, dx, s.x, s.x + s.w) || !slab(y0, dy, s.y, s.y + s.h) || t0 > t1) return null;
  const A = [x0 + dx * t0, y0 + dy * t0], B = [x0 + dx * t1, y0 + dy * t1];
  if (!near) return A;
  return Math.hypot(A[0] - near[0], A[1] - near[1]) <= Math.hypot(B[0] - near[0], B[1] - near[1]) ? A : B;
};
/* Where the line through (x0,y0)-(x1,y1) meets the side of s a connector is glued to, kept inside that side. Keeping the end on its own
   side is what stops a fanned pair from crossing itself: each member only slides along the side it was dropped on, so the order of the
   two members is the same at both ends. */
WB.sidePt = (x0, y0, x1, y1, s, site) => {
  const j = ((site | 0) % 4 + 4) % 4, dx = x1 - x0, dy = y1 - y0;
  if (j === 0 || j === 3) {
    const x = j === 0 ? s.x + s.w : s.x, y = Math.abs(dx) < 1e-9 ? y0 : y0 + dy * ((x - x0) / dx);
    return [x, Math.max(s.y, Math.min(s.y + s.h, y))];
  }
  const y = j === 1 ? s.y + s.h : s.y, x = Math.abs(dy) < 1e-9 ? x0 : x0 + dx * ((y - y0) / dy);
  return [Math.max(s.x, Math.min(s.x + s.w, x)), y];
};
WB.relink = (objs) => {
  let by = null;
  for (const o of objs) if (o.t === 'shape' && o.kind === 'elbow') delete o.ep;
  for (const o of objs) {
    if (o.t !== 'shape' || !(o.a1 || o.a2) || !WB.LINES.includes(o.kind)) continue;
    by = by || new Map(objs.map(x => [x.id, x]));
    let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
    if (o.a1) { const s = by.get(o.a1); if (s && WB.attachable(s)) { const p = WB.attPt(s, o.s1, o.f1); x1 = p[0]; y1 = p[1]; } else { delete o.a1; delete o.s1; delete o.f1; } }
    if (o.a2) { const s = by.get(o.a2); if (s && WB.attachable(s)) { const p = WB.attPt(s, o.s2, o.f2); x2 = p[0]; y2 = p[1]; } else { delete o.a2; delete o.s2; delete o.f2; } }
    o.x = x1; o.y = y1; o.w = x2 - x1; o.h = y2 - y1;
  }
  /* two connectors between the same pair of objects are drawn side by side, so a link that runs both ways stays visible instead of
     hiding under its twin; each is shifted square to the run it follows, by the same amount at both ends */
  const pairs = new Map();
  for (const o of objs) {
    if (o.t !== 'shape' || !o.a1 || !o.a2 || !WB.LINES.includes(o.kind)) continue;
    const k = o.a1 < o.a2 ? o.a1 + '|' + o.a2 : o.a2 + '|' + o.a1;
    if (!pairs.has(k)) pairs.set(k, []);
    pairs.get(k).push(o);
  }
  for (const list of pairs.values()) {
    if (list.length < 2) continue;
    /* the gap follows the stroke width, because the arrowhead grows with it and would otherwise touch the line beside it */
    const gap = Math.round(20 + Math.max.apply(null, list.map(o => o.lw || 3)) * 2.5);
    list.forEach((o, i) => {
      const off = (i - (list.length - 1) / 2) * gap;
      /* the shift is worked out from the direction the pair was drawn in, smallest id first, so both ends of a two-way pair move the same way */
      const sg = o.a1 < o.a2 ? 1 : -1, dx = o.w * sg, dy = o.h * sg, L = Math.hypot(dx, dy);
      if (L < 1) return;
      const ux = -dy / L, uy = dx / L, nx = ux * off, ny = uy * off;
      if (o.kind === 'elbow') {
        /* an elbow route is built from its two ends, so moving only the ends would leave the two routes sharing their middle leg; the whole
           route moves, and each end is then pulled back onto the box it is glued to along the segment that leaves it. The move is squared
           off rather than taken square to the run, so every leg of the two routes keeps the same gap instead of one leg closing up. */
        const ex = ux === 0 ? 0 : (ux < 0 ? -1 : 1) * off, ey = uy === 0 ? 0 : (uy < 0 ? -1 : 1) * off;
        const q = WB.elbowPts(o).map((p) => [p[0] + ex, p[1] + ey]);
        const s1 = by.get(o.a1), s2 = by.get(o.a2);
        const c1 = WB.attachable(s1) ? WB.sidePt(q[0][0], q[0][1], q[1][0], q[1][1], s1, o.s1) : null;
        const c2 = WB.attachable(s2) ? WB.sidePt(q[3][0], q[3][1], q[2][0], q[2][1], s2, o.s2) : null;
        if (c1) { q[0][0] = c1[0]; q[0][1] = c1[1]; }
        if (c2) { q[3][0] = c2[0]; q[3][1] = c2[1]; }
        /* kept off the saved board: relink works it out again on every render */
        Object.defineProperty(o, 'ep', { value: q, enumerable: false, writable: true, configurable: true });
        o.x = q[0][0]; o.y = q[0][1]; o.w = q[3][0] - q[0][0]; o.h = q[3][1] - q[0][1];
        return;
      }
      o.x += nx; o.y += ny;
      /* the shift is square to the run, so on a diagonal pair an end would float clear of the box it is attached to; pull each end back onto
         that box's border, keeping the crossing nearest the anchor, so both lines still start and stop on the shapes */
      for (const end of ['a1', 'a2']) {
        const s = by.get(o[end]);
        if (!WB.attachable(s)) continue;
        const p = WB.sidePt(o.x, o.y, o.x + o.w, o.y + o.h, s, end === 'a1' ? o.s1 : o.s2);
        if (end === 'a1') { o.w += o.x - p[0]; o.h += o.y - p[1]; o.x = p[0]; o.y = p[1]; }
        else { o.w = p[0] - o.x; o.h = p[1] - o.y; }
      }
    });
  }
};

