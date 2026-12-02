/* Code blocks and equations. Both are drawn to a picture and inserted as a normal image object, so move, resize, copy, export and PDF
   all work with no new object type. The source text is kept in the image name. Offline: KaTeX is bundled in src/katex (MIT). */
(function () {
  const MONO = '"Cascadia Mono", Consolas, "DejaVu Sans Mono", "Courier New", monospace';
  const KW = {
    js: 'break case catch class const continue default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while yield async await of null true false undefined',
    py: 'and as assert break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return try while with yield True False self print',
    c: 'auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while include define NULL true false bool',
    java: 'abstract boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws try void volatile while true false String',
    sql: 'select from where group by order having insert into values update set delete create table drop alter join inner left right outer on as and or not null primary key foreign references distinct limit union count sum avg min max like in is'
  };
  KW.cpp = KW.c + ' class namespace template typename using new delete public private protected virtual cout cin std string vector'; KW.ts = KW.js + ' interface type enum implements readonly number string boolean any';
  const LANGS = [['py', 'Python'], ['js', 'JavaScript'], ['ts', 'TypeScript'], ['c', 'C'], ['cpp', 'C++'], ['java', 'Java'], ['sql', 'SQL'], ['txt', 'Plain text']];
  const COL = { kw: '#c586c0', str: '#ce9178', num: '#b5cea8', com: '#6a9955', fn: '#dcdcaa', txt: '#d4d4d4' };
  function tokenize(src, lang) {
    const kw = new Set((KW[lang] || '').split(' ')), sql = lang === 'sql', out = [], lines = src.replace(/\r/g, '').split('\n'); let inBlock = false;
    for (const ln of lines) {
      const row = []; let i = 0;
      while (i < ln.length) {
        if (inBlock) { const e = ln.indexOf('*/', i); if (e < 0) { row.push([ln.slice(i), 'com']); i = ln.length; } else { row.push([ln.slice(i, e + 2), 'com']); i = e + 2; inBlock = false; } continue; }
        const rest = ln.slice(i); let m;
        if (lang === 'txt') { row.push([rest, 'txt']); break; }
        if (((lang === 'py' || lang === 'sql') && (m = /^(#|--).*/.exec(rest))) || (lang !== 'py' && (m = /^\/\/.*/.exec(rest)))) { row.push([m[0], 'com']); i = ln.length; continue; }
        if (lang !== 'py' && lang !== 'sql' && rest.startsWith('/*')) { inBlock = true; continue; }
        if ((m = /^("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)/.exec(rest))) { row.push([m[0], 'str']); i += m[0].length; continue; }
        if ((m = /^\d[\d._xa-fA-F]*/.exec(rest))) { row.push([m[0], 'num']); i += m[0].length; continue; }
        if ((m = /^[A-Za-z_\u0600-\u06FF][\w\u0600-\u06FF]*/.exec(rest))) { const w = m[0], nx = rest[w.length]; row.push([w, kw.has(sql ? w.toLowerCase() : w) ? 'kw' : (nx === '(' ? 'fn' : 'txt')]); i += w.length; continue; }
        row.push([rest[0], 'txt']); i++;
      }
      out.push(row);
    }
    return out;
  }
  function code(src, lang, name) {
    const fs = 22, lh = 32, padX = 24, padY = 22, rows = tokenize(src.replace(/\t/g, '    '), lang), sc = 2;
    const m = document.createElement('canvas').getContext('2d'); m.font = fs + 'px ' + MONO; const cw = m.measureText('M').width;
    const cols = Math.max(12, ...rows.map(r => r.reduce((a, t) => a + t[0].length, 0))), w = Math.ceil(cols * cw + padX * 2), top = lang === 'txt' ? 0 : 30, h = rows.length * lh + padY * 2 + top;
    const c = document.createElement('canvas'); c.width = w * sc; c.height = h * sc; const x = c.getContext('2d'); x.scale(sc, sc);
    x.fillStyle = '#1e1e1e'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 12) : x.rect(0, 0, w, h); x.fill();
    if (top) { x.fillStyle = '#8a8a8a'; x.font = '14px "Segoe UI", sans-serif'; x.textBaseline = 'alphabetic'; x.fillText((LANGS.find(l => l[0] === lang) || [0, ''])[1], padX, 24); }
    x.font = fs + 'px ' + MONO; x.textBaseline = 'alphabetic';
    rows.forEach((r, i) => { let cx = padX; const y = top + padY + i * lh + fs; for (const [t, k] of r) { x.fillStyle = COL[k]; x.fillText(t, cx, y); cx += t.length * cw; } });
    return { src: c.toDataURL('image/png'), w, h, name: name || 'Code' };
  }
  /* ---- equations ---- */
  let kx = null, fontCss = null;
  const load = (tag, attrs) => new Promise((res, rej) => { const e = document.createElement(tag); Object.assign(e, attrs); e.onload = res; e.onerror = () => rej(new Error('Could not load ' + (attrs.src || attrs.href))); document.head.append(e); });
  async function ready() {
    if (kx) return kx; await load('script', { src: 'katex/katex.min.js' }); kx = window.katex;
    const css = await (await fetch('katex/katex.min.css')).text(), files = [...new Set([...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]))], map = {};
    await Promise.all(files.map(async f => { const b = await (await fetch('katex/' + f)).blob(); map[f] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); }));
    fontCss = css.replace(/url\((fonts\/[^)]+\.woff2)\)\s*format\("woff2"\)\s*,\s*url\([^)]+\)\s*format\("woff"\)\s*,\s*url\([^)]+\)\s*format\("truetype"\)/g, (m, f) => 'url(' + map[f] + ') format("woff2")');
    fontCss = fontCss.replace(/url\((fonts\/[^)]+\.woff2)\)/g, (m, f) => 'url(' + map[f] + ')');
    return kx;
  }
  async function math(tex, name) {
    const k = await ready(), html = k.renderToString(tex, { throwOnError: true, displayMode: true, output: 'html' });
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;font-size:36px;padding:14px 22px;display:inline-block;white-space:nowrap'; host.innerHTML = '<link rel="stylesheet" href="katex/katex.min.css">' + html; document.body.append(host);
    await document.fonts.ready; await new Promise(r => setTimeout(r, 60)); const sp = host.querySelector('.katex-display'); if (sp) sp.style.margin = '0'; const r = host.getBoundingClientRect(), w = Math.ceil(r.width), h = Math.ceil(r.height); host.remove();
    const body = html.replace(/<span class="katex-display"/, '<span class="katex-display" style="margin:0"');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:36px;padding:14px 22px;white-space:nowrap;color:#201f1e"><style>' + fontCss + '</style>' + body + '</div></foreignObject></svg>';
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('render failed')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const sc = 2, c = document.createElement('canvas'); c.width = w * sc; c.height = h * sc; const x = c.getContext('2d'); x.scale(sc, sc); x.drawImage(img, 0, 0, w, h);
    return { src: c.toDataURL('image/png'), w, h, name: name || 'Equation' };
  }
  /* vector LaTeX: MathJax draws every glyph as an SVG path, so the equation stays sharp at any size and in SVG/PDF and needs no font. Result is an svg data URL. */
  let mjP = null;
  function mjReady() {
    if (window.MathJax && window.MathJax.tex2svg) return Promise.resolve(window.MathJax);
    if (!mjP) mjP = new Promise((res, rej) => { window.MathJax = { startup: { typeset: false }, svg: { fontCache: 'local' }, tex: { packages: { '[+]': ['ams'] } } }; const s = document.createElement('script'); s.src = 'mathjax/tex-svg.js'; s.onload = () => (window.MathJax.startup && window.MathJax.startup.promise ? window.MathJax.startup.promise : Promise.resolve()).then(() => res(window.MathJax)); s.onerror = () => rej(new Error('math engine missing')); document.head.append(s); });
    return mjP;
  }
  async function mathSvg(tex, opt) {
    opt = opt || {}; const mj = await mjReady(), size = opt.size || 28, color = opt.color || '#000000';
    const node = mj.tex2svg(tex, { display: !!opt.display }); const err = node.querySelector('merror,[data-mjx-error]'); if (err) throw new Error((err.getAttribute('data-mjx-error') || 'Invalid LaTeX').slice(0, 120));
    const sv = node.querySelector('svg'); const ex = (a) => parseFloat(sv.getAttribute(a)) * size * 0.5, w = ex('width'), h = ex('height');
    sv.setAttribute('width', w.toFixed(2)); sv.setAttribute('height', h.toFixed(2)); sv.removeAttribute('style'); sv.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    let x = new XMLSerializer().serializeToString(sv).replace(/currentColor/g, color);
    return { src: 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(x))), w, h, tex, name: 'Equation' };
  }
  window.WB_BLOCKS = { code, math, mathSvg, LANGS };
})();
