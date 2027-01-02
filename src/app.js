'use strict';
/* UI + interaction. Depends on core.js (WB). */
(function () {
  const $ = (sel, root) => (root || document).querySelector(sel);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  }
  const svg = (inner, w, hh, vb, sw) => `<svg width="${w || 20}" height="${hh || 20}" viewBox="${vb || '0 0 24 24'}" fill="none" stroke="currentColor" stroke-width="${sw || 1.5}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const IC = {
    home: svg('<path d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1h-4v-5.5H9V20H5a1 1 0 01-1-1z"/>', 22, 22),
    undo: svg('<path d="M9 5L4.5 9.5 9 14"/><path d="M5 9.5h9a5 5 0 010 10h-3"/>', 20, 20),
    share: svg('<path d="M13 5h6v6"/><path d="M19 5l-8 8"/><path d="M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4"/>', 21, 21),
    present: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>', 18, 18),
    feedback: svg('<path d="M20 15a2 2 0 01-2 2H8l-4 3V6a2 2 0 012-2h12a2 2 0 012 2z"/><path d="M8 9h8"/><path d="M8 12.5h5"/>', 20, 20),
    timer: svg('<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5"/><path d="M10 3.5h4"/><path d="M12 3.5v3"/>', 21, 21),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>', 21, 21),
    gearBold: '<svg width="22" height="22" viewBox="0 0 24 24" fill="#242424"><path d="M10.3 2h3.4l.5 2.6c.5.2 1 .5 1.5.8l2.5-.9 1.7 2.9-2 1.7c.1.6.1 1.2 0 1.8l2 1.7-1.7 2.9-2.5-.9c-.5.3-1 .6-1.5.8l-.5 2.6h-3.4l-.5-2.6c-.5-.2-1-.5-1.5-.8l-2.5.9-1.7-2.9 2-1.7a6 6 0 010-1.8l-2-1.7L6.3 4.5l2.5.9c.5-.3 1-.6 1.5-.8z"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg>',
    cursorOn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#111"><path d="M6 3l13 9.5-6 1.3 3.3 6.7-2.6 1.3-3.3-6.7L6 19z"/></svg>',
    cursor: svg('<path d="M6.5 4l11 8.5-5.5 1 3 6.2-2.2 1.1-3-6.2-3.3 3.8z"/>', 20, 20),
    hand: svg('<path d="M9 11V5.5a1.5 1.5 0 013 0V10"/><path d="M12 10V4.5a1.5 1.5 0 013 0V10"/><path d="M15 10V6a1.5 1.5 0 013 0v7.5c0 4-2.5 7-6.2 7-2.7 0-4.2-1.3-5.6-3.6L4.700 13.500a1.500 1.500 0 012.500-1.600L9 14.200V9a1.500 1.500 0 013 0"/>', 21, 21),
    pen: svg('<path d="M4 20c2.500 0 3-2.500 4.500-2.500S11 20 12.500 20 15 17.500 16 17.500"/><path d="M14.500 5.500l4 4L9 19l-4.200.8L5.500 15.500z"/>', 21, 21),
    noteSticky: '<svg width="22" height="22" viewBox="0 0 24 24"><defs><linearGradient id="gS" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fdd04e"/><stop offset=".6" stop-color="#fbb04a"/><stop offset="1" stop-color="#f08c63"/></linearGradient></defs><path d="M6 3h12a3 3 0 013 3v8.500L14.500 21H6a3 3 0 01-3-3V6a3 3 0 013-3z" fill="url(#gS)" stroke="#f3a07a" stroke-width=".6"/><path d="M21 14.500L14.500 21v-4a2.500 2.500 0 012.500-2.500z" fill="#ffe27a"/></svg>',
    heart: '<svg width="24" height="24" viewBox="0 0 24 24"><defs><radialGradient id="gH" cx=".5" cy=".42" r=".65"><stop offset="0" stop-color="#ff7d3f"/><stop offset=".7" stop-color="#f4623a"/><stop offset="1" stop-color="#dc4a38"/></radialGradient></defs><path d="M12 21.200C5.500 15.800 2.500 12.300 2.500 8.600A5 5 0 017.500 3.700c1.800 0 3.400.9 4.500 2.400 1.100-1.500 2.700-2.400 4.500-2.400a5 5 0 015 4.900c0 3.700-3 7.200-9.500 12.600z" fill="url(#gH)"/></svg>',
    bubble: '<svg width="24" height="24" viewBox="0 0 24 24"><defs><linearGradient id="gB" x1=".85" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#9ad6ee"/><stop offset=".45" stop-color="#3f84fb"/><stop offset="1" stop-color="#7b5cf0"/></linearGradient></defs><path d="M12.500 2.500a9 9 0 11-4.200 16.900L3 20.800l1.200-4.100A9 9 0 0112.500 2.500z" fill="url(#gB)"/></svg>',
    text: svg('<path d="M5 6V4.500h14V6"/><path d="M12 4.500V20"/><path d="M9.500 20h5"/>', 21, 21),
    shapes: svg('<circle cx="9" cy="9" r="5.500"/><rect x="11.500" y="11.500" width="8" height="8" rx="1.500"/>', 21, 21),
    more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#242424"><circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/></svg>',
    zoomOut: svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M20 20l-5-5M7.500 10.500h6"/>', 20, 20),
    zoomIn: svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M20 20l-5-5M7.500 10.500h6M10.500 7.500v6"/>', 20, 20),
    fit: svg('<rect x="3.500" y="5.500" width="17" height="13" rx="2"/><path d="M9 12h6M9 12l2-2M9 12l2 2M15 12l-2-2M15 12l-2 2"/>', 21, 21),
    chevron: svg('<path d="M6 9l6 6 6-6"/>', 14, 14, '0 0 24 24', 1.6),
    dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#242424"><circle cx="5" cy="12" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="19" cy="12" r="1.600"/></svg>',
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 18, 18),
    plus: '<svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#0f33ff" stroke-width="2" stroke-linecap="round"><path d="M15 6v18M6 15h18"/></svg>',
    trash: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>', 16, 16),
    dup: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>', 16, 16),
    front: svg('<rect x="3" y="9" width="12" height="12" rx="1"/><rect x="9" y="3" width="12" height="12" rx="1" fill="#fff"/>', 16, 16),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', 16, 16),
    exportI: svg('<path d="M4 6v12"/><path d="M8 12h12"/><path d="M16 8l4 4-4 4"/>', 18, 18),
    cursors: svg('<path d="M5 4l9 6.500-4 .8 2.300 4.700-1.700.8-2.300-4.700L5 16z"/><path d="M15 15l2-2 3 3-2 2z"/>', 18, 18),
    mouseS: svg('<rect x="3.500" y="1.500" width="13" height="17" rx="6.500"/><path d="M10 1.500v6.500"/>', 18, 18),
    shapesS: svg('<path d="M4 10l5-7 5 7z"/><rect x="10" y="11" width="9" height="9" rx="1"/><circle cx="7" cy="17" r="3.500"/>', 18, 18),
    authors: svg('<circle cx="9" cy="8" r="3.500"/><path d="M3.500 20c0-3.500 2.500-5.500 5.500-5.500 1.500 0 2.500.4 3.500 1"/><path d="M13 20l1-3.500L19.500 11l2 2L16 18.500z"/>', 18, 18),
    format: svg('<path d="M7 3h10v6H7z"/><path d="M12 9v4"/><path d="M9 13h6v2.500a1.500 1.500 0 01-1.500 1.500H12v4h-.5V17h-2A1.500 1.500 0 018 15.500z"/>', 18, 18),
    help: svg('<path d="M8.5 8.500a3.500 3.500 0 117 0c0 1.800-1.200 2.300-2 3.100-.6.600-1 1.200-1 2.400"/><circle cx="12.500" cy="19" r=".8" fill="currentColor"/>', 20, 20),
    info: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500"/><circle cx="12" cy="8" r=".6" fill="currentColor"/>', 18, 18),
    lockO: svg('<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 018 0v2.500"/>', 18, 18),
    img: svg('<rect x="3.500" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4.500 4 3.500 3-2.500 4 3.500"/>', 18, 18),
    doc: svg('<path d="M7 3.500h7l4 4V20a.5.5 0 01-.5.500h-10.500A.5.5 0 016.500 20V4z"/><path d="M14 3.500v4h4"/>', 18, 18),
    tmpl: svg('<rect x="4" y="4" width="7" height="16" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>', 18, 18),
    save: svg('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', 18, 18),
    open: svg('<path d="M3.500 7a1 1 0 011-1h5l2 2h8a1 1 0 011 1v9a1 1 0 01-1 1h-15a1 1 0 01-1-1z"/>', 18, 18),
    logo: '<svg viewBox="0 0 40 40"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a5fd8"/><stop offset="1" stop-color="#0b3c9a"/></linearGradient></defs><rect x="2" y="2" width="36" height="36" rx="8" fill="url(#lg1)"/><path d="M8 24c4-9 6-9 9-3s6 3 8-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 8l5 5-9 9-6 1 1-6z" fill="#e9eef8"/><path d="M27 8l5 5-1.500 1.500-5-5z" fill="#2b2b2b"/></svg>'
  };
  Object.assign(IC, window.FLUENT_IC || {});
  Object.assign(IC, window.OPEN_IC || {}); /* toolbar sticky note, reactions and comment icons (icons-open.js) */
  if (window.WEB_IC) { const W = window.WEB_IC; Object.assign(IC, { home: W.home, timer: W.timer, share: W.share, gear: W.gear, gearBold: W.gear, undo: W.undo, cursor: W.selectOff, cursorOn: W.select, hand: W.pan, pen: W.ink, noteSticky: W.note, heart: W.react, bubble: W.comment, text: W.text, shapes: W.shape, more: W.more, zoomOut: W.zoomOut, zoomIn: W.zoomIn, fit: W.fit, lasso: W.lasso, close: W.exit }); }

  /* solid (selected) variants of the line icons, like the web build's filled Select arrow: the outer silhouette of the same web path, inner outline contours dropped */
  if (window.WEB_IC) { const W = window.WEB_IC; const pathsOf = (svgS) => (svgS.match(/ d="([^"]+)"/) || [])[1] || ''; const wrap = (d, extra) => '<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" fill="#111"><path d="' + d + '"/>' + (extra || '') + '</svg>';
    const pd = pathsOf(W.pan), idP = pd.indexOf('Z'); IC.handOn = wrap(pd.slice(idP + 1)); /* the inner contour of the web hand is a palm with four separate fingers; filling it keeps the finger gaps (the outer contour alone fused into a blob) */
    const kd = pathsOf(W.ink).split('Z'); IC.penOn = wrap(kd[0] + 'Z' + (kd[2] ? kd[2] + 'Z' : ''));
    IC.textOn = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#111"><path d="M4.5 4h15v4.2h-2.4V6.4h-3.6v11.2h2v2.4h-6.8v-2.4h2V6.4H6.9v1.8H4.5z"/></svg>';
    IC.shapesOn = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#111"><circle cx="9.5" cy="9.5" r="6.8"/><rect x="11.5" y="11.5" width="10" height="10" rx="2" stroke="#e6e6e6" stroke-width="1.6"/></svg>'; }  function shapeIcon(kind) {
    const stroke = 'stroke="#222" stroke-width="1.5" fill="none" stroke-linejoin="round"';
    if (WB.LINES.includes(kind)) {
      const d = kind === 'dashed' ? 'stroke-dasharray="2.500 3"' : '';
      let a = `<line x1="5" y1="23" x2="27" y2="9" stroke="#222" stroke-width="1.500" stroke-linecap="round" ${d}/>`;
      if (kind === 'arrow' || kind === 'darrow') a += '<path d="M20 8.500l7.500.5-2.500 7" stroke="#222" stroke-width="1.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      if (kind === 'darrow') a += '<path d="M12 23.500l-7.500-.5 2.500-7" stroke="#222" stroke-width="1.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      return `<svg width="28" height="28" viewBox="0 0 32 32">${a}</svg>`;
    }
    let inner;
    if (kind === 'rect') inner = `<rect x="5" y="5" width="22" height="22" ${stroke}/>`;
    else if (kind === 'round') inner = `<rect x="3" y="8" width="26" height="16" rx="6" ${stroke}/>`;
    else if (kind === 'ellipse') inner = `<circle cx="16" cy="16" r="11" ${stroke}/>`;
    else { const p = WB.poly(kind); inner = `<polygon points="${p.map(q => (4 + q[0] * 24).toFixed(1) + ',' + (4 + q[1] * 24).toFixed(1)).join(' ')}" ${stroke}/>`; }
    return `<svg width="28" height="28" viewBox="0 0 32 32">${inner}</svg>`;
  }
  /* pen artwork for the ink toolbar (44px tall, drawn from the tip up) */
  function penSvg(p) {
    if (window.WEB_IC) { const W = window.WEB_IC, k0 = p.kind, c0 = p.color; const rc = (s, from, to) => s.split(from).join(to);
      if (k0 === 'laser') return W.laser; if (k0 === 'eraser') return W.eraser; if (k0 === 'ruler') return W.ruler;
      if (k0 === 'hl') return /^#[0-9a-f]{6}$/i.test(c0) && c0.toLowerCase() !== '#fcfc00' ? rc(W.hl, 'rgba(252,252,0,1)', c0) : W.hl;
      if (c0 === 'galaxy') return W.pen3; if (c0 === 'black' || c0 === '#000000' || c0 === '#1f1f1f') return W.pen1; if (c0 === 'red' || c0.toLowerCase() === '#e81123' || c0 === '#e71224') return W.pen2;
      return rc(W.pen1, 'rgba(31,31,31,1)', /^#[0-9a-f]{6}$/i.test(c0) ? c0 : solid(c0)); }
    return penSvgOwn(p); }
  /* Pen artwork: flat marker style drawn for this project (32 x 44, tip up). Rainbow and galaxy pens use a gradient body. */
  function penSvgOwn(p) {
    const k = p.kind, c = p.color, id = p.id, W = 'width="32" height="44" viewBox="0 0 32 44"';
    const grad = `<defs><linearGradient id="r${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e81123"/><stop offset=".3" stop-color="#ffd62e"/><stop offset=".6" stop-color="#00a651"/><stop offset="1" stop-color="#3b5bdb"/></linearGradient><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a4f9e"/><stop offset=".5" stop-color="#2fa6a3"/><stop offset="1" stop-color="#7d55c4"/></linearGradient></defs>`;
    const col = c === 'rainbow' ? `url(#r${id})` : c === 'galaxy' ? `url(#g${id})` : c;
    const body = '#e9e9e9', edge = '#8a8a8a', line = `stroke="${edge}" stroke-width="1" stroke-linejoin="round"`;
    if (k === 'laser') return `<svg ${W}><circle cx="16" cy="12" r="6" fill="#e81123" opacity=".25"/><circle cx="16" cy="12" r="2.6" fill="#e81123"/><rect x="9" y="20" width="14" height="24" rx="5" fill="${body}" ${line}/><circle cx="16" cy="30" r="3" fill="#e81123"/></svg>`;
    if (k === 'eraser') return `<svg ${W}><rect x="6" y="12" width="20" height="32" rx="4" fill="${body}" ${line}/><rect x="6" y="12" width="20" height="13" rx="4" fill="#f4a3b3" ${line}/><path d="M6 25h20" stroke="${edge}" stroke-width="1"/></svg>`;
    if (k === 'ruler') { let t = ''; for (let i = 0; i < 13; i++) t += `<path d="M6 ${9 + i * 3}h${i % 4 === 0 ? 8 : 5}" stroke="#555" stroke-width="1"/>`; return `<svg ${W}><rect x="4" y="6" width="24" height="38" rx="3" fill="#f2e7c9" ${line}/>${t}</svg>`; }
    if (k === 'hl') return `<svg ${W}><path d="M11 6h10l3 9H8z" fill="${c}" ${line}/><rect x="8" y="15" width="16" height="29" rx="3" fill="${body}" ${line}/><rect x="8" y="30" width="16" height="14" rx="3" fill="${c}" ${line}/></svg>`;
    return `<svg ${W}>${grad}<path d="M16 3l5 13H11z" fill="${col}" ${line}/><rect x="10" y="16" width="12" height="28" rx="2.5" fill="${body}" ${line}/><rect x="10" y="32" width="12" height="12" rx="2.5" fill="${col}" ${line}/></svg>`;
  }
  function lassoSvg() { if (IC.lasso) return IC.lasso; return svg('<ellipse cx="11" cy="10.500" rx="7.500" ry="5.500" stroke-dasharray="3 2.200"/><path d="M8 15.500c-.5 3 1.500 4.500 4.500 4"/><path d="M14.500 15l3.500 3.500"/>', 22, 22); }

  /* ---------- state ---------- */
  const S = WB.app = {
    data: { boards: {}, order: [], settings: {} }, board: null,
    tool: 'select', inkIdx: 0, pending: null, sel: [], panel: null, subpanel: null,
    editing: null, hist: [], hi: -1, clip: [], enhance: true, popup: null
  };
  S.inks = [
    { id: 'p1', name: 'Black pen', kind: 'pen', color: '#1f1f1f', w: 1, alpha: 100, arrow: 0 },
    { id: 'p2', name: 'Red pen', kind: 'pen', color: '#e81123', w: 3, alpha: 100, arrow: 0 },
    { id: 'p3', name: 'Galaxy pen', kind: 'pen', color: 'galaxy', w: 1, alpha: 100, arrow: 0 },
    { id: 'p4', name: 'Highlighter', kind: 'hl', color: '#10a89a', w: 8, alpha: 100, arrow: 0, hl: true }
  ];
  S.favs = ['#1f1f1f', '#e81123', '#00a651'];
  S.PALETTE = ['#1f1f1f', '#ffd62e', '#ffa917', '#f26522', '#e81123', '#b4004e', '#d4147f', '#5c2d91', '#9054c0', '#3cc8ff', '#0063b1', '#7fc31c', '#00a651', '#e8e8e8', 'rainbow', 'galaxy'];
  S.HL_PALETTE = ['#fcfc00', '#fd842d', '#eb1750', '#fd4cfc', '#28f62d', '#00b44b', '#a2d469', '#d7affd', '#2cfcfe', '#0e6aac', '#aad8fd', '#fdacd4', '#f5f5f5', '#959595', '#1f1f1f']; /* sampled from the web highlighter popup, 2026-11-24 */
  S.ruler = null; S.flyout = null; S.laser = [];
  let canvas, ctx, stage, W = 0, H = 0, dpr = 1, saveTimer = null, raf = 0;
  const root = $('#app');

  /* ---------- persistence ---------- */
  S.saveNow = async function () {
    clearTimeout(saveTimer); saveTimer = null;
    if (S.board) { S.board.edited = S.board.edited || Date.now(); try { S.board.thumb = WB.renderBoard(S.board, 420, 300, 20).toDataURL('image/jpeg', 0.6); } catch (e) { } }
    S.data.settings.enhance = S.enhance; S.data.settings.collab = S.collab;
    try { await WB.store.save(S.data); } catch (e) { toast('Could not save: ' + e.message); }
  };
  function touch() { if (!S.board) return; S.board.edited = Date.now(); clearTimeout(saveTimer); saveTimer = setTimeout(S.saveNow, 600); }
  /* a toast can carry one action, so a gallery change that has no board-level undo still has a way back */
  const clearToasts = () => { const ts = document.querySelectorAll('.toast'); for (const t of ts) t.remove(); };
  function toast(msg, act) { const t = h('div', { class: 'toast' }, msg); if (act) t.append(h('button', { class: 'tact', onclick: () => { t.remove(); act.fn(); } }, act.text)); (document.body || root).append(t); setTimeout(() => t.remove(), act ? 7000 : 2600); }

  /* ---------- history ---------- */
  const imgMap = new Map();
  /* the snapshot carries the slide frames too: a duplicated or deleted slide has to come back with the objects it holds, and an undo
     that took the objects away while leaving the slide behind was worse than no undo at all */
  const snap = () => JSON.stringify({ o: S.board.objs, f: S.board.frames || [], l: S.board.layers || [], a: S.board.activeLayer || '', b: S.board.bg || 'none', c: S.board.bgColor || '#ffffff', n: S.board.name || '' }, (k, v) => { if (k === 'src' && typeof v === 'string' && v.length > 300) { let id = '@img:' + v.length + ':' + v.slice(-24); imgMap.set(id, v); return id; } return v; });
  const unsnap = (t) => JSON.parse(t, (k, v) => (k === 'src' && typeof v === 'string' && v.startsWith('@img:')) ? imgMap.get(v) : v);
  function histReset() { S.hist = [snap()]; S.hi = 0; updateHist(); }
  function commit() { S.hist.length = S.hi + 1; S.hist.push(snap()); if (S.hist.length > 150) S.hist.shift(); S.hi = S.hist.length - 1; touch(); updateHist(); }
  const restore = (t) => { const st = unsnap(t); if (Array.isArray(st)) { S.board.objs = st; return; } S.board.objs = st.o || []; S.board.frames = st.f || []; if (Array.isArray(st.l) && st.l.length) { S.board.layers = st.l; S.board.activeLayer = st.a || st.l[st.l.length - 1].id; } if (st.b !== undefined) S.board.bg = st.b; if (st.c !== undefined) S.board.bgColor = st.c; if (st.n !== undefined) { S.board.name = st.n; const el = $('#bNameTxt'); if (el) el.textContent = S.board.name; } };
  function undo() { if (S.hi <= 0) return; S.hi--; restore(S.hist[S.hi]); S.sel = []; touch(); updateHist(); draw(); if (S.framesPaint) S.framesPaint(); if (S.layersPaint) S.layersPaint(); }
  function redo() { if (S.hi >= S.hist.length - 1) return; S.hi++; restore(S.hist[S.hi]); S.sel = []; touch(); updateHist(); draw(); if (S.framesPaint) S.framesPaint(); if (S.layersPaint) S.layersPaint(); }
  /* web (one sample): after clicking Undo the pen palette closed and Select was the active tool; the buttons do the same here (Ctrl+Z does not change the tool) */
  function histTool() { if (inkMode() && S.tool !== 'lasso') { setTool('select'); } }
  function updateHist() { const u = $('#bUndo'), r = $('#bRedo'), can = S.hi < S.hist.length - 1; if (u) u.disabled = S.hi <= 0; if (r) { r.disabled = !can; const pl = $('#redoPill'); if (pl) pl.style.display = can ? '' : 'none'; } }
  S.undo = undo; S.redo = redo; S.histReset = histReset; S.renderChrome = () => renderChrome();

  /* ---------- gallery ---------- */
  function fmtWhen(ts) {
    const d = new Date(ts), now = new Date(), t = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return 'Edited: ' + t;
    return 'Edited: ' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0') + '/' + d.getFullYear() + ' ' + t;
  }
  function nextName() {
    const used = new Set(Object.values(S.data.boards).map(b => b.name));
    if (!used.has('Meeting Whiteboard')) return 'Meeting Whiteboard';
    for (let i = 1; ; i++) if (!used.has('Meeting Whiteboard ' + i)) return 'Meeting Whiteboard ' + i;
  }
  /* themes: light | dark | contrast | chalkboard. Stored in settings.theme, applied as html[data-theme] (see themes.css). */
  const THEMES = [['light', 'Light theme'], ['dark', 'Dark theme'], ['contrast', 'High contrast theme'], ['chalkboard', 'Chalkboard theme']];
  const applyTheme = (t) => { if (t && t !== 'light') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; };
  /* one drawing per theme, so the four rows read at a glance instead of sharing the generic format icon */
  const THEME_IC = {
    light: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>', 18, 18),
    dark: svg('<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>', 18, 18),
    contrast: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor" stroke="none"/>', 18, 18),
    chalkboard: svg('<rect x="3" y="4.5" width="18" height="11.5" rx="1.5"/><path d="M7 8.5l3 3M10 8.5l-3 3"/><path d="M8 20h8M12 16v4"/>', 18, 18)
  };
  const themeItems = () => THEMES.map(([id, label]) => ({ text: ((S.data.settings.theme || 'light') === id ? '\u2713 ' : '\u2003') + label, icon: THEME_IC[id] || IC.format, fn: () => { S.data.settings.theme = id; applyTheme(id); S.saveNow(); } }));
  const toggleItem = (text, icon, on, fn) => ({ text, icon, toggle: on, fn, keep: true });
  function enhanceItem() { return toggleItem('Enhance inked shapes', IC.shapesS, S.enhance, () => { S.enhance = !S.enhance; touch(); S.saveNow(); }); }
  function shell() {
    return h('div', { class: 'shell' }, h('span', { class: 'logo', html: '<img src="icon.png" alt="" width="23" height="23" draggable="false">' }), h('span', { class: 'title' }, window.APP_NAME || 'Whiteboard'), h('span', { class: 'spacer' }),
      h('button', { class: 'hbtn', id: 'galPresent', title: 'Choose a board and present it full screen', onclick: presentPicker }, h('span', { html: IC.presentNow }), 'Present now'),
      h('button', { class: 'hbtn', id: 'galMore', title: 'More', html: IC.galDots, onclick: (ev) => { ev.stopPropagation(); popMenu(ev.currentTarget, [{ text: 'Open board file…', icon: IC.open, fn: () => $('#fileBoard').click() }, { text: 'Present full screen', icon: IC.present, fn: toggleFullscreen }], 'right'); } }));
  }
  function presentPicker() {
    const ids = S.data.order.filter(id => S.data.boards[id]);
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:420px;max-width:92%' }, h('h2', null, 'Present a whiteboard'), h('p', { style: 'margin:0 0 10px;color:#616161' }, ids.length ? 'Pick a board. It opens full screen on this PC.' : 'There are no whiteboards yet. Create one first.'),
      h('div', { style: 'max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:2px' }, ids.map(id => h('button', { class: 'mi', 'data-id': id, style: 'display:flex;width:100%;height:36px;align-items:center;border:0;background:none;text-align:left;padding:0 10px;border-radius:5px;font-size:13px', onclick: () => { bg.remove(); openBoard(id); setTimeout(toggleFullscreen, 50); } }, S.data.boards[id].name))),
      h('div', { class: 'btns' }, h('button', { class: 'btn', id: 'presentCancel', onclick: () => bg.remove() }, 'Cancel'))));
    bg.addEventListener('keydown', (e) => { if (e.key === 'Escape') bg.remove(); }); root.append(bg); const f = bg.querySelector('.mi') || bg.querySelector('#presentCancel'); f && f.focus();
  }
  function toggleFullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); }
  function gearItems(editor) {
    const a = [], M = window.WEB_MENU || {};
    if (editor) a.push({ text: 'Export', icon: M['Export'] || IC.exportI, hl: true, fn: (anchor) => exportMenu(anchor), keep: true }, '-');
    if (editor) a.push({ text: 'Collaborative cursors', icon: M['Collaborative cursors'] || IC.shapesS, toggle: false, dis: true, title: 'Not available offline: there are no other people on this board', fn: () => { } });
    a.push(toggleItem('Snap to grid', IC.mouseS, !!S.data.settings.gridSnap, () => { S.data.settings.gridSnap = !S.data.settings.gridSnap; touch(); S.saveNow(); }));
    a.push(toggleItem('Mouse wheel zooms', IC.mouseS, !!S.data.settings.wheelZoom, () => { S.data.settings.wheelZoom = !S.data.settings.wheelZoom; touch(); S.saveNow(); }));
    a.push(toggleItem('Input diagnostics (this session only)', IC.info, !!S.diagOn, () => { S.diag(!S.diagOn); }));
    const en = enhanceItem(); if (M['Enhance inked shapes']) en.icon = M['Enhance inked shapes']; a.push(en);
    if (editor) a.push({ text: 'Authors', icon: M['Authors'] || IC.authors, fn: authorsModal }, '-', { text: 'Format background', icon: M['Format background'] || IC.format, fn: () => formatBackground(), keep: true }, '-');
    else a.push('-');
    a.push({ text: 'Presenter mode (Ctrl+Shift+P)', icon: IC.present, fn: () => presenterToggle(true) });
    a.push({ text: 'Language: ' + WB_I18N.name(WB_I18N.other()) + ' / اللغة', icon: IC.info, fn: () => { S.data.settings.lang = WB_I18N.other(); WB_I18N.set(S.data.settings.lang); S.saveNow(); } });
    if (window.nativeStore && window.nativeStore.backups) a.push({ text: 'Restore from a backup…', icon: M['Restore from a backup'] || IC.save, fn: () => backupModal() });
    if (editor) a.push({ text: rec.r ? 'Stop recording and save' : 'Record board and microphone', icon: IC.present, fn: recordToggle });
    a.push(...themeItems(), '-');
    a.push({ text: 'Help', icon: M['Help'] || IC.help, fn: helpModal });
    if (editor) a.push({ text: 'Send feedback', icon: M['Send feedback'] || IC.feedback, fn: () => toast('Send feedback needs an internet connection and is not available in this offline app.') });
    if (window.nativeStore && window.nativeStore.checkUpdate) a.push(toggleItem('Check for updates at start', IC.info, S.data.settings.autoUpdate !== false, () => { S.data.settings.autoUpdate = S.data.settings.autoUpdate === false; touch(); S.saveNow(); }), { text: 'Check for updates', icon: M['About Whiteboard'] || IC.info, fn: () => updateFlow(true) });
    a.push({ text: 'About ' + (window.APP_NAME || 'Whiteboard'), icon: M['About Whiteboard'] || IC.info, fn: aboutModal }, { text: 'Privacy and security', icon: M['Privacy and security'] || IC.lockO, fn: privacyModal });
    return a;
  }
  function rulerDeg(a) { const dd = ((a * 180 / Math.PI) % 180 + 180) % 180; return Math.round(dd > 90 ? 180 - dd : dd); }
  S.rulerDeg = rulerDeg;
  function showGallery() {
    findClose(); clearToasts();
    if (S.board) { S.saveNow(); } S.board = null; S.sel = []; S.tool = 'select'; S.panel = null; S.flyout = null; S.pending = null; stage = null; canvas = null; ctx = null;
    root.replaceChildren(shell());
    const g = h('div', { class: 'gallery' });
    const inner = h('div', { class: 'inner' });
    /* a plain heading and a board count, so the gallery reads as a page instead of a loose row of tiles */
    const nBoards = S.data.order.filter(id => S.data.boards[id]).length;
    const gsub = h('span', { class: 'gsub' }, nBoards + (nBoards === 1 ? ' board' : ' boards'));
    inner.append(h('div', { class: 'ghead' }, h('h1', null, 'Your whiteboards'), gsub));
    /* a class starts from the board you taught last time: the gallery can be a long wall of cards, so it filters by name as you type */
    const cards = [], gempty = h('div', { class: 'gempty' }, 'No board matches that name.');
    const applyFilter = () => {
      const q = (S.galQ || '').trim().toLowerCase(); let shown = 0;
      for (const c of cards) { const hit = !q || c.name.toLowerCase().includes(q); c.el.style.display = hit ? '' : 'none'; if (hit) shown++; }
      gempty.style.display = q && !shown ? '' : 'none';
      gsub.textContent = q ? shown + ' of ' + nBoards + ' boards' : nBoards + (nBoards === 1 ? ' board' : ' boards');
    };
    const search = h('input', { class: 'gsearch', id: 'galSearch', type: 'search', value: S.galQ || '', placeholder: 'Search boards by name', 'aria-label': 'Search boards by name', oninput: () => { S.galQ = search.value; applyFilter(); } });
    inner.append(h('div', { class: 'gsearchrow' }, search), gempty);
    inner.append(h('button', { class: 'tile-new', id: 'newBoard', onclick: () => { const b = WB.newBoard(nextName()); if (S.data.settings.defaultBg) Object.assign(b, S.data.settings.defaultBg); S.data.boards[b.id] = b; S.data.order.unshift(b.id); openBoard(b.id); } }, h('span', { class: 'plus', html: IC.plus }), h('span', { class: 'lbl' }, 'New Whiteboard')));
    for (const id of S.data.order) {
      const b = S.data.boards[id]; if (!b) continue;
      if (!b.thumb && b.objs.length) { try { b.thumb = WB.renderBoard(b, 420, 300, 20).toDataURL('image/jpeg', 0.6); } catch (e) { } }
      const card = h('div', { class: 'card', 'data-id': id, tabindex: '0', role: 'button', 'aria-label': 'Open ' + b.name, onclick: () => openBoard(id), onkeydown: (ev) => { if (ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openBoard(id); } } },
        h('div', { class: 'thumb', style: b.thumb ? `background-image:url(${b.thumb})` : '' }),
        h('div', { class: 'meta' }, h('div', { class: 'name' }, b.name), h('div', { class: 'when' }, fmtWhen(b.edited)),
          h('button', { class: 'more', title: 'More options', html: IC.dots, onclick: (ev) => { ev.stopPropagation(); cardMenu(ev.currentTarget, id); } })));
      inner.append(card); cards.push({ id, name: b.name, el: card });
    }
    applyFilter();
    g.append(inner); root.append(g, h('button', { class: 'gear-btn', id: 'galGear', title: 'Settings', html: IC.gearBold, onclick: (ev) => { ev.stopPropagation(); popMenu(ev.currentTarget, gearItems(false), 'right'); } }));
  }
  function cardMenu(btn, id) {
    /* web (2026-11-25): the card menu lists Delete then Rename, with icons, and no Duplicate. Duplicate was an Enhanced-edition addition, but the desktop build never sets that flag, so the menu had no way to copy a board; it is here for both editions now. */
    const pencil = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#242424" stroke-width="1.100" stroke-linejoin="round"><path d="M12.500 4.500l3 3-8.500 8.500H4v-3z"/></svg>';
    const items = [
      { text: 'Delete', icon: IC.trash, fn: () => confirmBox('Delete \u201c' + S.data.boards[id].name + '\u201d?', 'The board and everything on it go. You can put it back straight away if you change your mind.', () => {
        const b = S.data.boards[id], at = S.data.order.indexOf(id);
        delete S.data.boards[id]; S.data.order = S.data.order.filter(x => x !== id); S.saveNow(); showGallery();
        toast('\u201c' + b.name + '\u201d deleted', { text: 'Undo', fn: () => { S.data.boards[id] = b; S.data.order.splice(at < 0 ? 0 : at, 0, id); S.saveNow(); showGallery(); toast('\u201c' + b.name + '\u201d is back'); } });
      }) },
      { text: 'Rename', icon: pencil, fn: () => dialog('Rename whiteboard', S.data.boards[id].name, (v) => { S.data.boards[id].name = v || S.data.boards[id].name; S.saveNow(); showGallery(); }) }];
    /* Duplicate was gated behind the enhanced edition, which the desktop build does not set, so the card menu offered no way to start from an earlier board */
    items.push({ text: 'Duplicate', icon: IC.dup, fn: () => {
      const c = JSON.parse(JSON.stringify(S.data.boards[id])); c.id = WB.uid(); c.name = c.name + ' (copy)'; c.edited = Date.now();
      S.data.boards[c.id] = c; S.data.order.unshift(c.id); S.saveNow(); showGallery();
      toast('Copied to \u201c' + c.name + '\u201d', { text: 'Undo', fn: () => { delete S.data.boards[c.id]; S.data.order = S.data.order.filter(x => x !== c.id); S.saveNow(); showGallery(); } });
    } });
    const m = popMenu(btn, items, 'right');
    /* web (2026-11-25): the menu opens upward over the preview, 6 px in from the card's left edge, its bottom about 4 px below the footer top */
    const card = btn.closest('.card'), meta = btn.closest('.meta');
    if (card && meta && m) { const cr = card.getBoundingClientRect(), mr = meta.getBoundingClientRect(); m.style.left = (cr.left + 6) + 'px'; m.style.top = Math.max(4, mr.top + 4 - m.offsetHeight) + 'px'; }
  }

  /* ---------- menus & dialogs ---------- */
  let openMenuEl = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } const pp = $('#popover'); if (pp) pp.remove(); }
  function popMenu(anchor, items, align) {
    closeMenu();
    const m = h('div', { class: 'menu', id: 'menu' });
    for (let it of items) {
      if (Array.isArray(it)) it = { text: it[0], fn: it[1], keep: it[2], check: it[3] };
      if (it === '-') m.append(h('hr')); else if (it.label) m.append(h('div', { class: 'lbl' }, it.label)); else if (it.node) m.append(it.node);
      else m.append(h('button', { class: 'mi' + (it.dis ? ' dis' : '') + (it.hl ? ' hl' : ''), title: it.title || null, 'aria-disabled': it.dis ? 'true' : null, onclick: (ev) => { ev.stopPropagation(); if (it.dis) return; if (!it.keep) closeMenu(); const r = it.fn(anchor); if (it.toggle !== undefined) { ev.currentTarget.querySelector('.toggle').classList.toggle('off'); } } },
        h('span', { class: 'ico', html: it.icon || '' }), it.check !== undefined ? h('span', { style: 'width:14px' }, it.check ? '✓' : '') : null, h('span', { class: 'grow' }, it.text),
        it.toggle !== undefined ? h('span', { class: 'toggle' + (it.toggle ? '' : ' off') }) : null));
    }
    root.append(m); openMenuEl = m;
    const r = anchor.getBoundingClientRect();
    m.style.top = Math.min(r.bottom + 4, window.innerHeight - m.offsetHeight - 4) + 'px';
    if (align === 'right') m.style.left = Math.max(4, Math.min(window.innerWidth - m.offsetWidth - 4, r.right - m.offsetWidth)) + 'px'; else m.style.left = Math.max(4, Math.min(window.innerWidth - m.offsetWidth - 4, r.left)) + 'px';
    return m;
  }
  document.addEventListener('pointerdown', (e) => {
    if (openMenuEl && !openMenuEl.contains(e.target)) closeMenu();
    const pp = $('#popover'); if (pp && !pp.contains(e.target) && !e.target.closest('#bNameBtn')) pp.remove();
    if (S.popup !== null && S.popup !== undefined && !e.target.closest('.inkpop') && !e.target.closest('.inkbar')) closePopup();
    if (stage && !e.target.closest('.selpop') && !e.target.closest('#selbar')) stage.querySelectorAll('.selpop').forEach(x => x.remove());
    if (S.flyout && !e.target.closest('.flyout') && !e.target.closest('.maintools')) { S.flyout = null; stage && stage.querySelectorAll('.flyout').forEach(x => x.remove()); renderMain(); }
  }, true);

  function dialog(title, value, onOk) {
    const inp = h('input', { type: 'text', value: value || '', style: 'width:100%;height:32px;padding:0 8px;border:1px solid #bbb;border-radius:4px;font:inherit;user-select:text' });
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal' }, h('h2', null, title), inp, h('div', { class: 'btns' },
      h('button', { class: 'btn', onclick: () => bg.remove() }, 'Cancel'), ' ', h('button', { class: 'btn primary', id: 'dlgOk', onclick: () => { const v = inp.value.trim(); bg.remove(); onOk(v); } }, 'OK'))));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#dlgOk').click(); if (e.key === 'Escape') bg.remove(); e.stopPropagation(); });
    root.append(bg); inp.focus(); inp.select();
  }
  /* ---------- code block and equation (see blocks.js) ---------- */
  function blockDialog(kind) {
    const isCode = kind === 'code', ta = h('textarea', { id: 'blkText', dir: 'ltr', spellcheck: 'false', style: 'width:100%;height:150px;padding:8px;border:1px solid #bbb;border-radius:4px;font:14px Consolas,"DejaVu Sans Mono",monospace;user-select:text;resize:vertical' });
    ta.value = isCode ? 'def fib(n):\n    # Fibonacci\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\n\nprint(fib(10))' : '\\int_0^1 x^2\\,dx = \\frac{1}{3}';
    const sel = isCode ? h('select', { id: 'blkLang', style: 'height:30px;margin-bottom:8px' }, WB_BLOCKS.LANGS.map(([v, n]) => h('option', { value: v }, n))) : null; const msg = h('div', { style: 'color:#a4262c;min-height:18px;margin-top:6px' });
    const go = async () => {
      const t = ta.value; if (!t.trim()) return; msg.textContent = '';
      try { const r = isCode ? WB_BLOCKS.code(t, sel.value, 'Code') : await WB_BLOCKS.mathSvg(t, { size: 30 }).catch(async (er) => { if (/math engine/.test(er.message)) return WB_BLOCKS.math(t, 'Equation'); throw er; }), k = Math.min(1, 560 / r.w); r.name = (isCode ? 'Code: ' : 'Equation: ') + t.slice(0, 40); bg.remove(); addObjs([Object.assign({ t: 'image', x: 0, y: 0, w: r.w * k, h: r.h * k, src: r.src, name: r.name }, r.tex ? { tex: r.tex } : {})]); }
      catch (e) { msg.textContent = String(e.message || e).slice(0, 200); }
    };
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:560px;max-width:92vw' }, h('h2', null, isCode ? 'Code block' : 'Equation (LaTeX)'), sel, ta, msg, h('div', { class: 'btns' },
      h('button', { class: 'btn', onclick: () => bg.remove() }, 'Cancel'), ' ', h('button', { class: 'btn primary', id: 'blkOk', onclick: go }, 'Insert'))));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') bg.remove(); if (e.key === 'Enter' && e.ctrlKey) go(); e.stopPropagation(); });
    root.append(bg); ta.focus(); ta.select();
  }
  /* Font library picker (see src/fontpack.css). Each name is shown in its own face; files load only when a font is used. */
  function fontPicker(o) {
    const pick = (ff) => { o.ff = ff; commit(); draw(); if (S.editing === o && S.editRestyle) S.editRestyle(); bg.remove(); };
    const row = (name, ar) => h('button', { class: 'btn', style: 'display:block;width:100%;text-align:start;margin:2px 0;font-size:20px;height:auto;min-height:36px;line-height:1.8;padding:2px 10px;font-family:"' + name + '",sans-serif', onclick: () => { document.fonts.load('20px "' + name + '"', 'Aa \u0623\u0628').then(() => draw()); pick('f:' + name); } }, name + (ar ? '   \u0623\u0628\u062c\u062f' : ''));
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:420px;max-width:92vw;max-height:80vh;overflow:auto' }, h('h2', null, 'Fonts'),
      h('div', null, WB.FONTPACK.filter(f => f[1]).map(f => row(f[0], 1))), h('div', { style: 'margin-top:8px;color:#666' }, 'Latin'), h('div', null, WB.FONTPACK.filter(f => !f[1]).map(f => row(f[0], 0))),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, 'Cancel'))));
    root.append(bg);
  }
  S.fontPicker = fontPicker;
  /* ---------- symbols and special characters ---------- */
  const SYMBOLS = {
    'Math': '± × ÷ ≠ ≈ ≤ ≥ ∞ √ ∛ ∑ ∏ ∫ ∂ ∇ ∆ ∈ ∉ ⊂ ⊃ ⊆ ⊇ ∪ ∩ ∅ ∀ ∃ ∴ ∵ ° ‰ ¼ ½ ¾ ² ³ ⁿ π ℝ ℕ ℤ ℚ ℂ ‖ ⊥ ∥ ∠ ∝',
    'Arrows': '← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇐ ⇑ ⇒ ⇓ ⇔ ⇕ ↩ ↪ ↺ ↻ ⟵ ⟶ ⟷ ➜ ➔ ➤ ▲ ▼ ◀ ▶',
    'Logic': '¬ ∧ ∨ ⊕ ⊗ ⊼ ⊽ ⊢ ⊨ ⊤ ⊥ ⇒ ⇔ ∀ ∃ ∄ ≡ ≢ ⊻ ↦ ⊂ ∈ ∉ ⊆',
    'Greek': 'α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ τ υ φ χ ψ ω Γ Δ Θ Λ Ξ Π Σ Φ Ψ Ω',
    'IPA': 'ə ɛ ɔ ʊ ɪ ʌ æ ɑ ɒ θ ð ʃ ʒ ŋ ɹ ɾ ʔ ʰ ː ˈ ˌ ɡ ʧ ʤ ɜ ɐ ɨ ɯ',
    'Arabic': 'ء آ أ ؤ إ ئ ة ـ َ ً ُ ٌ ِ ٍ ّ ْ ٰ ، ؛ ؟ ٪ ﷺ ﷲ ﴾ ﴿ ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩ پ چ ڤ گ ژ',
    'Box': '─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼ ═ ║ ╔ ╗ ╚ ╝ ╠ ╣ ╦ ╩ ╬ ░ ▒ ▓ █ ▀ ▄ ■ □ ● ○ ◆ ◇ ★ ☆ ✓ ✗ ✔ ✘',
    'Other': '© ® ™ § ¶ † ‡ • … « » “ ” € £ ¥ ¢ ₹ ₿ ☀ ☁ ☂ ♠ ♣ ♥ ♦ ♪ ♫ ⚠ ☎ ✉ ✂ ⌘ ⌥ ⏎ ⌫'
  };
  function symbolsDialog() {
    let cat = 'Math'; const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:4px;margin-top:10px', dir: 'ltr' }), tabs = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' });
    const fill = () => {
      grid.replaceChildren(...SYMBOLS[cat].split(' ').map(ch => h('button', { class: 'btn', style: 'height:44px;font-size:24px;padding:0;font-family:"Noto Sans Arabic UI","Segoe UI Symbol","Segoe UI",sans-serif', title: ch, onclick: () => { bg.remove(); const o = label(0, 0, ch, 64, 120); o.wFit = true; addObjs([o]); } }, ch)));
      tabs.replaceChildren(...Object.keys(SYMBOLS).map(k => h('button', { class: 'btn' + (k === cat ? ' primary' : ''), onclick: () => { cat = k; fill(); } }, k)));
    };
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:560px;max-width:92vw;max-height:80vh;overflow:auto' }, h('h2', null, 'Symbols'), tabs, grid, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, 'Close'))));
    fill(); root.append(bg);
  }
  S.symbolsDialog = symbolsDialog;
  /* ---------- device and IT symbol library (devices.js) ---------- */
  function devicesDialog() {
    const ar = document.documentElement.lang === 'ar'; let cat = 'all', q = '';
    const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;margin-top:10px;max-height:46vh;overflow:auto;padding:2px', dir: 'ltr' }), tabs = h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;margin-top:8px' });
    const search = h('input', { type: 'search', placeholder: ar ? 'ابحث… router, سيرفر' : 'Search… router, سيرفر', style: 'width:100%;height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit', oninput: (e) => { q = e.target.value.trim().toLowerCase(); fill(); } });
    const place = (d) => { bg.remove(); addObjs([{ t: 'shape', kind: 'dev', dev: d.id, x: 0, y: 0, w: 96, h: 96, fill: '#cfeae4', stroke: '#1f2a30', text: ar ? d.ar : d.en }]); };
    const fill = () => {
      const list = WBDEV.list.filter(d => (cat === 'all' || d.cat === cat) && (!q || (d.en + ' ' + d.ar + ' ' + d.id + ' ' + d.cat).toLowerCase().includes(q)));
      grid.replaceChildren(...list.map(d => h('button', { class: 'btn', style: 'height:84px;padding:6px 2px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;line-height:1.15', title: d.en + ' / ' + d.ar, onclick: () => place(d) }, h('span', { html: WBDEV.svg(d.id, 40, 'var(--accent-soft)', 'var(--text)') }), h('span', { style: 'max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, ar ? d.ar : d.en))));
      if (!list.length) grid.append(h('div', { style: 'grid-column:1/-1;padding:20px;text-align:center;color:var(--text-2)' }, ar ? 'لا توجد نتائج' : 'No symbols found'));
      tabs.replaceChildren(...[['all', 'All', 'الكل']].concat(WBDEV.cats).map(([k, en, a]) => h('button', { class: 'btn' + (k === cat ? ' primary' : ''), style: 'padding:4px 10px', onclick: () => { cat = k; fill(); } }, ar ? a : en)));
    };
    const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal', style: 'width:680px;max-width:94vw;max-height:88vh;overflow:hidden' }, h('h2', null, (ar ? 'الأجهزة ورموز تقنية المعلومات' : 'Devices and IT symbols') + ' (' + WBDEV.list.length + ')'), search, tabs, grid, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إغلاق' : 'Close'))));
    fill(); root.append(bg); setTimeout(() => search.focus(), 50);
  }
  S.devicesDialog = devicesDialog;
  function confirmBox(title, body, onOk) {
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal' }, h('h2', null, title), h('div', null, body), h('div', { class: 'btns' },
      h('button', { class: 'btn', onclick: () => bg.remove() }, 'Cancel'), ' ', h('button', { class: 'btn primary', id: 'dlgOk', onclick: () => { bg.remove(); onOk(); } }, 'Delete'))));
    root.append(bg);
  }
  function infoModal(title, ...kids) {
    const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal' }, h('h2', null, title), ...kids, h('div', { class: 'btns' }, h('button', { class: 'btn primary', onclick: () => bg.remove() }, 'Close'))));
    root.append(bg);
  }
  function helpModal() {
    const rows = [['Pen / Black pen', 'Alt + W'], ['Single arrow ink', 'Alt + A'], ['Double arrow ink', 'Alt + Shift + A'], ['Highlighter', 'Alt + H'], ['Eraser', 'Alt + X'], ['Straight line', 'Hold Shift while inking'], ['Select / pointer', 'V or Esc'], ['Pan tool', 'H'], ['Undo / Redo', 'Ctrl + Z / Ctrl + Y'], ['Delete selection', 'Delete'], ['Duplicate', 'Ctrl + D'], ['Copy / Paste', 'Ctrl + C / Ctrl + V'], ['Select all', 'Ctrl + A'], ['Bring to front / send to back', 'Ctrl + ] / Ctrl + ['], ['Zoom', 'Mouse wheel, Ctrl + / Ctrl −, Ctrl + 1 fit to board, Ctrl + 2 100%, Ctrl + 3 zoom to selection'], ['Present the slides', 'F5'], ['Pan', 'Drag canvas, middle button, Ctrl + arrows'], ['Ruler on / off', 'Alt + R (mouse wheel over it rotates it)'], ['Lasso', 'Alt + Q'], ['Laser pointer', 'Alt + L'], ['Edit text', 'Double-click or Enter'], ['Group / Ungroup', 'Ctrl + G / Ctrl + Shift + G'], ['Tidy the ink / turn ink into a shape', 'Alt + B / Alt + Shift + B'], ['Nudge the selection', 'Arrow keys'], ['Pen presets / select / zoom without the toolbar', 'Alt + 1, 2, 3 (black, red, galaxy pen), Alt + S, Alt + + and Alt + -'], ['Find on the board', 'Ctrl + F (Enter for the next match, Esc to close)'], ['Presenter mode', 'Ctrl + Shift + P'], ['Slides while presenting', 'Page Up / Page Down, arrow keys, Enter'], ['Ink bar while presenting', 'I (or use the bar at the bottom)'], ['Spotlight, laser, zoom to a box while presenting', 'S / L / Z then drag a box (0 fits the board again)'], ['All slides while presenting', 'O (click a slide to jump to it, O or Esc closes the list); O also works in the F5 slideshow'], ['Blank the screen while presenting', 'B (a click, B or Esc brings the board back)']];
    infoModal('Help: keyboard shortcuts', h('table', null, rows.map(r => h('tr', null, h('td', null, r[0]), h('td', null, r[1])))));
  }
  /* One backup an hour is written while the boards file is saved, so there is usually something to go back to after a bad delete,
     a crash, or a board that was edited by mistake. Until now the only way back was to copy a file over boards.json with the app
     closed; this lists what exists, says what is in each one, and puts it back. */
  async function backupModal() {
    const ar = document.documentElement.lang === 'ar';
    if (!(window.nativeStore && window.nativeStore.backups)) { toast(ar ? 'النسخ الاحتياطية متاحة في تطبيق سطح المكتب فقط' : 'Backups are only available in the desktop app'); return; }
    const list = await window.nativeStore.backups();
    const when = (ms) => { const d = new Date(ms); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); };
    const rows = h('div', { style: 'display:flex;flex-direction:column;gap:6px;max-height:300px;overflow:auto;margin:10px 0' });
    if (!list.length) rows.append(h('div', { style: 'color:var(--text-2);font-size:13px' }, ar ? 'لا توجد نسخ احتياطية بعد. يُكتب نسخة كل ساعة أثناء العمل.' : 'No backups yet. One is written every hour while you work.'));
    /* Step two: what is inside that backup. Restoring the whole file is offered, but the common case is one board deleted by
       mistake while the others have moved on, so each board can come back on its own without touching the rest. */
    const openBackup = async (b) => {
      let inside = [];
      try { inside = await window.nativeStore.backupBoards(b.name); } catch (e) { toast((ar ? 'تعذر قراءة النسخة: ' : 'Could not read that backup: ') + (e && e.message || e)); return; }
      const list2 = h('div', { style: 'display:flex;flex-direction:column;gap:6px;max-height:280px;overflow:auto;margin:10px 0' });
      for (const it of inside) {
        list2.append(h('button', { class: 'btn', style: 'display:flex;justify-content:space-between;gap:12px;text-align:left', onclick: async () => {
          try {
            await window.nativeStore.restoreBackupBoard(b.name, it.id);
            bg2.remove();
            toast((ar ? 'أُعيدت اللوحة ' : 'Brought back ') + '"' + it.name + '"' + (ar ? ' كنسخة جديدة' : ' as a new board'));
          } catch (e) { toast((ar ? 'تعذر الاسترجاع: ' : 'Could not restore that board: ') + (e && e.message || e)); }
        } }, h('span', null, it.name), h('span', { style: 'color:var(--text-2);font-size:12px' }, it.objs + (ar ? ' عنصر' : ' object' + (it.objs === 1 ? '' : 's')))));
      }
      const bg2 = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'min-width:460px' },
        h('h2', null, (ar ? 'نسخة ' : 'Backup from ') + when(b.at)),
        h('div', { style: 'color:var(--text-2);font-size:12px' }, ar ? 'اختر لوحة لإعادتها كنسخة جديدة، أو استرجع الملف كله.' : 'Pick one board to bring back as a new copy, or restore the whole file.'),
        list2,
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: async () => {
            const ok = confirm((ar ? 'استرجاع الملف كله من ' : 'Restore the whole backup from ') + when(b.at) + '?\n' + (ar ? 'اللوحات الحالية تُحفظ جانبًا قبل الاسترجاع.' : 'Your current boards are kept aside first.'));
            if (!ok) return;
            try { await window.nativeStore.restoreBackup(b.name); bg2.remove(); bg.remove(); toast(ar ? 'تم الاسترجاع، تُعاد اللوحات' : 'Restored. The boards are reloading'); }
            catch (e) { toast((ar ? 'تعذر الاسترجاع: ' : 'Could not restore: ') + (e && e.message || e)); }
          } }, ar ? 'استرجاع الكل' : 'Restore everything'), ' ',
          h('button', { class: 'btn', id: 'bkSave', onclick: async () => {
            try {
              const txt = await window.nativeStore.backupRead(b.name);
              const d = new Date(b.at), stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
              download('boards-backup-' + stamp + '.json', new Blob([txt], { type: 'application/json' }));
              toast(ar ? 'حُفظت نسخة من الملف' : 'Saved a copy of that backup');
            } catch (e) { toast((ar ? 'تعذر الحفظ: ' : 'Could not save it: ') + (e && e.message || e)); }
          } }, ar ? 'حفظ نسخة' : 'Save a copy'), ' ',
          h('button', { class: 'btn', onclick: () => bg2.remove() }, ar ? 'رجوع' : 'Back'))));
      root.append(bg2);
    };
    for (const b of list) {
      rows.append(h('button', { class: 'btn', style: 'display:flex;justify-content:space-between;gap:12px;text-align:left', onclick: () => openBackup(b) },
        h('span', null, when(b.at)),
        h('span', { style: 'color:var(--text-2);font-size:12px' }, b.boards < 0 ? (ar ? 'ملف تالف' : 'unreadable') : (b.boards + (ar ? ' لوحة' : ' board' + (b.boards === 1 ? '' : 's'))) + (b.title ? ' · ' + b.title : ''))));
    }
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'min-width:460px' },
      h('h2', null, ar ? 'استرجاع من نسخة احتياطية' : 'Restore from a backup'),
      h('div', { style: 'color:var(--text-2);font-size:12px' }, ar ? 'نسخة تُكتب كل ساعة أثناء العمل، ويُحتفظ بأحدث 24.' : 'One backup is written every hour while you work; the newest 24 are kept.'),
      rows,
      h('div', { class: 'btns' },
        h('button', { class: 'btn', id: 'bkNow', onclick: async () => {
          try { await window.nativeStore.backupNow(); bg.remove(); toast(ar ? 'تم أخذ نسخة' : 'Backup taken'); backupModal(); }
          catch (e) { toast((ar ? 'تعذر أخذ نسخة: ' : 'Could not take a backup: ') + (e && e.message || e)); }
        } }, ar ? 'خذ نسخة الآن' : 'Back up now'), ' ',
        h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إغلاق' : 'Close'))));
    root.append(bg);
  }
  S.backupModal = backupModal;
  function aboutModal() { infoModal('About ' + (window.APP_NAME || 'Whiteboard'), h('div', null, (window.APP_NAME || 'This app') + ' is a personal whiteboard that works offline (its only network use is the optional update check). Version 1.3.39 (see CHANGELOG.md; 1.2.5 build of 25 Nov 2026: pinch-to-zoom and two-finger pan on touchscreens; eraser ring clears when another tool is chosen, no plus in it, adjustable eraser size; 1.2.0 added the update check against the project\'s GitHub Releases, a clearer selected Hand icon and live font changes while editing text). It is an independent project. Icons: Lucide (ISC), Twemoji (CC-BY 4.0), Fluent UI System Icons (MIT); see NOTICE-ICONS.md.')); }
  function privacyModal() { infoModal('Privacy and security', h('div', null, 'This app has no accounts and no cloud. Boards are stored only in a file on this computer (your user data folder). Nothing from your boards is ever sent anywhere. The one network use is the update check: it asks GitHub (public Releases of the project\'s own repository) whether a newer version exists, at start unless you turn that off in Settings, or when you press Check for updates. It sends no data except a normal web request.')); }
  // Update flow: the main process asks GitHub Releases; the user decides. Silent when there is nothing new (auto) or a failure (auto).
  let updateBusy = false;
  async function updateFlow(manual) {
    const ns = window.nativeStore; if (!ns || !ns.checkUpdate || updateBusy) return; updateBusy = true;
    try {
      if (manual) toast('Checking for updates...');
      const r = await ns.checkUpdate();
      if (r.status === 'available') return updateModal(r);
      if (!manual) return;
      if (r.status === 'current') toast('You have the latest version (' + r.version + ').');
      else if (r.status === 'none') toast(r.message || 'No release found.');
      else toast('Could not check for updates: ' + r.message);
    } catch (e) { if (manual) toast('Could not check for updates.'); } finally { updateBusy = false; }
  }
  S.updateFlow = updateFlow;
  function updateModal(r) {
    const status = h('div', { class: 'upd-status', style: 'margin-top:8px;font-size:12px;color:#555' });
    const later = h('button', { class: 'btn', onclick: () => bg.remove() }, 'Later');
    const go = r.openInBrowser ? h('button', { class: 'btn primary', onclick: async () => {
      if (!window.nativeStore.openUpdatePage) { status.textContent = 'This build cannot open the download page.'; return; }
      go.disabled = later.disabled = true;
      try { await window.nativeStore.openUpdatePage(); status.textContent = 'The release page for Whiteboard ' + r.version + ' opened in your browser. Download the AppImage or .deb there; this app does not install updates by itself on Linux.'; }
      catch (e) { status.textContent = 'Could not open the release page: ' + (e.message || e).toString().replace(/^Error invoking remote method \S+: Error: /, ''); go.disabled = later.disabled = false; }
    } }, 'Open download page') : h('button', { class: 'btn primary', onclick: async () => {
      if (!r.asset || !r.asset.sha256) { status.textContent = r.problem || 'This release cannot be installed automatically.'; return; }
      go.disabled = later.disabled = true; status.textContent = 'Downloading...';
      window.nativeStore.onUpdateProgress((g, t) => { status.textContent = 'Downloading... ' + (t ? Math.round(g / t * 100) + '%' : Math.round(g / 1048576) + ' MB'); });
      try { const d = await window.nativeStore.downloadUpdate(); status.textContent = 'Checksum verified against the release. Your boards are saved. Starting the installer; ' + (window.APP_NAME || 'Whiteboard') + ' closes now. The installer is not code-signed, so Windows will say the publisher is unknown: that is expected for this app, and the file was just checked against your own release.'; try { S.finishEdit(); } catch (e2) { } await S.saveNow(); await window.nativeStore.installUpdate(); }
      catch (e) { status.textContent = 'Update failed: ' + (e.message || e).toString().replace(/^Error invoking remote method \S+: Error: /, ''); go.disabled = later.disabled = false; }
    } }, 'Update now');
    const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg && !go.disabled) bg.remove(); } }, h('div', { class: 'modal', id: 'updateModal' }, h('h2', null, 'Update available'), h('div', null, (window.APP_NAME || 'Whiteboard') + ' ' + r.version + ' is available. You have ' + (S.appVersion || 'an older version') + '.'), r.notes ? h('pre', { style: 'white-space:pre-wrap;max-height:140px;overflow:auto;font:12px inherit;margin:10px 0 0' }, r.notes) : null, status, h('div', { class: 'btns' }, later, ' ', go)));
    root.append(bg);
  }
  function authorsModal() { const n = S.board ? S.board.objs.length : 0; infoModal('Authors', h('div', null, 'You (this device). This offline app has a single author, so every one of the ' + n + ' items on this board is yours.')); }

  /* ---------- editor ---------- */
  function openBoard(id) {
    clearToasts();
    const lp = $('#layersPanel'); if (lp) lp.remove();
    S.board = WB.ensureLayers(S.data.boards[id]); S.sel = []; S.tool = 'select'; S.panel = null; S.flyout = null; S.pending = null; S.editing = null; S.ruler = null; S.laser = [];
    S.data.order = [id].concat(S.data.order.filter(x => x !== id));
    buildEditor(); histReset(); draw();
  }
  function renameBoard(v) { S.board.name = (v || '').trim() || S.board.name; const s = $('#bNameTxt'); if (s) s.textContent = S.board.name; commit(); }
  S.renameBoard = renameBoard;
  function openNamePopover(anchor) {
    closeMenu();
    const inp = h('input', { id: 'bNameInput', value: S.board.name, spellcheck: 'false' });
    const pop = h('div', { class: 'popover', id: 'popover' }, h('label', null, 'Board name'), inp);
    root.append(pop); const r = anchor.getBoundingClientRect(); pop.style.left = Math.max(6, r.left - 14) + 'px'; pop.style.top = (r.bottom + 6) + 'px';
    let done = false; const close = (save) => { if (done) return; done = true; if (save) renameBoard(inp.value); pop.remove(); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') close(true); if (e.key === 'Escape') close(false); });
    inp.addEventListener('blur', () => close(true));
    inp.focus(); inp.select();
  }
  function buildEditor() {
    root.replaceChildren();
    const top = h('div', { class: 'topbar' },
      h('button', { class: 'tb-ib', id: 'bHome', title: 'Home', html: IC.home, onclick: showGallery }), h('span', { class: 'vdiv' }),
      h('button', { class: 'boardname', id: 'bNameBtn', title: 'Board name', onclick: (e) => { e.stopPropagation(); if ($('#popover')) $('#popover').remove(); else openNamePopover(e.currentTarget); } }, h('span', { id: 'bNameTxt' }, S.board.name), h('span', { html: IC.chevron })),
      h('span', { class: 'spacer' }),
      h('button', { class: 'tb-ib', id: 'bTimer', title: 'Timer', html: IC.timer, onclick: (e) => { e.stopPropagation(); timerMenu(e.currentTarget); } }),
      h('button', { class: 'openbrowser', id: 'bPresent', title: 'Present full screen (F11)', onclick: toggleFullscreen }, h('span', { html: IC.present }), 'Present'),
      h('span', { class: 'vdiv', style: 'margin:0 4px' }),
      h('button', { class: 'tb-ib', id: 'bShare', title: 'Export', html: IC.share, onclick: (ev) => { ev.stopPropagation(); exportMenu(ev.currentTarget); } }),
      h('button', { class: 'tb-ib', id: 'bSettings', title: 'Settings', html: IC.gear, onclick: (ev) => { ev.stopPropagation(); const mm = popMenu(ev.currentTarget, gearItems(true), 'right'); mm.style.minWidth = '378px'; mm.style.left = Math.max(4, window.innerWidth - mm.offsetWidth - 6) + 'px'; mm.classList.add('settingsMenu'); } }));
    stage = h('div', { class: 'stage', id: 'stage' });
    canvas = h('canvas', { id: 'board' }); stage.append(canvas);
    stage.append(h('div', { class: 'toolgroup' }, h('div', { class: 'floatbar undopill', id: 'undoPill' }, h('button', { class: 'fb', id: 'bUndo', title: 'Undo (Ctrl+Z)', html: IC.undo, onclick: () => { undo(); histTool(); } })), h('div', { class: 'floatbar redopill', id: 'redoPill' }, h('button', { class: 'fb', id: 'bRedo', title: 'Redo (Ctrl+Y)', 'aria-label': 'Redo', html: IC.undo, onclick: () => { redo(); histTool(); } })), h('div', { class: 'floatbar maintools', id: 'maintools' })), zoomBar());
    root.append(top, stage);
    ctx = canvas.getContext('2d');
    bindCanvas(); resize(); renderChrome();
  }
  function exportMenu(anchor) { popMenu(anchor, [{ text: 'Export…', icon: IC.exportI, fn: () => exportDialog() }, { text: 'Export as image (PNG)', icon: IC.img, fn: exportPng }, { text: 'Export as PDF', icon: IC.exportI, fn: exportPdf }, { text: 'Save board as file…', icon: IC.save, fn: saveBoardFile }, { text: 'Save a copy for students…', icon: IC.save, fn: shareBoardFile }, { text: 'Collect a student\'s copy…', icon: IC.open, fn: collectStudentCopy }, { text: 'Open board file…', icon: IC.open, fn: () => $('#fileBoard').click() }], 'right'); }
  /* Export dialog: PNG, JPG, SVG (real vector from the scene), PDF (vector through Electron, raster fallback). Scope: whole board or the selection. */
  /* Panel labels (a) (b) (c): put a bold label at the top-left of each selected object, or one at the view centre when nothing is selected */
  function panelLabels() {
    const sel = S.sel.slice().sort((p, q) => { const a = WB.bbox(p), b = WB.bbox(q); return Math.abs(a.y - b.y) > 40 ? a.y - b.y : a.x - b.x; }); const L = 'abcdefghijklmnopqrstuvwxyz'; const out = [];
    if (!sel.length) out.push({ t: 'text', x: 0, y: 0, w: 60, size: 28, bold: true, color: '#111111', ff: 'f:Times (Tinos)', text: '(a)', panel: 1 });
    else sel.forEach((o, i) => { const b = WB.bbox(o); out.push({ id: WB.uid(), t: 'text', x: b.x - 4, y: b.y - 40, w: 60, size: 28, bold: true, color: '#111111', ff: 'f:Times (Tinos)', text: '(' + L[i % 26] + ')', panel: 1 }); });
    if (!sel.length) addObjs(out); else { out.forEach(o => { o.layer = S.board.activeLayer; }); S.board.objs.push(...out); S.sel = []; commit(); renderChrome(); draw(); }
  }
  S.panelLabels = panelLabels;
  /* ---------- text to diagram (mermaid.js) ---------- */
  function textDiagramDialog() {
    const ar = document.documentElement.lang === 'ar';
    const ta = h('textarea', { id: 'tdText', dir: 'ltr', spellcheck: 'false', style: 'width:100%;height:210px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface-2);color:var(--text);font:13px Consolas,"DejaVu Sans Mono",monospace;user-select:text;resize:vertical' });
    ta.value = 'flowchart LR\n  S[Sensor] --> G{Gateway}\n  G -->|valid| C[(Cloud)]\n  G -.->|drop| X((Discard))\n  C --> A[Analytics]\n  A --> S';
    const msg = h('div', { id: 'tdMsg', style: 'min-height:34px;margin-top:6px;font-size:12px;color:var(--text-2)' });
    const ex = h('select', { id: 'tdEx', style: 'height:30px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit' }, [['', ar ? 'أمثلة' : 'Examples'], ['flow', 'Flowchart'], ['seq', 'Sequence diagram']].map(([v, t]) => h('option', { value: v }, t)));
    ex.addEventListener('change', () => { if (ex.value === 'flow') ta.value = 'flowchart TD\n  A[Start] --> B{Valid?}\n  B -->|yes| C[Process]\n  B -->|no| D[Reject]\n  C --> E[End]\n  D --> E'; if (ex.value === 'seq') ta.value = 'sequenceDiagram\n  autonumber\n  participant A as Alice\n  participant S as Server\n  A->>S: Request\n  S-->>A: Response\n  Note over A: done'; });
    const go = h('button', { class: 'btn primary', id: 'tdGo', onclick: () => { try { const r = WB_MERMAID.toObjs(ta.value); if (!r.objs.length) throw new Error('Nothing to draw'); bg.remove(); addObjs(r.objs); toast((ar ? 'أُضيف ' : 'Added ') + r.nodes + (ar ? ' عنصر' : ' items') + (r.warn.length ? ' (' + r.warn.length + (ar ? ' تحذيرات)' : ' warnings)') : '')); } catch (e) { msg.style.color = '#a4262c'; msg.textContent = String(e.message || e).slice(0, 220); } } }, ar ? 'ارسم' : 'Draw');
    const fromB = h('button', { class: 'btn', id: 'tdFrom', onclick: () => { const t = WB_MERMAID.fromBoard(S.sel.length ? S.sel : S.board.objs); ta.value = t; msg.style.color = ''; msg.textContent = ar ? 'تم التحويل من اللوحة (الأشكال المربوطة فقط).' : 'Converted from the board (shapes with text and connected arrows only).'; } }, ar ? 'من اللوحة إلى نص' : 'Board to text');
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:620px;max-width:94vw' }, h('h2', null, ar ? 'نص إلى مخطط (Mermaid)' : 'Text to diagram (Mermaid syntax)'), h('div', { style: 'display:flex;gap:8px;margin-bottom:8px' }, ex, fromB), ta, msg, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إلغاء' : 'Cancel'), ' ', go)));
    root.append(bg); ta.focus();
  }
  S.textDiagram = textDiagramDialog;
  /* ---------- paper editor (doc-ui.js) ---------- */
  let figN = 0;
  async function boardFigure() {
    const objs = S.sel.length ? S.board.objs.filter(o => S.sel.includes(o.id)) : WB.visibleObjs(S.board); if (!objs.length) { toast('The board is empty'); return null; }
    figN++; const base = 'fig' + figN, c = WB.renderObjs(S.board, objs, { pad: 12, scale: 2, transparent: false }); const png = c.toDataURL('image/png');
    const r = await WB.exportSvg(S.board, objs, { pad: 12, transparent: true, widthMm: 0, padMm: 1, lwPt: 0, minPt: 0.25, font: '', gray: false, minFontPt: 0 }); let pdf = null;
    if (window.nativeStore && window.nativeStore.exportPdf) { try { pdf = new Uint8Array(await window.nativeStore.exportPdf(r.svg, r.w, r.h)); } catch (e) { } }
    return { name: base + (pdf ? '.pdf' : '.png'), png, pdf, svg: r.svg };
  }
  function paperEditor() { closeMenu(); WB_DOCUI.open({ h, toast, download, root, boardFigure }); }
  S.paperEditor = paperEditor;
  /* ---------- diagram templates for papers and teaching (templates.js) ---------- */
  function diagramTemplates() {
    const ar = document.documentElement.lang === 'ar', list = WB_TEMPLATES.list, grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;overflow:auto;max-height:60vh;padding:2px' });
    const q = h('input', { type: 'search', placeholder: ar ? 'ابحث' : 'Search templates', style: 'width:100%;height:34px;margin:8px 0;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 10px;font:inherit' });
    const draw1 = () => { grid.innerHTML = ''; const t = q.value.trim().toLowerCase(); for (const it of list.filter(x => !t || (x.name + ' ' + x.tags).toLowerCase().includes(t))) {
      let src = ''; try { const c = WB.renderObjs(S.board, it.make().map(o => Object.assign({}, o)), { scale: 0.25, pad: 8 }); const m = Math.max(c.width, c.height); src = c.toDataURL(); } catch (e) { }
      grid.append(h('button', { class: 'tplcard', 'data-id': it.id, style: 'text-align:start;border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:8px;cursor:pointer;color:var(--text);font:inherit', onclick: () => { bg.remove(); addObjs(it.make()); toast((ar ? 'أُضيف: ' : 'Added: ') + it.name); } }, h('div', { style: 'background:#fff;border-radius:6px;height:110px;display:flex;align-items:center;justify-content:center;overflow:hidden' }, h('img', { src, style: 'max-width:100%;max-height:100%' })), h('div', { style: 'margin-top:6px;font-weight:600;font-size:13px' }, it.name))); } };
    q.addEventListener('input', draw1); const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal', style: 'width:760px;max-width:94vw' }, h('h2', null, ar ? 'قوالب المخططات والبروتوكولات' : 'Diagram and protocol templates'), q, grid, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إغلاق' : 'Close'))));
    root.append(bg); draw1();
  }
  S.diagramTemplates = diagramTemplates;
  function exportDialog() {
    const ar = document.documentElement.lang === 'ar'; const hasSel = S.sel && S.sel.length > 0;
    /* whole board every time: a lecturer exporting a slide means the slide, and after drawing a shape "selection only" is exactly the state
       they are in, so a remembered or selection-based default is most likely to be wrong at the moment it matters. The dropdown still
       offers the selection for the times it is what is wanted. */
    const st = Object.assign({ fmt: 'png', dpi: 192, transparent: false, pad: 30, paper: '', paperW: 88.9, paperUnit: 'mm', lw: '', font: '', gray: false }, S.exportPrefs || {}); st.scope = 'all';
    const sel = (id, opts, val) => h('select', { id, style: 'height:34px;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;padding:0 8px' }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
    const fmt = sel('xFmt', [['png', 'PNG'], ['jpg', 'JPG'], ['svg', 'SVG (vector)'], ['pdf', 'PDF (vector)']], st.fmt);
    const scope = sel('xScope', [['all', ar ? 'اللوحة كاملة' : 'Whole board']].concat(hasSel ? [['sel', ar ? 'التحديد فقط' : 'Selection only (' + S.sel.length + ')']] : []), st.scope);
    const dpi = sel('xDpi', [[96, '96 DPI (1x)'], [150, '150 DPI'], [192, '192 DPI (2x)'], [300, '300 DPI (print)'], [600, '600 DPI']], st.dpi);
    const tr = h('input', { type: 'checkbox', id: 'xTrans', checked: st.transparent }), pad = h('input', { type: 'number', id: 'xPad', value: st.pad, min: 0, max: 400, style: 'width:80px;height:34px;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 8px' });
    const paperSel = sel('xPaper', [['', ar ? 'حجم الشاشة (تلقائي)' : 'Screen size (auto)'], ['88.9', 'IEEE single column, 3.5 in'], ['181.9', 'IEEE double column, 7.16 in'], ['85', 'Elsevier/Springer single, 85 mm'], ['174', 'Elsevier/Springer double, 174 mm'], ['210', 'A4 width, 210 mm'], ['custom', ar ? 'مقاس مخصص' : 'Custom width']], st.paper);
    const pw = h('input', { type: 'number', id: 'xPaperW', value: st.paperW, min: 10, max: 2000, step: 0.1, style: 'width:80px;height:34px;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 8px' }), pu = sel('xPaperU', [['mm', 'mm'], ['in', 'in']], st.paperUnit);
    const lwSel = sel('xLw', [['', ar ? 'كما هي' : 'Keep as drawn'], ['0.25', '0.25 pt'], ['0.5', '0.5 pt'], ['0.75', '0.75 pt'], ['1', '1 pt'], ['1.5', '1.5 pt']], st.lw);
    const fontSel = sel('xFont', [['', ar ? 'كما هي' : 'Keep as drawn'], ['Times (Tinos)', 'Times (Tinos)'], ['Arial (Arimo)', 'Arial / Helvetica (Arimo)'], ['STIX Two Text', 'STIX Two Text'], ['Computer Modern', 'Computer Modern']], st.font);
    const grayCb = h('input', { type: 'checkbox', id: 'xGray', checked: st.gray }), minF = sel('xMinF', [['', ar ? 'كما هو' : 'Keep as drawn'], ['6', '6 pt'], ['7', '7 pt'], ['8', '8 pt (IEEE)'], ['9', '9 pt'], ['10', '10 pt']], st.minF == null ? '8' : st.minF);
    const paperW = () => paperSel.value === 'custom' ? (+pw.value || 0) * (pu.value === 'in' ? 25.4 : 1) : +paperSel.value || 0;
    /* a picture keeps the drawing as it is: font, line width and minimum text size are vector-export settings, and offering
       them for a PNG only promises something the export cannot do */
    const vecNote = h('div', { id: 'xVecNote', style: 'display:none;color:var(--text-2);font-size:12px;margin:-2px 0 6px' }, ar ? 'عرض الشكل يحدد عرض التصدير، فلا ينطبق الهامش. الخط وسمك الخط وأصغر حجم نص تُطبَّق على التصدير المتجهي (SVG و PDF)، وملف PNG أو JPG يحفظ الرسم كما هو.' : 'Figure width fixes the width of the export, so padding does not apply. Font, line width and minimum text size shape a vector export (SVG and PDF); a PNG or JPG keeps the drawing as it is.');
    const info = h('div', { style: 'color:var(--text-2);font-size:12px;min-height:34px' });
    const row = (l, el) => h('label', { style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0' }, h('span', null, l), el);
    const objsNow = () => scope.value === 'sel' ? S.sel : WB.visibleObjs(S.board);
    const upd = () => { const f = fmt.value, vec = f === 'svg' || f === 'pdf'; const wmm = paperW(); pw.disabled = pu.disabled = paperSel.value !== 'custom'; lwSel.disabled = fontSel.disabled = minF.disabled = !wmm || !vec; pad.disabled = !!wmm; vecNote.style.display = wmm ? '' : 'none'; if (wmm) { const b0 = WB.objsBounds(objsNow()), cw = b0.x2 - b0.x, ch = b0.y2 - b0.y, pm = Math.max(0, (+pad.value || 0) / 96 * 25.4 * 0 + 1), W = cw / Math.max(.2, 1 - 2 * pm / wmm), hmm = (ch + 2 * pm * W / wmm) * wmm / W; info.textContent = wmm.toFixed(1) + ' x ' + hmm.toFixed(1) + ' mm (' + (wmm / 25.4).toFixed(2) + ' x ' + (hmm / 25.4).toFixed(2) + ' in)' + (vec ? (ar ? '، متجهي' : ', vector') : ' @ ' + dpi.value + ' DPI = ' + Math.round(wmm / 25.4 * dpi.value) + ' px wide'); dpi.disabled = vec; tr.disabled = f === 'jpg'; return; } dpi.disabled = vec; tr.disabled = f === 'jpg'; const b = WB.objsBounds(objsNow()), p = +pad.value || 0, w = b.x2 - b.x + 2 * p, hh = b.y2 - b.y + 2 * p, s = (+dpi.value) / 96; info.textContent = vec ? Math.round(w) + ' x ' + Math.round(hh) + ' px, ' + (ar ? 'متجهي، يمكن تكبيره دون فقدان الجودة' : 'vector, scales without loss') : Math.round(w * s) + ' x ' + Math.round(hh * s) + ' px'; };
    [fmt, scope, dpi, tr, pad, paperSel, pw, pu, lwSel, fontSel, grayCb, minF].forEach(e => e.addEventListener('input', upd)); upd();
    const go = h('button', { class: 'btn primary', onclick: async () => {
      const f = fmt.value, objs = objsNow().slice(); if (!objs.length) { toast(ar ? 'لا يوجد شيء للتصدير' : 'Nothing to export'); return; }
      S.exportPrefs = { fmt: f, scope: scope.value, dpi: +dpi.value, transparent: tr.checked, pad: +pad.value || 0, paper: paperSel.value, paperW: +pw.value || 88.9, paperUnit: pu.value, lw: lwSel.value, font: fontSel.value, gray: grayCb.checked, minF: minF.value }; bg.remove();
      const base = (S.board.name || 'whiteboard').replace(/[\\/:*?"<>|]/g, '_'), o = { paperMm: paperW(), pad: S.exportPrefs.pad, transparent: tr.checked && f !== 'jpg', scale: S.exportPrefs.dpi / 96, jpeg: f === 'jpg' };
      try {
        if (f === 'png' || f === 'jpg') { if (o.paperMm) { const b0 = WB.objsBounds(objs), cw0 = b0.x2 - b0.x, W0 = cw0 / Math.max(.2, 1 - 2 / o.paperMm); o.pad = (W0 - cw0) / 2; o.scale = (o.paperMm / 25.4 * S.exportPrefs.dpi) / W0; } const c = WB.renderObjs(S.board, objs, o); if (grayCb.checked) greyCanvas(c); c.toBlob((bl) => { download(base + '.' + f, bl); toast((ar ? 'تم التصدير ' : 'Exported ') + c.width + ' x ' + c.height); }, f === 'png' ? 'image/png' : 'image/jpeg', 0.93); }
        else { const r = await WB.exportSvg(S.board, objs, { pad: o.pad, transparent: o.transparent, widthMm: o.paperMm || 0, padMm: 1, lwPt: +lwSel.value || 0, minPt: 0.25, font: fontSel.value, gray: grayCb.checked, minFontPt: +minF.value || 0 }); if (o.paperMm && r.minFontPt && r.minFontPt < 6) toast((ar ? 'أصغر نص ' : 'Smallest text ') + r.minFontPt.toFixed(1) + ' pt (IEEE asks for at least 8 pt)');
          if (f === 'svg') { download(base + '.svg', new Blob([r.svg], { type: 'image/svg+xml' })); toast(ar ? 'تم تصدير SVG' : 'Exported SVG'); }
          else if (window.nativeStore && window.nativeStore.exportPdf) { const buf = await window.nativeStore.exportPdf(r.svg, r.w, r.h); download(base + '.pdf', new Blob([buf], { type: 'application/pdf' })); toast(ar ? 'تم تصدير PDF متجهي' : 'Exported vector PDF'); }
          else { const b = await WB.makePdf(S.board, S.board.name); download(base + '.pdf', b); toast(ar ? 'تم تصدير PDF (نقطي)' : 'Exported PDF (raster, vector PDF needs the desktop app)'); } }
      } catch (e) { toast(ar ? 'تعذر التصدير' : 'Could not export'); }
    } }, ar ? 'تصدير' : 'Export');
    const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) bg.remove(); } }, h('div', { class: 'modal', style: 'width:440px;max-width:92vw;max-height:92vh;overflow:auto' }, h('h2', null, ar ? 'تصدير' : 'Export'), row(ar ? 'الصيغة' : 'Format', fmt), row(ar ? 'النطاق' : 'Scope', scope), row(ar ? 'الدقة' : 'Resolution', dpi), row(ar ? 'هامش (px)' : 'Padding (px)', pad), row(ar ? 'خلفية شفافة' : 'Transparent background', tr), h('div', { style: 'border-top:1px solid var(--line);margin-top:12px;padding-top:6px;font-weight:700' }, ar ? 'شكل للأبحاث (Paper figure)' : 'Paper figure'), row(ar ? 'عرض الصفحة' : 'Figure width', paperSel), row(ar ? 'عرض مخصص' : 'Custom width', h('span', { style: 'display:flex;gap:6px' }, pw, pu)), row(ar ? 'سمك الخط' : 'Line width', lwSel), row(ar ? 'الخط' : 'Font', fontSel), row(ar ? 'أصغر حجم نص' : 'Minimum text size', minF), vecNote, row(ar ? 'تدرج الرمادي' : 'Greyscale', grayCb), info, h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إلغاء' : 'Cancel'), ' ', go)));
    root.append(bg);
  }
  S.exportDialog = exportDialog;
  function formatBackground() {
    const anchor = $('#bSettings');
    const names = { none: 'No pattern', dots: 'Dots', lines: 'Lines', diagonal: 'Diagonal grid', grid: 'Grid', 'dots-lg': 'Large dots (extra)', 'grid-lg': 'Large grid (extra)', 'lines-wide': 'Wide lines (extra)', vlines: 'Vertical lines (extra)' };
    const glyph = (k) => { const pth = k === 'none' ? '' : k.startsWith('dots') ? '<circle cx="6" cy="6" r="1.2"/><circle cx="14" cy="6" r="1.2"/><circle cx="6" cy="14" r="1.2"/><circle cx="14" cy="14" r="1.2"/>' : k.startsWith('grid') ? '<path d="M7 2v16M13 2v16M2 7h16M2 13h16" stroke="#555" fill="none"/>' : k === 'vlines' ? '<path d="M5 2v16M10 2v16M15 2v16" stroke="#555" fill="none"/>' : k === 'diagonal' ? '<path d="M2 8l8-8M2 16L16 2M6 18L18 6M12 18l6-6M2 2l16 16M2 10l8 8M8 2l10 10M14 2l4 4" stroke="#555" fill="none"/>' : '<path d="M2 5h16M2 10h16M2 15h16" stroke="#555" fill="none"/>'; return `<svg width="20" height="20" viewBox="0 0 20 20" fill="#555">${pth}</svg>`; };
    const refresh = () => { commit(); draw(); [...document.querySelectorAll('#menu [data-bg]')].forEach(b => b.classList.toggle('sel', b.dataset.bg === (S.board.bg || 'none'))); [...document.querySelectorAll('#menu [data-color]')].forEach(b => b.classList.toggle('sel', b.dataset.color === (S.board.bgColor || '#ffffff'))); if (S.data.settings.defaultBgSet) { S.data.settings.defaultBg = { bg: S.board.bg || 'none', bgColor: S.board.bgColor || '#ffffff' }; S.saveNow(); } };
    const patRow = h('div', { class: 'bgrow wrap' }, WB.BG_PATTERNS.map(k => h('button', { 'data-bg': k, class: (S.board.bg || 'none') === k ? 'sel' : '', title: names[k], 'aria-label': names[k], html: glyph(k), onclick: (e) => { e.stopPropagation(); S.board.bg = k; refresh(); } })));
    const colRow = h('div', { class: 'bgrow wrap' }, WB.BG_COLORS.map(c => h('button', { 'data-color': c, class: (S.board.bgColor || '#ffffff') === c ? 'sel' : '', style: `background:${c}`, title: c, 'aria-label': 'Background colour ' + c, onclick: (e) => { e.stopPropagation(); S.board.bgColor = c; refresh(); } })));
    const def = h('label', { class: 'defrow', style: 'display:flex;gap:8px;align-items:center;padding:6px 10px 8px' }, h('input', { type: 'checkbox', id: 'bgDefault', checked: !!S.data.settings.defaultBgSet, onchange: (e) => { S.data.settings.defaultBgSet = e.target.checked; if (e.target.checked) S.data.settings.defaultBg = { bg: S.board.bg || 'none', bgColor: S.board.bgColor || '#ffffff' }; else delete S.data.settings.defaultBg; S.saveNow(); } }), 'Set as default');
    popMenu(anchor, [{ label: 'Format background' }, { node: patRow }, { label: 'Background colour' }, { node: colRow }, { node: def }], 'right');
  }
  function zoomMenu(anchor) {
    const old = document.getElementById('zoomMenu'); if (old) { old.remove(); return; }
    const r = anchor.getBoundingClientRect(), m = h('div', { class: 'zoommenu', id: 'zoomMenu' }, [400, 200, 100, 66, 50, 33].map(p => h('button', { 'data-z': p, onclick: () => { const v = S.board.view; zoomAt(p / 100 / v.z, W / 2, H / 2 + 24); m.remove(); } }, p + '%')));
    document.body.append(m); m.style.left = (r.left + r.width / 2 - 29) + 'px'; m.style.top = (r.top - 8 - m.offsetHeight) + 'px';
    const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off, true); } }; setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  }
  function zoomBar() {
    return h('div', { class: 'floatbar zoompill' },
      h('button', { class: 'fb', id: 'zOut', title: 'Zoom out', html: IC.zoomOut, onclick: () => zoomBy(1 / 1.25) }),
      h('button', { class: 'pct', id: 'zPct', title: 'Zoom level', 'aria-label': 'Zoom level', onclick: (e) => zoomMenu(e.currentTarget) }, '100%'),
      h('button', { class: 'fb', id: 'zIn', title: 'Zoom in', html: IC.zoomIn, onclick: () => zoomBy(1.25) }),
      h('button', { class: 'fb', id: 'zFit', title: 'Fit to Screen', 'aria-label': 'Fit to Screen', html: '<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path d="M3.86 7.85a.5.5 0 0 0-.72-.7L1.4 8.95a1.5 1.5 0 0 0 0 2.1l1.74 1.8a.5.5 0 0 0 .72-.7l-1.74-1.8a.5.5 0 0 1 0-.7l1.74-1.8Zm3.3-4.7a.5.5 0 1 0 .69.71l1.8-1.74a.5.5 0 0 1 .7 0l1.8 1.74a.5.5 0 0 0 .7-.72l-1.8-1.74a1.5 1.5 0 0 0-2.1 0l-1.8 1.74Zm9.7 4a.5.5 0 1 0-.72.7l1.75 1.8c.18.2.18.51 0 .7l-1.75 1.8a.5.5 0 0 0 .72.7l1.74-1.8a1.5 1.5 0 0 0 0-2.09l-1.74-1.8Zm-9.01 9a.5.5 0 1 0-.7.71l1.81 1.75c.59.56 1.5.56 2.09 0l1.8-1.75a.5.5 0 1 0-.7-.72l-1.8 1.74a.5.5 0 0 1-.7 0l-1.8-1.74ZM8 6a2 2 0 0 0-2 2v4c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H8ZM7 8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8Z"></path></svg>', onclick: fitView }));
  }
  /* timer (local countdown), panel modelled on the web build's Timer panel (measured 168x216 card, 05:00 default) */
  function fmtT(sec) { return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
  function timerMenu() { if ($('#timerPanel')) { closeTimerPanel(); return; } S.timerSet = S.timerSet || 300; renderTimerPanel(); const b = $('#bTimer'); if (b) b.classList.add('on'); }
  function closeTimerPanel() { const p = $('#timerPanel'); if (p) p.remove(); const b = $('#bTimer'); if (b) b.classList.remove('on'); }
  const PARTY_SVG = '<svg width="64" height="64" viewBox="0 0 64 64"><path d="M8 56l12-34 22 22z" fill="#f6a21e"/><path d="M8 56l12-34 6 6z" fill="#e8851a"/><path d="M13 44l5-14 16 16-14 5z" fill="#2f6fd6" opacity=".85"/><circle cx="46" cy="14" r="2.5" fill="#e91e8c"/><circle cx="54" cy="30" r="2.5" fill="#1ea7f6"/><circle cx="32" cy="10" r="2" fill="#f6a21e"/><path d="M36 22c4-8 10-6 8 0s4 8 10 2" fill="none" stroke="#e91e8c" stroke-width="3" stroke-linecap="round"/><path d="M44 36c6-2 6 4 12 2" fill="none" stroke="#1ea7f6" stroke-width="3" stroke-linecap="round"/><path d="M26 8c2 4 6 4 4 9" fill="none" stroke="#7a5cf0" stroke-width="3" stroke-linecap="round"/></svg>'; /* own drawing: the web uses bitmap artwork whose source was not extracted */
  function renderTimerPanel() {
    let p = $('#timerPanel'); if (p && S.timerPress) { S.timerDirty = true; return; } /* a click needs the same button under the pointer from press to release: never rebuild the panel while a button is held */
    const run = !!S.timer, left = run ? Math.max(0, Math.ceil((S.timer.end - Date.now()) / 1000)) : S.timerSet, total = run ? S.timer.total : S.timerSet;
    const lvl = run && !S.timerDone ? (left <= Math.ceil(total * .25) ? 2 : left <= Math.ceil(total * .5) ? 1 : 0) : 0, lvlCol = ['', '#f36323', '#e3182d'][lvl]; /* web: orange at <=50% left, red at <=25% left (measured with 15 s and 30 s timers) */
    const R = 73.5, C = 2 * Math.PI * R, frac = run ? left / total : 1;
    const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
    /* the timer's own glyphs, drawn here from plain geometry (a rectangle, a line, a cross, a triangle, two bars) so nothing in the
       panel is traced from another product's artwork */
    const ic = {
      stop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
      minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M5 12h14"/></svg>',
      plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
      play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M7 4.5v15l13-7.5z"/></svg>',
      pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.5"/></svg>'
    };
    const nu = h('div', { class: 'timerpanel', id: 'timerPanel' },
      h('div', { class: 'tpface' },
        h('div', { class: 'tpring', html: `<svg viewBox="0 0 152 152" width="152" height="152"><defs><linearGradient id="tg" x1="1" y1="1" x2="0" y2="0"><stop offset="10%" stop-color="#0C34FB"/><stop offset="80%" stop-color="#30AFF8"/></linearGradient></defs><circle cx="76" cy="76" r="${R}" fill="none" stroke="#e0e0e0" stroke-width="5"/><circle cx="76" cy="76" r="${R}" fill="none" stroke="${lvl ? lvlCol : 'url(#tg)'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(${(-90 + 360 * (1 - frac)).toFixed(1)} 76 76)" style="display:${run && frac > 0 ? 'block' : 'none'}"/></svg>` }),
        !run ? h('div', { class: 'tppresets', id: 'timerPresets' }, [1, 5, 10, 15].map(m => h('button', { class: 'tpp', id: 'timerPreset' + m, title: m + ' minute timer', onclick: () => { S.timerSet = m * 60; renderTimerPanel(); } }, m + 'm'))) : null,
        S.timerDone && run ? h('div', { class: 'tpparty', id: 'timerParty', html: PARTY_SVG }) : h('div', { class: 'tptime', id: 'timerTxt' },
          run ? [h('span', { class: 'tpd lvl' + lvl }, mm), h('span', { class: 'tpd lvl' + lvl }, ':'), h('span', { class: 'tpd lvl' + lvl }, ss)] : [timerField('timerMin', 'Set time in minutes', mm, 99), h('span', { class: 'tpcolon' }, ':'), timerField('timerSec', 'Set time in seconds', ss, 59)])),
      S.timerDone && run ? h('div', { class: 'tpbar tpup', id: 'timerUp' }, "Time's up!") : h('div', { class: 'tpbar' },
        h('button', { class: 'tpb', id: 'timerStop', title: 'Stop timer', 'aria-label': 'Stop timer', html: ic.stop, disabled: !run, onclick: stopTimer }),
        run ? h('button', { class: 'tpplus1', id: 'timerPlus1', title: 'Add 1 min', 'aria-label': 'Add 1 min', onclick: () => adjTimer(60) }, '+1 min') : h('span', { class: 'tppair' },
          h('button', { class: 'tpb', id: 'timerMinus', title: 'Minus 1 min', 'aria-label': 'Minus 1 min', html: ic.minus, onclick: () => adjTimer(-60) }),
          h('button', { class: 'tpb', id: 'timerPlus', title: 'Add 1 min', 'aria-label': 'Add 1 min', html: ic.plus, onclick: () => adjTimer(60) })),
        h('button', { class: run ? 'tpb go run' : 'tpb go', id: 'timerStart', title: run ? 'Pause timer' : 'Start timer', 'aria-label': run ? 'Pause timer' : 'Start timer', html: run ? ic.pause : ic.play, class2: 0, onclick: () => { if (S.timer) { S.timerSet = Math.max(1, Math.ceil((S.timer.end - Date.now()) / 1000)); stopTimer(true); } else startTimer(S.timerSet); } })));
    nu.addEventListener('pointerdown', () => { S.timerPress = true; });
    if (p) { nu.classList.add('noanim'); p.replaceWith(nu); } else stage.append(nu);
  }
  const timerRelease = () => { if (!S.timerPress) return; S.timerPress = false; setTimeout(() => { if (S.timerDirty && !S.timerPress) { S.timerDirty = false; if ($('#timerPanel')) renderTimerPanel(); } }, 60); };
  document.addEventListener('pointerup', timerRelease, true); document.addEventListener('pointercancel', timerRelease, true);
  /* web timer: two text inputs (minutes, seconds); typing keeps the last two digits, seconds above 59 are rejected, Backspace shifts digits right (measured on the web 2026-11-25) */
  function timerField(id, label, val, max) {
    const inp = h('input', { class: 'tpfield', id, type: 'text', inputmode: 'numeric', 'aria-label': label, value: val, onfocus: (e) => e.currentTarget.select() });
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation(); const k = e.key; if (k === 'Enter') { e.preventDefault(); inp.blur(); S.timerSet = Math.max(1, S.timerSet); startTimer(S.timerSet); return; }
      if (k === 'Backspace') { e.preventDefault(); inp.value = ('0' + inp.value).slice(0, -1).slice(-2).padStart(2, '0'); timerSync(); return; }
      if (/^[0-9]$/.test(k)) { e.preventDefault(); const sel = inp.selectionStart === 0 && inp.selectionEnd === inp.value.length; const nv = ((sel ? '' : inp.value) + k).slice(-2).padStart(2, '0'); if (parseInt(nv, 10) <= max) { inp.value = nv; timerSync(); } return; }
      if (k.length === 1 && !e.ctrlKey && !e.metaKey) e.preventDefault();
    });
    return inp;
  }
  S.timerText = () => { const m = $('#timerMin'), s = $('#timerSec'); if (m && s) return m.value + ':' + s.value; const t = $('#timerTxt'); return t ? t.textContent : ''; };
  function timerSync() { const m = $('#timerMin'), s = $('#timerSec'); if (m && s) S.timerSet = Math.max(1, (parseInt(m.value, 10) || 0) * 60 + (parseInt(s.value, 10) || 0)); }
  function adjTimer(d) {
    
    if (S.timer) { S.timer.end += d * 1000; S.timer.total = Math.max(S.timer.total, Math.ceil((S.timer.end - Date.now()) / 1000)); if (S.timer.end <= Date.now()) { S.timer.end = Date.now() + 1000; } }
    else S.timerSet = Math.max(60, Math.min(99 * 60, S.timerSet + d));
    renderTimerPanel();
  }
  function startTimer(sec) { stopTimer(true); S.timer = { end: Date.now() + sec * 1000, total: sec }; S.timer.iv = setInterval(tickTimer, 250); if (!$('#timerPanel')) { renderTimerPanel(); const b = $('#bTimer'); if (b) b.classList.add('on'); } tickTimer(); }
  S.startTimer = (s) => startTimer(s); S.stopTimer = () => stopTimer();
  function stopTimer(keep) { S.timerDone = false; if (S.timer) { clearInterval(S.timer.iv); S.timer = null; } if ($('#timerPanel')) renderTimerPanel(); }
  function tickTimer() {
    if (!S.timer || !stage) return; const left = Math.max(0, Math.ceil((S.timer.end - Date.now()) / 1000));
    if ($('#timerPanel')) renderTimerPanel();
    if (left === 0) { const done = S.timer; clearInterval(done.iv); try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); o.stop(a.currentTime + .6); } catch (e) { } S.timerDone = true; renderTimerPanel(); setTimeout(() => { if (S.timer === done) { S.timerDone = false; S.timerSet = 300; stopTimer(); } }, 3000); }
  }

  function setTool(t) {
    S.pending = null; S.popup !== null && closePopup(); S.flyout = null;
    if (t === 'ink') { if (!(S.tool.startsWith('ink') || S.tool === 'laser' || S.tool === 'erase' || S.tool === 'lasso')) S.tool = 'ink' + S.inkIdx; }
    else S.tool = t;
    renderChrome(); draw();
  }
  S.setTool = setTool;
  const isInk = () => S.tool.startsWith('ink');
  const inkCfg = () => S.inks[parseInt(S.tool.slice(3), 10)];
  const inkMode = () => isInk() || S.tool === 'erase' || S.tool === 'lasso' || S.tool === 'laser';

  function renderMain() {
    const mt = $('#maintools'); if (!mt) return;
    const fb = (id, title, icon, on, fn) => h('button', { class: 'fb' + (on ? ' on' : ''), id, title, html: icon, onpointerdown: (e) => { if (e.button === 0 && e.pointerType !== 'touch') { S.fbDown = performance.now(); fn(e); } }, onclick: (e) => { if (e.detail > 0 && performance.now() - (S.fbDown || -1e9) < 700) { S.fbDown = 0; return; } fn(e); } });
    mt.replaceChildren(
      fb('tSelect', 'Select (V)', ((S.tool === 'select' || S.tool === 'lasso') && !S.flyout && !S.pending) ? IC.cursorOn : IC.cursor, (S.tool === 'select' || S.tool === 'lasso') && !S.flyout && !S.pending, () => setTool('select')),
      fb('tPan', 'Pan (H)', S.tool === 'pan' && IC.handOn || IC.hand, S.tool === 'pan', () => setTool('pan')),
      fb('tInk', 'Inking (Alt+W)', (inkMode() && S.tool !== 'lasso' && IC.penOn) || IC.pen, inkMode() && S.tool !== 'lasso', () => { S.flyout = null; if (inkMode()) setTool('select'); else setTool('ink'); }),
      fb('tNote', 'Notes', IC.noteSticky, S.flyout === 'note', (e) => toggleFlyout('note', e.currentTarget)),
      fb('tReact', 'Reactions', IC.heart, S.flyout === 'react', (e) => toggleFlyout('react', e.currentTarget)),
      fb('tComment', 'Comment', IC.bubble, S.pending && S.pending.t === 'comment', () => { S.flyout = null; if (!S.tool.startsWith('ink') && S.tool !== 'select') S.tool = 'select'; S.pending = { t: 'comment' }; renderChrome(); }),
      fb('tText', 'Text', (S.pending && S.pending.t === 'text' && IC.textOn) || IC.text, S.pending && S.pending.t === 'text', () => { S.flyout = null; S.pending = { t: 'text' }; if (inkMode() || S.tool === 'pan') S.tool = 'select'; renderChrome(); }),
      fb('tShape', 'Shapes', (S.flyout === 'shape' && IC.shapesOn) || IC.shapes, S.flyout === 'shape', (e) => toggleFlyout('shape', e.currentTarget)),
      fb('tMore', 'More', IC.more, false, (e) => { e.stopPropagation(); moreGrid(e.currentTarget); }));
  }
  function moreGrid(anchor) {
    closeMenu(); S.flyout = null; stage.querySelectorAll('.flyout').forEach(x => x.remove());
    const W = window.WEB_MORE, m = h('div', { class: 'menu moregrid', id: 'menu' });
    const it = (key, text, fn, dis, icon) => m.append(h('button', { class: 'mi' + (dis ? ' dis' : ''), title: dis ? text + ' (needs an online connection, not available offline)' : text, 'aria-disabled': dis ? 'true' : null, onclick: (ev) => { ev.stopPropagation(); if (dis) return; closeMenu(); fn(); } }, h('span', { class: 'ico', html: icon || W[key] }), h('span', { class: 'lab' }, text)));
    /* these three carry their own icons: the shared More icon set has nothing for layers or groups */
    const MO_IC = {
      layers: svg('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>', 20, 20),
      group: svg('<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 3"/><rect x="7" y="7" width="5" height="5" rx="1"/><rect x="12.5" y="12" width="5" height="5" rx="1"/>', 20, 20),
      frames: svg('<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M7 9.5v5M12 9.5v5M17 9.5v5"/>', 20, 20),
      sticker: svg('<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/>', 20, 20),
      packet: svg('<circle cx="4.5" cy="12" r="2.5"/><circle cx="19.5" cy="12" r="2.5"/><path d="M7.5 12h9"/><path d="M14 9l3 3-3 3"/>', 20, 20),
      ungroup: svg('<path d="M3 8V5a2 2 0 012-2h3"/><path d="M16 3h3a2 2 0 012 2v3"/><path d="M21 16v3a2 2 0 01-2 2h-3"/><path d="M8 21H5a2 2 0 01-2-2v-3"/><rect x="9" y="9" width="6" height="6" rx="1"/>', 20, 20),
      laneFit: svg('<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M7 12h3M14 12h3M10 9.5L7.5 12l2.5 2.5M14 9.5l2.5 2.5-2.5 2.5"/>', 20, 20)
    };
    it('Add template', 'Frames and reveal steps', () => { closeMenu(); framesPanel(); }, false, MO_IC.frames);
    it('Add template', 'Layers', () => { closeMenu(); layersPanel(); }, false, MO_IC.layers);
    it('Add template', 'Group selection (Ctrl+G)', () => groupSel(), false, MO_IC.group);
    it('Add template', 'Fit lane to contents', () => fitLane(), !S.sel.some(o => o.t === 'swimlane'), MO_IC.laneFit);
    it('Add template', 'Ungroup selection (Ctrl+Shift+G)', () => ungroupSel(), false, MO_IC.ungroup);
    it('Add template', 'Protocol simulator (animated packets)', () => { closeMenu(); protoPanel(); }, false, MO_IC.packet);
    it('Add template', 'Templates', () => templatesModal());
    it('Add image', 'Images', () => $('#fileImage').click());
    it('Add template', 'Stickers', () => { closeMenu(); stickersPanel(); }, false, MO_IC.sticker);
    it('Add template', 'Turn ink into a shape', () => inkToShape());
    it('Add template', 'Add swimlane', () => addSwimlane('h'));
    it('Add template', 'Add vertical swimlane', () => addSwimlane('v'));
    it('Add template', 'Devices and IT symbols', () => devicesDialog());
    it('Add template', 'Diagram and protocol templates', () => diagramTemplates());
    it('Add template', 'Text to diagram (Mermaid)', () => textDiagramDialog());
    it('Add template', 'Paper editor (LaTeX)', () => paperEditor());
    it('Add template', 'Add slide frame (16:9)', () => { closeMenu(); addFrame(); });
    it('Add template', 'Slideshow: pan and zoom', () => slideshow('pan'));
    it('Add template', 'Slideshow: fade', () => slideshow('fade'));
    it('Add template', 'Slideshow: cut', () => slideshow('cut'));
    it('Add template', 'Export slides as PNG files', () => exportSlides());
    it('Add template', 'Export slides as one PDF', () => exportSlidesPdf());
    it('Add template', 'Reveal step for selection...', () => setSteps('set'));
    it('Add template', 'Auto-number selection left to right', () => setSteps('auto'));
    it('Add template', 'Clear reveal steps of selection', () => setSteps('clear'));
    if ((S.board.frames || []).length) it('Add template', 'Remove last slide frame', () => { S.board.frames.pop(); closeMenu(); draw(); });
    it('Add template', 'Teaching calculators (subnet, CPU, logic)', () => { closeMenu(); WB_CSUI.open({ h, addObjs, toast, root }); });
    it('Add template', 'Panel labels (a) (b) (c)', () => panelLabels());
    it('Add template', 'Symbols', () => symbolsDialog());
    it('Add template', 'Code block', () => blockDialog('code'));
    it('Add template', 'Equation', () => blockDialog('math'));
    it('Loop components', 'Loop components', null, true);
    it('Add online video', 'Videos', null, true);
    it('Add link', 'Links', () => dialog('Add link', 'https://', (v) => { if (v && v !== 'https://') { addObjs([label(0, 0, v, 20, 360)]); renderChrome(); } }));
    root.append(m); openMenuEl = m;
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.round(r.right - m.offsetWidth) + 'px'; m.style.top = Math.round(r.top - 44 - m.offsetHeight + 36) + 'px';
  }
  /* ---------- layers panel ---------- */
  const LP_IC = {
    eye: svg('<path d="M2 12s3.7-6 10-6 10 6 10 6-3.7 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>', 17, 17),
    eyeOff: svg('<path d="M2 12s3.7-6 10-6c1.8 0 3.4.4 4.7 1.1"/><path d="M22 12s-3.7 6-10 6c-1.8 0-3.4-.4-4.7-1.1"/><path d="M4 4l16 16"/>', 17, 17),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', 17, 17),
    unlock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017-2.6"/>', 17, 17),
    up: svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 15, 15),
    down: svg('<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>', 15, 15),
    del: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>', 15, 15),
    notes: svg('<path d="M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>', 15, 15),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>', 15, 15)
  };
  /* What the lecturer means to say on this slide. It lives on the frame, so it travels with the board file, and it is only ever
     shown in the presenter window, never on the projected board. */
  function frameNotes(f, after) {
    const ta = h('textarea', { id: 'frNotes', spellcheck: 'false', style: 'width:100%;height:190px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--surface-2);color:var(--text);font:14px/1.5 inherit;resize:vertical;user-select:text' });
    ta.value = f.notes || '';
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'min-width:440px' },
      h('h2', null, 'Notes for ' + (f.name || 'this slide')),
      h('div', { style: 'color:var(--text-2);font-size:12px;margin-bottom:8px' }, 'Shown in the presenter window only, never on the projected board.'),
      ta,
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onclick: () => bg.remove() }, 'Cancel'), ' ',
        h('button', { class: 'btn', id: 'frNotesClear', onclick: () => { ta.value = ''; ta.focus(); } }, 'Clear'), ' ',
        h('button', { class: 'btn primary', id: 'frNotesOk', onclick: () => { const v = ta.value.trim(); if (v) f.notes = v; else delete f.notes; commit(); bg.remove(); if (after) after(); } }, 'Save'))));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') bg.remove(); e.stopPropagation(); });
    root.append(bg); ta.focus();
  }
  /* Layers list, top layer first. Click a row to make it the active layer (new objects land there), click its name to rename,
     the eye hides a layer and the padlock makes its objects unpickable. Reordering changes what is drawn on top. */
  function layersPanel() {
    closeMenu();
    const old = $('#layersPanel'); if (old) old.remove();
    const panel = h('div', { class: 'layerspanel', id: 'layersPanel', onpointerdown: (e) => e.stopPropagation() });
    const paint = () => {
      if (!S.board) { S.framesPaint = null; panel.remove(); return; }
      const b = WB.ensureLayers(S.board), base = b.layers[0].id, count = (L) => b.objs.filter(o => (o.layer || base) === L.id).length;
      panel.textContent = '';
      panel.append(h('div', { class: 'lphead' }, h('span', null, 'Layers'),
        h('button', { class: 'lpx', title: 'Close', 'aria-label': 'Close the layers panel', html: IC.close, onclick: () => { S.layersPaint = null; panel.remove(); } })));
      const list = h('div', { class: 'lplist' });
      for (let i = b.layers.length - 1; i >= 0; i--) {
        const L = b.layers[i], n = count(L);
        const btn = (title, html, fn, cls) => h('button', { class: 'lpb' + (cls ? ' ' + cls : ''), title, 'aria-label': title, html, onclick: (e) => { e.stopPropagation(); fn(); } });
        const row = h('div', { class: 'lprow' + (L.id === b.activeLayer ? ' on' : '') + (L.visible === false ? ' hid' : ''), 'data-layer': L.id, title: 'Work on "' + L.name + '"', onclick: () => { b.activeLayer = L.id; touch(); paint(); } },
          btn(L.visible === false ? 'Show this layer' : 'Hide this layer', L.visible === false ? LP_IC.eyeOff : LP_IC.eye, () => { L.visible = L.visible === false; if (L.visible === false) S.sel = S.sel.filter(o => WB.layerOf(b, o).id !== L.id); commit(); paint(); draw(); selBar(); }),
          btn(L.locked ? 'Unlock this layer' : 'Lock this layer', L.locked ? LP_IC.lock : LP_IC.unlock, () => { L.locked = !L.locked; if (L.locked) S.sel = S.sel.filter(o => WB.layerOf(b, o).id !== L.id); commit(); paint(); draw(); selBar(); }, L.locked ? 'on' : ''),
          h('span', { class: 'lpname', onclick: (e) => { e.stopPropagation(); dialog('Rename layer', L.name, (v) => { L.name = v || L.name; commit(); paint(); }); } }, L.name),
          h('span', { class: 'lpcount', title: n + ' object' + (n === 1 ? '' : 's') }, String(n)),
          btn('Move layer up', LP_IC.up, () => { if (i < b.layers.length - 1) { b.layers.splice(i, 1); b.layers.splice(i + 1, 0, L); commit(); paint(); draw(); } }),
          btn('Move layer down', LP_IC.down, () => { if (i > 0) { b.layers.splice(i, 1); b.layers.splice(i - 1, 0, L); commit(); paint(); draw(); } }),
          btn('Delete this layer', LP_IC.del, () => {
            if (b.layers.length < 2) { toast('A board needs at least one layer'); return; }
            const drop = () => { b.layers = b.layers.filter(x => x !== L); b.objs = b.objs.filter(o => o.layer !== L.id); S.sel = S.sel.filter(o => o.layer !== L.id); if (b.activeLayer === L.id) b.activeLayer = b.layers[b.layers.length - 1].id; commit(); paint(); draw(); selBar(); };
            if (n) confirmBox('Delete layer "' + L.name + '"?', n + ' object' + (n === 1 ? '' : 's') + ' on it will be deleted too.', drop); else drop();
          }));
        list.append(row);
      }
      panel.append(list, h('div', { class: 'lpfoot' },
        h('button', { class: 'btn', id: 'lpAdd', onclick: () => { const L = { id: WB.uid(), name: 'Layer ' + (b.layers.length + 1), visible: true, locked: false }; b.layers.push(L); b.activeLayer = L.id; commit(); paint(); draw(); } }, '+ New layer'),
        h('button', { class: 'btn', id: 'lpMoveSel', title: 'Move the selected objects to the active layer', disabled: !S.sel.length, onclick: () => { const L = b.layers.find(l => l.id === b.activeLayer), list2 = [], seen = new Set();
          /* a stage takes what sits inside it to the new layer, or the stage and its boxes would end up on different layers */
          for (const o of S.sel) { if (o.locked || seen.has(o)) continue; seen.add(o); list2.push(o); if (o.t === 'swimlane') for (const k of laneKids(o)) if (!k.locked && !seen.has(k)) { seen.add(k); list2.push(k); } }
          if (!list2.length) { toast('Select the objects first'); return; } list2.forEach(o => { o.layer = L.id; }); commit(); paint(); draw(); toast('Moved ' + list2.length + ' object' + (list2.length === 1 ? '' : 's') + ' to "' + L.name + '"'); } }, 'Move selection')));
      root.append(panel);
    };
    S.layersPaint = paint;
    paint();
  }
  S.layersPanel = layersPanel;
  /* Slides panel: the slide frames in show order, with rename, reorder, delete, a jump to the frame, and the
     reveal-step badges toggle. Frames live in board.frames and are drawn on the board as blue outlines. */
  function framesPanel() {
    closeMenu();
    const old = $('#framesPanel'); if (old) old.remove();
    const panel = h('div', { class: 'layerspanel framespanel', id: 'framesPanel', onpointerdown: (e) => e.stopPropagation() });
    const goTo = (f) => { const c = WB_SLIDES.cameraFor(f, W, H, 0.04); S.board.view = { x: c.x, y: c.y, z: c.z }; touch(); draw(); };
    const paint = () => {
      if (!S.board) { panel.remove(); return; }
      const fr = S.board.frames = S.board.frames || [];
      panel.textContent = '';
      panel.append(h('div', { class: 'lphead' }, h('span', null, 'Frames and steps'),
        h('button', { class: 'lpx', title: 'Close', 'aria-label': 'Close the frames panel', html: IC.close, onclick: () => { S.framesPaint = null; panel.remove(); } })));
      const list = h('div', { class: 'lplist' });
      if (!fr.length) list.append(h('div', { class: 'lpempty' }, 'No slide frames yet. Add one, then move the content inside its blue outline.'));
      for (let i = 0; i < fr.length; i++) {
        const f = fr[i];
        const btn = (title, html, fn, cls) => h('button', { class: 'lpb' + (cls ? ' ' + cls : ''), title, 'aria-label': title, html, onclick: (e) => { e.stopPropagation(); fn(); } });
        list.append(h('div', { class: 'lprow', 'data-frame': f.id, title: 'Go to ' + (f.name || 'this frame'), onclick: () => goTo(f) },
          h('span', { class: 'lpnum' }, String(i + 1)),
          h('span', { class: 'lpname', onclick: (e) => { e.stopPropagation(); dialog('Rename frame', f.name || '', (v) => { f.name = v || f.name; commit(); paint(); draw(); }); } }, f.name || 'Slide ' + (i + 1)),
          btn('Move up', LP_IC.up, () => { if (i > 0) { fr.splice(i, 1); fr.splice(i - 1, 0, f); commit(); paint(); draw(); } }),
          btn('Move down', LP_IC.down, () => { if (i < fr.length - 1) { fr.splice(i, 1); fr.splice(i + 1, 0, f); commit(); paint(); draw(); } }),
          btn('Duplicate this slide with what is inside it', LP_IC.copy, () => dupFrame(f, i)),
          btn(f.notes ? 'Edit the notes for this slide' : 'Add notes for this slide', LP_IC.notes, () => frameNotes(f, () => { touch(); paint(); presenterPush(); }), f.notes ? 'on' : ''),
          btn('Delete this frame', LP_IC.del, () => { fr.splice(i, 1); commit(); paint(); draw(); })));
      }
      const steps = S.board.objs.filter(o => o.step).length;
      panel.append(list, h('div', { class: 'lpfoot' },
        h('button', { class: 'btn', id: 'frAdd', onclick: () => { addFrame(); paint(); } }, '+ New frame'),
        h('button', { class: 'btn', id: 'frPresent', disabled: !fr.length, onclick: () => { panel.remove(); slideshow('pan'); } }, 'Present')),
      h('div', { class: 'lpfoot' },
        h('label', { class: 'lpcheck' }, h('input', { type: 'checkbox', id: 'frSteps', checked: S.data.settings.steps !== false, onchange: (e) => { S.data.settings.steps = e.target.checked; touch(); draw(); } }), 'Show step numbers (' + steps + ')')));
      root.append(panel);
    };
    S.framesPaint = paint;
    paint();
  }
  S.framesPanel = framesPanel;
  /* ---------- protocol simulator: a labelled packet travels along the selected connectors ---------- */
  function protoState() {
    if (!S.proto) S.proto = { path: [], i: 0, u: 0, playing: false, label: 'DATA', speed: 140, loop: false, trail: [], raf: 0, last: 0, done: false, bridge: null };
    return S.proto;
  }
  const protoObjs = () => protoState().path.map(id => (S.board.objs || []).find(o => o.id === id)).filter(Boolean);
  const protoLen = (o) => { const pts = WB.connPts(o); let n = 0; for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return n; };
  function protoStatusText() {
    const p = protoState(), n = protoObjs().length;
    if (!n) return 'No connectors in the run yet.';
    return n + (n === 1 ? ' connector' : ' connectors') + ' · packet ' + Math.min(n, p.i + 1) + ' of ' + n;
  }
  function protoRefresh() {
    const st = $('#protoStatus'); if (st) { const t = protoStatusText(); if (st.textContent !== t) st.textContent = t; }
    const b = $('#protoPlay'); if (b) { const t = protoState().playing ? 'Pause' : 'Play'; if (b.textContent !== t) b.textContent = t; }
  }
  function protoStop() { const p = protoState(); p.playing = false; if (p.raf) cancelAnimationFrame(p.raf); p.raf = 0; protoRefresh(); }
  /* the run's own length, so a caller can tell whether the path has gaps between its connectors */
  function protoJumps() { const objs = protoObjs(), out = []; for (let i = 0; i + 1 < objs.length; i++) { const a = WB.connAt(objs[i], 1), b = WB.connAt(objs[i + 1], 0); out.push(+Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1)); } return out; }
  S.protoJumps = protoJumps;
  function protoTakeSelection() {
    const p = protoState();
    const lines = S.sel.filter(o => o.t === 'shape' && WB.LINES.includes(o.kind));
    if (lines.length) { p.path = lines.map(o => o.id); p.i = 0; p.u = 0; p.trail = []; p.done = false; }
    return lines.length;
  }
  function protoRestart() { const p = protoState(); p.i = 0; p.u = 0; p.trail = []; p.done = false; p.bridge = null; protoRefresh(); draw(); }
  function protoPlay() {
    const p = protoState();
    if (p.playing) { protoStop(); draw(); return; }
    protoTakeSelection();
    if (!p.path.length) { toast('Select one or more connectors on the board first, in the order the packet should travel'); return; }
    if (p.done) { p.i = 0; p.u = 0; p.trail = []; p.bridge = null; }
    S.sel = []; S.selLasso = null; renderChrome(); /* a clean board while the packet runs */
    p.done = false; p.playing = true; p.last = 0; protoRefresh(); draw();
    p.raf = requestAnimationFrame(protoTick);
  }
  function protoTick(ts) {
    const p = protoState(); if (!p.playing) return;
    const objs = protoObjs(), o = objs[p.i];
    if (!o) { protoStop(); draw(); return; }
    const dt = Math.min(0.12, (ts - (p.last || ts)) / 1000); p.last = ts;
    /* between two connectors the packet used to jump: a pair of connectors is drawn side by side, so the end of one and the start of the next
       sit up to a box apart. It now crosses that gap at the same speed, and the gap is drawn as a dotted line so the viewer sees the hop. */
    if (p.bridge) {
      const br = p.bridge;
      br.t += (p.speed * dt) / Math.max(1, br.d);
      const k = Math.min(1, br.t);
      const mid = [br.a[0] + (br.b[0] - br.a[0]) * k, br.a[1] + (br.b[1] - br.a[1]) * k];
      p.trail.push(mid); if (p.trail.length > 26) p.trail.shift();
      if (br.t >= 1) { p.bridge = null; p.u = 0; p.trail = []; }
      draw(); protoRefresh(); p.raf = requestAnimationFrame(protoTick); return;
    }
    p.u += (p.speed * dt) / Math.max(1, protoLen(o));
    const at = WB.connAt(o, Math.min(1, p.u));
    p.trail.push(at); if (p.trail.length > 26) p.trail.shift();
    if (p.u >= 1) {
      const here = WB.connAt(o, 1);
      p.i++; p.u = 0; p.trail = [];
      if (p.i >= objs.length) {
        if (p.loop) p.i = 0;
        else { p.playing = false; p.done = true; p.raf = 0; protoRefresh(); draw(); return; }
      }
      const nextStart = WB.connAt(objs[p.i], 0), d = Math.hypot(nextStart[0] - here[0], nextStart[1] - here[1]);
      if (d > 1.5) p.bridge = { a: here, b: nextStart, d, t: 0 };
    }
    draw(); protoRefresh(); p.raf = requestAnimationFrame(protoTick);
  }
  function drawPacket(ctx) {
    const p = protoState(), objs = protoObjs(), o = objs[p.i];
    if (!o || (!p.playing && !p.done)) return;
    const v = S.board.view;
    ctx.save();
    const pts = WB.connPts(o);
    ctx.strokeStyle = 'rgba(15,108,189,.30)'; ctx.lineWidth = 8 / v.z; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    for (let i = 0; i < p.trail.length; i++) { const a = (i + 1) / p.trail.length; ctx.globalAlpha = a * 0.45; ctx.fillStyle = '#0f6cbd'; ctx.beginPath(); ctx.arc(p.trail[i][0], p.trail[i][1], (5 * a) / v.z, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (p.bridge) {
      const br = p.bridge, k = Math.min(1, br.t);
      ctx.strokeStyle = 'rgba(15,108,189,.45)'; ctx.lineWidth = 2 / v.z; ctx.setLineDash([5 / v.z, 5 / v.z]);
      ctx.beginPath(); ctx.moveTo(br.a[0], br.a[1]); ctx.lineTo(br.b[0], br.b[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    const at = p.bridge
      ? [p.bridge.a[0] + (p.bridge.b[0] - p.bridge.a[0]) * Math.min(1, p.bridge.t), p.bridge.a[1] + (p.bridge.b[1] - p.bridge.a[1]) * Math.min(1, p.bridge.t)]
      : WB.connAt(o, Math.min(1, p.u));
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(at[0], at[1], 9 / v.z, 0, 7); ctx.fill();
    ctx.fillStyle = '#0f6cbd'; ctx.beginPath(); ctx.arc(at[0], at[1], 6.5 / v.z, 0, 7); ctx.fill();
    if (p.label) {
      ctx.font = 'bold ' + (13 / v.z) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      const tw = ctx.measureText(p.label).width, bx = at[0], by = at[1] - 13 / v.z;
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.roundRect(bx - tw / 2 - 6 / v.z, by - 17 / v.z, tw + 12 / v.z, 20 / v.z, 4 / v.z); ctx.fill();
      ctx.fillStyle = '#0f6cbd'; ctx.fillText(p.label, bx, by - 1 / v.z);
    }
    ctx.restore();
  }
  function protoPanel() {
    closeMenu();
    const old = $('#protoPanel'); if (old) old.remove();
    const p = protoState();
    const panel = h('div', { class: 'layerspanel framespanel', id: 'protoPanel', onpointerdown: (e) => e.stopPropagation() });
    const speedSel = h('select', { id: 'protoSpeed', style: 'height:28px;border:1px solid #d0d0d0;border-radius:4px;font:14px "Segoe UI",sans-serif', onchange: (e) => { p.speed = +e.target.value; } },
      [[60, 'Slow'], [140, 'Normal'], [320, 'Fast']].map(([v, l]) => h('option', { value: String(v), selected: p.speed === v }, l)));
    panel.append(
      h('div', { class: 'lphead' }, h('span', null, 'Protocol simulator'),
        h('button', { class: 'lpx', title: 'Close', 'aria-label': 'Close the protocol panel', html: IC.close, onclick: () => { protoStop(); panel.remove(); } })),
      h('div', { class: 'lplist' }, h('div', { class: 'lpempty', id: 'protoHelp' }, 'Select one or more connectors (arrows, lines, elbow connectors) in the order the packet should travel, then press Play. Glued ends and elbow routes are followed.')),
      h('div', { class: 'lprow', style: 'gap:8px;padding:6px 10px' }, h('span', { class: 'lpname' }, 'Packet label'),
        h('input', { id: 'protoLabel', value: p.label, style: 'flex:1;min-width:0;height:28px;border:1px solid #d0d0d0;border-radius:4px;padding:0 8px;font:14px "Segoe UI",sans-serif', oninput: (e) => { p.label = e.target.value; draw(); } })),
      h('div', { class: 'lprow', style: 'gap:8px;padding:6px 10px' }, h('span', { class: 'lpname' }, 'Speed'), speedSel,
        h('label', { class: 'lpcheck', style: 'margin-left:auto' }, h('input', { type: 'checkbox', id: 'protoLoop', checked: p.loop, onchange: (e) => { p.loop = e.target.checked; } }), 'Loop')),
      h('div', { class: 'lpfoot' },
        h('button', { class: 'btn', id: 'protoPlay', onclick: () => protoPlay() }, p.playing ? 'Pause' : 'Play'),
        h('button', { class: 'btn', id: 'protoRestart', onclick: () => protoRestart() }, 'Restart')),
      h('div', { class: 'lpfoot' }, h('span', { class: 'lpcheck', id: 'protoStatus' }, protoStatusText())));
    root.append(panel);
  }
  S.protoPanel = protoPanel; S.protoPlay = protoPlay; S.protoStop = protoStop; S.protoRestart = protoRestart; S.protoState = protoState;
  /* ---------- stickers ---------- */
  function addSticker(ch, sz) {
    if (blockNonEditableLayer()) return null;
    const c = center(), s = sz || 96, p = freeSpot(s, s, Math.round(c.x - s / 2), Math.round(c.y - s / 2));
    const o = { id: WB.uid(), t: 'sticker', char: ch, x: p.x, y: p.y, w: s, h: s, layer: S.board.activeLayer };
    S.board.objs.push(o); S.sel = [o]; commit(); renderChrome(); draw();
    return o;
  }
  function stickersPanel() {
    closeMenu();
    const old = $('#stickersPanel'); if (old) old.remove();
    const bg = h('div', { class: 'modal-bg', id: 'stickersPanel', onclick: (e) => { if (e.target === bg) bg.remove(); } });
    const groups = [];
    for (const st of WB.STICKERS) { let g = groups.find(x => x.name === st.group); if (!g) groups.push(g = { name: st.group, items: [] }); g.items.push(st); }
    const card = h('div', { class: 'modal', style: 'width:min(560px,92vw);max-height:80vh;overflow:auto' },
      h('h2', null, 'Stickers'),
      h('div', { style: 'margin:0 0 10px;color:#605e5c;font-size:13px' }, 'Click a sticker to drop it in the middle of the board, then drag a corner to resize it.'),
      ...groups.map(g => h('div', null,
        h('div', { style: 'font-weight:600;font-size:13px;margin:10px 0 4px' }, g.name),
        h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px' },
          g.items.map(st => h('button', { class: 'stk', 'data-sticker': st.id, title: st.name, 'aria-label': st.name, style: 'height:52px;border:1px solid #e0e0e0;border-radius:8px;background:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center', html: WB.stickerSVG(st.id, 30), onclick: () => { bg.remove(); addSticker(st.id); } }))))),
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, 'Close')));
    bg.append(card); root.append(bg);
  }
  S.stickersPanel = stickersPanel; S.addSticker = addSticker;
  function moreItems() {
    return [{ text: 'Insert image…', icon: IC.img, fn: () => $('#fileImage').click() }, { text: 'Insert document (PDF)…', icon: IC.doc, fn: () => $('#fileDoc').click() }, '-', { text: 'Templates…', icon: IC.tmpl, fn: () => templatesModal() }]
      
  }
  function toggleFlyout(kind, btn) {
    const was = S.flyout === kind; S.flyout = was ? null : kind; S.pending = null;
    if (S.tool !== 'select') { S.tool = 'select'; }
    renderChrome(); if (S.flyout) positionFlyout(btn);
    S.flyBtn = btn && btn.id; if (S.flyout && S.kbdNav) { const f = $('.flyout button'); if (f) f.focus(); }
  }
  document.addEventListener('keydown', (e) => { S.kbdNav = true; if (e.key === 'Escape' && stage) stage.querySelectorAll('.selpop').forEach(x => x.remove()); if (e.key === 'Escape') { const had = !!S.flyout, id = S.flyBtn; setTimeout(() => { if (had && !S.flyout && id) { const b = document.getElementById(id); if (b) b.focus(); } }, 0); } }, true);
  document.addEventListener('pointerdown', () => { S.kbdNav = false; }, true);
  function positionFlyout(btn) {
    const f = $('.flyout'); if (!f) return; const sr = stage.getBoundingClientRect(), br = btn.getBoundingClientRect();
    f.style.left = f.classList.contains('webfly') ? Math.round((sr.width - f.offsetWidth) / 2) + 'px' : Math.max(6, Math.min(sr.width - f.offsetWidth - 6, br.left - sr.left + br.width / 2 - f.offsetWidth / 2)) + 'px';
  }
  function flyoutEl() {
    const f = h('div', { class: 'flyout', id: 'flyout' });
    const pick = (pd) => () => { if (pd.t === 'note') S.lastNote = pd.color; S.pending = pd; S.flyout = null; renderChrome(); };
    if (S.flyout === 'note') {
      f.classList.add('webfly', 'nt');
      const last = S.lastNote || WB.NOTE_COLORS[0];
      const cl = h('button', { class: 'flyx', title: 'Close panel', 'aria-label': 'Close panel', html: IC.close, onclick: () => { S.flyout = null; renderChrome(); } });
      f.append(h('div', { class: 'fgrid wn1' },
        h('button', { 'data-color': last, title: 'Add a note with previously selected note color', 'aria-label': 'Add a note with previously selected note color', html: window.WEB_NOTEBTN.last, onclick: pick({ t: 'note', color: last }) }),
        h('button', { 'data-grid': last, title: 'Add Note Grid', 'aria-label': 'Add Note Grid', html: window.WEB_NOTEBTN.grid, onclick: () => { S.flyout = null; addObjs(noteGrid(2, 3, last)); } })),
        h('div', { class: 'fsep' }),
        h('div', { class: 'fgrid wn2' }, window.WEB_NOTES.map(n => h('button', { 'data-color': n.c, title: 'Add ' + n.l + ' note', 'aria-label': 'Add ' + n.l + ' note', html: n.svg, onclick: pick({ t: 'note', color: n.c }) }))), cl);
    } else if (S.flyout === 'react') {
      f.classList.add('webfly');
      const cl = h('button', { class: 'flyx', title: 'Close panel', 'aria-label': 'Close panel', html: IC.close, onclick: () => { S.flyout = null; renderChrome(); } });
      f.append(h('div', { class: 'fgrid wr' }, window.WEB_REACT.map(r => h('button', { 'data-emoji': r.e, title: 'Add ' + r.l + ' reaction', 'aria-label': 'Add ' + r.l + ' reaction', html: '<img alt="" draggable="false" src="' + r.u + '">', onclick: pick({ t: 'react', emoji: r.e }) }))), cl);
    } else if (S.flyout === 'shape') {
      f.classList.add('webfly', 'shp');
      const SB = window.WEB_SHAPEBTN, mk = (k, lab) => h('button', { 'data-shape': k, title: 'Add ' + lab, 'aria-label': 'Add ' + lab, html: SB['Add ' + lab] || shapeIcon(k), onclick: pick({ t: 'shape', kind: k }) });
      const cl = h('button', { class: 'flyx', title: 'Close panel', 'aria-label': 'Close panel', html: IC.close, onclick: () => { S.flyout = null; renderChrome(); } });
      f.append(h('div', { class: 'fgrid ws' }, [['rect', 'rectangle'], ['ellipse', 'oval'], ['triangle', 'triangle'], ['pentagon', 'pentagon'], ['rarrow', 'block arrow'], ['para', 'parallelogram'], ['diamond', 'diamond'], ['round', 'tube']].map(x => mk(x[0], x[1]))),
        h('div', { class: 'fsep' }), h('div', { class: 'fgrid wl' }, [['arrow', 'straight connector'], ['line', 'line'], ['elbow', 'Elbow connector']].map(x => mk(x[0], x[1]))), cl);
    }
    return f;
  }

  function renderChrome() {
    if (!stage) return;
    stage.querySelectorAll('.flyout,.inkbar,.inkpop,.selbar').forEach(e => e.remove());
    renderMain();
    if (inkMode()) stage.append(inkBar());
    if (S.flyout) { stage.append(flyoutEl()); const b = $(S.flyout === 'note' ? '#tNote' : S.flyout === 'react' ? '#tReact' : '#tShape'); b && positionFlyout(b); }
    canvas.className = S.pending ? 'place' : (S.tool === 'pan') ? 'pan' : isInk() || S.tool === 'lasso' || S.tool === 'laser' ? 'draw' : S.tool === 'erase' ? 'erase' : '';
    if (S.tool !== 'erase' && S.eraserAt) { S.eraserAt = null; draw(); } /* the eraser ring goes the moment any other tool or item is chosen */
    selBar(); updateHist();
  }
  /* Tooltip text in the web's wording ("Pen: Black, Thickness: 3"), built from our own current colour and level. The web also appends shortcuts (Alt+W+1..3, Alt+I); ours only has Alt+W, so none are shown. */
  function penTitle(p) {
    const tbl = p.hl ? WB.HL_LEVELS : WB.PEN_LEVELS; let lvl = 1, bd = 1e9; tbl.forEach((x, k) => { if (Math.abs(x - p.w) < bd) { bd = Math.abs(x - p.w); lvl = k + 1; } });
    const names = { '#1f1f1f': 'Black', '#e81123': 'Red', galaxy: 'Galaxy', '#10a89a': 'Teal' };
    return (p.hl ? 'Highlighter: ' : 'Pen: ') + (names[p.color] || p.color) + ', Thickness: ' + lvl;
  }
  function inkBar() {
    const bar = h('div', { class: 'inkbar', id: 'inkbar' });
    S.inks.forEach((p, i) => {
      const sel = S.tool === 'ink' + i;
      bar.append(h('button', { class: 'tb' + (sel ? ' sel' : ''), id: 'ink' + i, title: penTitle(p), html: penSvg(p), onclick: (ev) => {
        if (S.tool === 'ink' + i) { S.popup === i ? closePopup() : openPopup(ev.currentTarget, i); } else { S.inkIdx = i; S.tool = 'ink' + i; closePopup(); renderChrome(); }
      } }));
    });
    const tool = (id, name, cls, art, fn, sel) => bar.append(h('button', { class: 'tb' + (cls ? ' ' + cls : '') + (sel ? ' sel' : ''), id, title: name, html: art, onclick: fn }));
    tool('inkLaser', 'Laser pointer: Red, Alt+L', '', penSvg({ kind: 'laser', id: 'l' }), () => { S.tool = 'laser'; closePopup(); renderChrome(); }, S.tool === 'laser');
    tool('inkErase', 'Eraser, Alt+X', '', penSvg({ kind: 'eraser', id: 'e' }), (ev) => { if (S.tool === 'erase') { eraseMenu(ev.currentTarget); return; } S.tool = 'erase'; closePopup(); renderChrome(); }, S.tool === 'erase');
    tool('inkRuler', 'Ruler, Alt+R', '', penSvg({ kind: 'ruler', id: 'r' }), () => { toggleRuler(); renderChrome(); }, !!S.ruler);
    tool('inkLasso', 'Lasso select, Alt+Q', 'ic', lassoSvg(), () => { S.tool = 'lasso'; closePopup(); renderChrome(); }, S.tool === 'lasso');
    tool('inkClose', 'Exit ink mode', 'ic', IC.close, () => setTool('select'), false);
    return bar;
  }
  function toggleRuler() { if (S.ruler) { S.ruler = null; } else { const c = center(); S.ruler = { x: c.x, y: c.y, a: Math.PI / 4, len: 4410 / S.board.view.z, h: 122 / S.board.view.z }; } draw(); }
  /* web eraser menu: "Erase partial stroke" (default, checked) / "Erase entire stroke"; 180x80 menu above the eraser button (measured 2026-11-25) */
  const ERASE_R = [6, 9, 12, 16, 20, 26, 32, 40, 50, 64]; /* eraser radius in screen px for sizes 1..10; size 3 (12 px) was the only size before */
  const eraseR = () => ERASE_R[(S.eraseLvl || 3) - 1];
  function eraseMenu(anchor) {
    const old = document.getElementById('eraseMenu'); if (old) { old.remove(); const o2 = document.getElementById('eraseSizePanel'); o2 && o2.remove(); return; }
    const r = anchor.getBoundingClientRect(), mk = (mode, txt) => h('button', { class: 'emi' + (S.eraseMode === mode ? ' on' : ''), 'data-mode': mode, onclick: () => { S.eraseMode = mode; m.remove(); const sp0 = document.getElementById('eraseSizePanel'); sp0 && sp0.remove(); renderChrome(); } }, h('span', { class: 'emck' }, S.eraseMode === mode ? '\u2713' : ''), txt);
    S.eraseMode = S.eraseMode || 'partial';
    const m = h('div', { class: 'erasemenu', id: 'eraseMenu' }, mk('partial', 'Erase partial stroke'), mk('entire', 'Erase entire stroke'));
    document.body.append(m); m.style.left = (r.left + r.width / 2 - 90) + 'px'; m.style.top = (r.top - 80) + 'px';
    /* size control like the pen's thickness slider, a separate panel above the (unchanged 180x80) menu */
    const sv = h('span', { class: 'val', id: 'eraseSizeVal' }, String(S.eraseLvl || 3));
    const sS = slider({ min: 1, max: 10, value: S.eraseLvl || 3, color: '#555555', onChange: (v) => { S.eraseLvl = v; sv.textContent = v; draw(); } }); sS.id = 'eraseSize';
    const sp = h('div', { class: 'erasesize', id: 'eraseSizePanel' }, h('span', { class: 'lbl' }, 'Eraser size'), sS, sv);
    document.body.append(sp); sp.style.left = (r.left + r.width / 2 - 90) + 'px'; sp.style.top = (r.top - 80 - 8 - sp.offsetHeight) + 'px';
    const off = (e) => { if (!m.contains(e.target) && !sp.contains(e.target)) { m.remove(); sp.remove(); document.removeEventListener('pointerdown', off, true); } }; setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  }
  function closePopup() { S.popup = null; stage && stage.querySelectorAll('.inkpop').forEach(e => e.remove()); }
  const cssColor = (c) => (c === 'rainbow' || c === 'galaxy') && window.WEB_TEX ? `url(${window.WEB_TEX[c]}) center/cover` : c === 'rainbow' ? 'conic-gradient(from 200deg,#e81123,#ffa917,#ffd62e,#7fc31c,#0063b1,#9054c0,#e81123)' : c === 'galaxy' ? 'linear-gradient(135deg,#7b4ac6,#3a8fb7 55%,#9ad1c9)' : c;
  const solid = (c) => c === 'rainbow' ? '#d4147f' : c === 'galaxy' ? '#5c6fc6' : c;
  function slider(opts) {
    const el = h('div', { class: 'slider' + (opts.alpha ? ' alpha' : ''), style: `--c:${opts.color}` }, h('div', { class: 'track', style: opts.alpha ? '' : `background:linear-gradient(90deg,${opts.color}55,${opts.color})` }), h('div', { class: 'thumb' }));
    const thumb = el.lastChild, set = (v) => { thumb.style.left = ((v - opts.min) / (opts.max - opts.min) * 100) + '%'; };
    set(opts.value);
    const move = (e) => { const r = el.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); const v = Math.round(opts.min + f * (opts.max - opts.min)); set(v); opts.onChange(v); };
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (_) {} move(e); el._d = true; });
    el.addEventListener('pointermove', (e) => { if (el._d) move(e); }); el.addEventListener('pointerup', () => { el._d = false; });
    el.setValue = set; return el;
  }
  function openPopup(anchor, i) {
    closePopup(); S.popup = i; const p = S.inks[i];
    const pop = h('div', { class: 'inkpop', id: 'inkpop' });
    const sc = solid(p.color);
    const wv = h('span', { class: 'val', id: 'inkWVal' }, String(p.w));
    const tbl = p.hl ? WB.HL_LEVELS : WB.PEN_LEVELS; let lvl = 1, bd = 1e9; tbl.forEach((x, k) => { if (Math.abs(x - p.w) < bd) { bd = Math.abs(x - p.w); lvl = k + 1; } });
    wv.textContent = String(lvl);
    const wS = slider({ min: 1, max: 10, value: lvl, color: sc, onChange: (v) => { p.w = (p.hl ? WB.HL_LEVELS : WB.PEN_LEVELS)[v - 1]; wv.textContent = v; } }); wS.id = 'inkW';
    const prev = h('span', { class: 'strokeprev', html: `<svg width="166" height="50" fill="${solid(p.color)}" stroke="#E0E0E0" stroke-width="1" focusable="false"><path d="M 17.225,20.625 a1,1 0 0,1 0,-1.25"/><polygon points="17.225,20.625 17.225,19.375 146.9,17.5 146.9,22.5"/><path d="M 146.85,22.5 a1,1 0 0,0 0,-5"/></svg>` });
    const av = h('input', { class: 'num', id: 'inkAVal', value: String(p.alpha), onkeydown: (e) => { e.stopPropagation(); }, onchange: (e) => { const v = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)); p.alpha = v; e.target.value = v; aS.setValue(v); } });
    const aS = slider({ min: 0, max: 100, value: p.alpha, color: sc, alpha: true, onChange: (v) => { p.alpha = v; av.value = v; } }); aS.id = 'inkA';
    pop.append(h('div', { class: 'slrow wrow' }, prev, wS, wv), ...(p.hl ? [] : [h('div', { class: 'slrow arow' }, h('span', { class: 'alphaprev', style: `background-image:linear-gradient(to right,transparent,${sc}),var(--checker)` }), aS, av)]));
    const reopen = () => { renderChrome(); openPopup($('#ink' + i), i); };
    const choose = (c, fav) => { p.color = c; if (fav) { S.favs = [c].concat(S.favs.filter(x => x !== c)).slice(0, 3); } reopen(); };
    const dot = (c, fav) => h('button', { class: 'cdot' + (p.color === c ? ' sel' : ''), 'data-color': c, title: c, style: `background:${cssColor(c)}`, onclick: () => choose(c, true) });
    const picker = h('input', { type: 'color', style: 'position:absolute;opacity:0;pointer-events:none;width:0;height:0', onchange: (e) => choose(e.target.value, true) });
    pop.append(h('div', { class: 'cgrid fav' }, h('button', { class: 'cdot add', id: 'inkAddColor', title: 'Custom color', html: '<svg viewBox="7 7 25 25" width="24" height="24" fill="none"><circle cx="19.5" cy="19.5" r="12" stroke="#000" stroke-dasharray="2 2"/><path d="M20 15.5a.5.5 0 00-1 0V19h-3.5a.5.5 0 000 1H19v3.5a.5.5 0 001 0V20h3.5a.5.5 0 000-1H20v-3.5z" fill="#000"/></svg>', onclick: () => picker.click() }), ...S.favs.map(c => dot(c))), picker, h('div', { class: 'pophr' }),
      h('div', { class: 'cgrid' }, (p.hl ? S.HL_PALETTE : S.PALETTE).map(c => dot(c))), h('div', { class: 'pophr' }));
    if (!p.hl) {
      const ar = (n, id, title, art) => h('button', { class: p.arrow === n ? 'sel' : '', id, title, html: art, onclick: () => { p.arrow = n; reopen(); } });
      pop.append(h('div', { class: 'arrowrow' },
        ar(0, 'arrow0', 'No arrow', window.WEB_ARROWS[0]),
        ar(1, 'arrow1', 'Single arrow (Alt+A)', window.WEB_ARROWS[1]),
        ar(2, 'arrow2', 'Double arrow (Alt+Shift+A)', window.WEB_ARROWS[2])));
    }
    stage.append(pop);
    const sr = stage.getBoundingClientRect(), ar2 = anchor.getBoundingClientRect(), bar = $('#inkbar').getBoundingClientRect();
    pop.style.left = Math.max(6, Math.min(sr.width - pop.offsetWidth - 6, ar2.left - sr.left + ar2.width / 2 - pop.offsetWidth / 2)) + 'px'; pop.style.bottom = (sr.bottom - bar.top + 0) + 'px';
  }

  /* ---------- placing & objects ---------- */
  const center = () => ({ x: (W / 2 - S.board.view.x) / S.board.view.z, y: (H / 2 - S.board.view.y) / S.board.view.z });
  /* something dropped in the middle of the view should not land exactly on top of the last one: a second sticker used to sit on the
     first with nothing to show for it. Step right and down until the new box is clear of what is already on the board. */
  function freeSpot(w, h, x, y) {
    const boxes = S.board.objs.map(o => { try { return WB.bbox(o); } catch (e) { return null; } }).filter(b => b && b.w > 0 && b.h > 0);
    const hits = (a) => boxes.some(b => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y);
    /* walk a grid of positions outward from the middle of the view, so a run of inserts makes a tidy row and then a new row, and never
       walks off the screen */
    const v = S.board.view, vx2 = -v.x / v.z + W / v.z, vy2 = -v.y / v.z + H / v.z;
    const stepX = Math.max(24, w + 24), stepY = Math.max(24, h + 24);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const px = Math.round(x + c * stepX), py = Math.round(y + r * stepY);
      if (px + w > vx2 || py + h > vy2) continue;
      if (!hits({ x: px, y: py, w, h })) return { x: px, y: py };
    }
    return { x: Math.round(x), y: Math.round(y) };
  }
  function makeObj(pd, x, y) {
    switch (pd.t) {
      case 'note': return { id: WB.uid(), t: 'note', x: x - 152, y: y - 152, w: 305, h: 305, color: pd.color, text: '' };
      case 'text': return { id: WB.uid(), t: 'text', x: x + 1, y: y - 36 /* web: top-left sat at click +1,-36 world units (measured at 100%: -36 px, at 57%: -20 px, so world-constant) */, w: 400, size: 32, color: '#201f1e', text: '' };
      case 'shape': if (WB.LINES.includes(pd.kind)) return { id: WB.uid(), t: 'shape', kind: pd.kind, x: x - 100, y: pd.kind === 'elbow' ? y - 40 : y, w: 200, h: pd.kind === 'elbow' ? 80 : 0, stroke: '#1f1f1f' };
        return { id: WB.uid(), t: 'shape', kind: pd.kind, x: x - 80, y: y - 80, w: 160, h: 160, fill: '#99c9ef', text: '' }; /* web (2026-11-25): a plain click with a closed shape armed places a 160 x 160 shape centred on the click */
      case 'react': return { id: WB.uid(), t: 'react', emoji: pd.emoji, x: x - 32, y: y - 32, size: 64 };
      case 'comment': return { id: WB.uid(), t: 'comment', x: x - 16, y: y - 16, w: 34, h: 34, text: '' };
    }
  }
  function placeAt(x, y) {
    const pd = S.pending; S.pending = null; const o = makeObj(pd, x, y); o.layer = S.board.activeLayer; S.board.objs.push(o); S.sel = [o]; commit(); renderChrome(); draw();
    if (o.t === 'text' || o.t === 'comment') editText(o);
  }
  function addObjs(list) {
    if (blockNonEditableLayer()) return;
    const c = center(); let b = null;
    for (const o of list) { const q = WB.bbox(o); b = b ? { x: Math.min(b.x, q.x), y: Math.min(b.y, q.y), x2: Math.max(b.x2, q.x + q.w), y2: Math.max(b.y2, q.y + q.h) } : { x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }; }
    const dx = c.x - (b.x + b.x2) / 2, dy = c.y - (b.y + b.y2) / 2;
    /* a single object from a template or a panel steps clear of what is already there; a whole template keeps its own layout */
    let ex = 0, ey = 0;
    if (list.length === 1) { const one = list[0]; WB.translate(one, dx, dy); const q = WB.bbox(one), sp = freeSpot(q.w, q.h, q.x, q.y); ex = sp.x - q.x; ey = sp.y - q.y; WB.translate(one, -dx, -dy); }
    const idm = {}; for (const o of list) { WB.translate(o, dx + ex, dy + ey); const nid = WB.uid(); if (o.id) idm[o.id] = nid; o.id = nid; o.layer = S.board.activeLayer; S.board.objs.push(o); }
    for (const o of list) { if (o.a1 && idm[o.a1]) o.a1 = idm[o.a1]; if (o.a2 && idm[o.a2]) o.a2 = idm[o.a2]; }
    S.sel = list.length === 1 ? list : []; S.panel = null; S.subpanel = null; commit(); renderChrome(); draw();
  }
  S.addObjs = addObjs; WB.state = S;
  const note = (x, y, color, text, w, h2) => ({ t: 'note', x, y, w: w || 130, h: h2 || 130, color, text: text || '' });
  const label = (x, y, text, size, w) => ({ t: 'text', x, y, w: w || 300, size: size || 24, color: '#201f1e', text });
  function noteGrid(r, c, color) { const a = []; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) a.push(note(j * 146, i * 146, color)); return a; }
  const TEMPLATES = {
    'Kanban': () => { const cols = [['To do', '#ffc78a'], ['In progress', '#a8d8ff'], ['Done', '#b8e6a0']]; const a = []; cols.forEach(([n, col], i) => { a.push({ t: 'shape', kind: 'rect', x: i * 330, y: 0, w: 310, h: 46, fill: col, stroke: 'rgba(0,0,0,.2)', text: n }); a.push({ t: 'shape', kind: 'rect', x: i * 330, y: 56, w: 310, h: 460, fill: '#ececec', stroke: 'rgba(0,0,0,.12)', text: '' }); a.push(note(i * 330 + 20, 76, col, '', 130, 130)); }); return a; },
    'Brainstorm': () => { const a = [label(0, 0, 'Brainstorm', 32, 400), label(0, 48, 'What is the problem? Write every idea on a note.', 18, 520)]; return a.concat(noteGrid(2, 4, '#fff08a').map(o => { o.y += 100; return o; })); },
    'SWOT': () => { const q = [['Strengths', '#b8e6a0', 0, 0], ['Weaknesses', '#ffb3c7', 1, 0], ['Opportunities', '#a8d8ff', 0, 1], ['Threats', '#ffc78a', 1, 1]]; return q.map(([n, col, i, j]) => ({ t: 'shape', kind: 'rect', x: i * 340, y: j * 260, w: 330, h: 250, fill: col, stroke: 'rgba(0,0,0,.15)', text: n })); },
    'K-W-L chart': () => ['Know', 'Want to know', 'Learned'].flatMap((n, i) => [{ t: 'shape', kind: 'rect', x: i * 300, y: 0, w: 290, h: 44, fill: '#4f6bed', stroke: 'rgba(0,0,0,.2)', text: n }, { t: 'shape', kind: 'rect', x: i * 300, y: 50, w: 290, h: 420, fill: '#f1f1f1', stroke: 'rgba(0,0,0,.15)', text: '' }]),
    'Weekly planner': () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].flatMap((n, i) => [{ t: 'shape', kind: 'rect', x: i * 230, y: 0, w: 220, h: 40, fill: '#0f6cbd', stroke: 'rgba(0,0,0,.2)', text: n }, { t: 'shape', kind: 'rect', x: i * 230, y: 46, w: 220, h: 360, fill: '#f4f4f4', stroke: 'rgba(0,0,0,.15)', text: '' }])
  };
  const box = (x, y, w, h2, fill, text, kind) => ({ t: 'shape', kind: kind || 'rect', x, y, w, h: h2, fill, stroke: 'rgba(0,0,0,.18)', text: text || '' });
  const arrowLn = (x, y, dx, dy) => ({ t: 'shape', kind: 'arrow', x, y, w: dx, h: dy, stroke: '#2b2b2b' });
  const colsT = (names, colors, w, hh) => names.flatMap((n, i) => [box(i * (w + 14), 0, w, 44, colors[i % colors.length], n), box(i * (w + 14), 50, w, hh, '#f1f1f1', '')]);
  const CATS = {
    'Brainstorming': { 'Brainstorm': TEMPLATES['Brainstorm'], 'Mind map': () => { const a = [box(-90, -45, 180, 90, '#4f6bed', 'Main idea', 'ellipse')]; [[-340, -200], [200, -200], [-340, 120], [200, 120]].forEach(([x, y], i) => { a.push(box(x, y, 150, 80, ['#ffc78a', '#b8e6a0', '#a8d8ff', '#ffb3c7'][i], 'Idea ' + (i + 1), 'round')); a.push(arrowLn(x < 0 ? x + 150 : x, y + 40 < 0 ? y + 60 : y + 20, x < 0 ? -90 - (x + 150) : 90 - x, (x < 0 ? 0 : 0) + (y < 0 ? 0 : 0) + (y < 0 ? 25 : -25))); }); return a; } },
    'Problem solving': { '5 Whys': () => Array.from({ length: 5 }, (_, i) => box(0, i * 110, 360, 80, i ? '#fff7d6' : '#ffc78a', i ? 'Why? ' + i : 'Problem')).flatMap((b, i, arr) => i < 4 ? [b, arrowLn(180, i * 110 + 82, 0, 26)] : [b]), 'Problem statement': () => [label(0, 0, 'Problem statement', 30, 500), box(0, 50, 500, 120, '#ffc78a', 'What is happening?'), box(0, 190, 240, 220, '#fff7d6', 'Causes'), box(260, 190, 240, 220, '#b8e6a0', 'Possible fixes')] },
    'Design and research': { 'Empathy map': () => [box(-160, -110, 320, 220, '#e9e3ff', 'Says / Thinks / Feels / Does', 'ellipse')].concat([[-480, -300, 'Says'], [60, -300, 'Thinks'], [-480, 130, 'Feels'], [60, 130, 'Does']].map(([x, y, n]) => box(x, y, 420, 170, '#f7f7f7', n))), 'User journey': () => colsT(['Aware', 'Consider', 'Decide', 'Use', 'Share'], ['#a8d8ff', '#b8e6a0', '#fff08a', '#ffc78a', '#ffb3c7'], 200, 380) },
    'Strategy': { 'SWOT': TEMPLATES['SWOT'], 'Priority matrix': () => [box(0, 0, 330, 250, '#b8e6a0', 'Quick wins'), box(340, 0, 330, 250, '#fff08a', 'Big bets'), box(0, 260, 330, 250, '#f1f1f1', 'Fill-ins'), box(340, 260, 330, 250, '#ffb3c7', 'Avoid'), label(0, -40, 'Effort  →      (impact ↑)', 20, 400)] },
    'Project planning': { 'Kanban': TEMPLATES['Kanban'], 'Weekly planner': TEMPLATES['Weekly planner'] },
    'Games': { 'Two truths, one lie': () => [label(0, 0, 'Two truths, one lie', 32, 600), note(0, 60, '#fff08a', 'Statement 1', 180, 180), note(200, 60, '#a8d8ff', 'Statement 2', 180, 180), note(400, 60, '#ffb3c7', 'Statement 3', 180, 180)], 'Tic-tac-toe': () => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => box(j * 130, i * 130, 120, 120, '#f7f7f7', ''))) },
    'Retrospectives': { 'Start, stop, continue': () => colsT(['Start', 'Stop', 'Continue'], ['#b8e6a0', '#ffb3c7', '#a8d8ff'], 300, 420), 'Mad, sad, glad': () => colsT(['Mad', 'Sad', 'Glad'], ['#ffb3c7', '#a8d8ff', '#fff08a'], 300, 420) },
    'Workshops': { 'Agenda': () => [label(0, 0, 'Agenda', 34, 500)].concat(['10:00  Welcome', '10:15  Goals', '10:45  Group work', '11:30  Share back', '12:00  Next steps'].map((t, i) => label(0, 60 + i * 46, t, 24, 500))), 'Parking lot': () => [box(0, 0, 420, 50, '#4f6bed', 'Parking lot'), box(0, 56, 420, 380, '#f1f1f1', ''), note(20, 76, '#fff08a', '', 130, 130)] },
    'Learning': { 'K-W-L chart': TEMPLATES['K-W-L chart'], 'Compare and contrast': () => [box(-260, -150, 360, 300, 'rgba(79,143,247,.45)', 'A', 'ellipse'), box(-100, -150, 360, 300, 'rgba(255,185,0,.45)', 'B', 'ellipse'), label(-110, 190, 'Alike (overlap) / different (sides)', 20, 360)] }
  };
  /* Computer science and networks templates. Labels are bilingual (English / Arabic) so they read on an Arabic-first board. */
  CATS['Computer science'] = {
    'Flowchart': () => { const c = 200, a = [box(c - 90, 0, 180, 60, '#b8e6a0', 'Start / ابدأ', 'round'), arrowLn(c, 62, 0, 38), box(c - 110, 100, 220, 70, '#a8d8ff', 'Process / عملية'), arrowLn(c, 172, 0, 38), box(c - 130, 210, 260, 130, '#fff08a', 'Condition? / شرط؟', 'diamond'), arrowLn(c, 342, 0, 38), box(c - 110, 380, 220, 70, '#a8d8ff', 'Process / عملية'), arrowLn(c, 452, 0, 38), box(c - 90, 490, 180, 60, '#ffb3c7', 'End / نهاية', 'round'), arrowLn(c + 132, 275, 150, 0), box(c + 284, 245, 190, 60, '#ffc78a', 'No / لا')]; return a; },
    'OSI model': () => ['Application / التطبيق', 'Presentation / العرض', 'Session / الجلسة', 'Transport / النقل', 'Network / الشبكة', 'Data link / ربط البيانات', 'Physical / الفيزيائية'].map((n, i) => box(0, i * 70, 420, 62, ['#ffb3c7', '#ffc78a', '#fff08a', '#b8e6a0', '#a8d8ff', '#c9b8ff', '#d9d9d9'][i], (7 - i) + '  ' + n)).concat([label(0, -44, 'OSI model / نموذج OSI', 26, 420)]),
    'TCP/IP vs OSI': () => { const L = [['Application / التطبيق', 0, 3, '#ffb3c7'], ['Transport / النقل', 3, 1, '#b8e6a0'], ['Internet / الإنترنت', 4, 1, '#a8d8ff'], ['Link / الوصلة', 5, 2, '#d9d9d9']], O = ['Application', 'Presentation', 'Session', 'Transport', 'Network', 'Data link', 'Physical'], a = [label(0, -44, 'OSI', 24, 200), label(260, -44, 'TCP/IP', 24, 260)]; O.forEach((n, i) => a.push(box(0, i * 60, 200, 54, '#f1f1f1', n))); L.forEach(([n, s, k, col]) => a.push(box(260, s * 60, 260, k * 60 - 6, col, n))); return a; },
    'Scheduling Gantt': () => { const a = [label(-20, -40, 'Gantt chart / مخطط جانت', 24, 400)], W = 56; for (let t = 0; t <= 12; t++) a.push(label(150 + t * W - 16, -2, String(t), 18, 70)); ['P1', 'P2', 'P3', 'P4'].forEach((p, i) => { a.push(box(0, 36 + i * 60, 130, 50, '#4f6bed', p)); a.push(box(150, 36 + i * 60, 12 * W, 50, '#f4f4f4', '')); }); a.push(box(150, 36, 3 * W, 50, '#b8e6a0', ''), box(150 + 3 * W, 96, 4 * W, 50, '#a8d8ff', ''), box(150 + 7 * W, 156, 2 * W, 50, '#ffc78a', ''), box(150 + 9 * W, 216, 3 * W, 50, '#ffb3c7', '')); return a; },
    'Truth table': () => { const H = ['A', 'B', 'AND', 'OR', 'XOR'], rows = [[0, 0], [0, 1], [1, 0], [1, 1]], a = [label(0, -44, 'Truth table / جدول الحقيقة', 24, 420)]; H.forEach((n, j) => a.push(box(j * 84, 0, 80, 46, '#4f6bed', n))); rows.forEach(([p, q], i) => [p, q, p & q, p | q, p ^ q].forEach((v, j) => a.push(box(j * 84, 52 + i * 52, 80, 46, j < 2 ? '#f1f1f1' : (v ? '#b8e6a0' : '#ffffff'), String(v))))); return a; },
    'Logic circuit grid': () => { const a = [label(0, -44, 'Logic gates / البوابات المنطقية', 24, 460)]; ['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR'].forEach((g, i) => { const x = (i % 3) * 300, y = Math.floor(i / 3) * 190; a.push(box(x, y + (g === 'NOT' ? 47 : 10), 70, 36, '#f1f1f1', 'A'), arrowLn(x + 72, y + (g === 'NOT' ? 65 : 28), 56, 0));
    if (g !== 'NOT') a.push(box(x, y + 80, 70, 36, '#f1f1f1', 'B'), arrowLn(x + 72, y + 98, 56, 0));
    a.push( box(x + 130, y + 20, 80, 90, '#a8d8ff', g, 'round'), arrowLn(x + 212, y + 65, 56, 0)); }); return a; }
  };
  S.CATS = CATS; S.TEMPLATES = TEMPLATES;
  /* Templates dialog laid out like the web dialog (870x600, search, left list, 3-column cards with a thumbnail, name footer and a hover overlay).
     Thumbnails are drawn here from each template's own objects (original artwork, not copied from the web). Layout numbers measured on the web 2026-11-25. */
  const EXTRA = {
    'Note pack - yellow': { isNew: true, make: () => noteGrid(5, 6, '#ffe6a1') },
    'Affinity diagram': { make: () => colsT(['Ideas', 'Group A', 'Group B', 'Group C'], ['#fccd7a', '#cbe799', '#99d9ef', '#ed99c9'], 220, 420) },
    'Daily stand-up': { make: () => colsT(['Yesterday', 'Today', 'Blockers'], ['#fccd7a', '#99d9ef', '#f18992'], 300, 420) },
    'Dot voting': { isNew: true, make: () => ['#f18992', '#fccd7a', '#9fb0fa', '#ed99c9'].flatMap((c, j) => [0, 1, 2, 3].map(i => box(i * 70, j * 70, 50, 50, c, '', 'ellipse'))) }
  };
  const REC = ['Note pack - yellow', 'Affinity diagram', 'Brainstorm', 'Daily stand-up', 'SWOT', 'Priority matrix', 'Kanban', 'Dot voting', 'Start, stop, continue'];
  const lookupT = (k) => { if (EXTRA[k]) return EXTRA[k].make; for (const c of Object.keys(CATS)) if (CATS[c][k]) return CATS[c][k]; return null; };
  function thumbOf(objs, W2, H2) {
    const cv = document.createElement('canvas'); cv.width = W2 * 2; cv.height = H2 * 2; cv.style.cssText = 'width:' + W2 + 'px;height:' + H2 + 'px'; const c = cv.getContext('2d');
    const bs = objs.map(o => WB.bbox(o)); if (!bs.length) return cv;
    const x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), x1 = Math.max(...bs.map(b => b.x + b.w)), y1 = Math.max(...bs.map(b => b.y + b.h));
    const k = Math.min((W2 * 2 - 40) / Math.max(1, x1 - x0), (H2 * 2 - 24) / Math.max(1, y1 - y0)); const ox = (W2 * 2 - (x1 - x0) * k) / 2 - x0 * k, oy = (H2 * 2 - (y1 - y0) * k) / 2 - y0 * k;
    objs.forEach((o, i) => { const b = bs[i]; const x = b.x * k + ox, y = b.y * k + oy, w = Math.max(2, b.w * k), hh = Math.max(2, b.h * k);
      if (o.t === 'note') { c.fillStyle = WB.noteGrad(o.color, 0) || '#ffe6a1'; c.fillRect(x, y, w, hh); }
      else if (o.t === 'shape') { c.fillStyle = o.fill || '#ddd'; c.beginPath(); if (o.kind === 'ellipse') c.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, 7); else c.roundRect(x, y, w, hh, 3); c.fill(); }
      else { c.fillStyle = '#c8c8c8'; c.fillRect(x, y + hh * .3, w * .6, Math.max(2, hh * .3)); } });
    return cv;
  }
  function templatesModal(startCat) {
    const bg = h('div', { class: 'modal-bg', id: 'tmplModal', onclick: (e) => { if (e.target === bg) bg.remove(); } });
    const mine = () => (S.data.settings.myTemplates = S.data.settings.myTemplates || []);
    const NAV_ICON = (n) => '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#242424" stroke-width="1.1" stroke-linejoin="round">' + [
      '<path d="M8 1.5l1.3 3.2 3.2 1.3-3.2 1.3L8 10.500 6.700 7.300 3.500 6l3.200-1.300z"/>', '<rect x="2" y="3" width="12" height="10" rx="1.500"/><path d="M2 6h12M5 9h6"/>', '<circle cx="6" cy="6" r="2"/><circle cx="11" cy="7" r="1.500"/><path d="M2.500 13c0-2.500 7-2.500 7 0M10 12.500c0-1.500 4-1.500 4 0"/>',
      '<path d="M6 12h4M6.500 14h3M8 2a4 4 0 0 0-2 7.500V11h4V9.500A4 4 0 0 0 8 2z"/>', '<path d="M6 2h4v2l2 1v3l-2 1v2H6v-2L4 8V5l2-1z"/>', '<circle cx="7" cy="7" r="4.500"/><path d="M10.500 10.500L14 14"/>', '<path d="M2 13l4-5 3 2 5-7"/>', '<rect x="2" y="3" width="12" height="11" rx="1.500"/><path d="M2 6.500h12M5 2v2M11 2v2"/>',
      '<path d="M4 11a3 3 0 1 1 1-5.800 3.500 3.500 0 0 1 6.500 1A2.500 2.500 0 0 1 11 11z"/>', '<path d="M5 2h6v4a3 3 0 0 1-6 0zM8 9v3M5.500 14h5"/>', '<path d="M10.500 2.500l3 3-8 8H2.500v-3z"/>', '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12"/>'][n % 12] + '</svg>';
    const navItems = [['Recommended', 0], ['My templates', 1], ['Shared with me', 2], '-'].concat(Object.keys(CATS).map((k, i) => [k, 3 + i]));
    const cdefs = {}; let cat = startCat || 'Recommended', q = '';
    const body = h('div', { class: 'tpBody' }), nav = h('div', { class: 'tpNav' });
    const card = (k, fn, isNew) => { const cv = thumbOf(fn(), 186, 98);
      const ov = h('div', { class: 'tpOv' }, h('div', { class: 'tpDesc' }, k + ' (built into this app, editable once added)'), h('button', { class: 'tpAct', 'data-act': 'preview', onclick: (e) => { e.stopPropagation(); preview(k, fn); } }, h('span', { html: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#242424" stroke-width="1.1"><path d="M1.500 8S4 3.500 8 3.500 14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8z"/><circle cx="8" cy="8" r="2"/></svg>' }), 'Preview'), h('button', { class: 'tpAct', 'data-act': 'use', onclick: (e) => { e.stopPropagation(); bg.remove(); addObjs(fn()); } }, h('span', { html: NAV_ICON(1) }), 'Use this template'));
      return h('div', { class: 'tpCard tmplItem', 'data-template': k, tabindex: '0', onclick: () => { bg.remove(); addObjs(fn()); } }, h('div', { class: 'tpThumb' }, cv, isNew ? h('span', { class: 'tpNew' }, 'New') : null), h('div', { class: 'tpName' }, k), ov); };
    function preview(k, fn) { const big = h('div', { class: 'tpPrev', onclick: (e) => { if (e.target === big) big.remove(); } }, h('div', { class: 'tpPrevIn' }, h('div', { style: 'font-size:18px;margin-bottom:8px' }, k), thumbOf(fn(), 560, 330), h('div', { style: 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px' }, h('button', { class: 'btn', onclick: () => big.remove() }, 'Back'), h('button', { class: 'btn primary', onclick: () => { bg.remove(); addObjs(fn()); } }, 'Use this template')))); dlg.append(big); }
    const render = () => {
      nav.replaceChildren(...navItems.map(it => it === '-' ? h('div', { class: 'tpSep' }) : h('button', { class: 'tpNavI' + (it[0] === cat && !q ? ' on' : ''), 'data-cat': it[0], onclick: () => { cat = it[0]; q = ''; search.value = ''; render(); } }, h('span', { html: NAV_ICON(it[1]) }), it[0])));
      body.replaceChildren(); const grid = h('div', { class: 'tpGrid' });
      if (q) { body.append(h('h3', null, 'Search results')); const all = {}; Object.keys(EXTRA).forEach(k => all[k] = EXTRA[k].make); Object.keys(CATS).forEach(c => Object.keys(CATS[c]).forEach(k => all[k] = CATS[c][k])); const hits = Object.keys(all).filter(k => k.toLowerCase().includes(q.toLowerCase())); hits.forEach(k => grid.append(card(k, all[k], EXTRA[k] && EXTRA[k].isNew))); if (!hits.length) body.append(h('div', { class: 'tpEmpty' }, 'No templates match your search.')); body.append(grid); return; }
      body.append(h('h3', null, cat));
      if (cat === 'Recommended') { REC.forEach(k => { const f = lookupT(k); if (f) grid.append(card(k, f, EXTRA[k] && EXTRA[k].isNew)); }); body.append(grid); }
      else if (cat === 'Shared with me') body.append(h('div', { class: 'tpEmpty' }, 'Sharing needs an account, so nothing is shared with you in this offline app.'));
      else if (cat === 'My templates') {
        body.append(h('button', { class: 'btn', id: 'tmplSaveNew', style: 'margin-bottom:12px', onclick: () => dialog('Save as template', S.board.name + ' template', (v) => { if (!v) return; mine().push({ name: v, objs: JSON.parse(JSON.stringify(S.sel.length ? S.sel : S.board.objs)) }); S.saveNow(); render(); toast('Template saved'); }) }, 'Save current board as template'));
        if (!mine().length) body.append(h('div', { class: 'tpEmpty' }, 'No templates yet. Saved templates stay on this computer.'));
        mine().forEach((t) => grid.append(card(t.name, () => JSON.parse(JSON.stringify(t.objs)).map(o => { delete o.id; return o; })))); body.append(grid);
      } else { Object.keys(CATS[cat]).forEach(k => grid.append(card(k, CATS[cat][k], false))); body.append(grid); }
    };
    const search = h('input', { class: 'tpSearch', id: 'tmplSearch', placeholder: 'Search all templates', 'aria-label': 'Search all templates', oninput: () => { q = search.value.trim(); render(); } });
    const dlg = h('div', { class: 'tpDlg modal' }, h('div', { class: 'tpLeft' }, h('h2', null, 'Templates'), nav), h('div', { class: 'tpRight' }, h('div', { class: 'tpTop' }, h('div', { class: 'tpSearchW', html: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#424242" stroke-width="1.100"><circle cx="9.500" cy="6.500" r="4.500"/><path d="M6 10l-4 4"/></svg>' }, search), h('button', { class: 'tpClose', id: 'tmplClose', 'aria-label': 'Close', title: 'Close', onclick: () => bg.remove(), html: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#242424" stroke-width="1.300"><path d="M5 5l10 10M15 5L5 15"/></svg>' })), body));
    bg.append(dlg); render(); root.append(bg); search.focus();
  }
  S.templatesModal = templatesModal;

  /* ---------- images / docs / files ---------- */
  function readFile(f, as) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); as === 'text' ? r.readAsText(f) : r.readAsDataURL(f); }); }
  async function insertImageFile(f, collect) {
    const url = await readFile(f); const im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = () => j(new Error('not an image')); im.src = url; });
    let w = im.naturalWidth, hh = im.naturalHeight, src = url; const mx = 1600;
    if (Math.max(w, hh) > mx) { const s = mx / Math.max(w, hh); const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(hh * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); src = c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88); w = c.width; hh = c.height; }
    const s = Math.min(1, 480 / Math.max(w, hh)); const ob = { t: 'image', x: 0, y: 0, w: w * s, h: hh * s, src, name: f.name }; if (collect) return ob; addObjs([ob]);
  }
  async function insertPdf(f) {
    try { await insertPdf0(f); } catch (e) { const n = e && e.name; toast(n === 'PasswordException' ? 'This PDF is password protected. Password-protected PDFs are not supported yet.' : n === 'InvalidPDFException' || n === 'FormatError' ? 'This file is not a valid PDF.' : 'Could not import the PDF: ' + (e && e.message || e)); console.warn('pdf import failed', n); }
  }
  async function insertPdf0(f) {
    const pdfjsLib = await import('./vendor/pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', document.baseURI).href;
    const buf = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsArrayBuffer(f); });
    const base = (p) => new URL('./vendor/' + p, document.baseURI).href;
    const task = pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, wasmUrl: base('wasm/'), cMapUrl: base('cmaps/'), cMapPacked: true, standardFontDataUrl: base('standard_fonts/'), iccUrl: base('iccs/') });
    let cancelled = false;
    /* Document passwords are only held in this closure for the open call; never stored, logged or saved with the board. */
    task.onPassword = (update, reason) => { askPdfPassword(f.name, reason === 2).then((pw) => { if (pw === null) { cancelled = true; task.destroy(); } else update(pw); }); };
    let pdf; try { pdf = await task.promise; } catch (e) { if (cancelled) return; throw e; }
    const renderPage = async (i, scale) => { const page = await pdf.getPage(i), v1 = page.getViewport({ scale: 1 }); scale = Math.min(scale, 3000 / Math.max(v1.width, v1.height)); const vp = page.getViewport({ scale }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: cx, viewport: vp }).promise; return c; };
    let pages = Array.from({ length: Math.min(pdf.numPages, 60) }, (_, i) => i + 1);
    if (pdf.numPages > 1) pages = await pickPages(pdf, renderPage, f.name); if (!pages || !pages.length) return;
    const objs = []; let y = 0;
    for (const i of pages) { const c = await renderPage(i, 1.5); const w = 420, h2 = Math.round(420 * c.height / c.width); objs.push({ t: 'image', x: 0, y, w, h: h2, src: c.toDataURL('image/jpeg', 0.88), name: f.name + ' p' + i }); y += h2 + 24; }
    addObjs(objs); if (pdf.numPages > 60) toast('Offered the first 60 of ' + pdf.numPages + ' pages');
  }
  function askPdfPassword(name, wrong) {
    return new Promise((resolve) => {
      const inp = h('input', { type: 'password', id: 'pdfPw', autocomplete: 'off', style: 'width:100%;box-sizing:border-box;padding:8px;font-size:15px' });
      const done = (v) => { bg.remove(); resolve(v); };
      const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:420px;max-width:92%' }, h('h2', null, 'Password required'), h('p', { style: 'margin:0 0 10px' }, name + ' is password protected.'), inp,
        h('div', { id: 'pdfPwErr', style: 'color:#c50f1f;min-height:20px;margin-top:6px' }, wrong ? 'Incorrect password. Try again.' : ''),
        h('div', { class: 'btns' }, h('button', { class: 'btn', id: 'pdfPwCancel', onclick: () => done(null) }, 'Cancel'), ' ', h('button', { class: 'btn primary', id: 'pdfPwOk', onclick: () => done(inp.value) }, 'Open'))));
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); });
      root.append(bg); inp.focus();
    });
  }
  function pickPages(pdf, renderPage, name) {
    return new Promise((resolve) => {
      const n = Math.min(pdf.numPages, 60), checks = [];
      const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,96px);gap:10px;max-height:340px;overflow:auto;padding:4px' });
      for (let i = 1; i <= n; i++) { const cb = h('input', { type: 'checkbox', 'data-page': i, checked: true }); checks.push(cb); const th = h('canvas', { width: 96, height: 120, style: 'background:#f3f3f3;border:1px solid #ddd' }); grid.append(h('label', { style: 'display:flex;flex-direction:column;gap:4px;align-items:center;font-size:11px' }, th, h('span', null, cb, ' ' + i))); setTimeout(async () => { try { const c = await renderPage(i, 0.25); th.width = c.width; th.height = c.height; th.getContext('2d').drawImage(c, 0, 0); } catch (e) { } }, i * 20); }
      const all = h('input', { type: 'checkbox', id: 'pdfAll', checked: true, onchange: (e) => checks.forEach(c => c.checked = e.target.checked) });
      const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'width:620px;max-width:92%' }, h('h2', null, 'Insert pages from ' + name), h('label', { style: 'display:block;margin-bottom:8px' }, all, ' Select all (' + n + ' pages)'), grid,
        h('div', { class: 'btns' }, h('button', { class: 'btn', id: 'pdfCancel', onclick: () => { bg.remove(); resolve(null); } }, 'Cancel'), ' ', h('button', { class: 'btn primary', id: 'pdfInsert', onclick: () => { bg.remove(); resolve(checks.filter(c => c.checked).map(c => +c.dataset.page)); } }, 'Insert'))));
      root.append(bg);
    });
  }
  async function insertDocFile(f) {
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') return insertPdf(f);
    let text = ''; if (/^text\/|json|xml|csv|markdown/.test(f.type) || /\.(txt|md|csv|json|log|js|py|html|css)$/i.test(f.name)) text = (await readFile(f, 'text')).slice(0, 1500); else text = '(' + Math.round(f.size / 1024) + ' KB file, preview not available)';
    addObjs([{ t: 'doc', x: 0, y: 0, w: 280, h: 200, name: f.name, text }]);
  }
  /* Greyscale for the picture exports. The vector formats take a grey palette, but a PNG or JPG is already pixels by the time it
     leaves, so the colour has to come out here; the box used to be offered for those two formats and quietly do nothing. Alpha is
     left exactly as it was, so a transparent PNG stays transparent. */
  function greyCanvas(c) {
    const cx = c.getContext('2d'); let id;
    try { id = cx.getImageData(0, 0, c.width, c.height); } catch (e) { return c; }
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = d[i + 1] = d[i + 2] = l; }
    cx.putImageData(id, 0, 0); return c;
  }
  function download(name, blob) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  /* One helper for every PDF route: the desktop app prints the board's SVG, so text stays text and shapes stay paths; a browser
     without that bridge falls back to the raster PDF. */
  async function pdfFromObjs(objs, pad) {
    if (window.nativeStore && window.nativeStore.exportPdf) {
      try { const r = await WB.exportSvg(S.board, objs, { pad: pad == null ? 30 : pad, transparent: false }); const buf = await window.nativeStore.exportPdf(r.svg, r.w, r.h); return { blob: new Blob([buf], { type: 'application/pdf' }), vector: true }; } catch (e) { }
    }
    return { blob: await WB.makePdf(S.board, S.board.name), vector: false };
  }
  async function exportPdf() { if (!S.board.objs.length) { toast('Nothing to export yet'); return; } try { const r = await pdfFromObjs(S.board.objs, 30); download((S.board.name || 'whiteboard').replace(/[\\/:*?"<>|]/g, '_') + '.pdf', r.blob); toast(r.vector ? 'Exported PDF (text stays selectable)' : 'Exported PDF (raster, vector PDF needs the desktop app)'); } catch (e) { toast('Could not export the PDF'); } }
  function exportPng() { const c = WB.renderBoard(S.board, 4000, 4000, 30); c.toBlob((b) => { download((S.board.name || 'whiteboard').replace(/[\\/:*?"<>|]/g, '_') + '.png', b); toast('Exported image'); }, 'image/png'); }
  function saveBoardFile() { const b = JSON.stringify({ app: 'whiteboard-offline', version: 1, board: S.board }); download((S.board.name || 'whiteboard').replace(/[\\/:*?"<>|]/g, '_') + '.whiteboard.json', new Blob([b], { type: 'application/json' })); toast('Board file saved'); }
  /* A board file for students. The working file keeps everything, but a copy that leaves the room should not carry the notes the
     lecturer wrote for themselves, so the copy is made from a deep clone with the frame notes removed unless they are asked for.
     Whatever happens is said out loud in the toast, because a copy that quietly kept the notes is the kind of mistake nobody
     notices until it is in a shared folder. */
  function shareBoardFile() {
    const ar = document.documentElement.lang === 'ar';
    const fr = (S.board.frames || []).filter(f => f.notes && f.notes.trim());
    /* a hidden layer is content the class never saw: answers kept back, a diagram revealed later. It must not ride along in a copy
       that leaves the room, so those objects are dropped without asking, and the dialog says so before the copy is made. */
    const hidden = (S.board.layers || []).filter(l => l.visible === false);
    const hidIds = new Set(hidden.map(l => l.id));
    const hidObjs = (S.board.objs || []).filter(o => hidIds.has(o.layer)).length;
    const inc = h('input', { type: 'checkbox', id: 'shNotes', checked: false });
    const name = (S.board.name || 'whiteboard');
    const noteLine = fr.length
      ? h('div', { style: 'color:var(--text-2);font-size:12px;margin-top:6px' }, (ar ? 'على ' + fr.length + ' شريحة ملاحظات شخصية لك.' : fr.length === 1 ? 'One slide has notes you wrote for yourself.' : fr.length + ' slides have notes you wrote for yourself.'))
      : h('div', { style: 'color:var(--text-2);font-size:12px;margin-top:6px' }, ar ? 'لا توجد ملاحظات على الشرائح.' : 'No slide notes on this board.');
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'min-width:420px' },
      h('h2', null, ar ? 'نسخة للطلاب' : 'A copy for students'),
      h('div', { style: 'color:var(--text-2);font-size:13px;margin-bottom:10px' }, ar
        ? 'ملف لوحة يفتح في التطبيق نفسه، وليس صورة. الصور تبقى كما هي عبر "تصدير".'
        : 'A board file the app can open again, not a picture. For pictures, use Export.'),
      h('label', { style: 'display:flex;align-items:center;gap:10px' }, inc, h('span', null, ar ? 'أرفق ملاحظات الشرائح' : 'Include my slide notes')),
      noteLine,
      hidden.length ? h('div', { style: 'color:var(--text-2);font-size:12px;margin-top:4px' }, ar
        ? (hidden.length === 1 ? 'طبقة مخفية واحدة' : hidden.length + ' طبقات مخفية') + ' (' + hidObjs + ' عنصر) لن تُضمَّن.'
        : (hidden.length === 1 ? 'One hidden layer' : hidden.length + ' hidden layers') + ' (' + hidObjs + ' object' + (hidObjs === 1 ? '' : 's') + ') will be left out.') : null,
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إلغاء' : 'Cancel'), ' ',
        h('button', { class: 'btn primary', id: 'shGo', onclick: () => {
          const withNotes = inc.checked;
          const copy = JSON.parse(JSON.stringify(S.board));
          let removed = 0, dropped = 0;
          if (!withNotes) for (const f of (copy.frames || [])) if (f.notes) { removed++; delete f.notes; }
          if (hidden.length) {
            const gone = new Set(hidden.map(l => l.id));
            const keep = (copy.objs || []).filter(o => !gone.has(o.layer));
            dropped = (copy.objs || []).length - keep.length; copy.objs = keep;
            copy.layers = (copy.layers || []).filter(l => !gone.has(l.id));
            if (!copy.layers.length) copy.layers = [{ id: WB.uid(), name: 'Layer 1', visible: true, locked: false }];
            if (!copy.layers.some(l => l.id === copy.activeLayer)) copy.activeLayer = copy.layers[copy.layers.length - 1].id;
          }
          delete copy.edited;
          download(name.replace(/[\\/:*?"<>|]/g, '_') + (withNotes ? '.whiteboard.json' : '-students.whiteboard.json'), new Blob([JSON.stringify({ app: 'whiteboard-offline', version: 1, board: copy })], { type: 'application/json' }));
          bg.remove();
          const bits = [];
          if (withNotes) bits.push(ar ? 'مع ملاحظاتك' : 'with your presenter notes included');
          else bits.push(removed ? (ar ? 'وحُذفت ' + removed + ' من الملاحظات' : removed + ' presenter note' + (removed > 1 ? 's' : '') + ' removed') : (ar ? 'ولا ملاحظات لحذفها' : 'no presenter notes to remove'));
          if (dropped) bits.push(ar ? 'و' + dropped + ' عنصر من طبقات مخفية لم يُضمَّن' : dropped + ' hidden-layer object' + (dropped === 1 ? '' : 's') + ' left out');
          toast((ar ? 'حُفظت للطلاب، ' : 'Saved for students, ') + bits.join(', '));
        } }, ar ? 'حفظ' : 'Save copy'))));
    root.append(bg);
  }
  S.shareBoardFile = shareBoardFile;
  /* The other half of the student copy: take a copy that came back and put its work on the board it came from, as its own layer, so
     nothing of the original is overwritten and the class's additions can be shown or hidden like any other layer. Objects keep the
     place they were drawn in, because the copy shares the original's coordinates; ids are renewed so a copy opened twice does not
     collide with itself. */
  function collectStudentCopy() {
    const ar = document.documentElement.lang === 'ar';
    const inp = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      try {
        const d = JSON.parse(await readFile(f, 'text'));
        const b = d && d.board ? WB.sanitizeBoard(d.board) : null;
        const objs = (b && b.objs) || [];
        if (!objs.length) { toast(ar ? 'هذه النسخة لا تحتوي على عناصر' : 'That copy has no objects on it'); return; }
        const base = (f.name || 'a student').replace(/\.(whiteboard\.)?json$/i, '').replace(/[-_]+/g, ' ').trim() || (ar ? 'طالب' : 'a student');
        const L = WB.ensureLayers(S.board);
        /* the same file collected twice should update its layer, not stack a second copy of it: a student who sends a corrected
           copy would otherwise appear twice on the board and the lecturer has to work out which is which */
        const wanted = (ar ? 'من ' : 'From ') + base.slice(0, 60);
        const existing = L.layers.find(l => l.name === wanted);
        let layer, replaced = 0;
        if (existing) {
          const ok = confirm((ar ? 'توجد طبقة من هذا الملف بالفعل (' + wanted + '). استبدال محتواها؟' : 'A layer from this file is already here ("' + wanted + '"). Replace what it holds?')
            + '\n' + (ar ? 'إلغاء يضيف نسخة أخرى بدلًا من ذلك.' : 'Cancel adds another copy instead.'));
          if (ok) { replaced = L.objs.filter(o => o.layer === existing.id).length; L.objs = L.objs.filter(o => o.layer !== existing.id); layer = existing; }
        }
        if (!layer) {
          let name = wanted, n = 2;
          while (L.layers.some(l => l.name === name)) name = wanted + ' (' + (n++) + ')';
          layer = { id: WB.uid(), name, visible: true, locked: false };
          L.layers.push(layer);
        }
        const idm = {};
        const copy = JSON.parse(JSON.stringify(objs));
        for (const o of copy) { const nid = WB.uid(); if (o.id) idm[o.id] = nid; o.id = nid; o.layer = layer.id; }
        for (const o of copy) { if (o.a1 && idm[o.a1]) o.a1 = idm[o.a1]; if (o.a2 && idm[o.a2]) o.a2 = idm[o.a2]; }
        L.objs.push(...copy);
        S.sel = []; commit(); renderChrome(); draw();
        toast(replaced
          ? (ar ? 'حُدّثت طبقة ' : 'Updated the layer ') + '"' + layer.name + '" (' + copy.length + (ar ? ' عنصر بدل ' : ' object' + (copy.length === 1 ? '' : 's') + ' replacing ') + replaced + ')'
          : (ar ? 'أُضيف ' : 'Added ') + copy.length + (ar ? ' عنصر في طبقة ' : ' object' + (copy.length === 1 ? '' : 's') + ' on the layer ') + '"' + layer.name + '"');
      } catch (e) { toast(ar ? 'تعذر قراءة الملف: ' + e.message : 'Could not read that file: ' + e.message); }
    });
    root.append(inp); inp.click();
  }
  S.collectStudentCopy = collectStudentCopy;
  async function openBoardFile(f) {
    try { const d = JSON.parse(await readFile(f, 'text')); const b = WB.sanitizeBoard(d.board); b.id = WB.uid(); b.edited = Date.now(); S.data.boards[b.id] = b; S.data.order.unshift(b.id); await S.saveNow(); openBoard(b.id); toast('Board opened'); }
    catch (e) { toast('Could not open file: ' + e.message); }
  }
  S.openBoardFile = openBoardFile;

  /* ---------- find on the board ---------- */
  /* A lecturer mid-answer needs to get back to where they wrote a term, not scroll the board looking for it. Ctrl+F filters the objects by their text, and Enter walks the matches, selecting each one and bringing it into view. */
  S.find = { q: '', hits: [], i: -1 };
  function findableText(o) {
    if (!o) return '';
    if (o.t === 'text' || o.t === 'note' || o.t === 'swimlane' || o.t === 'comment') return o.text || '';
    if (o.t === 'shape') return o.text || '';
    return o.alt || '';
  }
  function findCount() {
    const el = $('#findCount'); if (!el) return;
    const q = (S.find.q || '').trim();
    el.textContent = q ? (S.find.hits.length ? (S.find.i + 1) + ' / ' + S.find.hits.length : 'none') : '';
  }
  function findRun(q) {
    S.find.q = q || ''; S.find.hits = []; S.find.i = -1;
    const needle = S.find.q.trim().toLowerCase();
    if (needle && S.board) {
      const hits = WB.visibleObjs(S.board).filter(o => findableText(o).toLowerCase().includes(needle));
      hits.sort((a, b) => { const A = WB.bbox(a), B = WB.bbox(b); return (A.y - B.y) || (A.x - B.x); });
      S.find.hits = hits;
    }
    findCount();
  }
  function findGo(dir) {
    const n = S.find.hits.length; if (!n) { findCount(); return; }
    S.find.i = ((S.find.i + dir) % n + n) % n;
    const o = S.find.hits[S.find.i], b = WB.bbox(o), v = S.board.view;
    const need = Math.min((W - 120) / Math.max(1, b.w), (H - 120) / Math.max(1, b.h));
    if (need < v.z) v.z = Math.max(0.1, need);
    v.x = W / 2 - (b.x + b.w / 2) * v.z; v.y = H / 2 - (b.y + b.h / 2) * v.z;
    S.sel = [o]; touch(); renderChrome(); draw(); findCount();
  }
  function findClose() { const b = $('#findBar'); if (b) b.remove(); S.find = { q: '', hits: [], i: -1 }; }
  S.findClose = findClose;
  function findBar() {
    if ($('#findBar')) { findClose(); return; }
    if (!S.board) return;
    const inp = h('input', { class: 'finput', id: 'findInput', type: 'search', placeholder: 'Find on this board', 'aria-label': 'Find text on this board',
      oninput: () => { findRun(inp.value); if (S.find.hits.length) findGo(1); },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); if ((inp.value || '') !== S.find.q) findRun(inp.value); findGo(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); findClose(); } } });
    const bar = h('div', { id: 'findBar' }, inp, h('span', { id: 'findCount' }, ''),
      h('button', { class: 'fbtn', title: 'Previous match (Shift+Enter)', onclick: () => findGo(-1) }, '\u2039'),
      h('button', { class: 'fbtn', title: 'Next match (Enter)', onclick: () => findGo(1) }, '\u203a'),
      h('button', { class: 'fbtn', title: 'Close (Esc)', onclick: () => findClose() }, '\u00d7'));
    document.body.append(bar); findRun(''); inp.focus();
  }
  S.findBar = findBar;

  /* ---------- view ---------- */
  function resize() { if (!stage) return; const r = stage.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = Math.max(1, Math.floor(r.width)); H = Math.max(1, Math.floor(r.height)); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); draw(); }
  function zoomAt(f, sx, sy) { const v = S.board.view, nz = Math.max(0.01, Math.min(5, v.z * f)); const k = nz / v.z; v.x = sx - (sx - v.x) * k; v.y = sy - (sy - v.y) * k; v.z = nz; touch(); draw(); }
  const zoomBy = (f) => zoomAt(f, W / 2, H / 2 + 24); /* web anchor measured at ~(640,408) in a 1280x720 window: see DIFFERENCES.md */
  function fitView() {
    const objs = S.board.objs; if (!objs.length) { S.board.view = { x: 220, y: 90, z: 1 }; draw(); return; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of objs) { const b = WB.bbox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    const m = 80, z = Math.max(0.1, Math.min(2, Math.min((W - 2 * m - 30) / (x1 - x0), (H - 2 * m) / (y1 - y0))));
    S.board.view = { z, x: (W + 30) / 2 - (x0 + x1) / 2 * z, y: H / 2 - (y0 + y1) / 2 * z }; touch(); draw();
  }
  /* zoom to what is selected, the way fitView does for the whole board */
  function zoomToSelection() {
    if (!S.sel.length) { fitView(); return; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const o of S.sel) { const b = WB.bbox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    const m = 60, z = Math.max(0.1, Math.min(3, Math.min((W - 2 * m) / Math.max(1, x1 - x0), (H - 2 * m) / Math.max(1, y1 - y0))));
    S.board.view = { z, x: W / 2 - (x0 + x1) / 2 * z, y: H / 2 - (y0 + y1) / 2 * z }; touch(); draw();
  }
  S.zoomToSelection = zoomToSelection;
  S.fitView = fitView; S.zoomAt = zoomAt;
  const toWorld = (sx, sy) => ({ x: (sx - S.board.view.x) / S.board.view.z, y: (sy - S.board.view.y) / S.board.view.z });

  /* ---------- rendering ---------- */
  S.eraseR = () => eraseR(); S.renderNow = () => render(); S.eraseAt = (w) => eraseAt(w); S.commit = () => commit();
  function draw() { if (!ctx || !S.board) return; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); }
  if (document.fonts && document.fonts.load) document.fonts.load('32px "Dune Rise"').then(() => { if (S.board) draw(); }).catch(() => { });
  S.render = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } render(); };
  /* what a slideshow hides at a given step: an object past the step, the contents of a numbered stage not reached yet (so a stage
     does not leave its boxes floating in a void), and a connector whose end is hidden. The board and the presenter window both
     ask this, so the second screen shows exactly what the class sees and not the answer that is still to come. */
  function revealHidden(reveal) {
    const hidden = new Set();
    const late = WB.layerOrder(S.board).filter(o => o.t === 'swimlane' && o.step > reveal);
    for (const o of S.board.objs) {
      if (o.step > reveal) { hidden.add(o.id); continue; }
      if (!late.length || o.t === 'swimlane') continue;
      const c = WB.bbox(o);
      if (late.some(l => { const b = WB.bbox(l); return c.x + c.w / 2 >= b.x && c.x + c.w / 2 <= b.x + b.w && c.y + c.h / 2 >= b.y && c.y + c.h / 2 <= b.y + b.h; })) hidden.add(o.id);
    }
    for (const o of S.board.objs) if (o.t === 'shape' && WB.LINES.includes(o.kind) && ((o.a1 && hidden.has(o.a1)) || (o.a2 && hidden.has(o.a2)))) hidden.add(o.id);
    return hidden;
  }
  function render() {
    if (!S.board) return; /* a frame queued before the board was closed */
    WB.relink(S.board.objs);
    const v = S.board.view;
    /* the lane body is a container, so it must read as a box on the board it sits on. The dark and chalkboard themes invert the canvas, where a white body turns black; there the body is a touch off-white, which shows as a step above the dark canvas. */
    WB.invertCanvas = /^(dark|chalkboard)$/.test((document.documentElement.dataset.theme || '')); WB.laneBody = WB.invertCanvas ? '#e9e9e9' : '#ffffff';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); WB.drawBackground(ctx, W, H, S.board, v);
    ctx.setTransform(dpr * v.z, 0, 0, dpr * v.z, dpr * v.x, dpr * v.y);
    /* only draw what the window can show: a big board no longer pays for every object off screen */
    const pad = 48 / v.z, wx0 = -v.x / v.z - pad, wy0 = -v.y / v.z - pad, wx1 = (W - v.x) / v.z + pad, wy1 = (H - v.y) / v.z + pad;
    /* step-by-step reveal during a slideshow: an object past the current step is not drawn, a stage that has not been reached yet takes its
       contents with it (so a numbered stage does not leave its boxes floating in a void), and a connector goes with whichever end is hidden */
    const hidden = S.show ? revealHidden(S.show.reveal) : new Set();
    /* in a show the slide frame is the edge of the slide: what sits outside it must not bleed into the picture */
    const slideFrame = S.show && S.board.frames && S.board.frames[S.show.i];
    if (slideFrame) { ctx.save(); ctx.beginPath(); ctx.rect(slideFrame.x, slideFrame.y, slideFrame.w, slideFrame.h); ctx.clip(); }
    for (const o of WB.layerOrder(S.board)) {
      if (hidden.has(o.id)) continue;
      if (!(o === S.editing || o === S.live || o === WB.placeholderFor)) { const b = WB.bbox(o); if (b.x > wx1 || b.y > wy1 || b.x + b.w < wx0 || b.y + b.h < wy0) continue; }
      if (o === S.editing) { const c = Object.assign({}, o, { text: '' }); WB.drawObj(ctx, c, draw); } else WB.drawObj(ctx, o, draw);
      if (o.locked) { const b = WB.bbox(o); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.font = '14px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText('🔒', b.x + b.w - 22, b.y + 4); }
    }
    if (slideFrame) ctx.restore();
    /* reveal steps as numbered badges, so the click order is visible on the board and not only in the slideshow */
    if (!S.show && S.data.settings.steps !== false && S.board.objs.some(o => o.step)) {
      const r = 11 / v.z;
      for (const o of WB.layerOrder(S.board)) {
        if (!o.step) continue;
        const b = WB.bbox(o), cx = b.x - r * 0.6, cy = b.y - r * 0.6;
        ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(cx, cy, r + 2.5 / v.z, 0, 7); ctx.fill();
        ctx.fillStyle = '#0f6cbd'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(12 / v.z) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(o.step), cx, cy); ctx.restore();
      }
    }
    if (!S.show && !presenter.on && S.board.frames && S.board.frames.length) { S.board.frames.forEach((f, i) => { ctx.save(); ctx.setLineDash([10 / v.z, 6 / v.z]); ctx.lineWidth = 2 / v.z; ctx.strokeStyle = '#2b6cb0'; ctx.strokeRect(f.x, f.y, f.w, f.h); ctx.setLineDash([]); ctx.fillStyle = '#2b6cb0'; ctx.font = (14 / v.z) + 'px sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillText((i + 1) + '. ' + (f.name || ''), f.x, f.y - 4 / v.z); ctx.restore(); }); }
    if (S.proto && S.proto.path && S.proto.path.length) drawPacket(ctx);
    if (S.live) WB.drawObj(ctx, S.live, draw);
    if (S.lassoPath && S.lassoPath.length > 1) { ctx.save(); ctx.setLineDash([6 / v.z, 5 / v.z]); ctx.strokeStyle = '#0f6cbd'; ctx.lineWidth = 1.5 / v.z; ctx.beginPath(); S.lassoPath.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore(); }
    if (S.tool !== 'erase') S.eraserAt = null;
    if (S.eraserAt) { ctx.save(); ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5 / v.z; ctx.beginPath(); ctx.arc(S.eraserAt.x, S.eraserAt.y, eraseR() / v.z, 0, 7); ctx.stroke(); ctx.restore(); }
    if (S.marquee) { const m = S.marquee; ctx.save(); ctx.fillStyle = 'rgba(15,51,255,.08)'; ctx.strokeStyle = 'rgba(15,51,255,.8)'; ctx.lineWidth = 1 / v.z; ctx.fillRect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0); ctx.strokeRect(m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0); ctx.restore(); }
    if (S.ruler) drawRuler();
    if (S.laser.length) drawLaser();
    // selection
    for (const o of S.sel) {
      const b = WB.bbox(o); ctx.save(); ctx.strokeStyle = '#0f6cbd'; ctx.lineWidth = 1.6 / v.z; ctx.setLineDash(S.sel.length > 1 ? [5 / v.z, 4 / v.z] : []);
      if (o.t === 'shape' && WB.LINES.includes(o.kind)) { ctx.setLineDash([]); if (groupBox()) { ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.setLineDash([3 / v.z, 2 / v.z]); ctx.strokeRect(b.x, b.y, b.w, b.h); } /* web: a line inside a multi-selection gets a dotted frame */ }
      else if (((o.t === 'note' || o.t === 'text' || o.t === 'shape') && (S.sel.length === 1 || groupBox()) || o.t === 'image' && (S.sel.length === 1 || groupBox())) && !o.locked) { ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.setLineDash([3 / v.z, 2 / v.z]); if (o.t === 'image' && ctx.roundRect) { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 4 / v.z); ctx.stroke(); } else ctx.strokeRect(b.x, b.y, b.w, b.h); } /* web: single image = dotted dark outline with slightly rounded corners */
      else ctx.strokeRect(b.x - 3 / v.z, b.y - 3 / v.z, b.w + 6 / v.z, b.h + 6 / v.z);
      ctx.restore();
    }
    if (S.guides) { ctx.save(); ctx.strokeStyle = '#1d1dff'; ctx.lineWidth = 1.5 / v.z; ctx.setLineDash([3 / v.z, 2 / v.z]); for (const l of S.guides) { if (l.arrow) { ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 1 / v.z; ctx.fillStyle = '#1d1dff'; ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); const dx = Math.sign(l.x1 - l.x0), dy = Math.sign(l.y1 - l.y0), a = 7 / v.z, b = 3.5 / v.z; for (const [px, py, k] of [[l.x0, l.y0, 1], [l.x1, l.y1, -1]]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + k * dx * a - dy * b, py + k * dy * a + dx * b); ctx.lineTo(px + k * dx * a + dy * b, py + k * dy * a - dx * b); ctx.closePath(); ctx.fill(); } ctx.restore(); for (const t of l.t) { ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(t[2], t[3]); ctx.stroke(); } continue; } ctx.beginPath(); ctx.moveTo(l.x0, l.y0); ctx.lineTo(l.x1, l.y1); ctx.stroke(); } ctx.restore(); }
    /* a selected group whose members cannot take the shared resize frame still gets one frame, drawn in the group colour */
    { const g = selGroupId(); const bb = g && !groupBox() ? selBounds(S.sel) : null; if (bb) { ctx.save(); ctx.setLineDash([6 / v.z, 4 / v.z]); ctx.strokeStyle = '#5b318d'; ctx.lineWidth = 1.5 / v.z; const p = 7 / v.z; ctx.strokeRect(bb.x - p, bb.y - p, bb.x2 - bb.x + 2 * p, bb.y2 - bb.y + 2 * p); ctx.restore(); } }
    { const gb = groupBox(); if (gb) { ctx.save(); ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.setLineDash([]); ctx.strokeRect(gb.x, gb.y, gb.w, gb.h); const r = 8 / v.z; for (const [x, y] of [[gb.x, gb.y], [gb.x + gb.w, gb.y], [gb.x, gb.y + gb.h], [gb.x + gb.w, gb.y + gb.h]]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); for (const o of S.sel) if (o.t === 'note' && !o.liked) { ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3; ctx.beginPath(); ctx.roundRect(o.x + 17, o.y + o.h - 35, 36, 26, 13); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#201f1e'; ctx.font = '15px "Segoe UI Emoji","Segoe UI",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.globalAlpha = .55; ctx.fillText('\u{1F44D}', o.x + 35, o.y + o.h - 22); ctx.restore(); } /* web: notes in a multi-selection show the like pill */ } }
    WB.placeholderFor = (S.editing && S.editing.t === 'comment') ? S.editing : null;
    if (S.sel.length === 1 && (S.sel[0].t === 'note' || S.sel[0].t === 'text' || S.sel[0].t === 'shape' && !WB.LINES.includes(S.sel[0].kind)) && !S.sel[0].text && !S.editing) { WB.placeholderFor = S.sel[0]; WB.drawObj(ctx, S.sel[0], draw); }
    if (S.sel.length === 1 && S.sel[0].t === 'text' && !S.sel[0].locked) { const o = S.sel[0], b = WB.bbox(o), r = 8 / v.z; for (const [x, y] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); } }
    if (S.sel.length === 1 && S.sel[0].t === 'shape' && !WB.LINES.includes(S.sel[0].kind) && !S.sel[0].locked) { const o = S.sel[0], r = 8 / v.z; for (const [x, y] of [[o.x, o.y], [o.x + o.w, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); } }
    if (S.sel.length === 1 && S.sel[0].t === 'note' && !S.sel[0].locked) {
      const o = S.sel[0], r = 8 / v.z;
      for (const [x, y] of [[o.x, o.y], [o.x + o.w, o.y], [o.x, o.y + o.h], [o.x + o.w, o.y + o.h]]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#201f1e'; ctx.lineWidth = 1 / v.z; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); }
      if (!o.liked) { ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3; ctx.beginPath(); ctx.roundRect(o.x + 17, o.y + o.h - 35, 36, 26, 13); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#201f1e'; ctx.font = '15px "Segoe UI Emoji","Segoe UI",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.globalAlpha = .55; ctx.fillText('\u{1F44D}', o.x + 35, o.y + o.h - 22); ctx.globalAlpha = 1; }
      if (!(S.selLasso && S.selLasso.length === 1 && S.selLasso[0] === o)) /* web: lasso-selected note shows no cyan side dots */ for (const [x, y] of [[o.x + o.w / 2, o.y - 21 / v.z], [o.x + o.w + 20 / v.z, o.y + o.h / 2], [o.x + o.w / 2, o.y + o.h + 22 / v.z], [o.x - 20 / v.z, o.y + o.h / 2]]) { ctx.fillStyle = '#00b0f0'; ctx.beginPath(); ctx.arc(x, y, 6 / v.z, 0, 7); ctx.fill(); }
    }
    if (S.sel.length === 1 && !S.sel[0].locked && S.sel[0].t !== 'note' && S.sel[0].t !== 'text' && !(S.sel[0].t === 'shape' && !WB.LINES.includes(S.sel[0].kind))) for (const hd of handles(S.sel[0])) { const r = 9 / v.z; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f1f1f'; ctx.lineWidth = 1 / v.z; ctx.beginPath(); ctx.arc(hd.x, hd.y, r, 0, 7); ctx.fill(); ctx.stroke(); }
    const pct = $('#zPct'); if (pct) pct.textContent = Math.round(v.z * 100) + '%';
    selBarPos();
  }
  /* Ruler geometry read from the web ruler SVG (whiteboard.cloud.microsoft, 2026-11-25): 4410x122 screen px band (not scaled by zoom), fill rgb(230,230,230) at .9 opacity, 1px black border,
     tick pattern period 60 (ticks every 6, long 19 at 0, medium 15 at 30, others 11) on both long edges, red 3px centre marks, 64px dial with 36 ticks and a degree label. */
  function drawRuler() {
    const r = S.ruler, v = S.board.view; r.len = 4410 / v.z; r.h = 122 / v.z;
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a); ctx.scale(1 / v.z, 1 / v.z);
    const L = 4410, H = 122;
    ctx.globalAlpha = .9; ctx.fillStyle = 'rgb(230,230,230)'; ctx.fillRect(-L / 2, -H / 2, L, H); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.strokeRect(-L / 2 + .5, -H / 2 + .5, L - 1, H - 1);
    ctx.beginPath();
    /* tick pitch scales with zoom (web at 57% and 499%: pitch ~6*zoom px) while the band thickness stays 122 px */
    const pitch = 6 * v.z, vis = Math.ceil(window.innerWidth * 1.5 + 300), cK = 367.333;
    const k0 = Math.ceil(cK - Math.min(vis, L / 2) / pitch), k1 = Math.floor(cK + Math.min(vis, L / 2) / pitch);
    for (let k = Math.max(0, k0); k <= Math.min(734, k1); k++) {
      const m = k % 10, len = m === 0 ? 19 : m === 5 ? 15 : 11, x = (k - cK) * pitch;
      ctx.moveTo(x, -H / 2 + 1); ctx.lineTo(x, -H / 2 + 1 + len); ctx.moveTo(x, H / 2 - 1); ctx.lineTo(x, H / 2 - 1 - len);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgb(255,0,0)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-20, 0); ctx.moveTo(20, 0); ctx.lineTo(32, 0); ctx.stroke();
    ctx.rotate(-r.a);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath();
    for (let d = 0; d < 360; d += 10) { const q = d * Math.PI / 180, rin = d % 90 === 0 ? 20 : 24; ctx.moveTo(Math.cos(q) * rin, Math.sin(q) * rin); ctx.lineTo(Math.cos(q) * 32, Math.sin(q) * 32); }
    ctx.stroke();
    ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '18px "Segoe UI Light","Segoe UI",Helvetica,sans-serif';
    const deg = String(rulerDeg(r.a)); /* web readout (measured 2026-11-25, one wheel notch = 1 degree): folds at 0 (-1 shown as 1) and at 90 (91 shown as 89); 177 shown as 3, 217 as 37 */ ctx.lineWidth = 1; ctx.fillText(deg, 0, 0); ctx.strokeText(deg, 0, 0); ctx.fillText('\u00b0', 11.5, -3.6); ctx.strokeText('\u00b0', 11.5, -3.6);  /* the web sets stroke=black on the label, which makes it look bold */
    ctx.restore();
  }
  function drawLaser() {
    const now = performance.now(), life = 900; S.laser = S.laser.filter(p => now - p.t < life);
    const v = S.board.view; if (!S.laser.length) return;
    ctx.save(); ctx.lineCap = 'round';
    /* one continuous ribbon: points smoothed with a Catmull-Rom curve, then filled as consecutive quads that share edges (no overlapping round caps, which showed up as beads when the trail was translucent) */
    const L = S.laser, dense = [];
    for (let i = 0; i < L.length; i++) {
      const p0 = L[Math.max(0, i - 1)], p1 = L[i], p2 = L[Math.min(L.length - 1, i + 1)], p3 = L[Math.min(L.length - 1, i + 2)];
      if (i === 0) { dense.push({ x: p1.x, y: p1.y, t: p1.t }); continue; }
      const pa = L[i - 1], pb = L[i], pc = L[Math.max(0, i - 2)], pd = L[Math.min(L.length - 1, i + 1)], n = 4;
      for (let k = 1; k <= n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; const f = (a0, a1, a2, a3) => .5 * ((2 * a1) + (-a0 + a2) * u + (2 * a0 - 5 * a1 + 4 * a2 - a3) * u2 + (-a0 + 3 * a1 - 3 * a2 + a3) * u3); dense.push({ x: f(pc.x, pa.x, pb.x, pd.x), y: f(pc.y, pa.y, pb.y, pd.y), t: pa.t + (pb.t - pa.t) * u }); }
    }
    const wd = (pt) => { const k = Math.max(0, 1 - (now - pt.t) / life); return { k, w: (6 * k + 2) / v.z / 2 }; };
    const nrm = (i) => { const a = dense[Math.max(0, i - 1)], b = dense[Math.min(dense.length - 1, i + 1)]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; return { x: -dy / d, y: dx / d, ux: dx / d, uy: dy / d }; };
    /* left and right edge of the ribbon at every point, then fill it in about 24 long pieces (one polygon each, so no seams or overlaps inside a piece); alpha steps down with age piece by piece */
    const Lf = [], Rt = [], Kk = []; for (let i = 0; i < dense.length; i++) { const q = dense[i], w2 = wd(q), nn = nrm(i); Lf.push([q.x + nn.x * w2.w, q.y + nn.y * w2.w]); Rt.push([q.x - nn.x * w2.w, q.y - nn.y * w2.w]); Kk.push(w2.k); }
    /* the whole trail is ONE polygon filled in ONE pass at one alpha, so there are no pieces, overlaps or seams to see; the fade is the ribbon narrowing towards its old end (width follows age) */
    ctx.beginPath(); ctx.moveTo(Lf[0][0], Lf[0][1]); for (let m = 1; m < dense.length; m++) ctx.lineTo(Lf[m][0], Lf[m][1]); for (let m = dense.length - 1; m >= 0; m--) ctx.lineTo(Rt[m][0], Rt[m][1]); ctx.closePath();
    ctx.fillStyle = 'rgba(232,17,35,.8)'; ctx.fill();
    const h0 = S.laser[S.laser.length - 1]; const g = ctx.createRadialGradient(h0.x, h0.y, 0, h0.x, h0.y, 14 / v.z); g.addColorStop(0, 'rgba(255,60,60,.95)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h0.x, h0.y, 14 / v.z, 0, 7); ctx.fill();
    ctx.restore(); setTimeout(draw, 16);
  }
  function handles(o) {
    if (o.t === 'stroke') return [];
    if (o.t === 'shape' && WB.LINES.includes(o.kind)) return [{ k: 'p1', x: o.x, y: o.y }, { k: 'p2', x: o.x + o.w, y: o.y + o.h }];
    if (o.t === 'text') { const b = WB.bbox(o); return [{ k: 'e', x: b.x + b.w + 3, y: b.y + b.h / 2 }]; }
    if (o.t === 'image') { const b = WB.bbox(o); return [{ k: 'nw', x: b.x, y: b.y }, { k: 'ne', x: b.x + b.w, y: b.y }, { k: 'sw', x: b.x, y: b.y + b.h }, { k: 'se', x: b.x + b.w, y: b.y + b.h }]; } /* web: four round corner handles on the image outline */
    const b = WB.bbox(o); return [{ k: 'se', x: b.x + b.w + 3, y: b.y + b.h + 3 }];
  }

  /* selection bar */
  /* web (2026-11-25, one sample each for Shift-click and a real marquee of a circle plus rectangle, and one mixed sample with a note and lines added by Shift-click): multi-selected shapes and notes get one shared solid thin frame with four white corner handles; dragging a corner scaled both shapes (positions and sizes; notes and lines too) about the opposite corner with aspect ratio kept; scale followed the drag projected on the frame diagonal. Lasso selections and groups with other object types (text, images, strokes, reactions, comments) are unverified and get no group frame here. */
  const selGroupId = () => (S.sel.length > 1 && S.sel[0].g && S.sel.every(o => o.g === S.sel[0].g)) ? S.sel[0].g : null;
  function groupBox() {
    if (S.sel.length < 2 || (S.selLasso && S.selLasso.length === S.sel.length && S.sel.every((x, i) => x === S.selLasso[i]))) return null;
    if (!S.sel.every(x => (x.t === 'shape' || x.t === 'note' || x.t === 'text' || x.t === 'image') && !x.locked)) return null; /* text and images join the group frame (web: two text boxes show a dark frame with four round corner handles; image groups not measured) */
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of S.sel) { const b = WB.bbox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function groupScale(d, w) {
    const g = d.box, ax = d.h[1] === 'e' ? g.x : g.x + g.w, ay = d.h[0] === 's' ? g.y : g.y + g.h, hx = d.h[1] === 'e' ? g.x + g.w : g.x, hy = d.h[0] === 's' ? g.y + g.h : g.y;
    const vx = hx - ax, vy = hy - ay; let s = ((w.x - ax) * vx + (w.y - ay) * vy) / (vx * vx + vy * vy);
    s = Math.max(s, 20 / Math.max(g.w, 1), 20 / Math.max(g.h, 1));
    for (const q of d.orig) { q.o.x = ax + (q.x - ax) * s; q.o.y = ay + (q.y - ay) * s; q.o.w = q.w * s; if (q.o.t === 'text') q.o.size = Math.max(6, q.size * s); else q.o.h = q.h * s; }
    draw();
  }
  function selBar() { selBarBase(); addRecolor(); addAlign(); addLineStyle(); }
  /* Line style popover: arrowhead style, dash, width, label (for any selected lines/arrows) */
  function addLineStyle() {
    const bar = $('#selbar'); const ls = S.sel.filter(o => o.t === 'shape' && WB.LINES.includes(o.kind) && !o.locked); if (!bar || !ls.length || bar.querySelector('#selLineStyle')) return; const ar = document.documentElement.lang === 'ar';
    const btn = h('button', { class: 'ib', id: 'selLineStyle', title: ar ? 'نمط الخط والسهم' : 'Line and arrowhead style', 'aria-label': 'Line style', html: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 12h13"/><path d="M14 7l6 5-6 5z" fill="currentColor"/></svg>', onclick: (e) => { e.stopPropagation(); const old = stage.querySelector('.linepop'); if (old) { old.remove(); return; } stage.querySelectorAll('.selpop').forEach(x => x.remove());
      const set = (k, v) => { for (const o of ls) { if (v == null || v === '') delete o[k]; else o[k] = v; } commit(); draw(); };
      const selx = (id, opts, cur, fn) => h('select', { id, style: 'height:30px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;padding:0 6px', onchange: (ev) => fn(ev.target.value) }, opts.map(([v, t]) => h('option', Object.assign({ value: v }, String(v) === String(cur) ? { selected: true } : {}), t)));
      const o0 = ls[0], row = (l, el) => h('label', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin:6px 0' }, h('span', null, l), el);
      const heads = [['open', 'Open'], ['filled', 'Filled'], ['hollow', 'Hollow triangle'], ['half', 'Half (async)'], ['diamond', 'Diamond'], ['hdiamond', 'Hollow diamond'], ['circle', 'Circle'], ['crow', "Crow's foot"], ['bar', 'Bar'], ['none', 'None']];
      const dashes = { '': 'Solid', '6,4': 'Dashed', '2,3': 'Dotted', '10,3,2,3': 'Dash-dot' };
      const lbl = h('input', { type: 'text', id: 'lsLabel', value: o0.label || '', placeholder: ar ? 'نص على الخط' : 'Label on the line', style: 'width:150px;height:30px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 6px', onchange: (ev) => set('label', ev.target.value) });
      const pop = h('div', { class: 'linepop selpop', style: 'padding:10px 12px;min-width:250px', onmousedown: (ev) => ev.stopPropagation() }, row(ar ? 'رأس السهم' : 'Arrowhead', selx('lsHead', heads, o0.head || 'open', (v) => set('head', v === 'open' ? '' : v))), row(ar ? 'النمط' : 'Pattern', selx('lsDash', Object.entries(dashes), o0.dash ? o0.dash.join(',') : '', (v) => set('dash', v ? v.split(',').map(Number) : null))), row(ar ? 'السمك' : 'Width', selx('lsW', [['', 'Default (3)'], ['1', '1'], ['1.5', '1.5'], ['2', '2'], ['4', '4'], ['6', '6']], o0.lw || '', (v) => set('lw', v ? +v : null))), row(ar ? 'النص' : 'Label', lbl));
      const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); pop.style.left = Math.max(4, bb.left - sb.left) + 'px'; pop.style.top = (bb.bottom - sb.top + 6) + 'px'; stage.append(pop); } });
    bar.insertBefore(btn, bar.querySelector('#selRecolor') || null); selBarPos();
  }

  /* Align and distribute the selection (2+ objects; distribute needs 3+) */
  function alignSel(mode) {
    const os = S.sel.filter(o => !o.locked && !(o.t === 'shape' && WB.LINES.includes(o.kind) && (o.a1 || o.a2))); if (os.length < 2) return;
    const bs = os.map(o => ({ o, b: WB.bbox(o) })), x0 = Math.min(...bs.map(q => q.b.x)), x1 = Math.max(...bs.map(q => q.b.x + q.b.w)), y0 = Math.min(...bs.map(q => q.b.y)), y1 = Math.max(...bs.map(q => q.b.y + q.b.h));
    if (mode === 'dh' || mode === 'dv') { if (os.length < 3) return; const h = mode === 'dh'; bs.sort((p, q) => h ? p.b.x - q.b.x : p.b.y - q.b.y); const tot = bs.reduce((s, q) => s + (h ? q.b.w : q.b.h), 0), gap = ((h ? x1 - x0 : y1 - y0) - tot) / (bs.length - 1); let p = h ? x0 : y0; for (const q of bs) { const d = p - (h ? q.b.x : q.b.y); carry([q.o], h ? d : 0, h ? 0 : d, new Set(os)); p += (h ? q.b.w : q.b.h) + gap; } }
    else for (const q of bs) { const b = q.b; let dx = 0, dy = 0; if (mode === 'l') dx = x0 - b.x; if (mode === 'r') dx = x1 - b.x - b.w; if (mode === 'c') dx = (x0 + x1) / 2 - b.x - b.w / 2; if (mode === 't') dy = y0 - b.y; if (mode === 'b') dy = y1 - b.y - b.h; if (mode === 'm') dy = (y0 + y1) / 2 - b.y - b.h / 2; carry([q.o], dx, dy, new Set(os)); }
    WB.relink(S.board.objs); commit(); draw(); selBar();
  }
  S.alignSel = alignSel;
  function addAlign() {
    const bar = $('#selbar'); if (!bar || S.sel.length < 2 || bar.querySelector('#selAlign')) return; const ar = document.documentElement.lang === 'ar';
    const ic = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${p}</svg>`;
    const defs = [['l', ar ? 'محاذاة لليسار' : 'Align left', '<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>'], ['c', ar ? 'محاذاة للمنتصف' : 'Align centre', '<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>'], ['r', ar ? 'محاذاة لليمين' : 'Align right', '<path d="M20 3v18"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="10" y="14" width="7" height="4" rx="1"/>'], ['t', ar ? 'محاذاة للأعلى' : 'Align top', '<path d="M3 4h18"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="7" rx="1"/>'], ['m', ar ? 'محاذاة للوسط' : 'Align middle', '<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>'], ['b', ar ? 'محاذاة للأسفل' : 'Align bottom', '<path d="M3 20h18"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="10" width="4" height="7" rx="1"/>'], ['dh', ar ? 'توزيع أفقي' : 'Distribute horizontally', '<path d="M4 4v16M20 4v16"/><rect x="9" y="8" width="6" height="8" rx="1"/>'], ['dv', ar ? 'توزيع رأسي' : 'Distribute vertically', '<path d="M4 4h16M4 20h16"/><rect x="8" y="9" width="8" height="6" rx="1"/>']];
    const btn = h('button', { class: 'ib', id: 'selAlign', title: ar ? 'محاذاة وتوزيع' : 'Align and distribute', 'aria-label': 'Align', html: ic('<path d="M4 3v18"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="7" height="4" rx="1"/>'), onclick: (e) => { e.stopPropagation(); const old = stage.querySelector('.alignpop'); if (old) { old.remove(); return; } stage.querySelectorAll('.selpop').forEach(x => x.remove()); const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); const pop = h('div', { class: 'alignpop selpop', style: 'display:grid;grid-template-columns:repeat(4,38px);gap:4px;padding:8px', onmousedown: (ev) => ev.stopPropagation() }, defs.map(d => h('button', { class: 'ib', 'data-mode': d[0], title: d[1], 'aria-label': d[1], html: ic(d[2]), onclick: () => alignSel(d[0]) }))); pop.style.left = Math.max(4, bb.left - sb.left) + 'px'; pop.style.top = (bb.bottom - sb.top + 6) + 'px'; stage.append(pop); } });
    bar.insertBefore(btn, bar.querySelector('#selRecolor') || null); selBarPos();
  }

  /* Colours button: fill and outline colours for ANY selection (one or many; shapes, device symbols, notes, text, ink, lines). Palette plus a full colour picker and hex field. */
  const fillKeyOf = (o) => o.t === 'shape' ? (WB.LINES.includes(o.kind) ? null : 'fill') : o.t === 'swimlane' ? 'fill' : (o.t === 'note' || o.t === 'text' || o.t === 'stroke') ? (o.t === 'stroke' && (o.color === 'rainbow' || o.color === 'galaxy') ? null : 'color') : null;
  const strokeKeyOf = (o) => o.t === 'shape' ? 'stroke' : o.t === 'swimlane' ? 'stroke' : null;
  /* a lane also has a title band, which is coloured on its own */
  const bandKeyOf = (o) => o.t === 'swimlane' ? 'headfill' : null;
  const keyFor = (o, kind) => kind === 'fill' ? fillKeyOf(o) : kind === 'head' ? bandKeyOf(o) : strokeKeyOf(o);
  function addRecolor() {
    const bar = $('#selbar'); if (!bar || bar.querySelector('#selRecolor')) return; const objs = S.sel.filter(o => !o.locked); if (!objs.length) return;
    if (!objs.some(o => fillKeyOf(o) || strokeKeyOf(o) || bandKeyOf(o))) return;
    const ar = document.documentElement.lang === 'ar';
    const btn = h('button', { class: 'ib', id: 'selRecolor', title: ar ? 'الألوان (تعبئة وحدود)' : 'Colours (fill and outline)', 'aria-label': 'Colours', html: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="9" cy="9" r="6" fill="#4f8ff7" opacity=".85"/><circle cx="15" cy="9" r="6" fill="#ffb900" opacity=".85"/><circle cx="12" cy="15" r="6" fill="#e81123" opacity=".85"/></svg>', onclick: (e) => { e.stopPropagation(); recolorPop(bar, btn); } });
    bar.append(btn); selBarPos();
  }
  function recolorPop(bar, btn) {
    const old = stage.querySelector('.recolorpop'); if (old) { old.remove(); return; }
    const ar = document.documentElement.lang === 'ar'; const objs = S.sel.filter(o => !o.locked);
    const apply = (kind, c) => { for (const o of objs) { const k = keyFor(o, kind); if (k) o[k] = c; } commit(); draw(); mark(); };
    const rows = [];
    const mkRow = (kind, label, pal, cur) => {
      const sw = (c) => h('button', { class: 'dot', 'data-color': c, title: c, style: 'width:22px;height:22px;border-radius:50%;border:1px solid rgba(0,0,0,.25);background:' + (c === 'transparent' ? 'repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0 0/8px 8px' : c), onclick: () => apply(kind, c === 'transparent' ? 'rgba(0,0,0,0)' : c) });
      const pick = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#4f8ff7', style: 'width:34px;height:26px;padding:0;border:0;background:none', oninput: (e) => { hex.value = e.target.value; apply(kind, e.target.value); } });
      const hex = h('input', { type: 'text', value: /^#[0-9a-f]{6}$/i.test(cur) ? cur : '', placeholder: '#RRGGBB', maxlength: 9, style: 'width:84px;height:26px;border-radius:6px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);padding:0 6px', onchange: (e) => { let v = e.target.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{3,8}$/i.test(v)) { pick.value = v.length === 7 ? v : pick.value; apply(kind, v); } } });
      return h('div', { class: 'rrow', 'data-kind': kind, style: 'margin:6px 0' }, h('div', { style: 'font-weight:700;margin-bottom:5px' }, label), h('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;max-width:260px' }, pal.map(sw)), h('div', { style: 'display:flex;align-items:center;gap:8px;margin-top:6px' }, pick, hex, h('span', { style: 'color:var(--text-2);font-size:11px' }, ar ? 'لون مخصص' : 'Custom')));
    };
    const anyF = objs.find(o => fillKeyOf(o)), anyS = objs.find(o => strokeKeyOf(o)), anyB = objs.find(o => bandKeyOf(o));
    const extra = ['#000000', '#ffffff', '#e81123', '#0063b1', '#107c10', '#8e24aa', '#f7630c'].concat(WB_TEMPLATES.palettes.okabe, WB_TEMPLATES.palettes.grey);
    if (anyF) rows.push(mkRow('fill', ar ? 'التعبئة' : 'Fill', WB.SHAPE_FILLS.concat(extra, ['transparent']), anyF[fillKeyOf(anyF)] || ''));
    if (anyS) rows.push(mkRow('stroke', ar ? 'الحدود' : 'Outline', WB.SHAPE_STROKES.concat(extra), anyS[strokeKeyOf(anyS)] || ''));
    if (anyB) rows.push(mkRow('head', ar ? 'شريط العنوان' : 'Title band', WB.SHAPE_FILLS.concat(extra), anyB[bandKeyOf(anyB)] || ''));
    const mark = () => pop.querySelectorAll('.rrow').forEach(r => { const o = objs.find(x => keyFor(x, r.dataset.kind)); const cur = o && o[keyFor(o, r.dataset.kind)]; r.querySelectorAll('.dot').forEach(d => { d.style.outline = d.dataset.color === cur ? '2px solid var(--accent)' : ''; }); });
    const pop = h('div', { class: 'recolorpop selpop', style: 'padding:10px 12px;min-width:240px;cursor:default', onmousedown: (e) => e.stopPropagation() }, h('div', { style: 'color:var(--text-2);font-size:11px' }, objs.length + (ar ? ' عنصر محدد' : ' selected')), ...rows);
    const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); pop.style.left = Math.max(4, bb.left - sb.left) + 'px'; stage.append(pop);
    /* three colour rows can be taller than the window: open on the roomier side of the bar and scroll inside, so no row is unreachable */
    const below = window.innerHeight - bb.bottom - 12, above = bb.top - 12, nat = pop.offsetHeight;
    if (nat > below) { const useAbove = above > below; pop.style.maxHeight = Math.max(160, Math.min(useAbove ? above : below, nat)) + 'px'; pop.style.overflowY = 'auto'; pop.style.top = (useAbove ? Math.max(4, bb.top - sb.top - Math.min(nat, above) - 6) : (bb.bottom - sb.top + 6)) + 'px'; }
    else pop.style.top = (bb.bottom - sb.top + 6) + 'px';
    mark();
  }
  function selBarBase() {
    stage.querySelectorAll('.recolorpop,.alignpop,.linepop').forEach(e => e.remove());
    stage.querySelectorAll('.selbar').forEach(e => e.remove());
    if (!S.sel.length || S.tool !== 'select' && S.tool !== 'lasso' || S.editing && !(S.sel.length === 1 && S.sel[0] === S.editing && (S.editing.t === 'note' || S.editing.t === 'text'))) return;
    const bar = h('div', { class: 'selbar', id: 'selbar', onmousedown: (e) => { if (S.editing && e.target.tagName !== 'INPUT') e.preventDefault(); } });
    const o = S.sel[0], locked = S.sel.every(x => x.locked);
    const viaLasso = S.selLasso && S.selLasso.length === S.sel.length && S.sel.every((x, i) => x === S.selLasso[i]);
    if (S.sel.length === 1 && (o.t === 'note' || o.t === 'text' || o.t === 'shape' && !WB.LINES.includes(o.kind)) && !locked && !viaLasso) { noteBar(bar, o); stage.append(bar); selBarPos(); return; }
    if (S.sel.length === 1 && (o.t === 'shape' && WB.LINES.includes(o.kind) || o.t === 'image') && !locked && !viaLasso) { lineBar(bar, o); stage.append(bar); selBarPos(); return; }
    if (S.sel.length > 1 && !locked && !viaLasso && (S.sel.every(x => x.t === 'shape' && !WB.LINES.includes(x.kind)) || S.sel.every(x => x.t === 'text'))) { /* web 2026-11-25: a selection of only text boxes shows colour, size dropdown, text style, comment, delete, duplicate, more */
      /* web (2026-11-25, one sample, synthetic Shift-click): circle + rectangle selected by Shift-click show fill, outline, font size, text style, comment, delete, more. Homogeneous closed shapes, Shift-click only; other multi-selections are not verified. Menu items of More are our assumption. */
      const first = S.sel[0], proxy = new Proxy(first, { set(t, k, v) { for (const x of S.sel) x[k] = v; return true; } });
      noteBar(bar, proxy);
      for (const id of ['selEdit', 'selBold']) { const b = bar.querySelector('#' + id); if (b) b.remove(); }
      const oldMore = bar.querySelector('#selMore');
      const moreBtn = h('button', { class: 'ib', id: 'selMore', title: 'More', 'aria-label': 'More', html: WEB_SEL.More, onclick: () => { stage.querySelectorAll('.selpop').forEach(e => e.remove()); const m = h('div', { class: 'selpop' }, [['Group', () => S.groupSel()], ['Ungroup', () => S.ungroupSel()], ['Duplicate', duplicate], ['Bring to Front', bringFront], ['Send to Back', sendBack], ['Lock', () => { S.sel.forEach(x => { x.locked = true; }); commit(); renderChrome(); draw(); }]].map(([l, fn]) => h('button', { class: 'pi', style: 'height:40px;padding:0 14px;font-size:15px;display:block;width:100%;text-align:left', onclick: () => { stage.querySelectorAll('.selpop').forEach(e => e.remove()); fn(); } }, l))); const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); stage.append(m); fitSelPop(m, bar, stage); } });
      const del = h('button', { class: 'ib', id: 'selDel', title: 'Delete', 'aria-label': 'Delete', html: WEB_SEL.Delete, onclick: deleteSel });
      const cp2 = S.sel.every(x => x.t === 'text') ? h('button', { class: 'ib', id: 'selDup', title: 'Duplicate', 'aria-label': 'Duplicate', html: WEB_SEL.Copy, onclick: duplicate }) : null; if (oldMore) { oldMore.before(del); if (cp2) oldMore.before(cp2); oldMore.replaceWith(moreBtn); } else bar.append(...[del, cp2, moreBtn].filter(Boolean));
      stage.append(bar); selBarPos(); return;
    }
    if (!locked && (S.sel.length > 1 || viaLasso)) {
      /* web (2026-11-25): lasso-selected items, even a single note, get a 4-button bar: New comment, Delete, Copy, More (Duplicate, Lock). Multi-selection by other means is assumed to match: unverified. */
      const pop = (items) => { stage.querySelectorAll('.selpop').forEach(e => e.remove()); if (!items) return; const m = h('div', { class: 'selpop' }, items); const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); m.style.left = (bb.left - sb.left) + 'px'; m.style.top = (bb.top - sb.top) + 'px'; m.style.transform = 'translateY(-100%)'; m.style.width = bb.width + 'px'; m.style.boxSizing = 'border-box'; m.style.borderRadius = '4px 4px 0 0'; m.style.borderBottom = '1px solid #e0e0e0'; m.style.padding = '0'; stage.append(m); fitSelPop(m, bar, stage); /* web: the menu sits flush on the bar, same width, 40 px rows, divider */ };
      const mi = (label, fn) => h('button', { class: 'pi', style: 'height:40px;padding:0 14px;font-size:15px;display:block;width:100%;text-align:left', onclick: () => { pop(null); fn(); } }, label);
      bar.classList.add('note'); bar.append(
        h('button', { class: 'ib', id: 'selComment', title: 'New comment', 'aria-label': 'New comment', html: WEB_SEL['New comment'], onclick: () => { const bb = S.sel.map(WB.bbox); const x1 = Math.max(...bb.map(b => b.x + b.w)), y0 = Math.min(...bb.map(b => b.y)); const c = { id: WB.uid(), t: 'comment', x: x1 - 20, y: y0 - 20, w: 34, h: 34, text: '' }; c.layer = S.board.activeLayer; S.board.objs.push(c); S.sel = [c]; S.selLasso = null; commit(); draw(); editText(c); } }),
        h('button', { class: 'ib', id: 'selDel', title: 'Delete', 'aria-label': 'Delete', html: WEB_SEL.Delete, onclick: deleteSel }),
        h('button', { class: 'ib', id: 'selCopy', title: 'Copy', 'aria-label': 'Copy', html: WEB_SEL.Copy, onclick: () => { S.clip = JSON.parse(JSON.stringify(S.sel)); } }),
        h('button', { class: 'ib', id: 'selMore', title: 'More', 'aria-label': 'More', html: WEB_SEL.More, onclick: () => pop([mi('Group', () => S.groupSel()), mi('Ungroup', () => S.ungroupSel()), mi('Duplicate', duplicate), mi('Lock', () => { S.sel.forEach(x => { x.locked = true; }); commit(); renderChrome(); draw(); })]) }));
      stage.append(bar); selBarPos(); return;
    }
    const colorable = S.sel.length === 1 && (o.t === 'note' || o.t === 'shape' && !WB.LINES.includes(o.kind) || o.t === 'text');
    if (colorable && !locked) {
      const cols = o.t === 'note' ? WB.NOTE_COLORS : o.t === 'text' ? ['#201f1e', '#e81123', '#0063b1', '#107c10', '#8e24aa'] : ['#4f8ff7', '#e81123', '#107c10', '#ffb900', '#8e24aa', '#6b6b6b', '#ffffff'];
      for (const c of cols) bar.append(h('button', { class: 'dot', 'data-color': c, style: `background:${c};border:1px solid rgba(0,0,0,.2)`, onclick: () => { if (o.t === 'note') o.color = c; else if (o.t === 'text') o.color = c; else o.fill = c; commit(); draw(); } }));
    }
    if (!locked) bar.append(h('button', { class: 'ib', id: 'selDup', title: 'Duplicate (Ctrl+D)', html: IC.dup, onclick: duplicate }), h('button', { class: 'ib', id: 'selFront', title: 'Bring to front', html: IC.front, onclick: bringFront }));
    bar.append(h('button', { class: 'ib' + (locked ? ' on' : ''), id: 'selLock', title: locked ? 'Unlock' : 'Lock', html: IC.lock, onclick: () => { const to = !locked; S.sel.forEach(x => x.locked = to); commit(); renderChrome(); draw(); } }));
    if (!locked) bar.append(h('button', { class: 'ib', id: 'selDel', title: 'Delete', html: IC.trash, onclick: deleteSel }));
    stage.append(bar); selBarPos();
  }
  function lineBar(bar, o) {
    /* web (2026-11-25): a single selected image gets comment, delete, duplicate, alt text, more (no colour button), built here too. A selected line/connector gets a 6-button bar: Line color picker, New comment, Delete, Copy, Edit Alt text, More (Duplicate, Bring to Front, Send to Back, Lock). Colour popup is the 13-colour set, flush above the bar. */
    const pop = (items) => { stage.querySelectorAll('.selpop').forEach(e => e.remove()); if (!items) return; const m = h('div', { class: 'selpop flushtop' }, items); const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); m.style.left = (bb.left - sb.left) + 'px'; m.style.top = (bb.top - sb.top) + 'px'; m.style.transform = 'translateY(-100%)'; m.style.width = bb.width + 'px'; stage.append(m); fitSelPop(m, bar, stage); };
    const mi = (label, fn) => h('button', { class: 'pi', style: 'height:40px;padding:0 14px;font-size:15px;display:block;width:100%;text-align:left', onclick: () => { pop(null); fn(); } }, label);
    const cur = o.stroke || '#1f1f1f';
    bar.classList.add('note', 'linebar'); bar.append(
      ...(o.t === 'image' ? [] : [h('button', { class: 'ib', id: 'selLineColor', title: 'Line color', 'aria-label': 'Line color picker', html: `<svg viewBox="0 0 16 16" height="16" width="16"><circle cx="8" cy="8" r="7" fill="${cur}"></circle></svg>`, onclick: () => pop([h('div', { class: 'cgrid wide' }, WB.SHAPE_STROKES.map(c => h('button', { class: 'dot' + (c === cur ? ' sel' : ''), 'data-color': c, style: `background:${c}`, onclick: () => { o.stroke = c; commit(); pop(null); draw(); selBar(); } })))]) })]),
      h('button', { class: 'ib', id: 'selComment', title: 'New comment', 'aria-label': 'New comment', html: WEB_SEL['New comment'], onclick: () => { const b = WB.bbox(o); const c = { id: WB.uid(), t: 'comment', x: b.x + b.w - 20, y: b.y - 20, w: 34, h: 34, text: '' }; c.layer = S.board.activeLayer; S.board.objs.push(c); S.sel = [c]; commit(); draw(); editText(c); } }),
      h('button', { class: 'ib', id: 'selDel', title: 'Delete', 'aria-label': 'Delete', html: WEB_SEL.Delete, onclick: deleteSel }),
      o.t === 'image' ? h('button', { class: 'ib', id: 'selDup', title: 'Duplicate', 'aria-label': 'Duplicate', html: WEB_SEL.Copy, onclick: duplicate }) : h('button', { class: 'ib', id: 'selCopy', title: 'Copy', 'aria-label': 'Copy', html: WEB_SEL.Copy, onclick: () => { S.clip = JSON.parse(JSON.stringify([o])); } }),
      h('button', { class: 'ib', id: 'selAlt', title: 'Edit Alt text', 'aria-label': 'Edit Alt text', html: WEB_SEL['Edit Alt text'], onclick: () => dialog('Alt text', o.alt || '', (v) => { o.alt = v; commit(); }) }),
      h('button', { class: 'ib', id: 'selMore', title: 'More', 'aria-label': 'More', html: WEB_SEL.More, onclick: () => pop([mi('Duplicate', duplicate), mi('Bring to Front', bringFront), mi('Send to Back', sendBack), mi('Lock', () => { o.locked = true; commit(); renderChrome(); draw(); })]) }));
  }
  function noteBar(bar, o) {
    const pop = (items) => { stage.querySelectorAll('.selpop').forEach(e => e.remove()); if (!items) return; const m = h('div', { class: 'selpop', onmousedown: (e) => { if (S.editing && e.target.tagName !== 'INPUT') e.preventDefault(); } }, items); const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(); m.style.left = (bb.left - sb.left) + 'px'; m.style.top = (bb.bottom - sb.top + 6) + 'px'; if (m.querySelector('.cgrid.wide')) { m.classList.add('flush'); m.style.top = (bb.bottom - sb.top) + 'px'; m.style.width = bb.width + 'px'; } stage.append(m); };
    const mi = (label, fn, extra) => h('button', { class: 'pi', onclick: () => { pop(null); fn(); }, style: extra || '' }, label);
    const isS = o.t === 'shape', cp = isS ? 'fill' : 'color', isT = o.t === 'text', fk = isT ? 'size' : 'fs', sizes = (isT ? [] : [['Auto', 0]]).concat([['Small', 20], ['Medium', 32], ['Large', 48], ['Extra Large', 68]]);
    const curV = o[fk] || 0, cur = sizes.find(x => x[1] === curV);
    const pal = isS ? WB.SHAPE_FILLS : isT ? ['#000000', '#e81123', '#f7630c', '#ffb900', '#107c10', '#0063b1', '#8e24aa', '#ffffff', '#6b6b6b'] : WB.NOTE_COLORS, ck = isT ? 'color' : 'color';
    bar.classList.add('note'); bar.append(
      h('button', { class: 'ib', id: 'selEdit', title: 'Edit text', 'aria-label': 'Edit text', html: WEB_SEL['Edit text'], onclick: () => editText(o) }),
      h('button', { class: 'ib', id: 'selBg', title: isT ? 'Text color' : 'Background color', 'aria-label': isT ? 'Text color picker' : 'Background color picker', html: `<svg viewBox="0 0 16 16" height="16" width="16"><circle cx="8" cy="8" r="7" fill="${o[cp] || '#99c9ef'}" stroke="#201f1e" stroke-width="1"></circle></svg>`, onclick: () => pop([h('div', { class: 'cgrid' + (isS ? ' wide' : '') }, pal.map(c => h('button', { class: 'dot' + (c === o[cp] ? ' sel' : ''), 'data-color': c, style: `background:${c}`, onclick: () => { o[cp] = c; commit(); pop(null); draw(); selBar(); } })))]) }),
      ...(isS ? [h('button', { class: 'ib', id: 'selOutline', title: 'Outline color', 'aria-label': 'Outline color picker', html: `<svg viewBox="0 0 16 16" height="16" width="16"><circle cx="8" cy="8" r="5.5" fill="none" stroke="${o.stroke || '#1f1f1f'}" stroke-width="3"></circle></svg>`, onclick: () => pop([h('div', { class: 'cgrid wide ring' }, WB.SHAPE_STROKES.map(c => h('button', { class: 'dot' + (c === (o.stroke || '#1f1f1f') ? ' sel' : ''), 'data-color': c, style: `border-color:${c}`, onclick: () => { o.stroke = c; commit(); pop(null); draw(); selBar(); } })))]) })] : []),
      h('button', { class: 'fsz', id: 'selSize', title: 'Font size', 'aria-label': 'Font size', onclick: () => pop(sizes.map(([l, n]) => mi(n ? `${l} ${n}` : l, () => { o[fk] = n; commit(); draw(); selBar(); })).concat([h('input', { class: 'fsin', type: 'number', min: 8, max: 300, placeholder: 'Size', onkeydown: (e) => { if (e.key === 'Enter') { o[fk] = Math.max(8, Math.min(300, +e.target.value || (isT ? 32 : 28))); commit(); pop(null); draw(); selBar(); } } })])) }, h('span', {}, curV ? (cur ? cur[0] : String(curV)) : 'Auto'), h('span', { class: 'chev', html: WEB_SEL['Font size Selector'] })),
      h('button', { class: 'ib', id: 'selTextAlign', title: 'Text alignment: ' + (o.align === 'center' ? 'centred' : o.align === 'right' ? 'right' : 'left') + ' (click to change)', 'aria-label': 'Text alignment', html: (o.align === 'center' ? '<svg viewBox="0 0 16 16" height="16" width="16"><path d="M3 4h10M5 8h6M3 12h10" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>' : o.align === 'right' ? '<svg viewBox="0 0 16 16" height="16" width="16"><path d="M3 4h10M6 8h7M3 12h10" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>' : '<svg viewBox="0 0 16 16" height="16" width="16"><path d="M3 4h10M3 8h7M3 12h10" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>'), onclick: () => { const next = o.align === 'center' ? 'right' : o.align === 'right' ? '' : 'center'; if (next) o.align = next; else delete o.align; commit(); draw(); selBar(); } }),
      h('button', { class: 'ib', id: 'selStyle', title: 'Text style', 'aria-label': 'Text style', html: WEB_SEL['Text style'], onclick: () => pop([['Handwritten', 'hand', '"Segoe Print","Comic Sans MS",cursive'], ['Professional', 'serif', 'Georgia,serif'], ['Simple', '', 'inherit'], ['Dune Rise', 'dune', '"Dune Rise",sans-serif'], ['More fonts…', 'pack', 'inherit']].map(([l, k, f]) => mi(l, () => { if (k === 'pack') { fontPicker(o); return; } o.ff = k; commit(); draw(); if (S.editing === o && S.editRestyle) S.editRestyle(); /* live: the open editor switches font at once, text and caret stay */ }, `font-family:${f}`))) }),
      h('button', { class: 'ib' + (o.bold ? ' on' : ''), id: 'selBold', title: 'Format text (bold)', 'aria-label': 'Format text', html: WEB_SEL['Format text'], onclick: () => { o.bold = !o.bold; if (S.editing === o && S.editRestyle) setTimeout(S.editRestyle, 0); commit(); draw(); selBar(); } }),
      h('button', { class: 'ib', id: 'selComment', title: 'New comment', 'aria-label': 'New comment', html: WEB_SEL['New comment'], onclick: () => { const c = { id: WB.uid(), t: 'comment', x: o.x + o.w - 20, y: o.y - 20, w: 34, h: 34, text: '' }; c.layer = S.board.activeLayer; S.board.objs.push(c); S.sel = [c]; commit(); draw(); editText(c); } }),
      h('button', { class: 'ib', id: 'selMore', title: 'More', 'aria-label': 'More', html: WEB_SEL['More'], onclick: () => pop([
        mi('Delete', deleteSel), mi('Copy', () => { S.clip = JSON.parse(JSON.stringify([o])); }), mi('Duplicate', duplicate),
        mi('Edit Alt text', () => dialog('Alt text', o.alt || '', (v) => { o.alt = v; commit(); })), mi('Bring to Front', bringFront), mi('Send to Back', sendBack),
        mi('Lock', () => { o.locked = true; commit(); renderChrome(); draw(); })]) }));
  }
  function selBarPos() {
    const bar = $('#selbar'); if (!bar || !S.sel.length) return; const v = S.board.view;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9; for (const o of S.sel) { const b = WB.bbox(o); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); }
    const sx = (x0 + x1) / 2 * v.z + v.x - bar.offsetWidth / 2, sy = y0 * v.z + v.y - bar.offsetHeight - ((S.selLasso || S.sel.length > 1) && bar.querySelector('#selMore') ? 30 : bar.classList.contains('linebar') ? 35 : bar.classList.contains('note') ? 42 : 12);
    bar.style.left = Math.max(34, Math.min(W - bar.offsetWidth - 4, sx)) + 'px'; let y1 = -1e9; for (const o of S.sel) { const b = WB.bbox(o); y1 = Math.max(y1, b.y + b.h); } bar.style.top = Math.max(4, sy < 4 ? (bar.classList.contains('linebar') ? y1 * v.z + v.y + 10 : y0 * v.z + v.y + 20) : sy) + 'px'; /* web (2026-11-25): a line bar that cannot fit above flips below the line */
  }
  /* keep a selection-bar popup inside the stage: above the bar when it fits, below it otherwise */
  function fitSelPop(m, bar, stage) {
    const bb = bar.getBoundingClientRect(), sb = stage.getBoundingClientRect(), hh = m.offsetHeight;
    if (bb.top - sb.top - hh >= 4) { m.style.top = (bb.top - sb.top) + 'px'; m.style.transform = 'translateY(-100%)'; }
    else {
      m.style.top = (bb.bottom - sb.top + 4) + 'px'; m.style.transform = 'none'; m.classList.add('below');
      if (m.style.borderRadius) { m.style.borderRadius = '0 0 4px 4px'; m.style.borderBottom = 'none'; m.style.borderTop = '1px solid #e0e0e0'; }
    }
    const maxL = Math.max(4, sb.width - bb.width - 4);
    m.style.left = Math.min(Math.max(4, bb.left - sb.left), maxL) + 'px';
  }
  /* ---------- groups ---------- */
  function groupSel() {
    const list = S.sel.filter(o => !o.locked);
    if (list.length < 2) { toast('Select two or more objects to group'); return; }
    const g = WB.uid(); list.forEach(o => { o.g = g; }); commit(); renderChrome(); draw(); toast('Grouped ' + list.length + ' objects');
  }
  function ungroupSel() {
    const gs = new Set(S.sel.filter(o => o.g).map(o => o.g));
    if (!gs.size) { toast('Nothing in the selection is grouped'); return; }
    let n = 0; S.board.objs.forEach(o => { if (gs.has(o.g)) { delete o.g; n++; } });
    commit(); renderChrome(); draw(); toast('Ungrouped ' + n + ' objects');
  }
  S.groupSel = groupSel; S.ungroupSel = ungroupSel;
  /* Deleting a lane deletes what is inside it, because a lane is a row and a row with its boxes left floating behind is not what
     anyone meant. It says how many first, since that is the kind of delete people regret, and undo brings the lot back in one step. */
  function deleteSel() {
    const sel = S.sel.filter(o => !o.locked); if (!sel.length) return;
    const ids = new Set(sel);
    let carried = 0;
    for (const o of sel) if (o.t === 'swimlane') for (const k of laneKids(o)) if (!ids.has(k)) { ids.add(k); carried++; }
    if (carried) {
      const ar = document.documentElement.lang === 'ar';
      const ok = confirm((ar ? 'حذف اللوحة/المسار مع ' : 'Delete the lane together with the ') + carried + (ar ? ' عنصر داخله؟' : ' object' + (carried === 1 ? '' : 's') + ' inside it?'));
      if (!ok) return;
    }
    S.board.objs = S.board.objs.filter(o => !ids.has(o)); S.sel = []; commit(); renderChrome(); draw();
  }
  /* A lane carries what sits inside it: moving the lane moves the objects whose centre is in it, so a stage stays together. Objects that are selected in their own right move once. */
  function laneKids(o) {
    if (!o || o.t !== 'swimlane') return [];
    const b = WB.bbox(o);
    return S.board.objs.filter(x => x !== o && x.t !== 'swimlane' && !x.locked && (() => { const c = WB.bbox(x); return c.x + c.w / 2 >= b.x && c.x + c.w / 2 <= b.x + b.w && c.y + c.h / 2 >= b.y && c.y + c.h / 2 <= b.y + b.h; })());
  }
  function carry(list, dx, dy, skip) {
    const done = new Set(), kids = [];
    for (const o of list) { if (!o || o.locked || done.has(o)) continue; done.add(o); if (o.t === 'swimlane') kids.push(...laneKids(o)); WB.translate(o, dx, dy); }
    /* skip: objects that are being placed in their own right in the same operation, so they are never moved twice */
    for (const c of kids) { if (done.has(c) || (skip && skip.has(c))) continue; done.add(c); WB.translate(c, dx, dy); }
  }  /* Fit a lane around what sits inside it: the band stays clear of the content, with a little padding on every side. */
  function fitLane() {
    const lanes = S.sel.filter(o => o.t === 'swimlane' && !o.locked);
    if (!lanes.length) { toast('Select a lane to fit it'); return; }
    let n = 0;
    for (const l of lanes) {
      /* a connector that leaves the stage is not part of what the stage holds: its bounding box runs out to the object it points at, and
         wrapping that would drag the stage over its neighbour */
      const kids = laneKids(l).filter(k => !(k.t === 'shape' && WB.LINES.includes(k.kind))); if (!kids.length) continue;
      const band = l.band || 30, pad = 24;
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const k of kids) { const b = WB.bbox(k); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); }
      if (l.kind === 'v') { l.x = x1 - band - pad; l.y = y1 - pad; }
      else { l.x = x1 - pad; l.y = y1 - band - pad; }
      l.w = x2 - l.x + pad; l.h = y2 - l.y + pad;
      n++;
    }
    if (!n) { toast('Nothing inside the lane to fit'); return; }
    commit(); renderChrome(); draw(); toast('Fitted ' + n + (n === 1 ? ' lane' : ' lanes') + ' to the contents');
  }

  /* a copy of a set of objects keeps the connectors that join them, and loses only the ends that pointed outside the set */
  function relinkCopy(src, cp) {
    const idm = new Map(); src.forEach((o, i) => { if (o.id && cp[i]) idm.set(o.id, cp[i].id); });
    for (const o of cp) {
      if (o.a1) { if (idm.has(o.a1)) o.a1 = idm.get(o.a1); else { delete o.a1; delete o.s1; delete o.f1; } }
      if (o.a2) { if (idm.has(o.a2)) o.a2 = idm.get(o.a2); else { delete o.a2; delete o.s2; delete o.f2; } }
    }
  }
  function duplicate() {
    /* a copied lane brings copies of what sits inside it, so a stage can be reused whole; anything selected in its own right is copied once */
    const src = []; const seen = new Set();
    for (const o of S.sel) { if (o.locked || seen.has(o)) continue; seen.add(o); src.push(o); if (o.t === 'swimlane') for (const c of laneKids(o)) { if (!seen.has(c)) { seen.add(c); src.push(c); } } }
    const cp = src.map(o => { const c = JSON.parse(JSON.stringify(o)); c.id = WB.uid(); WB.translate(c, 24, 24); return c; });
    relinkCopy(src, cp);
    if (!cp.length) return; S.board.objs.push(...cp); S.sel = cp; commit(); renderChrome(); draw();
  }
  function sendBack() { if (!S.sel.length) return; const set = new Set(S.sel); S.board.objs = S.sel.concat(S.board.objs.filter(o => !set.has(o))); commit(); draw(); }
  function convertToShape() { const st = S.sel.filter(o => o.t === 'stroke' && !o.locked); if (!st.length) { toast('Select an ink stroke first'); return; } let n = 0; for (const o of st) { const en = WB.enhance(o.pts.map(p => [p[0], p[1]]), o.color, o.w); if (en) { en.alpha = o.alpha; en.id = o.id; S.board.objs[S.board.objs.indexOf(o)] = en; S.sel[S.sel.indexOf(o)] = en; n++; } } if (n) commit(); else toast('No shape recognised'); renderChrome(); draw(); }
  /* ink to a real shape: the same recognition, but the result is a shape object with a fill, not a cleaned-up stroke */
  const tintOf = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#e8f1fb'; const n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, mix = (v) => Math.round(v + (255 - v) * 0.82); return '#' + [mix(r), mix(g), mix(b)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  function inkToShape() {
    const st = S.sel.filter(o => o.t === 'stroke' && !o.locked);
    if (!st.length) { toast('Select an ink stroke first'); return; }
    let n = 0;
    for (const o of st) {
      const f = WB.shapeFromStroke(o); if (!f) continue;
      const sh = { id: o.id, t: 'shape', kind: f.kind, x: f.x, y: f.y, w: f.w, h: f.h, fill: tintOf(o.color), stroke: o.color || '#1f1f1f', text: '', layer: o.layer, alpha: o.alpha };
      S.board.objs[S.board.objs.indexOf(o)] = sh; S.sel[S.sel.indexOf(o)] = sh; n++;
    }
    if (n) { commit(); toast('Turned ' + n + (n === 1 ? ' stroke' : ' strokes') + ' into a shape'); } else toast('No shape recognised');
    renderChrome(); draw();
  }
  S.inkToShape = inkToShape;
  /* swimlanes: a lane is a normal object, so it saves, moves, resizes and exports like one */
  /* pan just enough to bring an object on screen, keeping the zoom (used when a new lane is placed beside another one) */
  function ensureVisible(o) {
    const b = WB.bbox(o), v = S.board.view, m = 40;
    const x0 = b.x * v.z + v.x, y0 = b.y * v.z + v.y, x1 = (b.x + b.w) * v.z + v.x, y1 = (b.y + b.h) * v.z + v.y;
    if (x1 > W - m) v.x -= x1 - (W - m);
    if (x0 < m) v.x += m - Math.min(x0, m);
    if (y1 > H - m) v.y -= y1 - (H - m);
    if (y0 < m) v.y += m - Math.min(y0, m);
    touch();
  }
  function addSwimlane(kind) {
    if (blockNonEditableLayer()) return;
    const c = center(), vert = kind === 'v', n = S.board.objs.filter(o => o.t === 'swimlane').length + 1; let beside = false;
    const o = vert
      ? { id: WB.uid(), t: 'swimlane', kind: 'v', x: Math.round(c.x - 220), y: Math.round(c.y - 260), w: 200, h: 520, text: 'Lane ' + n, layer: S.board.activeLayer }
      : { id: WB.uid(), t: 'swimlane', kind: 'h', x: Math.round(c.x - 320), y: Math.round(c.y - 110), w: 640, h: 220, text: 'Lane ' + n, layer: S.board.activeLayer };
    /* if something is selected, the lane is drawn around it instead of the middle of the view */
    const picked = S.sel.filter(x => x.t !== 'swimlane' && !x.locked);
    if (picked.length) {
      const band = o.band || 30, pad = 24;
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const k of picked) { const b = WB.bbox(k); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); }
      if (vert) { o.x = Math.round(x1 - band - pad); o.y = Math.round(y1 - pad); }
      else { o.x = Math.round(x1 - pad); o.y = Math.round(y1 - band - pad); }
      o.w = Math.round(x2 - o.x + pad); o.h = Math.round(y2 - o.y + pad);
    } else {
      /* a lane selected: the new lane goes beside it (below a horizontal lane, to the right of a vertical one), the same size and
         aligned, instead of landing over the middle of the view on top of the lane you are working on */
      const ref = S.sel.filter(x => x.t === 'swimlane' && !x.locked);
      if (ref.length) {
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        for (const k of ref) { const b = WB.bbox(k); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); }
        const gap = 24, last = ref[ref.length - 1];
        if (vert) { o.x = Math.round(x2 + gap); o.y = Math.round(y1); }
        else { o.y = Math.round(y2 + gap); o.x = Math.round(x1); }
        /* beside a lane of the same kind, match its size so a stack of stages stays even; a lane of the other kind keeps its default size */
        if (last.kind === o.kind) {
          if (vert) { o.w = Math.round(last.w) || o.w; o.h = Math.round(y2 - y1) || o.h; }
          else { o.w = Math.round(x2 - x1) || o.w; o.h = Math.round(last.h) || o.h; }
        }
        beside = true;
      }
    }
    /* nothing selected and no lane to sit beside: step clear of what is already on the board, the way a sticker does, instead of
       landing on top of the last lane */
    if (!picked.length && !beside) { const sp = freeSpot(o.w, o.h, o.x, o.y); o.x = sp.x; o.y = sp.y; ensureVisible(o); }
    S.board.objs.unshift(o); S.sel = [o]; if (beside) ensureVisible(o); commit(); renderChrome(); draw();
    return o;
  }
  S.addSwimlane = addSwimlane;
  S.convertToShape = convertToShape; S.sendBack = sendBack;
  function bringFront() { const set = new Set(S.sel); S.board.objs = S.board.objs.filter(o => !set.has(o)).concat(S.sel); commit(); draw(); }
  S.deleteSel = deleteSel; S.duplicate = duplicate; S.selBar = selBar;

  /* ---------- text editing ---------- */
  function editText(o) {
    if (o.locked || !(o.t === 'note' || o.t === 'text' || o.t === 'comment' || o.t === 'swimlane' || o.t === 'shape' && !WB.LINES.includes(o.kind))) return;
    finishEdit();
    S.editing = o; S.editOrig = o.text || ''; const v = S.board.view, b = WB.bbox(o);
    const ta = h('textarea', { class: 'inline', id: 'inlineEdit', spellcheck: 'false', placeholder: o.t === 'note' ? 'Add text' : o.t === 'text' ? 'Start typing' : '' }); ta.value = o.text || '';
    const place = () => {
      /* a vertical lane's title runs up the band, so its editor is turned to match and sits inside the band strip */
      if (o.t === 'swimlane' && o.kind === 'v') {
        const band = o.band || 30, bw = Math.max(60, (o.h - 16) * v.z), bh = Math.max(18, band * v.z * 0.92);
        const cx = (o.x + band / 2) * v.z + v.x, cy = (o.y + o.h / 2) * v.z + v.y;
        ta.style.left = (cx - bw / 2) + 'px'; ta.style.top = (cy - bh / 2) + 'px'; ta.style.width = bw + 'px'; ta.style.height = bh + 'px';
        ta.style.transformOrigin = 'center'; ta.style.transform = 'rotate(-90deg)'; ta.style.textAlign = 'center';
        ta.style.fontSize = (14 * v.z) + 'px'; ta.style.lineHeight = '1.2'; ta.style.fontWeight = '700'; ta.style.color = o.color || (WB.isDark(o.headfill || '#e8f1fb') ? '#ffffff' : '#201f1e');
        ta.style.background = o.headfill || '#e8f1fb'; ta.dir = 'auto'; ta.style.outline = 'none';
        return;
      }
      const pad = o.t === 'note' ? 12 : o.t === 'shape' ? 8 : 0, padY = o.t === 'text' ? 15 : pad, padX = o.t === 'text' ? 12 : pad, fs = (o.t === 'text' ? o.size : o.t === 'note' ? (o.fs || 28) : 18);
      ta.style.left = ((b.x + padX + (o.t === 'comment' ? 42 : 0)) * v.z + v.x) + 'px'; ta.style.top = ((b.y + padY) * v.z + v.y) + 'px'; ta.style.width = ((o.t === 'text' ? (o.w || 400) - 24 : o.t === 'comment' ? 200 : b.w - 2 * pad) * v.z) + 'px';
      ta.style.overflow = 'visible'; /* never clip tall glyphs (Arabic fallback fonts are taller than the line box); the box still grows with the text */ ta.style.height = Math.max(fs * 1.7 * v.z, (o.t === 'text' || o.t === 'comment' ? 0 : (b.h - 2 * pad) * v.z)) + 'px'; ta.style.fontSize = (fs * v.z) + 'px'; ta.style.lineHeight = '1.3';
      ta.style.color = o.t === 'shape' ? (WB.isDark(o.fill || '#99c9ef') ? '#fff' : '#201f1e') : (o.t === 'text' ? (o.color || '#201f1e') : '#201f1e'); ta.dir = 'auto'; ta.style.textAlign = o.t === 'shape' ? 'center' : (o.align === 'center' ? 'center' : o.align === 'right' ? 'right' : 'start');
      ta.style.fontFamily = WB.famOf(o.ff, 'inherit'); ta.style.fontWeight = o.bold ? '700' : '400'; if (o.t === 'note' || o.t === 'text') ta.style.outline = 'none';
      if (o.t === 'text' && o.wFit) {
        /* an auto-fitted box that holds one line keeps not wrapping while it is edited again: its width was measured on the canvas and
           can be a little narrower than the editor's own text, so it grows as it is typed into. A box that was already wrapping keeps
           wrapping, though: adding a word to a paragraph must add a line, not turn the paragraph into one long line that runs off the
           slide. */
        /* how many lines the board itself draws: measured on the canvas with the box's own font, with a little slack, because a fitted
           box is exactly as wide as its text and an exact-width measure can split the last word off */
        const ctxm = ctx; ctxm.save(); ctxm.font = (o.bold ? 'bold ' : '') + (o.size || 32) + 'px ' + WB.famOf(o.ff, WB.FONT);
        const lines = WB.wrap(ctxm, o.text || '', Math.max(40, (o.w || 400) - 24) * 1.03 + 4).length; ctxm.restore();
        if (lines <= 1) ta.style.whiteSpace = 'pre';
      }
      if (o.t === 'shape') ta.style.background = o.fill || '#99c9ef';
      if (o.t === 'note') ta.style.background = o.color;
      if (o.t === 'comment') { ta.style.background = '#fff'; ta.style.padding = '6px 8px'; }
    };
    place();
    S.editRestyle = () => { const s0 = ta.selectionStart, e0 = ta.selectionEnd, f = document.activeElement === ta; place(); if (o.t === 'text' && ta.scrollWidth > ta.clientWidth) ta.style.width = (ta.scrollWidth + 6) + 'px'; if (ta.scrollHeight > ta.clientHeight) ta.style.height = ta.scrollHeight + 'px'; /* a wider font may wrap onto a second line: never clip it */ liveFit(); if (f) ta.focus(); try { ta.setSelectionRange(s0, e0); } catch (e) { } };
    /* an auto-fitted text box was sized for the old text on the canvas; the editor widens itself so longer text (and Arabic, whose editor metrics differ) is never cut off or hidden while editing */
    const grow = () => { if (o.t === 'text' && ta.scrollWidth > ta.clientWidth) ta.style.width = (ta.scrollWidth + 6) + 'px'; };
    /* the dashed frame follows the editor while typing or changing font: text boxes grow in height (and width when auto-fitted) so no line ever sits outside the frame */
    const h0 = o.t === 'text' ? WB.bbox(o).h : 0;
    const liveFit = () => {
      if (o.t !== 'text') return; const z = S.board.view.z, base = Math.max(((o.size || 32) * 1.7) * z, 0);
      grow(); ta.style.height = base + 'px'; const need = ta.scrollHeight; ta.style.height = Math.max(base, need) + 'px';
      const nh = Math.max(h0, Math.ceil(need / z) + 30); if (nh !== (o.h || h0)) o.h = nh;
      if (o.wFit) { const nw = Math.ceil((ta.clientWidth) / z) + 24; if (nw > o.w) o.w = nw; }
      draw();
    };
    S.editLiveFit = liveFit;
    ta.addEventListener('input', () => { grow(); liveFit(); });
    if (o.t === 'comment') {
      /* layout read from the web comment composer (242x~110 card, 2px purple border, header, input, Post): dev-time measurement, see DIFFERENCES.md */
      const card = h('div', { class: 'commentcard', id: 'commentCard', onmousedown: (e) => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); } },
        h('div', { class: 'cchead' }, h('span', { class: 'ccav' }, 'ME'), h('span', { class: 'ccname' }, 'You'),
          h('button', { class: 'ccx', id: 'commentCancel', 'aria-label': 'Cancel', title: 'Cancel', html: '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>', onclick: () => { ta.value = ''; finishEdit(); } })),
        ta,
        h('button', { class: 'ccpost', id: 'commentPost', disabled: true, title: 'Post comment (Ctrl + Enter)', 'aria-label': 'Post comment (Ctrl + Enter)', html: '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M2 2l12 6-12 6 2-6z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>', onclick: () => finishEdit() }));
      const pin = (o.x) * v.z + v.x, piny = (o.y) * v.z + v.y; card.style.left = (pin + 29) + 'px'; card.style.top = (piny - 1) + 'px';
      ta.removeAttribute('style'); ta.placeholder = '@mention or comment'; ta.addEventListener('input', () => { $('#commentPost').disabled = !ta.value.trim(); });
      stage.append(card);
    } else stage.append(ta);
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); grow();
    ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { finishEdit(); } if (e.key === 'Enter' && (e.ctrlKey || o.t === 'swimlane')) finishEdit(); }); /* a lane title is one line: Enter commits it */
    ta.addEventListener('input', () => { if (o.t === 'text') { o.text = ta.value; const ctx2 = ctx; ctx2.font = `${o.size}px ${WB.FONT}`; ta.style.height = (WB.wrap(ctx2, ta.value, (o.w || 400) - 24).length * o.size * 1.3 + 4) * v.z + 'px'; } });
    ta.addEventListener('blur', () => finishEdit());
    selBar(); draw();
  }
  function finishEdit() {
    const o = S.editing; if (!o) return; const ta = $('#inlineEdit'); S.editing = null;
    let changed2 = false; if (ta) { const val = ta.value; ta.remove(); const changed = S.editOrig !== val || o._new; o.text = val; if (o.t === 'text' && !S.editOrig && !o.wFit && val.trim()) { o.wFit = true; /* web: a text box shrinks to its text once typing is done (measured: 'Align Alpha' box = text width + about 8 px each side at 46%); used so alignment centres follow the visible text */ const fam = o.ff === 'hand' ? '"Segoe Print","Comic Sans MS",cursive' : o.ff === 'serif' ? 'Georgia,"Times New Roman",serif' : WB.FONT; ctx.save(); ctx.font = (o.bold ? 'bold ' : '') + o.size + 'px ' + fam; const mw = Math.max(...WB.wrap(ctx, val, (o.w || 400) - 24).map(l => ctx.measureText(l).width)); ctx.restore(); o.w = Math.min(o.w || 400, Math.max(60, Math.ceil(mw) + 24)); } const cc = $('#commentCard'); if (cc) cc.remove(); if ((o.t === 'text' || o.t === 'comment') && !val.trim()) { S.board.objs = S.board.objs.filter(x => x !== o); S.sel = S.sel.filter(x => x !== o); changed2 = true; } if (changed || changed2) commit(); }
    renderChrome(); draw();
  }
  /* Input diagnostics: OFF by default, shown only when switched on in Settings, never saved, nothing leaves the computer. A small panel lists the last touch / pen / mouse / touchpad events so a real device can show what Windows really sends. */
  (function () {
    let box = null, log = [], cnt = {}, handlers = [];
    const fmt = (e) => { const t = e.type; if (t === 'wheel') return 'wheel ctrl=' + (e.ctrlKey ? 1 : 0) + ' dy=' + Math.round(e.deltaY) + ' mode=' + e.deltaMode; if (/^touch/.test(t)) return t + ' touches=' + e.touches.length; if (/^mouse|^click/.test(t)) return t + ' btn=' + e.buttons; return t.replace('pointer', 'p-') + ' ' + e.pointerType + '#' + e.pointerId + ' b=' + e.buttons + (e.width ? ' w=' + Math.round(e.width) + 'x' + Math.round(e.height) : '') + ' pr=' + (e.pressure || 0).toFixed(2) + ' on=' + (e.target && (e.target.id || e.target.tagName) || '?'); };
    const draw = () => { if (!box) return; let ti = {}; try { ti = S.touchInfo ? S.touchInfo() : {}; } catch (_) { } box.textContent = 'INPUT DIAGNOSTICS (local only)\ntool=' + S.tool + ' z=' + (S.board ? S.board.view.z.toFixed(2) : '-') + ' | touches=' + (ti.n || 0) + ' lock=' + (ti.lock ? 1 : 0) + ' ignored=' + (ti.ignored || 0) + '\ncounts: ' + Object.entries(cnt).map(([k, v]) => k + '=' + v).join(' ') + '\n' + log.slice(-9).join('\n'); };
    const on = (t, f) => { window.addEventListener(t, f, true); handlers.push([t, f]); }; /* window capture runs before the gesture code, so events it swallows are still listed */
    S.diag = (v) => {
      S.diagOn = !!v; for (const [t, f] of handlers) window.removeEventListener(t, f, true); handlers = []; if (box) { box.remove(); box = null; } if (!S.diagOn) return;
      log = []; cnt = {}; box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:56px;z-index:99999;margin:0;padding:8px 10px;background:rgba(20,20,20,.88);color:#e8ffe8;font:11px/1.35 Consolas,monospace;border-radius:6px;pointer-events:none;max-width:70vw;white-space:pre-wrap'; document.body.appendChild(box);
      for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'mousedown', 'wheel']) on(t, (e) => { const k = (e.pointerType || e.type) + ':' + e.type.replace('pointer', 'p'); cnt[k] = (cnt[k] || 0) + 1; log.push(fmt(e)); if (log.length > 40) log.shift(); draw(); });
      let mv = 0; on('pointermove', (e) => { const k = (e.pointerType) + ':move'; cnt[k] = (cnt[k] || 0) + 1; if (++mv % 15 === 1) { log.push(fmt(e)); if (log.length > 40) log.shift(); } draw(); });
      draw();
    };
  })();
  S.editText = editText; S.finishEdit = finishEdit;

  /* ---------- pointer interaction ---------- */
  let drag = null;
  function bindCanvas() {
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp); canvas.addEventListener('pointerleave', () => { if (S.eraserAt && !drag) { S.eraserAt = null; draw(); } });
    /* touchscreen: two or more fingers pan AND pinch-zoom the board from ANY tool (pinch zooms about the fingers' centre, the centre's movement pans, so you can do both in one gesture); a stroke, laser or drag that the first finger had started is dropped when the second finger lands, and nothing is drawn or selected until every finger is lifted.
       Zoom only starts once the fingers have spread or closed by ZDEAD px, so a plain two-finger pan never zooms by accident. Adding or lifting a finger re-bases the gesture (no jump). A touch that lands while a pen or mouse is drawing (a resting palm) is ignored completely. A long-press context menu right after a gesture is suppressed. */
    const act = new Set(); /* pen/mouse pointers that are currently pressed on the board */
    const tch = new Map(), ign = new Set(); let tchLock = false, tchSnap = null, tchZoom = false, tchBase = 0, tchEnd = 0, tchLast = null, tchRaf = 0; const ZDEAD = 12;
    S.touchInfo = () => ({ n: tch.size, lock: tchLock, zoom: tchZoom, ignored: ign.size });
    const tcEat = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
    const tcStat = () => { let cx = 0, cy = 0; const n = tch.size; for (const t of tch.values()) { cx += t.x; cy += t.y; } cx /= n; cy /= n; let d = 0; for (const t of tch.values()) d += Math.hypot(t.x - cx, t.y - cy); return { cx, cy, d: d / n }; };
    const tcRebase = () => { if (tch.size >= 2) { tchLast = tcStat(); tchBase = tchLast.d; } else tchLast = null; };
    /* the gesture is applied once per frame from ALL finger positions (each finger reports its own pointermove, so reading them one by one would look like a spread change) */
    const tcApply = () => {
      tchRaf = 0; if (!tchLock || tch.size < 2 || !tchLast) return;
      const p0 = tchLast, p1 = tcStat(), v = S.board.view, r = canvas.getBoundingClientRect(); let k = 1;
      if (!tchZoom && Math.abs(p1.d - tchBase) * 2 > ZDEAD) { tchZoom = true; p0.d = p1.d; } /* dead zone passed: zoom from here on, no sudden jump */
      if (tchZoom && p0.d > 4 && p1.d > 4) k = Math.max(0.01, Math.min(5, v.z * (p1.d / p0.d))) / v.z;
      /* keep the board point that was under the old centre under the new centre */
      v.x = (p1.cx - r.left) - ((p0.cx - r.left) - v.x) * k; v.y = (p1.cy - r.top) - ((p0.cy - r.top) - v.y) * k; v.z *= k; tchLast = p1; touch(); draw();
    };
    /* listens on the document (capture) so a finger that lands on the text editor or after the editor closed still belongs to the gesture */
    /* safety: if the system loses a finger or pen (window loses focus, an up event never arrives) never stay stuck in a gesture or ignore touches forever */
    let tchT = 0; const tcReset = () => { tch.clear(); ign.clear(); act.clear(); tchLock = false; tchZoom = false; tchLast = null; if (tchRaf) { cancelAnimationFrame(tchRaf); tchRaf = 0; } };
    window.addEventListener('blur', tcReset); document.addEventListener('visibilitychange', () => { if (document.hidden) tcReset(); });
    document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { const now = performance.now(); /* a primary touch means the system has no other finger down: any remembered finger is stale (lost up event), so one finger always draws */ if ((e.isPrimary || now - tchT > 20000) && (tch.size || ign.size || tchLock)) { const keep = [...act]; tcReset(); keep.forEach(i => act.add(i)); } } }, true);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) document.addEventListener(t, (e) => { if (e.pointerType === 'touch') tchT = performance.now(); }, true);
    const surf = (e) => e.target === canvas || (e.target && e.target.id === 'inlineEdit');
    document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && surf(e) && e.buttons) act.add(e.pointerId); }, true);
    document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !e.buttons) act.delete(e.pointerId); }, true);
    for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, (e) => { if (e.pointerType !== 'touch') act.delete(e.pointerId); }, true);
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return; if (!(surf(e) || (tch.size > 0 && !ign.has(e.pointerId)))) return;
      if (drag && drag.pt && drag.pt !== 'touch' && act.size) { ign.add(e.pointerId); tcEat(e); return; } /* palm resting while the pen/mouse draws */
      if (tch.size === 0) { try { tchSnap = S.board.objs.map(o => [o, structuredClone(o)]); } catch (_) { tchSnap = null; } } tch.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (tch.size >= 2 && !tchLock) {
        /* the first finger may already have started a stroke, a move, a resize, a selection box or a new text box: undo all of it so a two-finger gesture never changes an object */
        tchLock = true; tchZoom = false;
        const snapRestore = () => { if (!tchSnap) return; for (const [o, c] of tchSnap) { for (const k of Object.keys(o)) if (!(k in c)) delete o[k]; Object.assign(o, structuredClone(c)); } S.board.objs = tchSnap.map(q => q[0]); S.guides = []; S.marquee = null; S.lassoPts = null; };
        if (drag) { if (drag.k === 'ink') { S.live = null; } else if (drag.k === 'laser') { S.laser = []; } else if (!(drag.k === 'pan')) snapRestore(); drag = null; canvas.classList.remove('pan'); canvas.classList.remove('grabbing'); selBar(); }
        else if (tchSnap && S.board.objs.length > tchSnap.length) { /* a tap with the text/sticky/shape tool already placed something: take it back too */ snapRestore(); S.sel = []; if (S.editing) { S.editing = null; const ta = document.getElementById('inlineEdit'); if (ta) ta.remove(); } renderChrome(); }
        if (S.editing) finishEdit(); draw();
        for (const id of tch.keys()) { try { document.documentElement.setPointerCapture(id); } catch (_) {} } /* keep receiving every finger even if the editor closes under it */
      }
      if (tchLock) { tcRebase(); tcEat(e); }
    }, true);
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') return; if (ign.has(e.pointerId)) { tcEat(e); return; } const q = tch.get(e.pointerId); if (!q) return;
      q.x = e.clientX; q.y = e.clientY;
      if (tchLock) { if (!tchRaf) tchRaf = requestAnimationFrame(tcApply); tcEat(e); }
    }, true);
    const tcUp = (e) => {
      if (e.pointerType !== 'touch') return; if (ign.has(e.pointerId)) { ign.delete(e.pointerId); tcEat(e); return; } if (!tch.has(e.pointerId)) return;
      if (tchLock && tchRaf) { cancelAnimationFrame(tchRaf); tcApply(); } tch.delete(e.pointerId);
      if (tchLock) { tcEat(e); tcRebase(); if (tch.size === 0) { tchLock = false; tchZoom = false; tchEnd = performance.now(); } }
    };
    document.addEventListener('pointerup', tcUp, true); document.addEventListener('pointercancel', tcUp, true);
    canvas.addEventListener('pointerdown', (e) => { if (drag && !drag.pt) { drag.pt = e.pointerType; drag.pid = e.pointerId; } }); /* runs after onDown: remember which device owns the drag */
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect();
      if (S.ruler) { const w0 = toWorld(e.clientX - r.left, e.clientY - r.top), { lx, ly } = rLocal(w0); if (Math.abs(lx) <= S.ruler.len / 2 && Math.abs(ly) <= S.ruler.h / 2 + 20 / S.board.view.z) { S.ruler.a += (e.deltaY < 0 ? -1 : 1) * Math.PI / 180; /* web: 1 degree per wheel notch */ draw(); return; } }
      /* trackpad: two-finger scroll pans the board, pinch (ctrlKey wheel) zooms; a mouse wheel notch still zooms */
      const now = performance.now(), dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, dx = e.deltaMode === 1 ? e.deltaX * 33 : e.deltaX;
      if (e.ctrlKey) { zoomAt(Math.exp(-dy * 0.01), e.clientX - r.left, e.clientY - r.top); return; }
      /* chosen for the trackpad and mouse (touchscreen pinch is separate and DOES zoom, see the touch handlers above): without Ctrl every wheel event pans, whatever the device; zoom is Ctrl+wheel, pinch (reported as Ctrl+wheel), the +/- buttons, or the setting "Mouse wheel zooms" for people with a physical mouse. Shift+wheel pans sideways. */
      if (S.data.settings.wheelZoom && (e.deltaMode === 1 || (dx === 0 && Number.isInteger(dy) && dy !== 0 && (Math.abs(dy) % 100 === 0 || Math.abs(dy) % 120 === 0))) && now - (S.lastPanWheel || 0) >= 400) { zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); return; }
      S.lastPanWheel = now; const v = S.board.view; if (e.shiftKey && dx === 0) v.x -= dy; else { v.x -= dx; v.y -= dy; } touch(); draw(); }, { passive: false });
    canvas.addEventListener('dblclick', (e) => {
      const r = canvas.getBoundingClientRect(), p = toWorld(e.clientX - r.left, e.clientY - r.top);
      if (S.tool !== 'select') return;
      const o = hitTop(p.x, p.y); if (o) { S.sel = [o]; editText(o); return; }
      if (blockNonEditableLayer()) return;
      const t = { id: WB.uid(), t: 'text', x: p.x, y: p.y, w: 260, size: 24, color: '#201f1e', text: '' }; t.layer = S.board.activeLayer; S.board.objs.push(t); S.sel = [t]; editText(t);
    });
    canvas.addEventListener('mousedown', (e) => e.preventDefault());
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault(); if (e.ctrlKey) return; if (tchLock || performance.now() - tchEnd < 500) return; /* no long-press menu during or right after a multi-finger gesture */
      const r = canvas.getBoundingClientRect(), p = toWorld(e.clientX - r.left, e.clientY - r.top), o = hitTop(p.x, p.y);
      if (!o) { if (S.tool !== 'select') return; if (S.sel.length) { S.sel = []; selBar(); draw(); } const pa = S.clip && S.clip.length;
        popMenu({ getBoundingClientRect: () => ({ top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX }) }, [{ text: 'Paste', dis: !pa, fn: () => { const cp = JSON.parse(JSON.stringify(S.clip)); cp.forEach(x => { x.id = WB.uid(); x.layer = S.board.activeLayer; }); relinkCopy(S.clip, cp); S.board.objs.push(...cp); S.sel = cp; commit(); renderChrome(); draw(); } }, { text: 'Select all', fn: () => { S.sel = WB.layerOrder(S.board).filter(o => !WB.layerLocked(S.board, o)); renderChrome(); draw(); } }]); return; }
      if (!S.sel.includes(o)) { S.sel = [o]; renderChrome(); draw(); }
      const lk = S.sel.every(x => x.locked), one = S.sel.length === 1, txt = one && ['note', 'text', 'comment', 'shape'].includes(o.t) && !WB.LINES.includes(o.kind);
      popMenu({ getBoundingClientRect: () => ({ top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX }) }, [
        { text: 'Edit text', dis: !txt || lk, fn: () => editText(o) },
        { text: 'Copy', fn: () => { S.clip = JSON.parse(JSON.stringify(S.sel)); } },
        { text: 'Duplicate', dis: lk, fn: duplicate },
        { text: 'Group', dis: S.sel.length < 2, fn: groupSel },
        { text: 'Ungroup', dis: !S.sel.some(x => x.g), fn: ungroupSel },
        { text: 'Fit lane to contents', dis: !S.sel.some(x => x.t === 'swimlane'), fn: fitLane },
        '-',
        { text: 'Bring to front', dis: lk, fn: bringFront },
        { text: 'Send to back', dis: lk, fn: sendBack },
        { text: lk ? 'Unlock' : 'Lock', fn: () => { const to = !lk; S.sel.forEach(x => { x.locked = to; }); commit(); renderChrome(); draw(); } },
        { text: 'Alt text…', dis: !one, fn: () => dialog('Alt text', o.alt || '', (v) => { o.alt = v; commit(); }) },
        '-',
        { text: 'Delete', dis: lk, fn: deleteSel }]);
    });
  }
  /* topmost object under the cursor; hidden and locked layers are skipped, object-level locks stay reachable so they can be unlocked */
  const hitTop = (x, y) => { const tol = 4 / S.board.view.z, list = WB.layerOrder(S.board); for (let i = list.length - 1; i >= 0; i--) { if (WB.layerLocked(S.board, list[i])) continue; if (WB.hit(list[i], x, y, tol)) return list[i]; } return null; };
  function pos(e) { const r = canvas.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }
  const rLocal = (w) => { const r = S.ruler, c = Math.cos(-r.a), sn = Math.sin(-r.a), dx = w.x - r.x, dy = w.y - r.y; return { lx: dx * c - dy * sn, ly: dx * sn + dy * c }; };
  const rWorld = (lx, ly) => { const r = S.ruler, c = Math.cos(r.a), sn = Math.sin(r.a); return [r.x + lx * c - ly * sn, r.y + lx * sn + ly * c]; };
  const rSnap = (w, side) => { const { lx } = rLocal(w), r = S.ruler; return rWorld(Math.max(-r.len / 2, Math.min(r.len / 2, lx)), side * r.h / 2); };
  /* drawing, placing or pasting onto a hidden or locked layer would put work where nobody can see it or pick it up again, so the tool says so
     instead of doing it silently */
  function blockNonEditableLayer() {
    const b = S.board, L = b && (b.layers || []).find(l => l.id === b.activeLayer);
    if (!L) return false;
    if (L.visible === false) { toast('The layer you are working on is hidden. Show it in Layers, or pick another layer.'); return true; }
    if (L.locked) { toast('The layer you are working on is locked. Unlock it in Layers, or pick another layer.'); return true; }
    return false;
  }
  function onDown(e) {
    if (S.editing) finishEdit(); closeMenu();
    const { sx, sy } = pos(e), w = toWorld(sx, sy); try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    if (e.button === 1 || e.button === 2 || (S.space && e.button === 0)) { drag = { k: 'pan', sx, sy, vx: S.board.view.x, vy: S.board.view.y }; return; }
    if (e.button === 0 && (S.pending || isInk()) && blockNonEditableLayer()) return;
    if (S.pending && S.pending.t === 'shape' && e.button === 0) { drag = { k: 'place', pd: S.pending, x0: w.x, y0: w.y, moved: false }; return; } /* web (2026-11-25): a drag with a closed shape armed draws it corner to corner */
    if (S.pending) { placeAt(w.x, w.y); return; }
    if (S.spaceDown) { drag = { k: 'pan', sx, sy, vx: S.board.view.x, vy: S.board.view.y, moved: false }; canvas.classList.add('grabbing'); return; }
    if (S.tool === 'pan') { drag = { k: 'pan', sx, sy, vx: S.board.view.x, vy: S.board.view.y, moved: false }; canvas.classList.add('grabbing'); return; }
    let snap = 0;
    if (S.ruler && S.tool !== 'erase' && S.tool !== 'lasso') {
      const { lx, ly } = rLocal(w), r = S.ruler, tol = (S.board.view.z >= 1 ? 29 : 29 + Math.min(4, 4 * (1 - S.board.view.z) / 0.45)) / S.board.view.z; /* web (2026-11-25, ruler at 79 degrees, edge distance in screen px): 100% and 200% zoom: 28 and 26 snapped, 31 and 30 did not; 55% zoom: 32 snapped, 35 did not. The zoom-dependent part is a fit to those points, approximate. */
      if (Math.abs(lx) <= r.len / 2 + tol && Math.abs(ly) <= r.h / 2 + tol) {
        const dT = Math.abs(ly + r.h / 2), dB = Math.abs(ly - r.h / 2);
        if (isInk() && Math.min(dT, dB) < tol) snap = dT < dB ? -1 : 1;
        else if (Math.abs(lx) <= r.len / 2 && Math.abs(ly) <= r.h / 2) { drag = { k: 'ruler', lx: w.x, ly: w.y }; return; }
      }
    }
    if (S.tool === 'laser') { S.laser = [{ x: w.x, y: w.y, t: performance.now() }]; drag = { k: 'laser' }; draw(); return; }
    if (isInk()) {
      const c = inkCfg(); const pr = e.pointerType === 'pen' && e.pressure ? e.pressure : 1;
      const p0 = snap ? rSnap(w, snap) : [w.x, w.y];
      S.live = { t: 'stroke', pts: [[p0[0], p0[1], pr]], color: c.color, w: c.w, hl: c.hl, arrow: c.arrow, alpha: c.alpha };
      drag = { k: 'ink', shift: e.shiftKey, start: p0, snap }; S.sel = []; selBar(); draw(); return;
    }
    if (S.tool === 'erase') { drag = { k: 'erase', changed: false }; eraseAt(w); return; }
    if (S.tool === 'lasso') { S.lassoPath = [[w.x, w.y]]; drag = { k: 'lasso' }; S.sel = []; S.selLasso = null; selBar(); draw(); return; }
    // select tool
    if (S.sel.length === 1 && S.sel[0].t === 'note' && !S.sel[0].locked) {
      const n = S.sel[0], z = S.board.view.z, off = 21 / z;
      for (const c of [['nw', n.x, n.y], ['ne', n.x + n.w, n.y], ['sw', n.x, n.y + n.h], ['se', n.x + n.w, n.y + n.h]]) if (Math.hypot(c[1] - w.x, c[2] - w.y) * z < 11) { drag = { k: 'resize', h: c[0], o: n, orig: JSON.parse(JSON.stringify(n)) }; return; }
      for (const [dir, x, y] of [['top', n.x + n.w / 2, n.y - off], ['bottom', n.x + n.w / 2, n.y + n.h + off], ['left', n.x - off, n.y + n.h / 2], ['right', n.x + n.w + off, n.y + n.h / 2]]) if (Math.hypot(x - w.x, y - w.y) * z < 11) {
        const gap = 24, c = { id: WB.uid(), t: 'note', x: n.x, y: n.y, w: n.w, h: n.h, color: n.color, text: '', fs: n.fs, ff: n.ff, bold: n.bold };
        if (dir === 'top') c.y = n.y - n.h - gap; else if (dir === 'bottom') c.y = n.y + n.h + gap; else if (dir === 'left') c.x = n.x - n.w - gap; else c.x = n.x + n.w + gap;
        c.layer = S.board.activeLayer; S.board.objs.push(c); S.sel = [c]; commit(); renderChrome(); selBar(); draw(); return;
      }
      const lk = { x: n.x + 17, y: n.y + n.h - 35, w: 36, h: 26 };
      if (w.x >= lk.x && w.x <= lk.x + lk.w && w.y >= lk.y && w.y <= lk.y + lk.h) { n.liked = !n.liked; commit(); draw(); return; }
    }
    { const gb = groupBox(), z = S.board.view.z; if (gb) for (const [hh, cx, cy] of [['nw', gb.x, gb.y], ['ne', gb.x + gb.w, gb.y], ['sw', gb.x, gb.y + gb.h], ['se', gb.x + gb.w, gb.y + gb.h]]) if (Math.hypot(cx - w.x, cy - w.y) * z < 11) { drag = { k: 'gresize', h: hh, box: gb, orig: S.sel.map(o => { const b = WB.bbox(o); return { o, x: o.x, y: o.y, w: o.t === 'text' ? b.w : o.w, h: o.h, size: o.size }; }) }; return; } }
    if (S.sel.length === 1 && S.sel[0].t === 'shape' && !WB.LINES.includes(S.sel[0].kind) && !S.sel[0].locked) {
      const n = S.sel[0], z = S.board.view.z;
      for (const c of [['nw', n.x, n.y], ['ne', n.x + n.w, n.y], ['sw', n.x, n.y + n.h], ['se', n.x + n.w, n.y + n.h]]) if (Math.hypot(c[1] - w.x, c[2] - w.y) * z < 11) { drag = { k: 'resize', h: c[0], o: n, orig: JSON.parse(JSON.stringify(n)) }; return; }
    }
    if (S.sel.length === 1 && S.sel[0].t === 'text' && !S.sel[0].locked) {
      const n = S.sel[0], b = WB.bbox(n), z = S.board.view.z;
      for (const c of [['w', b.x, b.y], ['e', b.x + b.w, b.y], ['w', b.x, b.y + b.h], ['e', b.x + b.w, b.y + b.h]]) if (Math.hypot(c[1] - w.x, c[2] - w.y) * z < 11) { drag = { k: 'resize', h: c[0], o: n, orig: JSON.parse(JSON.stringify(n)) }; return; }
    }
    if (S.sel.length === 1 && !S.sel[0].locked) {
      for (const hd of (S.sel[0].t === 'note' ? [{ k: 'se', x: S.sel[0].x + S.sel[0].w, y: S.sel[0].y + S.sel[0].h }] : handles(S.sel[0]))) if (Math.hypot(hd.x - w.x, hd.y - w.y) * S.board.view.z < 11) { drag = { k: 'resize', h: hd.k, o: S.sel[0], orig: JSON.parse(JSON.stringify(S.sel[0])) }; return; }
    }
    const o = hitTop(w.x, w.y);
    if (o) {
      const grp = o.g ? WB.expandGroups(S.board, [o]).filter(x => !WB.layerHidden(S.board, x)) : [o]; /* a grouped object brings its whole group */
      if (e.shiftKey || e.ctrlKey) { const all = grp.every(x => S.sel.includes(x)); S.sel = all ? S.sel.filter(x => !grp.includes(x)) : S.sel.concat(grp.filter(x => !S.sel.includes(x))); S.shiftSel = S.sel.slice(); }
      else if (!grp.every(x => S.sel.includes(x))) S.sel = grp;
      drag = { k: 'move', lx: w.x, ly: w.y, moved: false }; selBar(); draw();
    } else if (e.shiftKey || e.button === 0) { /* web (2026-11-25): in Select mode a drag on empty canvas draws a selection rectangle (no pan) */ if (!e.shiftKey) { S.sel = []; S.selLasso = null; selBar(); } S.marquee = { x0: w.x, y0: w.y, x1: w.x, y1: w.y }; drag = { k: 'marquee', base: S.sel.slice() }; draw(); }
    else { S.sel = []; selBar(); drag = { k: 'pan', sx, sy, vx: S.board.view.x, vy: S.board.view.y, moved: false }; canvas.classList.add('pan'); draw(); }
  }
  function selBounds(list) { let b = null; for (const o of list) { const q = WB.bbox(o); b = b ? { x: Math.min(b.x, q.x), y: Math.min(b.y, q.y), x2: Math.max(b.x2, q.x + q.w), y2: Math.max(b.y2, q.y + q.h) } : { x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }; } return b; }
  /* alignment guides: while moving, the moved box snaps to edges and centres of other objects within ~6 screen px and shows temporary dashed guide lines (web original also shows blue dotted guide lines and centre-snaps; colour about #1d1dff (text sample; a shape sample read #2e3dfa), ~1.5px, dash 3/2 sampled from a web screenshot at 46% zoom; the 6 px threshold and which edges snap are our choice) */
  function alignSnap(b0, tx, ty, moving) {
    const z = S.board.view.z, th = 10 / z, ids = new Set(moving.map(o => o.id));
    const nb = { x: b0.x + tx, y: b0.y + ty, x2: b0.x2 + tx, y2: b0.y2 + ty };
    const mx = [nb.x, (nb.x + nb.x2) / 2, nb.x2], my = [nb.y, (nb.y + nb.y2) / 2, nb.y2];
    let bx = null, by = null;
    for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if (!isFinite(q.x)) continue; const ox = [q.x, q.x + q.w / 2, q.x + q.w], oy = [q.y, q.y + q.h / 2, q.y + q.h];
      for (const a of mx) for (const c of ox) { const d = c - a; if (Math.abs(d) <= th && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, at: c }; }
      for (const a of my) for (const c of oy) { const d = c - a; if (Math.abs(d) <= th && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, at: c }; } }
    const sx = bx ? bx.d : 0, sy = by ? by.d : 0, lines = [];
    const fb = { x: nb.x + sx, y: nb.y + sy, x2: nb.x2 + sx, y2: nb.y2 + sy };
    /* draw a guide for every coordinate the snapped box now shares with other objects (edges and centres), each spanning all objects on it */
    const fx = [fb.x, (fb.x + fb.x2) / 2, fb.x2], fy = [fb.y, (fb.y + fb.y2) / 2, fb.y2];
    if (bx) { const done = []; for (const a of fx) { if (Math.abs(a - bx.at) > 0.5 && !fx.some(() => false)) { } }
      const xs = new Set(); for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if (!isFinite(q.x)) continue; for (const c of [q.x, q.x + q.w / 2, q.x + q.w]) if (fx.some(a => Math.abs(a - c) < 0.5)) xs.add(Math.round(c * 100) / 100); }
      for (const X of xs) { let y0 = fb.y, y1 = fb.y2; for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if ([q.x, q.x + q.w / 2, q.x + q.w].some(c => Math.abs(c - X) < 0.5)) { y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); } } lines.push({ x0: X, y0, x1: X, y1 }); } }
    if (by) { const ys = new Set(); for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if (!isFinite(q.x)) continue; for (const c of [q.y, q.y + q.h / 2, q.y + q.h]) if (fy.some(a => Math.abs(a - c) < 0.5)) ys.add(Math.round(c * 100) / 100); }
      for (const Y of ys) { let x0 = fb.x, x1 = fb.x2; for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if ([q.y, q.y + q.h / 2, q.y + q.h].some(c => Math.abs(c - Y) < 0.5)) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x + q.w); } } lines.push({ x0, y0: Y, x1, y1: Y }); } }
    /* equal-spacing guides (web: solid double-headed blue arrows with dotted end ticks when the gap to a neighbour equals a gap between two other objects; measured on the web build, the snap threshold and neighbour rules are our reading of one sample) */
    const others = []; for (const o of S.board.objs) { if (ids.has(o.id) || o.t === 'stroke') continue; const q = WB.bbox(o); if (isFinite(q.x) && q.w > 0 && q.h > 0) others.push({ x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }); }
    const spacing = (ax) => {
      const lo = ax ? 'y' : 'x', hi = ax ? 'y2' : 'x2', clo = ax ? 'x' : 'y', chi = ax ? 'x2' : 'y2';
      const m = ax ? { x: fb.x + sx0(0), y: fb.y, x2: fb.x2, y2: fb.y2 } : fb;
      const ov = (a, b) => Math.min(a[chi], b[chi]) - Math.max(a[clo], b[clo]) > 0;
      const gaps = []; for (const a of others) for (const b of others) if (a !== b && a[hi] < b[lo] - 2 && ov(a, b)) gaps.push({ g: b[lo] - a[hi], a, b });
      let L = null, R = null; for (const o of others) { if (!ov(o, m)) continue; if (o[hi] <= m[lo]) { if (!L || o[hi] > L[hi]) L = o; } else if (o[lo] >= m[hi]) { if (!R || o[lo] < R[lo]) R = o; } }
      let best = null; const tryg = (gm, dir) => { for (const q of gaps) { const d = gm - q.g; if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d: dir * d, q, dir }; } };
      if (R) tryg(R[lo] - m[hi], 1); if (L) tryg(m[lo] - L[hi], -1);
      let eq = null; if (L && R) { const d = (R[lo] - m[hi]) - (m[lo] - L[hi]); if (Math.abs(d) / 2 <= th && (!best || Math.abs(d) / 2 < Math.abs(best.d))) eq = d / 2; }
      if (!best && eq === null) return null;
      const sh = eq !== null ? eq : best.d; const mm = ax ? { x: m.x, y: m.y + sh, x2: m.x2, y2: m.y2 + sh } : { x: m.x + sh, y: m.y, x2: m.x2 + sh, y2: m.y2 };
      const out = []; const arrow = (a, b) => { const c0 = Math.max(a[clo], b[clo]), c1 = Math.min(a[chi], b[chi]), c = (c0 + c1) / 2; out.push(ax ? { arrow: 1, x0: c, y0: a[hi], x1: c, y1: b[lo], t: [[Math.min(a.x, b.x), a[hi], Math.max(a.x2, b.x2), a[hi]], [Math.min(a.x, b.x), b[lo], Math.max(a.x2, b.x2), b[lo]]] } : { arrow: 1, x0: a[hi], y0: c, x1: b[lo], y1: c, t: [[a[hi], Math.min(a.y, b.y), a[hi], Math.max(a.y2, b.y2)], [b[lo], Math.min(a.y, b.y), b[lo], Math.max(a.y2, b.y2)]] }); };
      if (R) arrow(mm, R); if (L) arrow(L, mm);
      if (best && eq === null) arrow(best.q.a, best.q.b);
      return { sh, out };
    };
    const sx0 = () => 0; let ex = 0, ey = 0;
    if (!bx) { const r = spacing(0); if (r) { ex = r.sh; fb.x += ex; fb.x2 += ex; lines.push(...r.out); } }
    if (!by) { const r = spacing(1); if (r) { ey = r.sh; fb.y += ey; fb.y2 += ey; lines.push(...r.out); } }
    return { sx: sx + ex, sy: sy + ey, lines };
  }
  function onMove(e) {
    const { sx, sy } = pos(e); if (!S.board) return; const w = toWorld(sx, sy);
    if (S.tool === 'erase') { S.eraserAt = w; if (!drag) draw(); }
    if (!drag) return;
    if (drag.k === 'place') { if (Math.hypot(w.x - drag.x0, w.y - drag.y0) * S.board.view.z > 6) drag.moved = true; if (drag.moved && WB.LINES.includes(drag.pd.kind)) { S.live = { id: 'live', t: 'shape', kind: drag.pd.kind, x: drag.x0, y: drag.y0, w: w.x - drag.x0, h: drag.pd.kind === 'elbow' ? w.y - drag.y0 : w.y - drag.y0, stroke: '#1f1f1f' }; draw(); } else if (drag.moved) { S.live = { id: 'live', t: 'shape', kind: drag.pd.kind, x: Math.min(drag.x0, w.x), y: Math.min(drag.y0, w.y), w: Math.abs(w.x - drag.x0), h: Math.abs(w.y - drag.y0), fill: '#99c9ef', text: '' }; draw(); } return; }
    if (drag.k === 'marquee') { S.marquee.x1 = w.x; S.marquee.y1 = w.y; const m = S.marquee, x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1); S.sel = drag.base.concat(WB.layerOrder(S.board).filter(o => { if (WB.layerLocked(S.board, o)) return false; const b = WB.bbox(o); return b.x >= x0 && b.x + b.w <= x1 && b.y >= y0 && b.y + b.h <= y1 && !drag.base.includes(o); /* web: an object only partly inside the rectangle is not selected */ })); draw(); return; }
    if (drag.k === 'laser') {
      /* use every pointer sample the browser coalesced between frames, and fill big gaps so a fast flick stays one smooth line */
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; const pts = (evs.length ? evs : [e]).map(q => { const o = pos(q); return toWorld(o.sx, o.sy); }), t1 = performance.now();
      pts.forEach((q, k) => { const last = S.laser[S.laser.length - 1], gap = Math.hypot(q.x - last.x, q.y - last.y) * S.board.view.z, n = Math.min(60, Math.floor(gap / 10)); for (let m = 1; m <= n; m++) S.laser.push({ x: last.x + (q.x - last.x) * m / (n + 1), y: last.y + (q.y - last.y) * m / (n + 1), t: t1 }); S.laser.push({ x: q.x, y: q.y, t: t1 }); }); draw(); return; }
    if (drag.k === 'ruler') { S.ruler.x += w.x - drag.lx; S.ruler.y += w.y - drag.ly; drag.lx = w.x; drag.ly = w.y; draw(); return; }
    if (drag.k === 'pan') { S.board.view.x = drag.vx + sx - drag.sx; S.board.view.y = drag.vy + sy - drag.sy; drag.moved = true; draw(); }
    else if (drag.k === 'ink') {
      const pts = S.live.pts, last = pts[pts.length - 1];
      if (drag.snap && S.ruler) { const q = rSnap(w, drag.snap); S.live.pts = [pts[0], [q[0], q[1], 1]]; }
      else if (drag.shift || e.shiftKey) { S.live.pts = [pts[0], [w.x, w.y, 1]]; }
      else if (Math.hypot(w.x - last[0], w.y - last[1]) * S.board.view.z >= 1.5) { const pr = e.pointerType === 'pen' && e.pressure ? e.pressure : 1; pts.push([w.x, w.y, pr]); }
      draw();
    } else if (drag.k === 'erase') eraseAt(w);
    else if (drag.k === 'lasso') { S.lassoPath.push([w.x, w.y]); draw(); }
    else if (drag.k === 'move') {
      const dx = w.x - drag.lx, dy = w.y - drag.ly; if (!drag.moved && Math.hypot(dx, dy) * S.board.view.z < 3) return; drag.moved = true;
      const glued = (o) => o.t === 'shape' && WB.LINES.includes(o.kind) && (o.a1 || o.a2) && !((!o.a1 || S.sel.some(s => s.id === o.a1)) && (!o.a2 || S.sel.some(s => s.id === o.a2))); /* web (2026-11-25, one sample): a connector with a glued end did not move when its body was dragged; unglued lines did */
      const mv = S.sel.filter(o => !o.locked && !glued(o));
      if (!drag.b0) { drag.b0 = selBounds(mv); drag.rx = 0; drag.ry = 0; drag.ax = 0; drag.ay = 0; }
      drag.rx += dx; drag.ry += dy; let tx = drag.rx, ty = drag.ry; S.guides = null;
      if (drag.b0 && !e.altKey) { const g = alignSnap(drag.b0, tx, ty, mv); tx += g.sx; ty += g.sy; S.guides = g.lines.length ? g.lines : null; }
      if (drag.b0 && !e.altKey && S.data.settings.gridSnap && !S.guides) { const G = 20; tx += Math.round((drag.b0.x + tx) / G) * G - (drag.b0.x + tx); ty += Math.round((drag.b0.y + ty) / G) * G - (drag.b0.y + ty); } /* grid snap: top-left of the moved selection lands on a 20-unit grid; Alt turns it off for one drag */
      const ddx = tx - drag.ax, ddy = ty - drag.ay; carry(mv, ddx, ddy); drag.ax = tx; drag.ay = ty; drag.lx = w.x; drag.ly = w.y; draw();
    } else if (drag.k === 'gresize') groupScale(drag, w);
    else if (drag.k === 'resize') doResize(drag, w, e.shiftKey);
  }
  /* snap a dragged resize handle to other objects' edges and centres (x and y separately, 10 screen px) and show guides */
  function resizeSnap(d, w) {
    const o = d.o, z = S.board.view.z, th = 10 / z, hx = /[ew]/.test(d.h), hy = /[ns]/.test(d.h); S.guides = null;
    if (!(o.t === 'note' || o.t === 'shape' && !WB.LINES.includes(o.kind) || o.t === 'text') || !(hx || hy)) return w;
    let bx = null, by = null;
    for (const q0 of S.board.objs) { if (q0 === o || q0.t === 'stroke') continue; const q = WB.bbox(q0); if (!isFinite(q.x)) continue;
      if (hx) for (const c of [q.x, q.x + q.w / 2, q.x + q.w]) { const dd = c - w.x; if (Math.abs(dd) <= th && (!bx || Math.abs(dd) < Math.abs(bx.d))) bx = { d: dd, at: c }; }
      if (hy) for (const c of [q.y, q.y + q.h / 2, q.y + q.h]) { const dd = c - w.y; if (Math.abs(dd) <= th && (!by || Math.abs(dd) < Math.abs(by.d))) by = { d: dd, at: c }; } }
    const lines = [], b = WB.bbox(o);
    if (bx) { let y0 = Math.min(b.y, w.y), y1 = Math.max(b.y + b.h, w.y); for (const q0 of S.board.objs) { if (q0 === o || q0.t === 'stroke') continue; const q = WB.bbox(q0); if ([q.x, q.x + q.w / 2, q.x + q.w].some(c => Math.abs(c - bx.at) < 0.5)) { y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y + q.h); } } lines.push({ x0: bx.at, y0, x1: bx.at, y1 }); }
    if (by) { let x0 = Math.min(b.x, w.x), x1 = Math.max(b.x + b.w, w.x); for (const q0 of S.board.objs) { if (q0 === o || q0.t === 'stroke') continue; const q = WB.bbox(q0); if ([q.y, q.y + q.h / 2, q.y + q.h].some(c => Math.abs(c - by.at) < 0.5)) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x + q.w); } } lines.push({ x0, y0: by.at, x1: x0 === x1 ? x1 + 1 : x1, y1: by.at }); }
    if (lines.length) S.guides = lines;
    return { x: bx ? bx.at : w.x, y: by ? by.at : w.y };
  }
  function doResize(d, w, shift) {
    const o = d.o, g = d.orig; if (!(d.h === 'p1' || d.h === 'p2')) w = resizeSnap(d, w);
    if (d.h === 'p1') { delete o.a1; delete o.s1; } else if (d.h === 'p2') { delete o.a2; delete o.s2; }
    if (d.h === 'p1') { o.x = w.x; o.y = w.y; o.w = g.x + g.w - w.x; o.h = g.y + g.h - w.y; }
    else if (d.h === 'p2') { o.w = w.x - o.x; o.h = w.y - o.y; if (shift) { if (Math.abs(o.w) > Math.abs(o.h)) o.h = 0; else o.w = 0; } }
    else if ((o.t === 'note' || o.t === 'shape') && d.h !== 'se') { const mn = o.t === 'note' ? 60 : 20, x1 = g.x + g.w, y1 = g.y + g.h; if (d.h === 'nw' || d.h === 'sw') { o.x = Math.min(w.x, x1 - mn); o.w = x1 - o.x; } else o.w = Math.max(mn, w.x - g.x); if (d.h === 'nw' || d.h === 'ne') { o.y = Math.min(w.y, y1 - mn); o.h = y1 - o.y; } else o.h = Math.max(mn, w.y - g.y); }
    else if (d.h === 'w' && o.t === 'text') { const x1 = g.x + (g.w || 400); o.x = Math.min(w.x, x1 - 60); o.w = x1 - o.x; }
    else if (d.h === 'e') o.w = Math.max(40, w.x - o.x);
    else if (o.t === 'react') { o.size = Math.max(20, Math.max(w.x - o.x, w.y - o.y)); }
    else if ((o.t === 'image' || o.t === 'sticker') && g.w) { /* web (measured, 300x200 image dragged by +100,+5 from the SE corner: width +72, aspect kept at 1.50): scale follows the pointer projected on the diagonal from the opposite corner */ const ax = d.h[1] === 'e' ? g.x : g.x + g.w, ay = d.h[0] === 's' ? g.y : g.y + g.h, hx = d.h[1] === 'e' ? g.x + g.w : g.x, hy = d.h[0] === 's' ? g.y + g.h : g.y, vx = hx - ax, vy = hy - ay; let k = ((w.x - ax) * vx + (w.y - ay) * vy) / (vx * vx + vy * vy); k = Math.max(k, 30 / g.w); o.w = g.w * k; o.h = g.h * k; o.x = d.h[1] === 'e' ? g.x : g.x + g.w - o.w; o.y = d.h[0] === 's' ? g.y : g.y + g.h - o.h; }
    else { o.w = Math.max(40, w.x - o.x); o.h = Math.max(30, w.y - o.y); }
    draw();
  }
  function strokeBox(o) {
    let b = o._bb; if (b && b.n === o.pts.length) return b;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of o.pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    b = { n: o.pts.length, x0, y0, x1, y1 }; Object.defineProperty(o, '_bb', { value: b, enumerable: false, configurable: true, writable: true }); return b;
  }
  function eraseAt(w) {
    S.eraserAt = w; const r = eraseR() / S.board.view.z; const objs = S.board.objs; let hit = null;
    for (let k = 0; k < objs.length; k++) {
      const o = objs[k]; if (o.t !== 'stroke' || o.locked) continue;
      const m = r + o.w / 2, b = strokeBox(o); if (w.x < b.x0 - m || w.x > b.x1 + m || w.y < b.y0 - m || w.y > b.y1 + m) continue;
      const pts = o.pts; let h = false;
      if (pts.length === 1) h = Math.hypot(pts[0][0] - w.x, pts[0][1] - w.y) <= m;
      else for (let i = 1; i < pts.length; i++) if (WB.distSeg(w.x, w.y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) < m) { h = true; break; }
      if (h) (hit = hit || new Set()).add(o);
    }
    if (hit && S.eraseMode === 'entire') { S.board.objs = objs.filter(o => !hit.has(o)); if (drag) drag.changed = true; }
    else if (hit) {
      const out = []; for (const o of objs) { if (!hit.has(o)) { out.push(o); continue; } for (const p of WB.erasePartial(o, w, r)) out.push(p); }
      S.board.objs = out; if (drag) drag.changed = true;
    }
    draw();
  }
  function onUp(e) {
    const d = drag; drag = null; canvas.classList.remove('pan'); canvas.classList.remove('grabbing'); if (!d) return;
    if (d.k === 'ink' && S.live) {
      let st = S.live; S.live = null;
      if (!st.hl && S.enhance && !st.arrow && !d.snap && st.pts.length > 8) { const en = WB.enhance(st.pts.map(p => [p[0], p[1]]), st.color, st.w); if (en) { en.alpha = st.alpha; st = en; } }
      S.board.objs.push(st); commit();
    } else if (d.k === 'erase') { S.eraserAt = null; if (d.changed) commit(); }
    else if (d.k === 'lasso') {
      const poly = S.lassoPath; S.lassoPath = null;
      if (poly.length > 3) { S.sel = WB.layerOrder(S.board).filter(o => { if (WB.layerLocked(S.board, o)) return false; const b = WB.bbox(o); return WB.inPoly(poly, b.x + b.w / 2, b.y + b.h / 2); }); S.selLasso = S.sel.slice(); }
      renderChrome();
    } else if (d.k === 'place') {
      const lv = S.live; S.live = null; if (!d.moved || !lv) { placeAt(d.x0, d.y0); return; }
      if (WB.LINES.includes(d.pd.kind)) { const o = { id: WB.uid(), t: 'shape', kind: d.pd.kind, x: lv.x, y: lv.y, w: lv.w, h: lv.h, stroke: '#1f1f1f' }; WB.attachAt(S.board.objs, o, 'p1', { x: o.x, y: o.y }, 6 / S.board.view.z); WB.attachAt(S.board.objs, o, 'p2', { x: o.x + o.w, y: o.y + o.h }, 6 / S.board.view.z); S.pending = null; o.layer = S.board.activeLayer; S.board.objs.push(o); S.sel = [o]; commit(); renderChrome(); draw(); return; }
      const o = { id: WB.uid(), t: 'shape', kind: d.pd.kind, x: lv.x, y: lv.y, w: Math.max(20, lv.w), h: Math.max(20, lv.h), fill: '#99c9ef', text: '' };
      o.layer = S.board.activeLayer; S.pending = null; S.board.objs.push(o); S.sel = [o]; commit(); renderChrome(); draw();
    } else if (d.k === 'move') { S.guides = null; if (d.moved) commit(); draw(); }
    else if (d.k === 'gresize') { commit(); }
    else if (d.k === 'resize') { S.guides = null; if (d.o && d.o.t === 'shape' && WB.LINES.includes(d.o.kind) && (d.h === 'p1' || d.h === 'p2')) { const o = d.o; WB.attachAt(S.board.objs, o, d.h, d.h === 'p1' ? { x: o.x, y: o.y } : { x: o.x + o.w, y: o.y + o.h }, 6 / S.board.view.z); } commit(); }
    else if (d.k === 'pan') { touch(); } else if (d.k === 'ruler' || d.k === 'laser') { } else if (d.k === 'marquee') { S.marquee = null; renderChrome(); }
    draw(); selBar();
  }

  /* ---------- keyboard ---------- */
  document.addEventListener('keyup', (e) => { if (e.code === 'Space' && S.space) { S.space = false; if (canvas && S.tool !== 'pan' && !(drag && drag.k === 'pan')) canvas.classList.remove('pan'); } });
  window.addEventListener('blur', () => { S.space = false; });
  /* ---------- recording ---------- */
  /* Records the board canvas (everything drawn, laser, zoom and pan) plus the microphone into a .webm file saved with the normal Save As dialog.
     It records the board only, not other windows. Nothing leaves the computer. If the microphone is refused, it records video only. */
  const rec = { r: null, chunks: [], t0: 0, tick: 0, stream: null, mic: null };
  async function recordToggle() {
    if (rec.r) { rec.r.stop(); return; }
    if (!canvas || !window.MediaRecorder) { toast('Recording is not available here'); return; }
    let mic = null; try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast('Microphone not available: recording the board without sound'); }
    const vs = canvas.captureStream(30), tracks = [...vs.getVideoTracks(), ...(mic ? mic.getAudioTracks() : [])];
    const stream = new MediaStream(tracks), types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], mt = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
    const r = new MediaRecorder(stream, mt ? { mimeType: mt, videoBitsPerSecond: 4000000 } : {}); rec.r = r; rec.chunks = []; rec.mic = mic; rec.t0 = Date.now();
    r.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    r.onstop = () => {
      clearInterval(rec.tick); const dot = document.getElementById('recDot'); if (dot) dot.remove(); if (rec.mic) rec.mic.getTracks().forEach(t => t.stop()); vs.getTracks().forEach(t => t.stop());
      const blob = new Blob(rec.chunks, { type: 'video/webm' }); rec.r = null; rec.mic = null; S.lastRecording = blob;
      if (blob.size) { download(((S.board && S.board.name) || 'recording').replace(/[\\/:*?"<>|]/g, '_') + '.webm', blob); toast('Recording saved'); } else toast('Nothing was recorded');
    };
    r.start(1000);
    const dot = h('div', { id: 'recDot', title: 'Recording. Click to stop', onclick: () => recordToggle() }, h('span', { class: 'rd' }), h('span', { id: 'recT' }, '0:00')); document.body.append(dot);
    rec.tick = setInterval(() => { const sec = Math.floor((Date.now() - rec.t0) / 1000); const t = document.getElementById('recT'); if (t) t.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }, 500);
    toast('Recording started');
  }
  S.recordToggle = recordToggle;
  /* ---------- slides: frames on the board shown in order with camera transitions (slides.js) ---------- */
  /* Copying a slide is what a lecturer does next when the same picture comes back with one thing changed: the frame and the objects
     inside it are duplicated one slide to the right, with new ids, so editing the copy never touches the original. A connector that
     pointed at something outside the slide keeps its shape but loses the attachment, since the object it held is not coming along. */
  function dupFrame(f, i) {
    const b = S.board, gap = 60, dx = f.w + gap;
    const inside = WB.visibleObjs(b).filter(o => { const q = WB.bbox(o); const cx = q.x + q.w / 2, cy = q.y + q.h / 2; return cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + f.h; });
    const idm = {}, gid = {}, copy = [];
    for (const o of inside) { const c = JSON.parse(JSON.stringify(o)); const nid = WB.uid(); idm[o.id] = nid; c.id = nid; delete c.locked; if (c.g) { if (!gid[c.g]) gid[c.g] = WB.uid(); c.g = gid[c.g]; } copy.push(c); }
    for (const c of copy) {
      if (Array.isArray(c.pts)) c.pts = c.pts.map(p => [p[0] + dx, p[1], p[2] || 1]);
      else c.x = (c.x || 0) + dx;
      for (const k of ['a1', 'a2']) { if (c[k]) { if (idm[c[k]]) c[k] = idm[c[k]]; else delete c[k]; } }
    }
    const nf = Object.assign({}, f, { id: WB.uid(), name: (f.name || ('Slide ' + (i + 1))) + ' copy', x: f.x + dx });
    b.frames.splice(i + 1, 0, nf);
    b.objs.push(...copy);
    commit(); draw(); if (S.framesPaint) S.framesPaint();
    toast('Slide ' + (i + 1) + ' copied to slide ' + (i + 2) + ' with ' + copy.length + ' object' + (copy.length === 1 ? '' : 's'));
  }
  S.dupFrame = dupFrame;
  function addFrame() {
    const b = S.board; b.frames = b.frames || [];
    const f = WB_SLIDES.newFrame(b.frames, center(), Math.round(Math.min(1600, Math.max(480, (W / b.view.z) * 0.7))));
    /* a new slide goes beside the last one, not on top of it: two frames in the same place drew their outlines and labels over each
       other, so the board looked like it had one slide and the second could not be worked on */
    const last = b.frames[b.frames.length - 1];
    if (last) { f.x = last.x + last.w + Math.round(f.w * 0.12); f.y = last.y; }
    b.frames.push(f);
    commit();
    /* bring the new slide into view only when it would sit off screen, so adding one does not throw away where the user was looking */
    const v = b.view, vis = { x: -v.x / v.z, y: -v.y / v.z, w: W / v.z, h: H / v.z };
    if (f.x + f.w > vis.x + vis.w || f.y + f.h > vis.y + vis.h || f.x < vis.x || f.y < vis.y) { const c = WB_SLIDES.cameraFor(f, W, H, 0.06); b.view = { x: c.x, y: c.y, z: Math.min(c.z, v.z) }; }
    draw(); toast('Slide ' + b.frames.length + ' added. Move the content inside the blue frame.'); return f;
  }
  function slideshow(mode) {
    const fr = S.board.frames || []; if (!fr.length) { toast('Add a slide frame first (More, Add slide frame)'); return; }
    closeMenu(); const home = Object.assign({}, S.board.view); const sh = S.show = { i: 0, mode: mode || 'pan', busy: false, reveal: 0 };
    const tag = h('div', { id: 'slideTag', style: 'position:absolute;right:14px;bottom:10px;z-index:45;background:rgba(0,0,0,.55);color:#fff;border-radius:12px;padding:2px 10px;font:13px sans-serif' }); const veil = h('div', { style: 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .22s;z-index:44' }); root.append(tag, veil);
    const cam = (i) => WB_SLIDES.cameraFor(fr[i], W, H, 0.04), upd = () => { tag.textContent = (sh.i + 1) + ' / ' + fr.length; };
    const set = (c) => { S.board.view.x = c.x; S.board.view.y = c.y; S.board.view.z = c.z; S.render(); };
    /* the second screen has to follow the deck when the lecturer drives the slideshow from the board keyboard: the picture it
       shows comes from the board model, so it can be pushed as soon as the slide changes, before the pan finishes */
    const sync = () => { if (!presenter.on) return; if (presenter.fi !== sh.i) { presenterMark(); presenter.fi = sh.i; presenter.lastAt = Date.now(); } presenterCount(); presenterPush(); };
    const go = (n) => { n = Math.max(0, Math.min(fr.length - 1, n)); if (n === sh.i || sh.busy) return; const from = Object.assign({}, S.board.view), to = cam(n); sh.i = n; upd(); sh.busy = true;
      if (sh.mode === 'cut') { set(to); sh.busy = false; } else if (sh.mode === 'fade') { veil.style.opacity = 1; setTimeout(() => { set(to); veil.style.opacity = 0; sh.busy = false; }, 240); }
      else { const t0 = performance.now(), dur = 650, step = (t) => { const k = (t - t0) / dur; set(WB_SLIDES.lerpCam(from, to, k, W, H)); if (k < 1 && S.show) requestAnimationFrame(step); else { set(to); sh.busy = false; } }; requestAnimationFrame(step); } };
    const maxStep = (i) => { const f = fr[i]; let m = 0; for (const o of S.board.objs) if (o.step) { const b = WB.bbox(o); if (b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y) m = Math.max(m, o.step); } return m; };
    sh.reveal = 0;
    /* one step of the deck: reveal the next hidden object on this slide, or move on a slide when there is nothing left to reveal.
       Both the board keyboard and the presenter window's buttons go through here, so the two windows can never disagree about
       which slide the class is looking at. */
    const stepTo = (dir) => { if (sh.busy) return; if (dir > 0) { if (sh.reveal < maxStep(sh.i)) { sh.reveal++; S.render(); sync(); } else { const i0 = sh.i; go(sh.i + 1); if (sh.i !== i0) { sh.reveal = 0; sync(); } } } else { if (sh.reveal > 0) { sh.reveal--; S.render(); sync(); } else { const i0 = sh.i; go(sh.i - 1); if (sh.i !== i0) { sh.reveal = maxStep(sh.i); sync(); } } } };
    sh.step = stepTo; sh.jump = (i) => { sh.reveal = 0; go(i); sync(); };
    const key = (e) => { if (!S.show) return; if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { stepTo(1); e.preventDefault(); e.stopPropagation(); } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { stepTo(-1); e.preventDefault(); e.stopPropagation(); } else if (e.key === 'Escape') { if ($('#blankVeil')) { blankToggle(false); } else if ($('#presentGrid')) { presenterOverview(); } else end(); } else if (e.key.toLowerCase() === 'b') { blankToggle(); e.preventDefault(); e.stopPropagation(); } else if (e.key.toLowerCase() === 'o') { presenterOverview((i) => { sh.reveal = 0; go(i); sync(); }); e.preventDefault(); e.stopPropagation(); } };
    const end = () => { document.removeEventListener('keydown', key, true); const bv = $('#blankVeil'); if (bv) bv.remove(); tag.remove(); veil.remove(); S.show = null; Object.assign(S.board.view, home); S.render(); if (presenter.on) presenterToggle(false); };
    sh.end = end; sh.go = go;
    /* start where the board is looking, not always at slide 1: a lecturer who has just been working on slide 5 wants to present from there */
    const vc = [(W / 2 - S.board.view.x) / S.board.view.z, (H / 2 - S.board.view.y) / S.board.view.z];
    const at = fr.findIndex(f => vc[0] >= f.x && vc[0] <= f.x + f.w && vc[1] >= f.y && vc[1] <= f.y + f.h);
    sh.i = at < 0 ? 0 : at;
    document.addEventListener('keydown', key, true); upd(); set(cam(sh.i)); if (!presenter.on) presenterToggle(true);
  }
  async function exportSlides() {
    const fr = S.board.frames || []; if (!fr.length) { toast('Add a slide frame first'); return; } closeMenu(); const base = (S.board.name || 'board').replace(/[^\w\u0600-\u06FF-]+/g, '_');
    for (let i = 0; i < fr.length; i++) { const f = fr[i], objs = WB.visibleObjs(S.board).filter(o => { const b = WB.bbox(o); return b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y; }); const c = WB.renderObjs(S.board, objs, { pad: 0, scale: Math.min(3, 1920 / f.w), bounds: { x: f.x, y: f.y, x2: f.x + f.w, y2: f.y + f.h } });
      await new Promise(res => c.toBlob(bl => { download(base + '_slide' + String(i + 1).padStart(2, '0') + '.png', bl); res(); }, 'image/png')); await new Promise(r => setTimeout(r, 250)); }
    toast('Exported ' + fr.length + ' slide image' + (fr.length > 1 ? 's' : '') + ' (1920 px wide)');
  }
  S.exportSlides = exportSlides;
  /* One file for the class: a page per slide frame, so the deck can be printed or sent round after the session. The PNG route downloads a file per frame, which is awkward to hand out. */
  /* The handout a lecturer prints or posts after the session. Options first, because the useful answers differ: one slide per
     sheet to project from, two or four for a revision handout, A4 or Letter depending on the country. The desktop app builds it
     from the frames' SVG, so the slides are vector and the text is selectable; a browser without that bridge falls back to the
     raster handout. */
  function slidesPdfDialog() {
    const fr = S.board.frames || []; if (!fr.length) { toast('Add a slide frame first'); return; } closeMenu();
    const ar = document.documentElement.lang === 'ar';
    const st = Object.assign({ paper: 'a4', perPage: 1, margin: 10, landscape: 'auto', names: false }, S.slidesPdfPrefs || {});
    const sel = (id, opts, val, dis) => h('select', { id, disabled: !!dis, style: 'height:34px;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;padding:0 8px' }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
    const paper = sel('sxPaper', [['a4', 'A4 (210 x 297 mm)'], ['letter', 'US Letter (8.5 x 11 in)'], ['', ar ? 'بحجم الشريحة نفسه' : 'The slide\'s own size']], st.paper);
    const per = sel('sxPer', [[1, ar ? 'شريحة واحدة' : 'One slide'], [2, ar ? 'شريحتان' : 'Two slides'], [4, ar ? 'أربع شرائح' : 'Four slides']], st.perPage);
    const margin = sel('sxMargin', [[0, ar ? 'بلا هوامش' : 'No margin'], [10, ar ? 'هامش ضيق' : 'Narrow margin'], [16, ar ? 'هامش عادي' : 'Normal margin']], st.margin);
    const land = sel('sxLand', [['auto', ar ? 'حسب الشريحة' : 'Match the slide'], ['landscape', ar ? 'أفقي' : 'Landscape'], ['portrait', ar ? 'رأسي' : 'Portrait']], st.landscape);
    const names = h('input', { type: 'checkbox', id: 'sxNames', checked: st.names });
    const row = (l, el) => h('label', { style: 'display:flex;align-items:center;justify-content:space-between;gap:14px;margin:10px 0' }, h('span', null, l), el);
    const info = h('div', { style: 'color:var(--text-2);font-size:12px;min-height:32px;max-width:360px' });
    const upd = () => {
      const own = paper.value === ''; per.disabled = own; land.disabled = own; names.disabled = own || +per.value === 1;
      const n = fr.length, perN = own ? 1 : +per.value, sheets = Math.ceil(n / perN);
      info.textContent = (ar ? n + ' شريحة' : n + ' slide' + (n > 1 ? 's' : '')) + ' → ' + (ar ? sheets + ' ورقة' : sheets + ' sheet' + (sheets > 1 ? 's' : '')) + (own ? (ar ? '، كل ورقة بحجم شريحتها' : ', each sheet the size of its slide') : '') + '.';
    };
    [paper, per, margin, land, names].forEach(e => e.addEventListener('input', upd)); upd();
    const bg = h('div', { class: 'modal-bg' }, h('div', { class: 'modal', style: 'min-width:420px' },
      h('h2', null, ar ? 'تصدير الشرائح كملف PDF' : 'Export slides as one PDF'),
      row(ar ? 'مقاس الورق' : 'Paper', paper), row(ar ? 'شرائح في الصفحة' : 'Slides per page', per),
      row(ar ? 'الهوامش' : 'Margins', margin), row(ar ? 'الاتجاه' : 'Orientation', land),
      row(ar ? 'اسم كل شريحة' : 'Print the frame name', names), info,
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, ar ? 'إلغاء' : 'Cancel'), ' ',
        h('button', { class: 'btn primary', id: 'sxGo', onclick: () => {
          S.slidesPdfPrefs = { paper: paper.value, perPage: +per.value, margin: +margin.value, landscape: land.value, names: names.checked };
          bg.remove(); runSlidesPdf(S.slidesPdfPrefs);
        } }, ar ? 'تصدير' : 'Export'))));
    root.append(bg);
  }
  async function runSlidesPdf(opts) {
    const fr = S.board.frames || []; if (!fr.length) { toast('Add a slide frame first'); return; }
    const base = (S.board.name || 'board').replace(/[^\w\u0600-\u06FF-]+/g, '_'), ar = document.documentElement.lang === 'ar';
    const objsIn = (f) => WB.visibleObjs(S.board).filter(o => { const b = WB.bbox(o); return b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y; });
    const rectOf = (f) => ({ x: f.x, y: f.y, x2: f.x + f.w, y2: f.y + f.h });
    try {
      if (window.nativeStore && window.nativeStore.exportPdfPages) {
        const pages = [];
        for (const f of fr) { const r = await WB.exportSvg(S.board, objsIn(f), { pad: 0, transparent: false, bounds: rectOf(f) }); pages.push({ svg: r.svg, w: r.w, h: r.h, name: f.name || '' }); }
        const buf = await window.nativeStore.exportPdfPages(pages, opts);
        download(base + '_slides.pdf', new Blob([buf], { type: 'application/pdf' }));
        const sheets = opts && opts.paper ? Math.ceil(pages.length / (+opts.perPage || 1)) : pages.length;
        toast((ar ? 'تم تصدير ' : 'Exported ') + pages.length + (ar ? ' شريحة في ' : ' slide' + (pages.length > 1 ? 's' : '') + ' in ') + sheets + (ar ? ' ورقة، والنص قابل للتحديد' : ' sheet' + (sheets > 1 ? 's' : '') + ', text stays selectable'));
        return;
      }
      const canv = fr.map(f => WB.renderObjs(S.board, objsIn(f), { pad: 0, scale: Math.min(3, 1600 / f.w), bounds: rectOf(f) }));
      const blob = await WB.makePdfFromCanvases(canv, S.board.name + ' slides'); download(base + '_slides.pdf', blob);
      toast((ar ? 'تم تصدير ' : 'Exported ') + canv.length + (ar ? ' شريحة كملف PDF (نقطي، التصدير المتجهي يحتاج تطبيق سطح المكتب)' : ' slide' + (canv.length > 1 ? 's' : '') + ' as one PDF (raster, vector PDF needs the desktop app)'));
    } catch (e) { toast(ar ? 'تعذر إنشاء ملف الشرائح' : 'Could not build the slide PDF'); }
  }
  function exportSlidesPdf() { return slidesPdfDialog(); }
  S.exportSlidesPdf = exportSlidesPdf; S.slidesPdfDialog = slidesPdfDialog;

  function setSteps(mode) {
    const sel = S.sel; if (!sel.length) { toast('Select the objects first'); return; } closeMenu();
    if (mode === 'clear') { sel.forEach(o => { delete o.step; }); draw(); toast('Reveal steps cleared'); return; }
    if (mode === 'auto') { const order = sel.filter(o => !(o.t === 'shape' && WB.LINES.includes(o.kind))).slice().sort((p, q) => WB.bbox(p).x - WB.bbox(q).x || WB.bbox(p).y - WB.bbox(q).y); order.forEach((o, i) => { o.step = i + 1; }); sel.filter(o => o.t === 'shape' && WB.LINES.includes(o.kind)).forEach(l => { const ends = [l.a1, l.a2].map(id => (order.find(o => o.id === id) || {}).step || 0); l.step = Math.max(...ends, 1); }); draw(); toast('Numbered ' + order.length + ' objects left to right; arrows appear with the later end'); return; }
    const v = prompt('Reveal step number for the selection (1 = first click in the slideshow)', '1'); if (v == null) return; const n = Math.max(1, parseInt(v, 10) || 1); sel.forEach(o => { o.step = n; }); draw(); toast('Selection appears at step ' + n);
  }
  S.setSteps = setSteps;
  S.addFrame = addFrame; S.slideshow = slideshow;
  /* ---------- presenter mode ---------- */
  /* Ctrl+Shift+P (or Settings > Presenter mode): full screen, toolbars hidden. Keys while presenting: L laser, S spotlight on/off, Z then drag a box to zoom to it, 0 back to the whole board, Esc leaves. */
  const presenter = { on: false, spot: null, zoomSel: null, hud: null, fi: -1, tiv: null, grid: null };
  function presenterSpot(on) {
    if (presenter.spot) { presenter.spot.remove(); presenter.spot = null; document.removeEventListener('pointermove', presenter.spotMove, true); }
    if (!on) return;
    const d = h('div', { id: 'spotlight' }); document.body.append(d); presenter.spot = d;
    presenter.spotMove = (e) => { d.style.setProperty('--x', e.clientX + 'px'); d.style.setProperty('--y', e.clientY + 'px'); };
    d.style.setProperty('--x', '50%'); d.style.setProperty('--y', '50%'); document.addEventListener('pointermove', presenter.spotMove, true);
  }
  function presenterZoomBox() {
    if (presenter.zoomSel || !canvas) return;
    const ov = h('div', { id: 'zoomSel' }), box = h('div', { class: 'zbox' }); ov.append(box); document.body.append(ov); presenter.zoomSel = ov;
    let x0 = 0, y0 = 0, down = false;
    const done = () => { ov.remove(); presenter.zoomSel = null; };
    ov.addEventListener('pointerdown', (e) => { down = true; x0 = e.clientX; y0 = e.clientY; box.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:0;height:0'; ov.setPointerCapture(e.pointerId); });
    ov.addEventListener('pointermove', (e) => { if (!down) return; box.style.left = Math.min(x0, e.clientX) + 'px'; box.style.top = Math.min(y0, e.clientY) + 'px'; box.style.width = Math.abs(e.clientX - x0) + 'px'; box.style.height = Math.abs(e.clientY - y0) + 'px'; });
    ov.addEventListener('pointerup', (e) => {
      const rw = Math.abs(e.clientX - x0), rh = Math.abs(e.clientY - y0); done();
      if (!down || rw < 12 || rh < 12 || !S.board) return;
      const r = canvas.getBoundingClientRect(), v = S.board.view, cx = (Math.min(x0, e.clientX) + rw / 2 - r.left - v.x) / v.z, cy = (Math.min(y0, e.clientY) + rh / 2 - r.top - v.y) / v.z;
      const nz = Math.max(0.01, Math.min(5, Math.min(r.width / rw, r.height / rh) * v.z * 0.95));
      v.z = nz; v.x = r.width / 2 - cx * nz; v.y = r.height / 2 - cy * nz; touch(); draw();
    });
    ov.addEventListener('keydown', done); window.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { done(); window.removeEventListener('keydown', esc, true); } }, true);
  }
  /* Presenter controls: the keys a projector remote sends, a slide counter, and a small ink bar so a lecturer can write on the slide without leaving full screen. Everything here is inert when the board has no slide frames. */
  function presenterFrames() { return (S.board && S.board.frames) || []; }
  function presenterCount() {
    const el = presenter.hud && presenter.hud.querySelector('#presentCount'); if (!el) return;
    const fr = presenterFrames();
    el.textContent = fr.length ? (presenter.fi >= 0 ? (presenter.fi + 1) + ' / ' + fr.length : '– / ' + fr.length) : '';
    el.style.display = fr.length ? '' : 'none';
  }
  /* How long each slide actually got. A lecturer who spent twelve minutes on slide 2 and two on the last five only finds out
     afterwards, and only if something wrote it down. Times are for this presentation only; they are not saved on the board. */
  function presenterMark() {
    /* no check on presenter.on here: leaving presenter mode turns it off first and still has to bank the time spent on the last slide */
    if (presenter.fi < 0) return;
    const now = Date.now();
    if (!presenter.times) presenter.times = {};
    if (presenter.lastAt) presenter.times[presenter.fi] = (presenter.times[presenter.fi] || 0) + (now - presenter.lastAt);
    presenter.lastAt = now;
  }
  function presenterTimesTotal() { const t = presenter.times || {}; let s = 0; for (const k in t) s += t[k]; return s; }
  function presenterTimesSummary() {
    const fr = presenterFrames(), t = presenter.times || {}, mins = (ms) => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    let best = -1, bestMs = 0; for (const k in t) if (t[k] > bestMs) { bestMs = t[k]; best = +k; }
    const total = presenterTimesTotal();
    if (total < 60e3) return null;
    return 'Presented ' + mins(total) + ' across ' + fr.length + ' slide' + (fr.length > 1 ? 's' : '') + (best >= 0 ? '. Longest: ' + (fr[best].name || ('slide ' + (best + 1))) + ', ' + mins(bestMs) : '') + '.';
  }
  function presenterGo(i) {
    const fr = presenterFrames(); if (!fr.length) { toast('No slide frames on this board'); return; }
    presenterMark();
    const k = Math.max(0, Math.min(fr.length - 1, i)); presenter.fi = k;
    Object.assign(S.board.view, WB_SLIDES.cameraFor(fr[k], W, H, 0.02));
    S.board.view.z = Math.min(5, S.board.view.z);
    touch(); draw(); presenterCount(); presenterPush();
  }
  /* The second screen. The board window sends the presenter window two pictures (this slide, the next) and the counter, so the
     window itself never has to know how the board is drawn; commands come back as next / prev / blank. */
  const frameShot = (f, reveal) => {
    const hidden = reveal == null ? null : revealHidden(reveal);
    const objs = WB.visibleObjs(S.board).filter(o => { if (hidden && hidden.has(o.id)) return false; const b = WB.bbox(o); return b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y; });
    const c = WB.renderObjs(S.board, objs, { pad: 0, scale: Math.min(2, 1200 / f.w), bounds: { x: f.x, y: f.y, x2: f.x + f.w, y2: f.y + f.h } });
    return c.toDataURL('image/png');
  };
  /* full: the two pictures and the list of names, sent when the slide changes; light: just the counter and the timer, sent on a
     slow beat, because re-rendering two frames every second for a clock would be wasteful on a large board. */
  function presenterPush(full) {
    if (!(window.nativeStore && window.nativeStore.presenterState)) return;
    const fr = presenterFrames();
    const timerEnd = S.timer ? S.timer.end : null;
    if (!fr.length) { window.nativeStore.presenterState({ cur: null, next: null, idx: -1, total: 0, name: '', names: [], timerEnd, startedAt: presenter.startedAt || Date.now() }); return; }
    const i = presenter.fi < 0 ? 0 : presenter.fi;
    if (!presenter.startedAt) presenter.startedAt = Date.now();
    const onSlide = (presenter.times && presenter.times[i] ? presenter.times[i] : 0) + (presenter.lastAt && presenter.fi === i ? Date.now() - presenter.lastAt : 0);
    const base = { idx: i, total: fr.length, name: fr[i].name || ('Slide ' + (i + 1)), names: fr.map((f, k) => f.name || ('Slide ' + (k + 1))), notes: fr[i].notes || '', onSlide, timerEnd, startedAt: presenter.startedAt };
    if (full === false) { try { window.nativeStore.presenterState(base); } catch (e) { } return; }
    try { window.nativeStore.presenterState(Object.assign(base, { cur: frameShot(fr[i], S.show ? S.show.reveal : null), next: i + 1 < fr.length ? frameShot(fr[i + 1]) : null })); } catch (e) { }
  }
  S.presenterPush = presenterPush; S.presenterTimesSummary = presenterTimesSummary;
  if (window.nativeStore && window.nativeStore.onPresenterCmd) window.nativeStore.onPresenterCmd((c) => {
    if (!presenter.on) return;
    /* the first press of Next from an untouched deck should land on slide 1, not on the frame after the one being shown */
    if (S.show && S.show.step) { if (c === 'next') S.show.step(1); else if (c === 'prev') S.show.step(-1); else if (c && c.c === 'goto') S.show.jump(c.i); else if (c === 'blank') blankToggle(); }
    else if (c === 'next') presenterGo(presenter.fi < 0 ? 0 : presenter.fi + 1); else if (c === 'prev') presenterGo(presenter.fi < 0 ? 0 : presenter.fi - 1); else if (c === 'blank') blankToggle();
    else if (c && c.c === 'goto') presenterGo(c.i);
  });
  /* B blanks the screen to the class without leaving the presentation: talking with the slide hidden, then straight back to it. The
     timer keeps running and the ink stays on the board; a click, B or Esc brings the slide back. */
  function blankToggle(on) {
    const cur = $('#blankVeil');
    const want = on === undefined ? !cur : on;
    if (cur) { cur.remove(); return; }
    if (!want) return;
    if (!presenter.on && !S.show) return;
    const veil = h('div', { id: 'blankVeil', title: 'Click to bring the board back', onclick: () => blankToggle(false), onpointerdown: (e) => e.stopPropagation() });
    document.body.append(veil);
  }
  S.blankToggle = blankToggle;

  /* A lecturer answering "go back to the diagram from earlier" should not have to step through slides: O opens a grid of every slide
     frame, rendered as it looks on the board, and one click jumps the camera there. */
  function presenterOverview(jump) {
    const old = $('#presentGrid');
    if (old) { old.remove(); presenter.grid = null; return; }
    const jumpTo = jump || ((i) => presenterGo(i));
    if (!presenter.on && !jump) return;
    const fr = (S.board && S.board.frames) || [];
    if (!fr.length) { toast('No slide frames on this board'); return; }
    const wrap = h('div', { class: 'pgwrap' });
    fr.forEach((f, i) => {
      const objs = WB.visibleObjs(S.board).filter(o => { const b = WB.bbox(o); return b.x < f.x + f.w && b.x + b.w > f.x && b.y < f.y + f.h && b.y + b.h > f.y; });
      let src = '';
      try { const c = WB.renderObjs(S.board, objs, { pad: 0, scale: Math.min(1.2, 320 / f.w), bounds: { x: f.x, y: f.y, x2: f.x + f.w, y2: f.y + f.h } }); src = c.toDataURL('image/jpeg', 0.72); } catch (e) { }
      wrap.append(h('button', { class: 'pgcell' + (i === presenter.fi ? ' on' : ''), title: f.name || ('Slide ' + (i + 1)), onclick: () => { presenterOverview(); jumpTo(i); } },
        h('img', { src, alt: '' }), h('span', { class: 'pgn' }, String(i + 1))));
    });
    const grid = h('div', { id: 'presentGrid', onpointerdown: (e) => e.stopPropagation() },
      h('div', { class: 'pgtitle' }, 'Slides (' + fr.length + ') - click one to jump there, O or Esc closes this'), wrap);
    document.body.append(grid); presenter.grid = grid;
  }
  S.presenterOverview = presenterOverview;

  function presenterHudToggle(force) {
    const on = force === undefined ? !presenter.hud : force;
    if (presenter.hud) { presenter.hud.remove(); presenter.hud = null; }
    clearInterval(presenter.tiv); presenter.tiv = null;
    if (!on || !presenter.on) return;
    const bar = h('div', { id: 'presentHud', onpointerdown: (e) => e.stopPropagation() });
    const bt = (title, label, fn, on2) => h('button', { class: 'phb' + (on2 ? ' on' : ''), title, onclick: fn }, label);
    /* the timer panel opens from the toolbar, which presenter mode hides, so the bar carries the timer too: click it to set one up, or to pause and resume the one that is running */
    const tb = bt('Timer: click to set one up, or to pause and resume the running one', 'Timer', () => {
      if (S.timer) { S.timerSet = Math.max(1, Math.ceil((S.timer.end - Date.now()) / 1000)); stopTimer(true); }
      else if ($('#timerPanel')) closeTimerPanel();
      else { S.timerSet = S.timerSet || 300; renderTimerPanel(); }
      presentTimerText();
    }, !!S.timer);
    tb.id = 'presentTimer';
    const ink = (i) => () => { S.inkIdx = i; setTool('ink' + i); presenterHudToggle(true); };
    bar.append(h('span', { id: 'presentCount' }, ''), h('span', { class: 'phsep' }), tb, h('span', { class: 'phsep' }),
      bt('Black pen (1)', 'Pen', ink(0), S.tool === 'ink0'),
      bt('Red pen (2)', 'Red', ink(1), S.tool === 'ink1'),
      bt('Highlighter (3)', 'Marker', ink(3), S.tool === 'ink3'),
      bt('Eraser (4)', 'Eraser', () => { S.tool = 'erase'; renderChrome(); draw(); presenterHudToggle(true); }, S.tool === 'erase'),
      bt('Laser pointer (5)', 'Laser', () => { setTool('laser'); presenterHudToggle(true); }, S.tool === 'laser'),
      bt('Undo the last stroke (Ctrl+Z)', 'Undo', () => { undo(); presenterHudToggle(true); }),
      ...(presenterFrames().length ? [bt('All slides (O)', 'Slides', () => presenterOverview())] : []),
      h('span', { class: 'phsep' }),
      ...(presenterFrames().length ? [bt('Previous slide (Page Up)', '\u2039', () => presenterGo(presenter.fi < 0 ? 0 : presenter.fi - 1)),
        bt('Next slide (Page Down)', '\u203a', () => presenterGo(presenter.fi < 0 ? 0 : presenter.fi + 1)),
        h('span', { class: 'phsep' })] : []),
      bt('Blank the screen for the class (B)', 'Blank', () => blankToggle(true)),
      bt('Hide this bar (I)', '\u00d7', () => presenterHudToggle(false)));
    document.body.append(bar); presenter.hud = bar; presenterCount(); presentTimerText();
    clearInterval(presenter.tiv); presenter.tiv = setInterval(presentTimerText, 250);
  }
  /* the countdown in the presenter bar, coloured the way the timer panel colours its ring */
  function presentTimerText() {
    const el = presenter.hud && presenter.hud.querySelector('#presentTimer'); if (!el) return;
    if (S.timer) {
      const left = Math.max(0, Math.ceil((S.timer.end - Date.now()) / 1000)), total = S.timer.total || left;
      el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
      el.classList.add('on');
      el.classList.toggle('warn', left <= Math.ceil(total * .5) && left > Math.ceil(total * .25));
      el.classList.toggle('late', left <= Math.ceil(total * .25));
    } else { el.textContent = 'Timer'; el.classList.remove('on', 'warn', 'late'); }
  }
  S.presenterHud = presenterHudToggle; S.presenterGo = presenterGo;

  function presenterToggle(force) {
    const on = force === undefined ? !presenter.on : force; if (on === presenter.on) return; presenter.on = on;
    document.documentElement.classList.toggle('presenter', on);
    if (on) { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); toast('Presenter mode: L laser, S spotlight, Z zoom to a box, 0 fit board, Page Up / Page Down for slides, O slide list, B blank the screen, I for the ink bar, Esc to leave'); setTool('select'); /* the presenter window shows slide 1 as soon as it opens, so the deck's own position starts there too: otherwise the first Next press looks like it did nothing */ presenter.fi = presenterFrames().length ? 0 : -1; presenter.startedAt = Date.now(); presenter.times = {}; presenter.lastAt = presenter.fi >= 0 ? Date.now() : null; presenterHudToggle(true); if (window.nativeStore && window.nativeStore.presenterOpen) window.nativeStore.presenterOpen().catch(() => { }); presenterPush(); clearInterval(presenter.beat); presenter.beat = setInterval(() => presenterPush(false), 2000); }
    else { presenterMark(); presenter.lastAt = null; const summary = presenterTimesSummary(); if (summary) toast(summary); presenter.times = {}; clearInterval(presenter.beat); presenter.beat = null; if (window.nativeStore && window.nativeStore.presenterClose) window.nativeStore.presenterClose().catch(() => { }); presenter.startedAt = null; const pg = $('#presentGrid'); if (pg) pg.remove(); presenter.grid = null; const bv = $('#blankVeil'); if (bv) bv.remove(); presenterHudToggle(false); presenter.fi = -1; presenterSpot(false); if (presenter.zoomSel) { presenter.zoomSel.remove(); presenter.zoomSel = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }
    renderChrome();
  }
  S.presenter = presenterToggle;
  document.addEventListener('keydown', (e) => {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'p') { presenterToggle(); e.preventDefault(); return; }
    if (!presenter.on || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === 'escape') { if (S.show) return; if ($('#blankVeil')) { blankToggle(false); } else if ($('#presentGrid')) { presenterOverview(); } else presenterToggle(false); e.preventDefault(); }
    else if (k === 'b') { if (!S.show) blankToggle(); e.preventDefault(); e.stopPropagation(); }
    else if (k === 's') { presenterSpot(!presenter.spot); e.preventDefault(); }
    else if (k === 'l') { setTool('laser'); renderChrome(); e.preventDefault(); }
    else if (k === 'z') { presenterZoomBox(); e.preventDefault(); }
    else if (k === '0') { fitView(); e.preventDefault(); }
    else if (k === 'i') { presenterHudToggle(); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'o') { if (!S.show) presenterOverview(); e.preventDefault(); e.stopPropagation(); }
    else if (!S.show && (k === 'arrowright' || k === 'arrowdown' || k === 'pagedown' || k === 'enter' || k === 'n')) { presenterGo(presenter.fi < 0 ? 0 : presenter.fi + 1); e.preventDefault(); e.stopPropagation(); }
    else if (!S.show && (k === 'arrowleft' || k === 'arrowup' || k === 'pageup' || k === 'backspace' || k === 'p')) { presenterGo(presenter.fi < 0 ? 0 : presenter.fi - 1); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'home' && !S.show) { presenterGo(0); e.preventDefault(); e.stopPropagation(); }
    else if (k === 'end' && !S.show) { presenterGo(1e9); e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!S.board || e.target.matches('input,textarea')) return;
    if (e.code === 'Space' && !e.ctrlKey && !e.altKey && !S.editing && !(e.target.closest && e.target.closest('button'))) { S.space = true; canvas.classList.add('pan'); e.preventDefault(); return; } /* hold Space and drag to pan in any tool */
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    if (e.altKey && !ctrl) {
      const code = e.code, inkOn = () => isInk();
      const pick = (i, arrow) => { S.inkIdx = i; if (arrow !== undefined && S.inks[i].kind === 'pen') S.inks[i].arrow = arrow; S.tool = 'ink' + i; S.flyout = null; renderChrome(); e.preventDefault(); };
      if (code === 'KeyS') { setTool('select'); e.preventDefault(); return; }
      if (code === 'KeyW') return pick(S.inkIdx);
      if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') return pick(+code.slice(5) - 1);
      if (code === 'KeyH') return pick(3);
      if (code === 'KeyX') { S.tool = 'erase'; renderChrome(); e.preventDefault(); return; }
      if (code === 'KeyQ') { S.tool = 'lasso'; renderChrome(); e.preventDefault(); return; }
      if (code === 'KeyL') { S.tool = 'laser'; renderChrome(); e.preventDefault(); return; }
      if (code === 'KeyR') { if (!isInk()) S.tool = 'ink' + S.inkIdx; toggleRuler(); renderChrome(); e.preventDefault(); return; }
      if (code === 'KeyA') { const want = e.shiftKey ? 2 : 1; const i = S.inks[S.inkIdx].kind === 'pen' ? S.inkIdx : 0; const cur = S.inks[i].arrow; return pick(i, inkOn() && cur === want ? 0 : want); }
      if (code === 'KeyB') { e.shiftKey ? inkToShape() : convertToShape(); e.preventDefault(); return; }
      if (code === 'Equal' || code === 'NumpadAdd') { zoomBy(1.25); e.preventDefault(); return; }
      if (code === 'Minus' || code === 'NumpadSubtract') { zoomBy(1 / 1.25); e.preventDefault(); return; }
    }
    if (ctrl && k === 'z') { e.shiftKey ? redo() : undo(); e.preventDefault(); }
    else if (ctrl && e.shiftKey && (e.code === 'BracketRight' || e.code === 'BracketLeft')) { e.code === 'BracketRight' ? bringFront() : sendBack(); e.preventDefault(); }
    else if (ctrl && k === 'y') { redo(); e.preventDefault(); }
    else if (ctrl && k === 'd') { duplicate(); e.preventDefault(); }
    else if (ctrl && k === 'f') { findBar(); e.preventDefault(); }
    else if (ctrl && k === 'a') { S.sel = WB.layerOrder(S.board).filter(o => !WB.layerLocked(S.board, o)); renderChrome(); draw(); e.preventDefault(); }
    else if (ctrl && !e.shiftKey && k === 'g') { groupSel(); e.preventDefault(); }
    else if (ctrl && e.shiftKey && k === 'g') { ungroupSel(); e.preventDefault(); }
    else if (ctrl && k === ']') { bringFront(); e.preventDefault(); }
    else if (ctrl && k === '[') { sendBack(); e.preventDefault(); }
    else if (ctrl && k === 'c') { S.clip = JSON.parse(JSON.stringify(S.sel)); }
    else if (ctrl && k === 'v') { if (S.clip.length && blockNonEditableLayer()) { e.preventDefault(); return; } if (S.clip.length) { const cp = JSON.parse(JSON.stringify(S.clip)); cp.forEach(o => { o.id = WB.uid(); o.layer = S.board.activeLayer; WB.translate(o, 30, 30); }); relinkCopy(S.clip, cp); S.board.objs.push(...cp); S.sel = cp; S.clip = JSON.parse(JSON.stringify(cp)); commit(); renderChrome(); draw(); } }
    else if (ctrl && (k === '=' || k === '+')) { zoomBy(1.25); e.preventDefault(); }
    else if (ctrl && k === '-') { zoomBy(1 / 1.25); e.preventDefault(); }
    else if (ctrl && k === '0') { S.board.view.z = 1; draw(); e.preventDefault(); }
    else if (ctrl && k === '1') { fitView(); e.preventDefault(); }
    else if (ctrl && k === '3') { zoomToSelection(); e.preventDefault(); }
    else if (ctrl && k === '2') { const c = center(); S.board.view.z = 1; S.board.view.x = W / 2 - c.x; S.board.view.y = H / 2 - c.y; draw(); e.preventDefault(); }
    else if (k === 'f5') { slideshow('pan'); e.preventDefault(); }
    else if (ctrl && k.startsWith('arrow')) { const d = 60; const v = S.board.view; if (k === 'arrowleft') v.x += d; if (k === 'arrowright') v.x -= d; if (k === 'arrowup') v.y += d; if (k === 'arrowdown') v.y -= d; draw(); e.preventDefault(); }
    else if (k === 'delete' || k === 'backspace') { deleteSel(); e.preventDefault(); }
    else if (k === 'escape') { const md = document.querySelector('.modal-bg'); if (openMenuEl || $('#popover')) closeMenu(); else if (md) md.remove(); else if (S.popup !== null && S.popup !== undefined && document.querySelector('.inkpop')) closePopup(); else if (S.pending) { S.pending = null; renderChrome(); } else if (S.flyout) { S.flyout = null; renderChrome(); } else { S.sel = []; setTool('select'); } }
    else if (k === 'v' && !ctrl) setTool('select');
    else if (k === 'h' && !ctrl && !e.altKey) setTool('pan');
    else if (k === 'enter' && S.sel.length === 1) { editText(S.sel[0]); e.preventDefault(); }
    else if (!ctrl && !e.altKey && k.startsWith('arrow') && !S.sel.length) {
      if (e.shiftKey && (k === 'arrowup' || k === 'arrowdown')) zoomBy(k === 'arrowup' ? 1.1 : 1 / 1.1);
      else { const d = 60, v = S.board.view; if (k === 'arrowleft') v.x += d; if (k === 'arrowright') v.x -= d; if (k === 'arrowup') v.y += d; if (k === 'arrowdown') v.y -= d; draw(); }
      e.preventDefault();
    }
    else if (!ctrl && !e.altKey && k.startsWith('arrow') && S.sel.length && e.shiftKey) {
      const d = 10, dw = k === 'arrowright' ? d : k === 'arrowleft' ? -d : 0, dh = k === 'arrowdown' ? d : k === 'arrowup' ? -d : 0;
      S.sel.forEach(o => { if (o.locked || o.t === 'stroke') return; if (o.t === 'react') o.size = Math.max(20, o.size + dw + dh); else if (o.t === 'image') { const r = o.h / o.w; o.w = Math.max(30, o.w + dw + dh); o.h = o.w * r; } else { o.w = Math.max(30, (o.w || 100) + dw); if (o.h != null) o.h = Math.max(20, o.h + dh); } }); commit(); draw(); e.preventDefault();
    }
    else if (!ctrl && !e.altKey && k.startsWith('arrow') && S.sel.length) { const d = 8; const dx = k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0, dy = k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0; carry(S.sel, dx, dy); commit(); draw(); e.preventDefault(); }
    else if (k === ' ' && !S.spaceDown) { S.spaceDown = true; e.preventDefault(); }
  });
  document.addEventListener('keyup', (e) => { if (e.key === ' ') S.spaceDown = false; });


  /* ---------- boot ---------- */
  $('#fileImage').addEventListener('change', async (e) => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try {
      if (fs.length === 1) { const f = fs[0]; if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) await insertDocFile(f); else await insertImageFile(f); return; }
      /* several files picked together: images go in as one row, 24 px apart, centred on the view (layout chosen here, not measured on the web); a PDF in the set is inserted by itself afterwards */
      const imgs = [], pdfs = []; let bad = 0;
      for (const f of fs) { if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) pdfs.push(f); else try { imgs.push(await insertImageFile(f, true)); } catch (err) { bad++; } }
      if (imgs.length) { let x = 0; for (const o of imgs) { o.x = x; o.y = 0; x += o.w + 24; } addObjs(imgs); S.sel = imgs.slice(); renderChrome(); draw(); }
      if (bad) toast(bad + ' file' + (bad > 1 ? 's' : '') + ' could not be inserted as images');
      for (const f of pdfs) await insertDocFile(f);
    } catch (err) { toast('Could not insert image: ' + err.message); }
  });
  $('#fileDoc').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) try { await insertDocFile(f); } catch (err) { toast('Could not insert file: ' + (err && err.message || err)); } });
  $('#fileBoard').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openBoardFile(f); });
  document.addEventListener('paste', (e) => { if (!S.board || e.target.matches('input,textarea')) return; const it = [...(e.clipboardData ? e.clipboardData.items : [])].find(x => x.type.startsWith('image/')); if (it) { e.preventDefault(); const f = it.getAsFile(); if (f) insertImageFile(f).catch(err => toast('Could not paste image: ' + err.message)); } });
  window.addEventListener('resize', resize);
  window.addEventListener('beforeunload', () => { if (S.board) { S.data.settings.enhance = S.enhance; if (!window.nativeStore) { try { localStorage.setItem('wb.boards.v1', JSON.stringify(S.data)); } catch (e) { } } else window.nativeStore.save(JSON.stringify(S.data)); } });
  (async function boot() {
    S.data = await WB.store.load(); applyTheme(S.data.settings.theme); WB_I18N.set(WB_I18N.initial(S.data.settings.lang)); if (document.fonts) document.fonts.addEventListener('loadingdone', () => draw()); S.enhance = S.data.settings.enhance !== false; S.collab = S.data.settings.collab !== false;
    showGallery(); S.ready = true; document.body.dataset.ready = '1';
    /* say it out loud if the boards file had to be recovered, so an older board is never mistaken for the current one */
    if (window.nativeStore && window.nativeStore.loadWarning) window.nativeStore.loadWarning().then((w) => { if (w) toast(w); }).catch(() => { });
    if (window.nativeStore && window.nativeStore.updateInfo) { window.nativeStore.updateInfo().then((i) => { S.appVersion = i.version; }).catch(() => { }); if (S.data.settings.autoUpdate !== false) setTimeout(() => updateFlow(false), 6000); }
  })();
})();

