/* Vector export. The board is drawn by the same code that draws the screen (WB.drawObj), but onto a recording context that writes SVG
   instead of pixels: paths stay paths, text stays text, images are embedded. Used for SVG files and (through Electron) for vector PDF. */
(function (WB) {
  const f2 = (n) => +(+n).toFixed(3);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const scratch = () => (scratch.c || (scratch.c = document.createElement('canvas'))).getContext('2d');
  class Grad { constructor(x0, y0, x1, y1) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; this.stops = []; } addColorStop(o, c) { this.stops.push([o, c]); } }
  const grayOf = (v) => { const c = scratch(); c.fillStyle = '#000'; c.fillStyle = String(v); const x = c.fillStyle; let r, g, b, a = 1; if (x[0] === '#') { r = parseInt(x.slice(1, 3), 16); g = parseInt(x.slice(3, 5), 16); b = parseInt(x.slice(5, 7), 16); } else { const m = /rgba?\(([^)]+)\)/.exec(x); if (!m) return v; const p = m[1].split(',').map(Number); r = p[0]; g = p[1]; b = p[2]; if (p.length > 3) a = p[3]; } const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b); return a < 1 ? `rgba(${y},${y},${y},${a})` : `rgb(${y},${y},${y})`; };
  class SvgCtx {
    constructor(w, h, opt) {
      this.opt = opt || {}; this.minFont = 1e9; this.w = w; this.h = h; this.out = []; this.defs = []; this.uid = 0; this.fonts = new Set();
      this.st = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', dash: [], globalAlpha: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', direction: 'ltr', shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, m: [1, 0, 0, 1, 0, 0] };
      this.stack = []; this.groups = [0]; this.d = '';
      Object.keys(this.st).forEach((k) => { if (k === 'm' || k === 'dash') return; Object.defineProperty(this, k, { get: () => this.st[k], set: (v) => { this.st[k] = v; } }); });
    }
    save() { this.stack.push(Object.assign({}, this.st, { m: this.st.m.slice(), dash: this.st.dash.slice() })); this.groups.push(0); }
    restore() { const s = this.stack.pop(); if (!s) return; const g = this.groups.pop(); for (let i = 0; i < g; i++) this.out.push('</g>'); this.st = s; }
    mul(a, b, c, d, e, f) { const m = this.st.m; this.st.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
    translate(x, y) { this.mul(1, 0, 0, 1, x, y); } scale(x, y) { this.mul(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.mul(c, s, -s, c, 0, 0); } transform(a, b, c, d, e, f) { this.mul(a, b, c, d, e, f); }
    setTransform(a, b, c, d, e, f) { this.st.m = [a, b, c, d, e, f]; }
    setLineDash(a) { this.st.dash = a || []; } getLineDash() { return this.st.dash; }
    beginPath() { this.d = ''; } closePath() { this.d += 'Z'; }
    moveTo(x, y) { this.d += `M${f2(x)} ${f2(y)}`; } lineTo(x, y) { this.d += `L${f2(x)} ${f2(y)}`; }
    quadraticCurveTo(a, b, x, y) { this.d += `Q${f2(a)} ${f2(b)} ${f2(x)} ${f2(y)}`; } bezierCurveTo(a, b, c, d, x, y) { this.d += `C${f2(a)} ${f2(b)} ${f2(c)} ${f2(d)} ${f2(x)} ${f2(y)}`; }
    rect(x, y, w, h) { this.d += `M${f2(x)} ${f2(y)}h${f2(w)}v${f2(h)}h${f2(-w)}Z`; }
    roundRect(x, y, w, h, r) { r = Array.isArray(r) ? r[0] : (r || 0); r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); if (r <= 0) return this.rect(x, y, w, h); this.d += `M${f2(x + r)} ${f2(y)}H${f2(x + w - r)}A${r} ${r} 0 0 1 ${f2(x + w)} ${f2(y + r)}V${f2(y + h - r)}A${r} ${r} 0 0 1 ${f2(x + w - r)} ${f2(y + h)}H${f2(x + r)}A${r} ${r} 0 0 1 ${f2(x)} ${f2(y + h - r)}V${f2(y + r)}A${r} ${r} 0 0 1 ${f2(x + r)} ${f2(y)}Z`; }
    ellipse(cx, cy, rx, ry, rot, a0, a1, ccw) {
      rot = rot || 0; const P = (a) => { const x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; };
      let sw = a1 - a0; const full = Math.abs(sw) >= Math.PI * 2 - 1e-6; const deg = rot * 180 / Math.PI;
      const arc = (A, B, large, sweep) => { const q = P(B); this.d += `A${f2(rx)} ${f2(ry)} ${f2(deg)} ${large} ${sweep} ${f2(q[0])} ${f2(q[1])}`; };
      const p0 = P(a0); this.d += (this.d && !/Z$/.test(this.d) && !full ? 'L' : 'M') + `${f2(p0[0])} ${f2(p0[1])}`;
      if (full) { const sweep = ccw ? 0 : 1; arc(a0, a0 + (ccw ? -Math.PI : Math.PI), 0, sweep); arc(a0 + (ccw ? -Math.PI : Math.PI), a0, 0, sweep); this.d += 'Z'; return; }
      if (!ccw && sw < 0) sw += Math.PI * 2; if (ccw && sw > 0) sw -= Math.PI * 2; arc(a0, a1, Math.abs(sw) > Math.PI ? 1 : 0, ccw ? 0 : 1);
    }
    arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
    arcTo(x1, y1, x2, y2, r) {
      const m = /([-\d.]+) ([-\d.]+)(?=[A-Za-z]*$)/.exec(this.d); const x0 = m ? +m[1] : x1, y0 = m ? +m[2] : y1;
      const v1 = [x0 - x1, y0 - y1], v2 = [x2 - x1, y2 - y1], l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
      if (!l1 || !l2 || r <= 0) { this.lineTo(x1, y1); return; }
      const ang = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)))); if (Math.sin(ang) < 1e-6) { this.lineTo(x1, y1); return; }
      const t = r / Math.tan(ang / 2), a = [x1 + v1[0] / l1 * t, y1 + v1[1] / l1 * t], b = [x1 + v2[0] / l2 * t, y1 + v2[1] / l2 * t];
      const cross = v1[0] * v2[1] - v1[1] * v2[0];
      this.d += `L${f2(a[0])} ${f2(a[1])}A${r} ${r} 0 0 ${cross < 0 ? 1 : 0} ${f2(b[0])} ${f2(b[1])}`;
    }
    createLinearGradient(a, b, c, d) { return new Grad(a, b, c, d); }
    measureText(t) { const s = scratch(); s.font = this.st.font; s.direction = this.st.direction; return s.measureText(t); }
    paint(v, isFill) {
      if (v instanceof Grad) { const id = 'g' + (++this.uid); this.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f2(v.x0)}" y1="${f2(v.y0)}" x2="${f2(v.x1)}" y2="${f2(v.y1)}">${v.stops.map(s => `<stop offset="${s[0]}" stop-color="${esc(s[1])}"/>`).join('')}</linearGradient>`); return `url(#${id})`; }
      return esc(this.opt.gray ? grayOf(v) : v);
    }
    gattr() {
      const s = this.st, m = s.m; let a = '';
      if (m.some((v, i) => v !== [1, 0, 0, 1, 0, 0][i])) a += ` transform="matrix(${m.map(f2).join(' ')})"`;
      if (s.globalAlpha !== 1) a += ` opacity="${f2(s.globalAlpha)}"`;
      if (s.shadowBlur > 0 && !/,\s*0\)$|transparent/.test(s.shadowColor)) { const id = 'f' + (++this.uid); const sc = Math.hypot(m[0], m[1]) || 1; this.defs.push(`<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="${f2(s.shadowOffsetX / sc)}" dy="${f2(s.shadowOffsetY / sc)}" stdDeviation="${f2(s.shadowBlur / 2 / sc)}" flood-color="${esc(s.shadowColor)}"/></filter>`); a += ` filter="url(#${id})"`; }
      return a;
    }
    lw() { const o = this.opt, s = this.st; if (!o.lwPt && !o.minPt) return s.lineWidth; const ms = Math.hypot(s.m[0], s.m[1]) || 1; const base = o.lwPt || s.lineWidth * ms / o.ptUnit; return Math.max(base, o.minPt || 0) * o.ptUnit / ms; }
    shape(d, fill) {
      if (!d) return; const s = this.st;
      if (fill) this.out.push(`<path d="${d}" fill="${this.paint(s.fillStyle, true)}"${this.gattr()}/>`);
      else { let a = `fill="none" stroke="${this.paint(s.strokeStyle)}" stroke-width="${f2(this.lw())}" stroke-linecap="${s.lineCap}" stroke-linejoin="${s.lineJoin}"`; if (s.dash.length) a += ` stroke-dasharray="${s.dash.join(' ')}"`; this.out.push(`<path d="${d}" ${a}${this.gattr()}/>`); }
    }
    fill(p) { this.shape(p && p.d ? p.d : (p ? '' : this.d), true); } stroke(p) { this.shape(p && p.d ? p.d : (p ? '' : this.d), false); }
    clip() { const id = 'c' + (++this.uid); const m = this.st.m; this.defs.push(`<clipPath id="${id}"><path d="${this.d}"${m.some((v, i) => v !== [1, 0, 0, 1, 0, 0][i]) ? ` transform="matrix(${m.map(f2).join(' ')})"` : ''}/></clipPath>`); this.out.push(`<g clip-path="url(#${id})">`); this.groups[this.groups.length - 1]++; }
    fillRect(x, y, w, h) { const d = this.d; this.beginPath(); this.rect(x, y, w, h); this.fill(); this.d = d; }
    strokeRect(x, y, w, h) { const d = this.d; this.beginPath(); this.rect(x, y, w, h); this.stroke(); this.d = d; }
    clearRect() { }
    fillText(t, x, y, mw) { this.text(t, x, y, true, mw); } strokeText(t, x, y, mw) { this.text(t, x, y, false, mw); }
    text(t, x, y, fill, mw) {
      if (t == null || t === '') return; const s = this.st;
      const fam = /(?:\d+(?:\.\d+)?px)\s+(.*)$/.exec(s.font); if (fam) fam[1].split(',').forEach((n) => this.fonts.add(n.trim().replace(/^["']|["']$/g, '')));
      /* canvas and SVG disagree on what "left" and "right" mean once the direction is rtl: SVG only knows start and end, and in
         rtl the start edge is the right one. Getting this wrong pushed Arabic text past the right edge of the slide (and off the
         page) in the PDF, while the app itself drew it correctly. */
      const rtlD = s.direction === 'rtl';
      const anchor = (rtlD ? { left: 'end', right: 'start', start: 'start', end: 'end', center: 'middle' } : { left: 'start', right: 'end', start: 'start', end: 'end', center: 'middle' })[s.textAlign] || 'start';
      const base = { top: 'text-before-edge', hanging: 'hanging', middle: 'central', alphabetic: 'alphabetic', ideographic: 'ideographic', bottom: 'text-after-edge' }[s.textBaseline] || 'alphabetic';
      let fnt = s.font.replace(/"/g, "'"); let px = /([\d.]+)px/.exec(fnt); const msx = Math.hypot(s.m[0], s.m[1]) || 1, pu = this.opt.ptUnit;
      if (this.opt.minFontPt && px && pu && +px[1] * msx / pu < this.opt.minFontPt) { fnt = fnt.replace(px[0], (this.opt.minFontPt * pu / msx).toFixed(2) + 'px'); px = /([\d.]+)px/.exec(fnt); }
      if (px && pu) this.minFont = Math.min(this.minFont, +px[1] * msx / pu);
      if (this.opt.font) this.fonts.add(this.opt.font);
      if (this.opt.font) fnt = fnt.replace(/([\d.]+px)\s+.*$/, (m, a) => a + " '" + this.opt.font + "', serif");
      /* a maxWidth shrinks the text on the canvas; do the same here so a clipped lane title is not spilling in SVG and PDF exports */
      let k = 1;
      if (mw != null && mw > 0) { try { const sc = scratch(); sc.font = fnt; const wpx = sc.measureText(String(t)).width; if (wpx > mw) k = Math.max(0.02, mw / wpx); } catch (e) { } }
      if (k < 1) this.out.push(`<g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(k)} 1) translate(${f2(-x)} ${f2(-y)})">`);
      this.out.push(`<text x="${f2(x)}" y="${f2(y)}" style="font:${esc(fnt)}"  text-anchor="${anchor}" dominant-baseline="${base}" direction="${s.direction}" unicode-bidi="plaintext" ${fill ? `fill="${this.paint(s.fillStyle)}"` : `fill="none" stroke="${this.paint(s.strokeStyle)}" stroke-width="${f2(s.lineWidth)}"`} xml:space="preserve"${this.gattr()}>${esc(t)}</text>${k < 1 ? '</g>' : ''}`);
    }
    drawImage(img, x, y, w, h) {
      /* vector equation (svg data URL from MathJax): inline the paths instead of embedding an image */
      if (img && /^data:image\/svg\+xml;base64,/.test(img.src || '') && img.inlineOk !== false) { try { let t = decodeURIComponent(escape(atob(img.src.slice(26)))); if (/MJX-/.test(t) && w != null) { const k = 'm' + (++this.uid) + '-'; t = t.replace(/MJX-/g, 'MJX' + k).replace(/^<svg /, `<svg x="${f2(x)}" y="${f2(y)}" `).replace(/ width="[^"]*"/, ` width="${f2(w)}"`).replace(/ height="[^"]*"/, ` height="${f2(h)}"`); this.out.push(`<g${this.gattr()}>${t}</g>`); return; } } catch (e) { } }
      let src = img.src || ''; if (!/^data:/.test(src)) { try { const c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; c.getContext('2d').drawImage(img, 0, 0); src = c.toDataURL('image/png'); } catch (e) { return; } }
      if (w == null) { w = img.naturalWidth || img.width; h = img.naturalHeight || img.height; }
      this.out.push(`<image x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" preserveAspectRatio="none" href="${src}"${this.gattr()}/>`);
    }
  }
  /* bounding box of a list of objects, in board units */
  WB.objsBounds = (objs) => { let b = null; for (const o of objs) { const q = WB.bbox(o); if (!b) b = { x: q.x, y: q.y, x2: q.x + q.w, y2: q.y + q.h }; else { b.x = Math.min(b.x, q.x); b.y = Math.min(b.y, q.y); b.x2 = Math.max(b.x2, q.x + q.w); b.y2 = Math.max(b.y2, q.y + q.h); } } return b || { x: 0, y: 0, x2: 400, y2: 260 }; };
  const b64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  /* @font-face rules for the font families the drawing uses, so the SVG looks the same on a PC without those fonts. Covers the
     bundled faces from style.css (Dune Rise, Noto Sans Arabic UI) as well as the font pack; both are what the app itself draws with,
     and an Arabic or Dune Rise title that fell back to a system font in the PDF would change shape and line breaks. */
  WB.svgFontFaces = async (families) => {
    if (!families || !families.size) return '';
    const seen = new Set(), rules = [];
    for (const sheet of [...document.styleSheets]) {
      let list; try { list = sheet.cssRules; } catch (e) { continue; }
      if (!list) continue;
      for (const r of list) { if (r.type !== CSSRule.FONT_FACE_RULE) continue; const fam = r.style.getPropertyValue('font-family').replace(/["']/g, '').trim(); if (!families.has(fam)) continue; const key = fam + '|' + r.style.getPropertyValue('font-weight') + '|' + r.style.getPropertyValue('font-style') + '|' + r.style.getPropertyValue('src'); if (seen.has(key)) continue; seen.add(key); rules.push([r, fam]); }
    }
    let css = '';
    for (const [r, fam] of rules) {
      try {
        const src = r.style.getPropertyValue('src'), m = /url\(["']?([^"')]+)["']?\)/.exec(src); if (!m) continue;
        const fmt = /format\(["']?([^"')]+)["']?\)/.exec(src);
        const buf = await (await fetch(new URL(m[1], r.parentStyleSheet && r.parentStyleSheet.href || document.baseURI).href)).arrayBuffer();
        const kind = fmt ? fmt[1] : /\.woff2$/.test(m[1]) ? 'woff2' : /\.woff$/.test(m[1]) ? 'woff' : /\.otf$/.test(m[1]) ? 'opentype' : 'truetype';
        css += `@font-face{font-family:'${fam}';font-style:${r.style.getPropertyValue('font-style') || 'normal'};font-weight:${r.style.getPropertyValue('font-weight') || 400};src:url(data:font/${kind};base64,${b64(buf)}) format('${kind}')${r.style.getPropertyValue('unicode-range') ? ';unicode-range:' + r.style.getPropertyValue('unicode-range') : ''};}`;
      } catch (e) { }
    }
    return css;
  };
  /* board (or just some objects) to an SVG string. opts: pad, transparent, embedFonts, bounds (a fixed rectangle, used for slide frames) */
  WB.exportSvg = async (board, objs, opts) => {
    opts = opts || {}; objs = objs || board.objs;
    await Promise.all(objs.filter(o => o.t === 'image' && o.src).map(o => new Promise((r) => { if (WB.getImg(o.src)) return r(); const e = WB.imgCache[o.src]; if (!e) return r(); e.img.addEventListener('load', r); e.img.addEventListener('error', r); setTimeout(r, 3000); })));
    const pad = opts.pad == null ? 30 : opts.pad, b = opts.bounds || WB.objsBounds(objs);
    let w = Math.ceil(b.x2 - b.x + 2 * pad), h = Math.ceil(b.y2 - b.y + 2 * pad), mm = null, copt = {}, PADU = pad;
    if (opts.widthMm) { /* paper figure: the drawing is scaled so the page is exactly widthMm wide; pad is then in mm */
      const cw = b.x2 - b.x, ch = b.y2 - b.y, pm = opts.padMm == null ? 1 : opts.padMm; w = cw / Math.max(0.2, 1 - 2 * pm / opts.widthMm); const mmU = opts.widthMm / w; PADU = pm / mmU; h = ch + 2 * PADU; mm = { w: opts.widthMm, h: h * mmU, u: mmU };
      copt = { ptUnit: (25.4 / 72) / mmU, lwPt: opts.lwPt || 0, minPt: opts.minPt == null ? 0.25 : opts.minPt, font: opts.font || '', gray: !!opts.gray, minFontPt: opts.minFontPt || 0 };
    } else if (opts.font || opts.gray) copt = { font: opts.font || '', gray: !!opts.gray };
    const c = new SvgCtx(w, h, copt); const pad2 = PADU; 
    if (!opts.transparent) WB.drawBackground(c, w, h, board, { x: -b.x + pad2, y: -b.y + pad2, z: 1 });
    c.setTransform(1, 0, 0, 1, -b.x + pad2, -b.y + pad2);
    /* exports always use the board's real colours, never the on-screen dark-theme step for lane bodies */
    const laneBody0 = WB.laneBody; WB.laneBody = '#ffffff';
    for (const o of objs) { c.out.push(`<g data-id="${esc(o.id || '')}">`); WB.drawObj(c, o); while (c.stack.length) c.restore(); c.out.push('</g>'); }
    WB.laneBody = laneBody0;
    let style = ''; if (opts.embedFonts !== false) { const css = await WB.svgFontFaces(c.fonts); if (css) style = `<style>${css}</style>`; }
    const fw = (n) => +n.toFixed(3), PX = 96 / 25.4; const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${mm ? `width="${fw(mm.w)}mm" height="${fw(mm.h)}mm"` : `width="${w}" height="${h}"`} viewBox="0 0 ${fw(w)} ${fw(h)}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision"><title>${esc(board.name || (window.APP_NAME || 'Tabasheer'))}</title>${style}<defs>${c.defs.join('')}</defs>${c.out.join('')}</svg>`;
    return mm ? { svg, w: mm.w * PX, h: mm.h * PX, mmW: mm.w, mmH: mm.h, minFontPt: c.minFont < 1e8 ? c.minFont : null } : { svg, w, h };
  };
  /* raster render of any set of objects: scale, transparent background, jpeg white background */
  WB.renderObjs = (board, objs, opts) => {
    opts = opts || {}; const pad = opts.pad == null ? 30 : opts.pad, b = opts.bounds || WB.objsBounds(objs); let s = opts.scale || 1;
    const w = b.x2 - b.x + 2 * pad, h = b.y2 - b.y + 2 * pad, MAX = 16384, MP = 120e6;
    s = Math.min(s, MAX / w, MAX / h, Math.sqrt(MP / (w * h)));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    const ctx = c.getContext('2d');
    if (!opts.transparent) WB.drawBackground(ctx, c.width, c.height, board, { x: (-b.x + pad) * s, y: (-b.y + pad) * s, z: s }); else if (opts.jpeg) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.setTransform(s, 0, 0, s, (-b.x + pad) * s, (-b.y + pad) * s);
    /* like WB.renderBoard: a raster export, a figure for a document or a slideshow frame uses the board's real colours */
    const laneBody0 = WB.laneBody; WB.laneBody = '#ffffff';
    for (const o of objs) WB.drawObj(ctx, o);
    WB.laneBody = laneBody0;
    c.scaleUsed = s; return c;
  };
})(window.WB);
