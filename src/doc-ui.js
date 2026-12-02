/* Paper editor: visual + LaTeX source panes over one document model (doc-core.js). Original code. */
(function () {
  const D = window.WB_DOC; if (!D) return;
  const KEY = 'wb_paper_doc_v1';
  const enc = new TextEncoder();
  const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) { /* store-only zip */
    const parts = [], cd = []; let off = 0; const u16 = (n) => [n & 255, n >> 8 & 255], u32 = (n) => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24 & 255];
    for (const f of files) { const nm = enc.encode(f.name), c = crc32(f.data), hd = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(c), ...u32(f.data.length), ...u32(f.data.length), ...u16(nm.length), 0, 0]); parts.push(hd, nm, f.data);
      cd.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(c), ...u32(f.data.length), ...u32(f.data.length), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nm); off += hd.length + nm.length + f.data.length; }
    const cds = cd.reduce((s, x) => s + x.length, 0), end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cds), ...u32(off), 0, 0]);
    return new Blob([...parts, ...cd, end], { type: 'application/zip' });
  }
  const dataUrlBytes = (u) => { const b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* inline model <-> HTML */
  function inl2html(c) { return (c || []).map((n) => {
    switch (n.t) {
      case 'text': return esc(n.s).replace(/\n/g, ' ');
      case 'b': return '<b>' + inl2html(n.c) + '</b>'; case 'i': return '<i>' + inl2html(n.c) + '</i>'; case 'u': return '<u>' + inl2html(n.c) + '</u>';
      case 'code': return '<code>' + inl2html(n.c) + '</code>'; case 'sc': return '<span data-k="sc" style="font-variant:small-caps">' + inl2html(n.c) + '</span>';
      case 'sup': return '<sup>' + inl2html(n.c) + '</sup>'; case 'sub': return '<sub>' + inl2html(n.c) + '</sub>';
      case 'fn': return '<span data-k="fn" class="pe-chip pe-fn" title="Footnote">[' + inl2html(n.c) + ']</span>';
      case 'href': return '<a data-url="' + esc(n.url) + '">' + inl2html(n.c) + '</a>';
      case 'math': return '<span contenteditable="false" data-k="math" data-tex="' + esc(n.tex) + '" class="pe-chip pe-math">' + esc(n.tex) + '</span>';
      case 'cite': return '<span contenteditable="false" data-k="cite" data-keys="' + esc(n.keys) + '" class="pe-chip pe-cite">[' + esc(n.keys) + ']</span>';
      case 'ref': return '<span contenteditable="false" data-k="ref" data-key="' + esc(n.key) + '" class="pe-chip pe-ref">ref:' + esc(n.key) + '</span>';
      case 'br': return '<br>';
      case 'raw': return '<span contenteditable="false" data-k="raw" data-tex="' + esc(n.tex) + '" class="pe-chip pe-raw" title="Kept as LaTeX">' + esc(n.tex) + '</span>';
      default: return '';
    } }).join(''); }
  function html2inl(el) { const out = []; const push = (n) => { const l = out[out.length - 1]; if (n.t === 'text' && l && l.t === 'text') l.s += n.s; else out.push(n); };
    for (const k of el.childNodes) {
      if (k.nodeType === 3) { if (k.nodeValue) push({ t: 'text', s: k.nodeValue.replace(/\u00a0/g, ' ') }); continue; } if (k.nodeType !== 1) continue;
      const tag = k.tagName, dk = k.dataset && k.dataset.k;
      if (dk === 'math') push({ t: 'math', tex: k.dataset.tex }); else if (dk === 'cite') push({ t: 'cite', keys: k.dataset.keys }); else if (dk === 'ref') push({ t: 'ref', key: k.dataset.key }); else if (dk === 'raw') push({ t: 'raw', tex: k.dataset.tex });
      else if (dk === 'fn') push({ t: 'fn', c: html2inl({ childNodes: [...k.childNodes].filter((x) => !(x.nodeType === 3 && /^[\[\]]$/.test(x.nodeValue))) }) }); else if (dk === 'sc') push({ t: 'sc', c: html2inl(k) });
      else if (tag === 'BR') push({ t: 'br' }); else if (tag === 'B' || tag === 'STRONG') push({ t: 'b', c: html2inl(k) }); else if (tag === 'I' || tag === 'EM') push({ t: 'i', c: html2inl(k) }); else if (tag === 'U') push({ t: 'u', c: html2inl(k) });
      else if (tag === 'CODE') push({ t: 'code', c: html2inl(k) }); else if (tag === 'SUP') push({ t: 'sup', c: html2inl(k) }); else if (tag === 'SUB') push({ t: 'sub', c: html2inl(k) }); else if (tag === 'A') push({ t: 'href', url: k.dataset.url || k.getAttribute('href') || '', c: html2inl(k) });
      else if (tag === 'DIV' || tag === 'P') { if (out.length) push({ t: 'br' }); for (const n of html2inl(k)) push(n); } else for (const n of html2inl(k)) push(n);
    } return out; }

  function open(ctx) {
    const { h, toast, download, root } = ctx; const ar = document.documentElement.lang === 'ar';
    const L = (en, a) => (ar ? a : en);
    let doc, assets = {}, bibText = '', timer = 0, lock = '', customEngine = '', last = '';
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.doc) { doc = s.doc; assets = s.assets || {}; } } catch (e) { }
    if (!doc) doc = D.starter('ieee', false);
    bibText = D.bibToString(doc.bib || []);
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ doc, assets })); } catch (e) { try { localStorage.setItem(KEY, JSON.stringify({ doc, assets: {} })); } catch (x) { } } };
    const src = h('textarea', { id: 'peSrc', dir: 'ltr', spellcheck: 'false', class: 'pe-src' });
    const bib = h('textarea', { id: 'peBib', dir: 'ltr', spellcheck: 'false', class: 'pe-bib', placeholder: '@article{key, author={...}, title={...}, year={...}}' });
    const vis = h('div', { class: 'pe-vis', id: 'peVis' });
    const meta = h('div', { class: 'pe-meta', id: 'peMeta' });
    const status = h('div', { class: 'pe-status', id: 'peStatus' });
    const pdfPane = h('div', { class: 'pe-pdf', id: 'pePdf', style: 'display:none' });
    const texPanel = h('div', { class: 'pe-tex', id: 'peTex', style: 'display:none' });
    const warnBox = h('div', { class: 'pe-warn', id: 'peWarn' });
    const setSrc = () => { last = D.toTex(doc); src.value = last; };
    const warnings = () => { const w = []; (doc.blocks || []).forEach((b, i) => { if (b.t === 'raw') w.push((L('Block ', 'الكتلة ') + (i + 1)) + ': ' + (b.tex || '').slice(0, 60).replace(/\s+/g, ' ')); }); let ri = 0; const walk = (c) => (c || []).forEach((n) => { if (n.t === 'raw') ri++; if (n.c) walk(n.c); }); (doc.blocks || []).forEach((b) => { walk(b.c); if (b.items) b.items.forEach(walk); if (b.rows) b.rows.forEach((r) => r.forEach(walk)); }); if (ri) w.push(ri + L(' inline command(s) kept as raw LaTeX', ' أمر داخل النص محفوظ كما هو')); return w; };
    const fmtStatus = () => { const w = warnings(); status.textContent = (doc.blocks || []).length + L(' blocks', ' كتلة') + ' · ' + src.value.split('\n').length + L(' lines', ' سطر') + (w.length ? ' · ' + w.length + L(' kept as raw (shown in orange)', ' محفوظة كما هي (برتقالي)') : ' · ' + L('everything understood', 'كل شيء مفهوم')); warnBox.innerHTML = w.length ? '<b>' + L('Not understood (kept exactly as written, still exported):', 'غير مفهوم (يُحفظ كما كتب ويُصدّر):') + '</b><br>' + w.map(esc).join('<br>') : ''; warnBox.style.display = w.length ? 'block' : 'none'; };
    /* rendering the visual pane */
    const blockEl = (b, i) => {
      const w = h('div', { class: 'pe-b pe-' + b.t, 'data-i': i });
      const ed = (cls, c, dir) => { const e = h('div', { class: cls, contenteditable: 'true', dir: dir || 'auto' }); e.innerHTML = inl2html(c); return e; };
      if (b.t === 'heading') { const e = ed('pe-h pe-h' + b.level, b.c, b.dir); e.dataset.f = 'c'; w.append(e); }
      else if (b.t === 'para') { const e = ed('pe-p', b.c, b.dir); e.dataset.f = 'c'; w.append(e); }
      else if (b.t === 'list') { const ul = h(b.ordered ? 'ol' : 'ul'); b.items.forEach((it, k) => { const li = h('li', { contenteditable: 'true', dir: 'auto', 'data-k': k }); li.innerHTML = inl2html(it); ul.append(li); }); w.append(ul); }
      else if (b.t === 'equation') { const box = h('div', { class: 'pe-eq' }); const ta = h('input', { class: 'pe-eqin', dir: 'ltr', value: b.tex, spellcheck: 'false' }); const pv = h('div', { class: 'pe-eqpv' }); box.append(pv, ta); w.append(box); w._pv = pv; w._ta = ta; }
      else if (b.t === 'figure') { const a = assets[b.src]; w.append(h('div', { class: 'pe-fig' }, a && a.png ? h('img', { src: a.png }) : h('div', { class: 'pe-figph' }, b.src), h('div', { class: 'pe-cap', contenteditable: 'true', dir: 'auto', 'data-f': 'caption', innerHTML: inl2html(b.caption) }), h('div', { class: 'pe-small' }, 'label: ' + (b.label || '-') + ' · file: ' + b.src))); }
      else if (b.t === 'table') { const t = h('table', { class: 'pe-tbl' }); (b.rows || []).forEach((r, ri) => { const tr = h('tr'); r.forEach((c, ci) => { const td = h('td', { contenteditable: 'true', dir: 'auto', 'data-r': ri, 'data-c': ci }); td.innerHTML = inl2html(c); tr.append(td); }); t.append(tr); }); w.append(t, h('div', { class: 'pe-cap', contenteditable: 'true', dir: 'auto', 'data-f': 'caption', innerHTML: inl2html(b.caption || []) })); }
      else if (b.t === 'bibitems' || b.t === 'bibliography') w.append(h('div', { class: 'pe-small' }, L('References are generated from the .bib pane', 'المراجع تُولَّد من لوحة .bib')));
      else if (b.t === 'raw' || b.t === 'verbatim' || b.t === 'comment') w.append(h('pre', { class: 'pe-rawb' }, b.tex || b.s || b.text || ''));
      else w.append(h('div', { class: 'pe-small' }, b.t));
      w.append(h('button', { class: 'pe-x', title: L('Delete block', 'حذف الكتلة'), onclick: () => { doc.blocks.splice(i, 1); changed('vis', true); } }, '×'));
      return w;
    };
    const mjRender = async (blocks) => { for (const w of blocks) { if (!w._pv || !window.WB_BLOCKS) continue; try { const r = await WB_BLOCKS.mathSvg(w._ta.value, { size: 26, display: true }); w._pv.innerHTML = ''; w._pv.append(h('img', { src: r.src, height: Math.min(r.h, 80) })); } catch (e) { w._pv.textContent = L('Invalid LaTeX', 'LaTeX غير صالح'); } } };
    const renderVis = () => {
      const m = doc.meta || {}; vis.innerHTML = ''; const kids = [];
      (doc.blocks || []).forEach((b, i) => { const e = blockEl(b, i); kids.push(e); vis.append(e); }); mjRender(kids);
      if (!kids.length) vis.append(h('div', { class: 'pe-small' }, L('Empty. Use the toolbar to add content.', 'فارغ. استخدم الشريط لإضافة محتوى.')));
    };
    const renderMeta = () => { const m = doc.meta || {}; meta.innerHTML = '';
      const f = (lab, key, val, area) => { const i = h(area ? 'textarea' : 'input', { class: 'pe-mi', dir: 'auto', rows: 2, 'data-key': key }); i.value = val || ''; i.addEventListener('input', () => { if (key === 'title') m.title = i.value; else if (key === 'keywords') m.keywords = i.value; else if (key === 'authors') m.authors = i.value.split('\n').filter(Boolean).map((l) => { const p = l.split('|').map((x) => x.trim()); return { name: p[0] || '', affil: p[1] || '', email: p[2] || '' }; }); else if (key === 'abstract') m.abstract = D.parseInline(i.value); doc.meta = m; changed('meta'); }); return h('label', { class: 'pe-ml' }, h('span', null, lab), i); };
      meta.append(f(L('Title', 'العنوان'), 'title', m.title), f(L('Authors (name | affiliation | email, one per line)', 'المؤلفون (الاسم | الجهة | البريد، سطر لكل مؤلف)'), 'authors', (m.authors || []).map((a) => [a.name, a.affil, a.email].filter((x, k) => x || k < 1).join(' | ')).join('\n'), true), f(L('Abstract', 'الملخص'), 'abstract', m.abstract ? D.plain(m.abstract) : '', true), f(L('Keywords', 'كلمات مفتاحية'), 'keywords', m.keywords)); };
    /* sync */
    const bibSync = () => { doc.bib = D.parseBib(bib.value); };
    function changed(from, rerender) {
      clearTimeout(timer); timer = setTimeout(() => {
        if (from === 'vis' || from === 'meta' || from === 'bib') { if (from === 'bib') bibSync(); if (rerender) renderVis(); setSrc(); }
        else if (from === 'src') { try { const nd = D.fromTex(src.value); const keepBib = doc.bib; nd.meta = Object.assign({}, doc.meta, nd.meta); if ((nd.meta.authors || []).some((a) => /\\/.test(a.name + (a.affil || '')))) nd.meta.authors = (doc.meta || {}).authors || nd.meta.authors; /* class-specific author macros are kept in the source, not mangled into the form */ if (!nd.bib || !nd.bib.length) nd.bib = keepBib; doc = nd; last = src.value; if (lock !== 'vis') renderVis(); if (lock !== 'meta') renderMeta(); } catch (e) { status.textContent = String(e.message || e); return; } }
        fmtStatus(); save(); }, from === 'src' ? 450 : 250);
    }
    vis.addEventListener('input', (e) => {
      const w = e.target.closest('.pe-b'); if (!w) return; const b = doc.blocks[+w.dataset.i]; if (!b) return; lock = 'vis';
      const t = e.target; if (t.dataset.f === 'c') b.c = html2inl(t); else if (t.dataset.f === 'caption') b.caption = html2inl(t); else if (t.tagName === 'LI') b.items[+t.dataset.k] = html2inl(t); else if (t.tagName === 'TD') b.rows[+t.dataset.r][+t.dataset.c] = html2inl(t); else if (t.classList.contains('pe-eqin')) { b.tex = t.value; if (w._pv) mjRender([w]); }
      changed('vis'); setTimeout(() => { lock = ''; }, 600);
    });
    vis.addEventListener('click', (e) => { const c = e.target.closest('.pe-chip'); if (!c || c.dataset.k === 'fn') return; const k = c.dataset.k, cur = k === 'cite' ? c.dataset.keys : k === 'ref' ? c.dataset.key : c.dataset.tex; const v = prompt(L('Edit', 'تعديل') + ' (' + k + ')', cur); if (v == null) return; if (k === 'cite') c.dataset.keys = v; else if (k === 'ref') c.dataset.key = v; else c.dataset.tex = v; c.textContent = k === 'cite' ? '[' + v + ']' : k === 'ref' ? 'ref:' + v : v; const w = c.closest('.pe-b'), t = c.closest('[contenteditable=true]'); if (w && t) t.dispatchEvent(new Event('input', { bubbles: true })); });
    src.addEventListener('input', () => changed('src')); bib.addEventListener('input', () => changed('bib'));
    meta.addEventListener('focusin', () => { lock = 'meta'; }); meta.addEventListener('focusout', () => { lock = ''; });
    /* commands */
    const add = (b) => { const sel = vis.querySelector('.pe-b:focus-within'); const i = sel ? +sel.dataset.i + 1 : doc.blocks.length; doc.blocks.splice(i, 0, b); changed('vis', true); };
    const wrapSel = (tag) => { document.execCommand(tag === 'code' ? 'insertHTML' : tag, false, tag === 'code' ? '<code>' + esc(String(getSelection())) + '</code>' : null); };
    const insChip = (html) => { document.execCommand('insertHTML', false, html + '&#8203;'); };
    const act = {
      b: () => document.execCommand('bold'), i: () => document.execCommand('italic'), u: () => document.execCommand('underline'), code: () => wrapSel('code'), sup: () => document.execCommand('superscript'), sub: () => document.execCommand('subscript'),
      math: () => { const v = prompt(L('Inline LaTeX (without $)', 'معادلة داخل النص (بدون $)'), 'x^2+y^2=z^2'); if (v) { insChip('<span contenteditable="false" data-k="math" data-tex="' + esc(v) + '" class="pe-chip pe-math">' + esc(v) + '</span>'); vis.dispatchEvent(new Event('input')); const e = document.activeElement; if (e) e.dispatchEvent(new Event('input', { bubbles: true })); } },
      cite: () => { const keys = (doc.bib || []).map((e) => e.key); const v = prompt(L('Citation key(s), comma separated', 'مفاتيح المراجع مفصولة بفواصل') + (keys.length ? '\n' + keys.join(', ') : ''), keys[0] || ''); if (v) { insChip('<span contenteditable="false" data-k="cite" data-keys="' + esc(v) + '" class="pe-chip pe-cite">[' + esc(v) + ']</span>'); const e = document.activeElement; if (e) e.dispatchEvent(new Event('input', { bubbles: true })); } },
      ref: () => { const v = prompt(L('Label to reference (e.g. fig:main)', 'الوسم المراد الإشارة إليه'), ''); if (v) { insChip('<span contenteditable="false" data-k="ref" data-key="' + esc(v) + '" class="pe-chip pe-ref">ref:' + esc(v) + '</span>'); const e = document.activeElement; if (e) e.dispatchEvent(new Event('input', { bubbles: true })); } },
      h1: () => add({ t: 'heading', level: 1, c: [D.T('New section')] }), h2: () => add({ t: 'heading', level: 2, c: [D.T('New subsection')] }), h3: () => add({ t: 'heading', level: 3, c: [D.T('New subsubsection')] }),
      p: () => add({ t: 'para', c: [D.T('')] }), ul: () => add({ t: 'list', ordered: false, items: [[D.T('Item')], [D.T('Item')]] }), ol: () => add({ t: 'list', ordered: true, items: [[D.T('Item')], [D.T('Item')]] }),
      eq: () => add({ t: 'equation', env: 'equation', tex: 'E = mc^2', label: 'eq:new' }),
      table: () => add({ t: 'table', cols: 'll', rows: [[[D.T('A')], [D.T('B')]], [[D.T('1')], [D.T('2')]]], caption: [D.T('Caption')], label: 'tab:new' }),
      fig: async () => { try { const f = await ctx.boardFigure(); if (!f) return; assets[f.name] = { png: f.png, pdf: f.pdf ? b64(f.pdf) : '', svg: f.svg || '' }; add({ t: 'figure', src: f.name, width: '\\columnwidth', caption: [D.T('Caption of the figure')], label: 'fig:' + f.name.replace(/\W.*/, ''), pos: 'htbp' }); } catch (e) { toast(L('Could not export the board figure', 'تعذر تصدير شكل اللوحة')); } },
      newdoc: () => { const sel = h('select', { class: 'pe-sel' }, Object.keys(D.TEMPLATES).map((k) => h('option', { value: k }, D.TEMPLATES[k].label))); const arc = h('input', { type: 'checkbox' }); const bg = h('div', { class: 'modal-bg', style: 'z-index:60' }, h('div', { class: 'modal' }, h('h2', null, L('New document from template', 'مستند جديد من قالب')), sel, h('label', { style: 'display:block;margin:10px 0' }, arc, ' ' + L('Arabic starter text (RTL)', 'نص ابتدائي عربي (من اليمين لليسار)')), h('div', { class: 'pe-small' }, L('The class files (IEEEtran, acmart, llncs, ...) are not included. They come with your TeX installation.', 'ملفات الأصناف غير مضمنة، تأتي مع تثبيت TeX.')), h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: () => bg.remove() }, L('Cancel', 'إلغاء')), ' ', h('button', { class: 'btn primary', onclick: () => { doc = D.starter(sel.value, arc.checked); bib.value = D.bibToString(doc.bib || []); bg.remove(); full(); } }, L('Create', 'إنشاء'))))); ov.append(bg); },
      imp: () => { const f = h('input', { type: 'file', accept: '.tex,.txt' }); f.onchange = async () => { const t = await f.files[0].text(); src.value = t; try { doc = D.fromTex(t); } catch (e) { toast(L('Could not read the file', 'تعذر قراءة الملف')); return; } bib.value = D.bibToString(doc.bib || []); full(); const w = warnings(); toast(L('Imported. ', 'تم الاستيراد. ') + (w.length ? w.length + L(' unsupported parts kept as raw', ' أجزاء غير مدعومة محفوظة كما هي') : L('All understood', 'كل شيء مفهوم'))); }; f.click(); },
      impbib: () => { const f = h('input', { type: 'file', accept: '.bib,.txt' }); f.onchange = async () => { bib.value = await f.files[0].text(); changed('bib'); }; f.click(); },
      tex: () => { const n = fname(); download(n + '.tex', new Blob([src.value], { type: 'text/x-tex' })); },
      bibx: () => download('references.bib', new Blob([bib.value || D.bibToString(doc.bib || [])], { type: 'text/plain' })),
      zip: () => { const files = [{ name: fname() + '.tex', data: enc.encode(src.value) }, { name: 'references.bib', data: enc.encode(bib.value || D.bibToString(doc.bib || [])) }]; for (const k in assets) { const a = assets[k]; if (/\.pdf$/.test(k) && a.pdf) files.push({ name: k, data: dataUrlBytes('x,' + a.pdf) }); else if (a.png) files.push({ name: k, data: dataUrlBytes(a.png) }); } download(fname() + '.zip', zip(files)); toast(L('Saved .tex, .bib and figures in one zip', 'تم حفظ .tex و .bib والأشكال في ملف zip')); },
      compile: () => compile(), engine: () => showEngine()
    };
    const fname = () => ((doc.meta && doc.meta.title) || 'paper').replace(/[^\w\u0600-\u06FF]+/g, '_').replace(/[^\w]/g, '').slice(0, 30) || 'paper';
    /* TeX engine */
    const nsa = () => window.nativeStore && window.nativeStore.texDetect;
    async function showEngine() {
      texPanel.style.display = 'block'; texPanel.innerHTML = '';
      const note = h('div', { class: 'pe-note' }, h('b', null, L('Important: ', 'مهم: ')), L('To make PDFs offline you need a TeX engine. It is a separate, optional program and is not bundled with this app. Install it once, then press Compile.', 'لإنشاء ملفات PDF دون اتصال تحتاج محرك TeX. هو برنامج منفصل واختياري وغير مضمّن في التطبيق. ثبّته مرة واحدة ثم اضغط تجميع.'));
      const st = h('div', { class: 'pe-small', style: 'margin:8px 0' }, L('Checking...', 'جارٍ الفحص...')); texPanel.append(h('div', { class: 'pe-row' }, h('b', null, L('TeX engine', 'محرك TeX')), h('button', { class: 'btn', onclick: () => { texPanel.style.display = 'none'; } }, '×')), note, st);
      if (!nsa()) { st.textContent = L('Detection works in the desktop app only. In a browser you can still export the .tex and compile it elsewhere.', 'الفحص يعمل في تطبيق سطح المكتب فقط. يمكنك تصدير .tex وتجميعه في مكان آخر.'); }
      else { const d = await window.nativeStore.texDetect(customEngine); st.innerHTML = d.found.length ? '<span class="pe-ok">' + L('Found: ', 'موجود: ') + '</span>' + d.found.map((f) => esc(f.name) + (f.version ? ' (' + esc(f.version) + ')' : '')).join('; ') : '<span class="pe-bad">' + L('No TeX engine found on this computer.', 'لم يُعثر على محرك TeX.') + '</span>'; texPanel._found = d.found.length;
        const O = d.official, lst = h('div', { class: 'pe-small' }); const opt = (o, win, extra) => h('div', { style: 'margin:6px 0' }, h('b', null, o.name), h('div', null, extra || ''), h('button', { class: 'btn', onclick: () => window.nativeStore.texOpen(win ? o.win : o.page).catch(() => toast('Link blocked')) }, win ? L('Download for Windows (', 'تنزيل لويندوز (') + o.sizeMB + ' MB)' : L('Open the official download page', 'فتح صفحة التنزيل الرسمية')), ' ', win ? h('button', { class: 'btn', onclick: () => window.nativeStore.texOpen(o.page) }, L('Official page', 'الصفحة الرسمية')) : ''); 
        if (d.platform === 'linux') lst.append(h('div', { class: 'pe-small', style: 'margin:6px 0' }, L('Linux: the easiest way is your package manager (for example: sudo apt install texlive-xetex texlive-latex-extra texlive-publishers, or install tectonic). The engine is found automatically on PATH, in /usr/bin, /usr/local/bin and ~/.cargo/bin. The links below are the official pages.', 'لينكس: الأسهل مدير الحزم (مثلا: sudo apt install texlive-xetex texlive-latex-extra texlive-publishers أو تثبيت tectonic). يُكتشف المحرك تلقائيا في PATH و/usr/bin و/usr/local/bin و~/.cargo/bin. الروابط أدناه صفحات رسمية.')));
        lst.append(opt(O.tectonic, d.platform === 'win32', L('Recommended: small. MIT licence. First compile downloads the TeX support files it needs, so it needs internet once. Needs no admin rights: unzip it and use "Locate engine".', 'موصى به: صغير ورخصته MIT. أول تجميع يحمّل ملفات الدعم فيحتاج إنترنت مرة واحدة. لا يحتاج صلاحيات مدير: فك الضغط ثم "تحديد المحرك".')), opt(O.texlive, d.platform === 'win32', L('Complete, several GB, includes IEEEtran, acmart, llncs. Free software licences (mixed, see tug.org). Installer downloads from the internet.', 'كامل وعدة جيجابايت ويتضمن IEEEtran وacmart وllncs. رخص حرة متنوعة. المثبّت يحمّل من الإنترنت.')), opt(O.miktex, false, L('Installs missing packages on demand (needs internet when a package is first used).', 'يثبّت الحزم الناقصة عند الحاجة (يحتاج إنترنت عند أول استخدام).')), h('div', { style: 'margin-top:8px' }, h('button', { class: 'btn', onclick: async () => { const p = await window.nativeStore.texLocate(); if (p) { customEngine = p; showEngine(); } } }, L('Locate engine...', 'تحديد المحرك...')), ' ', h('button', { class: 'btn', onclick: showEngine }, L('Check again', 'افحص مجددًا')))); texPanel.append(lst); }
    }
    async function compile() {
      if (!nsa() || !window.nativeStore.texCompile) { showEngine(); return; }
      const d = await window.nativeStore.texDetect(customEngine); if (!d.found.length) { showEngine(); toast(L('Install a TeX engine first', 'ثبّت محرك TeX أولًا')); return; }
      status.textContent = L('Compiling...', 'جارٍ التجميع...'); const files = [{ name: 'main.tex', data: src.value }, { name: 'references.bib', data: bib.value || D.bibToString(doc.bib || []) }];
      for (const k in assets) { const a = assets[k]; if (/\.pdf$/.test(k) && a.pdf) files.push({ name: k, data: a.pdf, b64: true }); else if (a.png) files.push({ name: k, data: a.png.split(',')[1], b64: true }); }
      try { const r = await window.nativeStore.texCompile({ files, main: 'main.tex', needUnicode: /fontspec/.test(src.value), bib: !!(doc.bib && doc.bib.length), custom: customEngine });
        pdfPane.style.display = 'block'; pdfPane.innerHTML = ''; const close = h('button', { class: 'btn', onclick: () => { pdfPane.style.display = 'none'; } }, '×');
        if (r.ok) { const blob = new Blob([r.pdf], { type: 'application/pdf' }); const u = URL.createObjectURL(blob); pdfPane.append(h('div', { class: 'pe-row' }, h('b', null, 'PDF · ' + r.engine), h('span', null, h('button', { class: 'btn', onclick: () => download(fname() + '.pdf', blob) }, L('Save PDF', 'حفظ PDF')), ' ', close)), h('iframe', { src: u, class: 'pe-frame' })); status.textContent = L('Compiled with ', 'تم التجميع بواسطة ') + r.engine; }
        else { pdfPane.append(h('div', { class: 'pe-row' }, h('b', null, L('Compile failed', 'فشل التجميع') + ' · ' + r.engine), close), h('pre', { class: 'pe-log' }, (r.log || '').split('\n').filter((l) => /^!|error|Error|Missing|not found/.test(l)).slice(0, 12).join('\n') + '\n\n--- ' + L('full log', 'السجل الكامل') + ' ---\n' + (r.log || '').slice(-4000))); status.textContent = L('Compile failed', 'فشل التجميع'); }
      } catch (e) { status.textContent = String(e.message || e).slice(0, 160); }
    }
    /* chrome */
    const tb = (key, label, title) => h('button', { class: 'pe-btn', title: title || label, onmousedown: (e) => e.preventDefault(), onclick: () => act[key]() }, label);
    const sep = () => h('span', { class: 'pe-sep' });
    const ov = h('div', { class: 'pe-ov', id: 'paperEditor', dir: ar ? 'rtl' : 'ltr' });
    const tools = h('div', { class: 'pe-tools' },
      tb('newdoc', L('New / template', 'جديد / قالب')), tb('imp', L('Import .tex', 'استيراد .tex')), tb('impbib', L('Import .bib', 'استيراد .bib')), sep(),
      tb('h1', 'H1', L('Section', 'قسم')), tb('h2', 'H2'), tb('h3', 'H3'), tb('p', '¶', L('Paragraph', 'فقرة')), sep(), tb('b', 'B', 'Bold'), tb('i', 'I', 'Italic'), tb('u', 'U', 'Underline'), tb('code', '</>', 'Code'), tb('sup', 'x²'), tb('sub', 'x₂'), sep(),
      tb('math', '∑ ' + L('inline', 'داخل النص')), tb('eq', L('Equation', 'معادلة')), tb('cite', L('Cite', 'اقتباس')), tb('ref', L('Ref', 'إحالة')), tb('ul', '• ' + L('List', 'قائمة')), tb('ol', '1. ' + L('List', 'قائمة')), tb('table', L('Table', 'جدول')), tb('fig', L('Figure from board', 'شكل من اللوحة')), sep(),
      tb('tex', '.tex'), tb('bibx', '.bib'), tb('zip', 'zip'), tb('engine', L('TeX engine', 'محرك TeX')), h('button', { class: 'pe-btn pe-primary', id: 'peCompile', onclick: () => act.compile() }, L('Compile PDF', 'تجميع PDF')), h('span', { style: 'flex:1' }), h('button', { class: 'pe-btn', id: 'peClose', onclick: () => ov.remove() }, L('Close', 'إغلاق')));
    const left = h('div', { class: 'pe-col' }, h('div', { class: 'pe-ph' }, L('Visual', 'مرئي')), meta, vis);
    const right = h('div', { class: 'pe-col' }, h('div', { class: 'pe-ph' }, L('LaTeX source (editable)', 'مصدر LaTeX (قابل للتعديل)')), src, h('div', { class: 'pe-ph' }, '.bib'), bib);
    ov.append(tools, h('div', { class: 'pe-main' }, left, right, h('div', { class: 'pe-side' }, texPanel, pdfPane)), warnBox, status);
    function full() { renderMeta(); renderVis(); setSrc(); if (!bib.value) bib.value = D.bibToString(doc.bib || []); fmtStatus(); save(); }
    root.append(ov); bib.value = bibText; full();
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.target.closest('input,textarea,[contenteditable=true]')) ov.remove(); });
    window.WB_PE = { get doc() { return doc; }, set doc(d) { doc = d; full(); }, src, vis, bib, assets, act, get status() { return status.textContent; } };
  }
  window.WB_DOCUI = { open };
})();
