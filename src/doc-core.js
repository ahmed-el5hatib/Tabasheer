/* Paper / document model with a LaTeX serializer and a LaTeX parser (original code, no dependencies).
   One shared model feeds both views of the editor: blocks -> .tex (toTex) and .tex -> blocks (fromTex).
   Anything the parser does not understand is kept verbatim as a raw block or raw inline node, so nothing is dropped.
   Pure logic, no DOM: it also runs under Node for the round-trip tests (tests/doc-roundtrip.js). */
(function (root) {
  'use strict';
  const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const AR_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200c\u200d]+(?:[\s\u060C\u061B\u061F.,:;!?()\-\d\u0660-\u0669]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;
  const isAr = (s) => AR.test(s || '');
  const arRatio = (s) => { let a = 0, l = 0; for (const ch of String(s)) { if (AR.test(ch)) a++; else if (/[A-Za-z]/.test(ch)) l++; } return a + l ? a / (a + l) : 0; };

  /* ---------- inline helpers ---------- */
  const T = (s) => ({ t: 'text', s });
  const plain = (inl) => (inl || []).map((n) => n.t === 'text' ? n.s : n.c ? plain(n.c) : n.t === 'math' ? '$' + n.tex + '$' : n.t === 'raw' ? n.tex : n.t === 'cite' ? '[' + n.keys + ']' : n.t === 'ref' ? '(' + n.key + ')' : n.t === 'br' ? '\n' : '').join('');
  const SPECIAL = { '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
  const escTex = (s) => String(s).replace(/[\\&%$#_{}~^]/g, (c) => SPECIAL[c]).replace(/\u2014/g, '---').replace(/\u2013/g, '--').replace(/\u00a0/g, '~').replace(/\u2026/g, '\\ldots{}');

  /* ---------- serializer ---------- */
  function inlineTex(inl, ctx) {
    ctx = ctx || {}; let out = '';
    for (const n of inl || []) {
      switch (n.t) {
        case 'text': out += textTex(n.s, ctx); break;
        case 'b': out += '\\textbf{' + inlineTex(n.c, ctx) + '}'; break;
        case 'i': out += '\\emph{' + inlineTex(n.c, ctx) + '}'; break;
        case 'u': out += '\\underline{' + inlineTex(n.c, ctx) + '}'; break;
        case 'code': out += '\\texttt{' + inlineTex(n.c, ctx) + '}'; break;
        case 'sc': out += '\\textsc{' + inlineTex(n.c, ctx) + '}'; break;
        case 'sup': out += '\\textsuperscript{' + inlineTex(n.c, ctx) + '}'; break;
        case 'sub': out += '\\textsubscript{' + inlineTex(n.c, ctx) + '}'; break;
        case 'fn': out += '\\footnote{' + inlineTex(n.c, ctx) + '}'; break;
        case 'href': out += '\\href{' + n.url + '}{' + inlineTex(n.c, ctx) + '}'; break;
        case 'math': out += '$' + n.tex + '$'; break;
        case 'cite': out += '\\cite{' + n.keys + '}'; break;
        case 'ref': out += (n.eq ? '\\eqref{' : '\\ref{') + n.key + '}'; break;
        case 'br': out += '\\\\ '; break;
        case 'raw': out += n.tex; break;
        default: break;
      }
    }
    return out;
  }
  /* Arabic runs inside left-to-right text get \textarabic{}, Latin runs inside right-to-left paragraphs get \textenglish{} (polyglossia). */
  function textTex(s, ctx) {
    if (ctx.rtl) { /* inside an Arabic paragraph: wrap Latin words */
      const parts = String(s).split(/([A-Za-z][A-Za-z0-9'\-]*(?:\s+[A-Za-z][A-Za-z0-9'\-]*)*)/); return parts.map((p, i) => i % 2 ? '\\textenglish{' + escTex(p) + '}' : escTex(p)).join('');
    }
    if (!isAr(s)) return escTex(s);
    let out = '', last = 0, m; AR_RUN.lastIndex = 0;
    while ((m = AR_RUN.exec(s))) { out += escTex(s.slice(last, m.index)) + '\\textarabic{' + escTex(m[0]) + '}'; last = m.index + m[0].length; }
    return out + escTex(s.slice(last));
  }
  const HEAD = (cls) => /^(thesis|report|book)$/.test(cls) ? ['chapter', 'section', 'subsection', 'subsubsection'] : ['section', 'subsection', 'subsubsection', 'paragraph'];

  function blockTex(b, doc) {
    const cls = (doc.meta && doc.meta.template) || 'article';
    switch (b.t) {
      case 'heading': { const nm = HEAD(cls)[Math.max(0, Math.min(3, (b.level || 1) - 1))]; return '\\' + nm + (b.star ? '*' : '') + '{' + inlineTex(b.c) + '}' + (b.label ? '\\label{' + b.label + '}' : ''); }
      case 'para': return b.dir === 'rtl' ? '\\begin{Arabic}\n' + inlineTex(b.c, { rtl: true }) + '\n\\end{Arabic}' : inlineTex(b.c);
      case 'list': { const env = b.ordered ? (cls === 'exam' ? 'questions' : 'enumerate') : 'itemize', it = (cls === 'exam' && b.ordered) ? '\\question ' : '\\item '; return '\\begin{' + env + '}\n' + b.items.map((i) => '  ' + it + inlineTex(i, { rtl: b.dir === 'rtl' })).join('\n') + '\n\\end{' + env + '}'; }
      case 'equation': { const env = b.env || 'equation*'; if (env === '\\[') return '\\[\n' + b.tex + '\n\\]'; return '\\begin{' + env + '}\n' + (b.label ? '\\label{' + b.label + '}\n' : '') + b.tex + '\n\\end{' + env + '}'; }
      case 'figure': { const env = b.wide ? 'figure*' : 'figure'; return '\\begin{' + env + '}[' + (b.pos || 'htbp') + ']\n  \\centering\n  \\includegraphics[width=' + (b.width || '\\columnwidth') + ']{' + b.src + '}\n' + (b.caption && b.caption.length ? '  \\caption{' + inlineTex(b.caption) + '}\n' : '') + (b.label ? '  \\label{' + b.label + '}\n' : '') + '\\end{' + env + '}'; }
      case 'table': { const env = b.wide ? 'table*' : 'table', rows = b.rows.map((r) => '    ' + r.map((c) => inlineTex(c)).join(' & ') + ' \\\\').join(b.hlines ? '\n    \\hline\n' : '\n'); const cols = b.cols || ('l'.repeat(Math.max(1, b.rows[0] ? b.rows[0].length : 1)));
        return '\\begin{' + env + '}[' + (b.pos || 'htbp') + ']\n  \\centering\n' + (b.caption && b.caption.length ? '  \\caption{' + inlineTex(b.caption) + '}\n' : '') + (b.label ? '  \\label{' + b.label + '}\n' : '') + '  \\begin{tabular}{' + cols + '}\n' + (b.hlines ? '    \\hline\n' : '') + rows + (b.hlines ? '\n    \\hline' : '') + '\n  \\end{tabular}\n\\end{' + env + '}'; }
      case 'bibitems': return '\\begin{thebibliography}{99}\n' + b.items.map((i) => '\\bibitem{' + i.key + '} ' + inlineTex(i.c)).join('\n') + '\n\\end{thebibliography}';
      case 'bibliography': return '\\bibliographystyle{' + (b.style || 'plain') + '}\n\\bibliography{' + (b.file || 'references') + '}';
      case 'verbatim': return '\\begin{verbatim}\n' + b.text + '\n\\end{verbatim}';
      case 'comment': return b.text.split('\n').map((l) => '% ' + l).join('\n');
      case 'pagebreak': return '\\newpage';
      case 'raw': return b.tex;
      default: return '';
    }
  }
  const needsXe = (doc) => doc.blocks.some((b) => JSON.stringify(b).search(AR) >= 0) || isAr(JSON.stringify(doc.meta || {}));

  /* template table: preamble, title block, where the abstract goes, bibliography style */
  const au = (m) => (m.authors || []).filter((a) => a.name);
  const joinAu = (m, sep) => au(m).map((a) => escTex(a.name)).join(sep || ' \\and ');
  const TEMPLATES = {
    article: { label: 'Plain article', cls: () => '\\documentclass[11pt,a4paper]{article}', extra: '\\usepackage[margin=2.5cm]{geometry}', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m) || 'Author') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', maketitle: true, absBefore: false },
    ieee: { label: 'IEEE conference/journal (IEEEtran)', cls: (m) => '\\documentclass[' + (m.ieeeMode || 'conference') + ']{IEEEtran}', extra: '', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (au(m).map((a) => '\\IEEEauthorblockN{' + escTex(a.name) + '}' + (a.affil || a.email ? '\n\\IEEEauthorblockA{' + [a.affil, a.email].filter(Boolean).map(escTex).join(' \\\\\n') + '}' : '')).join('\n\\and\n') || '\\IEEEauthorblockN{Author}') + '}', maketitle: true, absBefore: false, kw: 'IEEEkeywords', bibstyle: 'IEEEtran', cite: true },
    acm: { label: 'ACM (acmart)', cls: () => '\\documentclass[sigconf]{acmart}', extra: '', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n' + (au(m).map((a) => '\\author{' + escTex(a.name) + '}' + (a.affil ? '\n\\affiliation{\\institution{' + escTex(a.affil) + '}}' : '') + (a.email ? '\n\\email{' + a.email + '}' : '')).join('\n') || '\\author{Author}'), maketitle: true, absBefore: true, kwCmd: 'keywords', bibstyle: 'ACM-Reference-Format' },
    lncs: { label: 'Springer LNCS (llncs)', cls: () => '\\documentclass{llncs}', extra: '', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (au(m).map((a, i) => escTex(a.name) + '\\inst{' + (i + 1) + '}').join(' \\and ') || 'Author') + '}\n\\institute{' + (au(m).map((a) => escTex(a.affil || 'Institute') + (a.email ? ' \\email{' + a.email + '}' : '')).join(' \\and ') || 'Institute') + '}', maketitle: true, absBefore: true, kwCmd: 'keywords', bibstyle: 'splncs04' },
    elsevier: { label: 'Elsevier (elsarticle)', cls: () => '\\documentclass[review,3p]{elsarticle}', extra: '', frontmatter: true, bibstyle: 'elsarticle-num' },
    arxiv: { label: 'arXiv-style preprint', cls: () => '\\documentclass[11pt]{article}', extra: '\\usepackage[margin=1in]{geometry}\n\\usepackage{hyperref}\n\\usepackage{microtype}', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m) || 'Author') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', maketitle: true, absBefore: false, bibstyle: 'plain' },
    apa: { label: 'APA 7 (apa7)', cls: () => '\\documentclass[man]{apa7}', extra: '', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\shorttitle{' + escTex((m.title || 'Untitled').slice(0, 50)) + '}\n\\author{' + (joinAu(m, ', ') || 'Author') + '}\n\\affiliation{' + escTex((au(m)[0] || {}).affil || 'Institution') + '}', maketitle: true, absBefore: true, absCmd: true, kwCmd: 'keywords', bibstyle: 'apacite' },
    thesis: { label: 'Thesis / dissertation (master)', cls: () => '\\documentclass[12pt,a4paper,oneside]{report}', extra: '\\usepackage[margin=2.5cm]{geometry}\n\\usepackage{setspace}\n\\onehalfspacing', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m) || 'Author') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', maketitle: true, absBefore: true, toc: true, bibstyle: 'plain' },
    report: { label: 'Technical report', cls: () => '\\documentclass[11pt,a4paper]{report}', extra: '\\usepackage[margin=2.5cm]{geometry}', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m) || 'Author') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', maketitle: true, absBefore: true, toc: true, bibstyle: 'plain' },
    cv: { label: 'CV / resume', cls: () => '\\documentclass[11pt,a4paper]{article}', extra: '\\usepackage[margin=1.8cm]{geometry}\n\\usepackage[hidelinks]{hyperref}\n\\pagestyle{empty}\n\\renewcommand{\\section}[1]{\\par\\medskip{\\large\\bfseries\\scshape #1}\\par\\vspace{-0.6em}\\hrule\\smallskip}', head: (m) => '', maketitle: false, custom: (m) => '\\begin{center}\n{\\LARGE\\bfseries ' + (joinAu(m) || escTex(m.title || 'Your Name')) + '}\\\\[2pt]\n' + (au(m)[0] && au(m)[0].email ? escTex(au(m)[0].email) : '') + '\n\\end{center}' },
    beamer: { label: 'Slides (Beamer)', cls: () => '\\documentclass{beamer}', extra: '\\usetheme{default}', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m) || 'Author') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', beamer: true },
    poster: { label: 'Poster (tikzposter)', cls: () => '\\documentclass[24pt,a0paper,portrait]{tikzposter}', extra: '', head: (m) => '\\title{' + escTex(m.title || 'Untitled') + '}\n\\author{' + (joinAu(m, ', ') || 'Author') + '}\n\\institute{' + escTex((au(m)[0] || {}).affil || '') + '}', poster: true },
    lab: { label: 'Lab report', cls: () => '\\documentclass[11pt,a4paper]{article}', extra: '\\usepackage[margin=2.5cm]{geometry}\n\\usepackage{booktabs}', head: (m) => '\\title{' + escTex(m.title || 'Lab Report') + '}\n\\author{' + (joinAu(m) || 'Student') + '}\n\\date{' + (m.date != null ? escTex(m.date) : '\\today') + '}', maketitle: true, absBefore: false, bibstyle: 'plain' },
    exam: { label: 'Assignment / exam sheet', cls: () => '\\documentclass[11pt,addpoints]{exam}', extra: '\\usepackage[margin=2cm]{geometry}', head: (m) => '', maketitle: false, custom: (m) => '\\begin{center}\n{\\Large\\bfseries ' + escTex(m.title || 'Assignment') + '}\\\\[4pt]\n' + (joinAu(m) ? escTex(joinAu(m)) + ' \\\\\n' : '') + '\\end{center}\n\\noindent Name: \\hrulefill\\ \\ Date: \\hrulefill' },
    letter: { label: 'Letter', cls: () => '\\documentclass[11pt,a4paper]{letter}', extra: '\\usepackage[margin=2.5cm]{geometry}', letter: true }
  };

  function toTex(doc) {
    const m = doc.meta || {}, tpl = TEMPLATES[m.template] || TEMPLATES.article, xe = needsXe(doc), L = [];
    L.push('% Generated by the Tabasheer paper editor. Compile with ' + (xe ? 'XeLaTeX (Arabic text present)' : 'pdfLaTeX or XeLaTeX') + '.');
    L.push(tpl.cls(m)); if (xe) L.push('\\usepackage{fontspec}\n\\usepackage{polyglossia}\n\\setmainlanguage{english}\n\\setotherlanguage{arabic}\n\\newfontfamily\\arabicfont[Script=Arabic]{' + (m.arabicFont || 'Amiri') + '}'); else if (!/^(beamer)$/.test(m.template)) L.push('\\usepackage[T1]{fontenc}\n\\usepackage[utf8]{inputenc}');
    const needMath = /\\\(|\$|equation|align|\[/.test(JSON.stringify(doc.blocks)) || (doc.blocks || []).some((b) => b.t === 'equation');
    const pk = []; if (needMath && m.template !== 'beamer') pk.push('\\usepackage{amsmath,amssymb}'); if ((doc.blocks || []).some((b) => b.t === 'figure')) pk.push('\\usepackage{graphicx}'); if ((doc.blocks || []).some((b) => b.t === 'table' && b.hlines === 'booktabs')) pk.push('\\usepackage{booktabs}'); if (JSON.stringify(doc.blocks).includes('\\\\href{') || JSON.stringify(doc.blocks).includes('"t":"href"')) pk.push('\\usepackage{hyperref}');
    pk.forEach((p) => L.push(p)); if (tpl.extra) L.push(tpl.extra);
    if (m.preamble) L.push(m.preamble);
    if (tpl.head) { const h = tpl.head(m); if (h) L.push(h); }
    if (tpl.frontmatter) { L.push('\\begin{document}\n\\begin{frontmatter}\n\\title{' + escTex(m.title || 'Untitled') + '}\n' + (au(m).map((a) => '\\author{' + escTex(a.name) + '}' + (a.affil ? '\n\\address{' + escTex(a.affil) + '}' : '')).join('\n') || '\\author{Author}') + '\n' + (m.abstract && m.abstract.length ? '\\begin{abstract}\n' + inlineTex(m.abstract) + '\n\\end{abstract}\n' : '') + (m.keywords ? '\\begin{keyword}\n' + escTex(m.keywords) + '\n\\end{keyword}\n' : '') + '\\end{frontmatter}\n'); }
    else if (tpl.letter) { L.push('\\signature{' + (joinAu(m) || 'Sender') + '}\n\\address{' + escTex((au(m)[0] || {}).affil || 'Sender address') + '}\n\\begin{document}\n\\begin{letter}{' + escTex(m.recipient || 'Recipient') + '}\n\\opening{' + escTex(m.opening || 'Dear Sir or Madam,') + '}\n'); }
    else L.push('\\begin{document}\n');
    if (tpl.custom) L.push('%%WB-HEADER-BEGIN\n' + tpl.custom(m) + '\n%%WB-HEADER-END\n');
    if (tpl.maketitle && !tpl.frontmatter) { /* abstract placement differs by class */
      const abs = m.abstract && m.abstract.length ? '\\begin{abstract}\n' + inlineTex(m.abstract) + '\n\\end{abstract}\n' : '', kw = m.keywords ? (tpl.kw ? '\\begin{' + tpl.kw + '}\n' + escTex(m.keywords) + '\n\\end{' + tpl.kw + '}\n' : tpl.kwCmd ? '\\' + tpl.kwCmd + '{' + escTex(m.keywords) + '}\n' : '\\noindent\\textbf{Keywords:} ' + escTex(m.keywords) + '\n') : '';
      if (tpl.absBefore) L.push(abs + (tpl.kwCmd ? kw : '') + '\\maketitle\n' + (tpl.kwCmd ? '' : kw)); else L.push('\\maketitle\n' + abs + kw);
      if (tpl.toc) L.push('\\tableofcontents\n');
    }
    if (tpl.beamer) { L.push('\\begin{frame}\n\\titlepage\n\\end{frame}\n'); L.push(beamerBody(doc)); }
    else if (tpl.poster) { L.push('\\maketitle\n\\begin{columns}\n\\column{1}\n' + posterBody(doc) + '\n\\end{columns}'); }
    else L.push((doc.blocks || []).map((b) => blockTex(b, doc)).join('\n\n'));
    if (tpl.letter) L.push('\n\\closing{' + escTex(m.closing || 'Sincerely,') + '}\n\\end{letter}');
    if (doc.bib && doc.bib.length && !(doc.blocks || []).some((b) => b.t === 'bibliography' || b.t === 'bibitems')) L.push('\n%%WB-AUTOBIB\n\\bibliographystyle{' + (tpl.bibstyle || 'plain') + '}\n\\bibliography{references}');
    L.push('\\end{document}\n');
    return L.join('\n').replace(/\n{3,}/g, '\n\n');
  }
  function beamerBody(doc) { const out = []; let cur = null; const flush = () => { if (cur) out.push(cur.join('\n\n') + '\n\\end{frame}'); cur = null; }; for (const b of doc.blocks) { if (b.t === 'heading' && b.level === 1) { flush(); out.push('\\section{' + inlineTex(b.c) + '}'); } else if (b.t === 'heading') { flush(); cur = ['\\begin{frame}{' + inlineTex(b.c) + '}']; } else { if (!cur) cur = ['\\begin{frame}']; cur.push(blockTex(b, doc)); } } flush(); return out.join('\n\n'); }
  function posterBody(doc) { const out = []; let cur = null; const flush = () => { if (cur) out.push('\\block{' + cur.t + '}{\n' + cur.b.join('\n\n') + '\n}'); cur = null; }; for (const b of doc.blocks) { if (b.t === 'heading') { flush(); cur = { t: inlineTex(b.c), b: [] }; } else { if (!cur) cur = { t: '', b: [] }; cur.b.push(blockTex(b, doc)); } } flush(); return out.join('\n\n'); }

  /* ---------- BibTeX ---------- */
  function parseBib(src) {
    const out = []; const re = /@(\w+)\s*\{\s*([^,\s]+)\s*,/g; let m;
    while ((m = re.exec(src))) {
      let i = re.lastIndex, depth = 1, j = i; for (; j < src.length && depth; j++) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; } const body = src.slice(i, j - 1); re.lastIndex = j;
      const fields = {}; const fre = /(\w+)\s*=\s*/g; let f; while ((f = fre.exec(body))) { let k = fre.lastIndex, v; if (body[k] === '{') { let d = 1, e = k + 1; for (; e < body.length && d; e++) { if (body[e] === '{') d++; else if (body[e] === '}') d--; } v = body.slice(k + 1, e - 1); fre.lastIndex = e; } else if (body[k] === '"') { const e = body.indexOf('"', k + 1); v = body.slice(k + 1, e); fre.lastIndex = e + 1; } else { const mm = /^[^,\s}]+/.exec(body.slice(k)); v = mm ? mm[0] : ''; fre.lastIndex = k + v.length; } fields[f[1].toLowerCase()] = v.replace(/\s+/g, ' ').trim(); }
      out.push({ type: m[1].toLowerCase(), key: m[2], fields });
    }
    return out;
  }
  const bibToString = (bib) => (bib || []).map((e) => '@' + e.type + '{' + e.key + ',\n' + Object.keys(e.fields).map((k) => '  ' + k + ' = {' + e.fields[k] + '}').join(',\n') + '\n}').join('\n\n') + '\n';

  /* ---------- parser ---------- */
  function readGroup(s, i) { /* s[i] === '{' ; returns [content, nextIndex] */
    let d = 0, j = i; for (; j < s.length; j++) { const c = s[j]; if (c === '\\') { j++; continue; } if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } } return [s.slice(i + 1, j), j + 1];
  }
  function skipWs(s, i) { while (i < s.length && /\s/.test(s[i])) i++; return i; }
  function readOpt(s, i) { const k = skipWs(s, i); if (s[k] !== '[') return [null, i]; const e = s.indexOf(']', k); return e < 0 ? [null, i] : [s.slice(k + 1, e), e + 1]; }
  function findEnd(s, i, env) { /* index of the \end{env} matching, accounting for nesting; i is after \begin{env} */
    const b = '\\begin{' + env + '}', e = '\\end{' + env + '}'; let d = 1, j = i; while (j < s.length) { const nb = s.indexOf(b, j), ne = s.indexOf(e, j); if (ne < 0) return -1; if (nb >= 0 && nb < ne) { d++; j = nb + b.length; } else { d--; if (!d) return ne; j = ne + e.length; } } return -1;
  }
  const merge = (arr) => { const o = []; for (const n of arr) { const l = o[o.length - 1]; if (n.t === 'text' && l && l.t === 'text') l.s += n.s; else o.push(n); } return o; };
  const unescText = (s) => s.replace(/\\textbackslash\{\}/g, '\\').replace(/\\textasciitilde\{\}/g, '~').replace(/\\textasciicircum\{\}/g, '^').replace(/\\ldots\{\}/g, '\u2026').replace(/\\([&%$#_{}])/g, '$1').replace(/---/g, '\u2014').replace(/--/g, '\u2013').replace(/~/g, '\u00a0');
  const INL = { textbf: 'b', emph: 'i', textit: 'i', underline: 'u', texttt: 'code', textsc: 'sc', textsuperscript: 'sup', textsubscript: 'sub', footnote: 'fn' };
  function parseInline(s) {
    const out = []; let buf = '', i = 0; const flush = () => { if (buf) { out.push(T(unescText(buf))); buf = ''; } };
    while (i < s.length) {
      const c = s[i];
      if (c === '%' ) { /* comment to end of line inside a paragraph: keep as raw */ const e = s.indexOf('\n', i); const end = e < 0 ? s.length : e; flush(); out.push({ t: 'raw', tex: s.slice(i, end) }); i = end; continue; }
      if (c === '$') { const dbl = s[i + 1] === '$'; const e = s.indexOf(dbl ? '$$' : '$', i + (dbl ? 2 : 1)); if (e > 0) { flush(); out.push({ t: 'math', tex: s.slice(i + (dbl ? 2 : 1), e), display: dbl || undefined }); i = e + (dbl ? 2 : 1); continue; } }
      if (c === '\\') {
        const m = /^\\([A-Za-z]+)\*?/.exec(s.slice(i, i + 40));
        if (!m) { const nx = s[i + 1]; if (nx === '(') { const e = s.indexOf('\\)', i + 2); if (e > 0) { flush(); out.push({ t: 'math', tex: s.slice(i + 2, e) }); i = e + 2; continue; } } if (nx === '\\') { flush(); out.push({ t: 'br' }); i += 2; i = skipWs(s, i) > i && s[i] === ' ' ? i : i; if (s[i] === ' ') i++; continue; } if ('&%$#_{} '.includes(nx)) { buf += '\\' + nx; i += 2; continue; } flush(); out.push({ t: 'raw', tex: s.slice(i, i + 2) }); i += 2; continue; }
        const name = m[1]; let k = i + m[0].length;
        if (INL[name]) { const g = skipWs(s, k); if (s[g] === '{') { const [c2, nx] = readGroup(s, g); flush(); out.push({ t: INL[name], c: parseInline(c2) }); i = nx; continue; } }
        if (name === 'cite' || name === 'citep' || name === 'citet') { const [o, k2] = readOpt(s, k); const g = skipWs(s, k2); if (s[g] === '{' && !o) { const [c2, nx] = readGroup(s, g); flush(); out.push({ t: 'cite', keys: c2 }); i = nx; continue; } }
        if (name === 'ref' || name === 'eqref') { const g = skipWs(s, k); if (s[g] === '{') { const [c2, nx] = readGroup(s, g); flush(); out.push({ t: 'ref', key: c2, eq: name === 'eqref' || undefined }); i = nx; continue; } }
        if (name === 'href') { const g = skipWs(s, k); if (s[g] === '{') { const [u, n1] = readGroup(s, g); if (s[n1] === '{') { const [c2, n2] = readGroup(s, n1); flush(); out.push({ t: 'href', url: u, c: parseInline(c2) }); i = n2; continue; } } }
        if (name === 'textarabic' || name === 'textenglish') { const g = skipWs(s, k); if (s[g] === '{') { const [c2, nx] = readGroup(s, g); flush(); parseInline(c2).forEach((n) => out.push(n)); i = nx; continue; } }
        if (name === 'ldots' || name === 'dots') { if (s.slice(k, k + 2) === '{}') k += 2; buf += '\\ldots{}'; i = k; continue; }
        if (name === 'textbackslash' || name === 'textasciitilde' || name === 'textasciicircum') { if (s.slice(k, k + 2) === '{}') k += 2; buf += '\\' + name + '{}'; i = k; continue; }
        /* unknown command: keep verbatim with its arguments */
        let e = k; for (;;) { const g = skipWs(s, e); if (s[g] === '{') { e = readGroup(s, g)[1]; } else if (s[e] === '[') { const x = s.indexOf(']', e); if (x < 0) break; e = x + 1; } else break; }
        flush(); out.push({ t: 'raw', tex: s.slice(i, e) }); i = e; continue;
      }
      if (c === '{' ) { /* bare group: keep verbatim */ const [c2, nx] = readGroup(s, i); flush(); out.push({ t: 'raw', tex: s.slice(i, nx) }); i = nx; continue; }
      buf += c; i++;
    }
    flush(); return merge(out);
  }
  const trimInl = (a) => { if (a.length && a[0].t === 'text') a[0].s = a[0].s.replace(/^\s+/, ''); const l = a[a.length - 1]; if (l && l.t === 'text') l.s = l.s.replace(/\s+$/, ''); return a.filter((n) => !(n.t === 'text' && n.s === '')); };
  const inl = (s) => trimInl(parseInline(s.replace(/\s*\n\s*/g, ' ')));

  function fromTex(src) {
    const doc = { meta: { template: 'article' }, blocks: [], bib: [] };
    const m = doc.meta; let body = src;
    const dc = /\\documentclass(?:\[([^\]]*)\])?\{([^}]*)\}/.exec(src);
    const MAP = { IEEEtran: 'ieee', acmart: 'acm', llncs: 'lncs', elsarticle: 'elsevier', apa7: 'apa', report: 'report', beamer: 'beamer', tikzposter: 'poster', exam: 'exam', letter: 'letter', article: 'article' };
    if (dc) { m.template = MAP[dc[2]] || 'article'; m.rawClass = dc[0]; if (dc[2] === 'IEEEtran' && dc[1]) m.ieeeMode = dc[1].split(',')[0]; }
    const bd = src.indexOf('\\begin{document}'); let pre = '';
    if (bd >= 0) { pre = src.slice(0, bd); body = src.slice(bd + '\\begin{document}'.length); const ed = body.lastIndexOf('\\end{document}'); if (ed >= 0) body = body.slice(0, ed); }
    const pull = (cmd, from) => { const i = from.indexOf('\\' + cmd + '{'); if (i < 0) return null; return readGroup(from, i + cmd.length + 1)[0]; };
    const meta = pre + '\n' + body;
    const ti = pull('title', meta); if (ti != null) m.title = plain(inl(ti)); const aus = pull('author', meta);
    if (aus != null) m.authors = aus.split(/\\and|\\IEEEauthorblockN|\\\\/).map((x) => plain(inl(x.replace(/\\(inst|thanks|IEEEauthorblockA)\{[^}]*\}/g, '').replace(/[{}]/g, ''))).trim()).filter(Boolean).slice(0, 8).map((n) => ({ name: n }));
    const dt = pull('date', meta); if (dt != null) m.date = dt === '\\today' ? undefined : plain(inl(dt)); if (dt === '\\today') delete m.date;
    /* keep the preamble extras (everything except class, standard packages, title block) so unusual setups survive */
    const keep = pre.split('\n').filter((l) => l.trim() && !/^\s*%/.test(l) && !/\\documentclass|\\usepackage\[?(T1|utf8)?\]?\{(fontenc|inputenc|amsmath|amssymb|graphicx|booktabs|hyperref|fontspec|polyglossia|geometry)|\\setmainlanguage|\\setotherlanguage|\\newfontfamily|\\(title|author|date|institute|affiliation|email|shorttitle|signature|address)\b/.test(l));
    if (keep.length) m.preamble = keep.join('\n');
    let s = body; let i = 0; const blocks = doc.blocks;
    const para = (txt) => { const t = txt.trim(); if (!t) return; if (/^%/.test(t) && !t.includes('\n') ) { blocks.push({ t: 'comment', text: t.replace(/^%\s?/, '') }); return; } const kw = /^\\noindent\\textbf\{Keywords:\}\s*([\s\S]*)$/.exec(t) || /^\\textbf\{Keywords:\}\s*([\s\S]*)$/.exec(t); if (kw) { m.keywords = plain(inl(kw[1])); return; } const c = inl(t); if (c.length) blocks.push({ t: 'para', c, dir: arRatio(plain(c)) > 0.5 ? 'rtl' : undefined }); };
    const stripUndef = (b) => { Object.keys(b).forEach((k) => b[k] === undefined && delete b[k]); return b; };
    let pend = '';
    const endPara = () => { if (pend.trim()) para(pend); pend = ''; };
    while (i < s.length) {
      const rest = s.slice(i);
      const lead = /^\s*/.exec(rest)[0]; if (/\n\s*\n/.test(lead) || (lead.split('\n').length > 2)) { endPara(); }
      i += lead.length; if (i >= s.length) break;
      const r = s.slice(i);
      let mm;
      if ((mm = /^\\(chapter|section|subsection|subsubsection|paragraph)(\*?)\s*(?:\[[^\]]*\])?\s*\{/.exec(r))) { endPara(); const lv = { chapter: 1, section: 1, subsection: 2, subsubsection: 3, paragraph: 4 }[mm[1]]; const adj = /^(report|thesis|book)$/.test(m.template) ? (mm[1] === 'chapter' ? 1 : lv + 1) : lv; const [g, nx] = readGroup(s, i + mm[0].length - 1); const h = { t: 'heading', level: Math.min(3, adj), c: inl(g), star: mm[2] ? true : undefined }; i = nx; const lb = /^\s*\\label\{([^}]*)\}/.exec(s.slice(i)); if (lb) { h.label = lb[1]; i += lb[0].length; } blocks.push(stripUndef(h)); continue; }
      if ((mm = /^\\begin\{(itemize|enumerate|questions)\}/.exec(r))) { endPara(); const env = mm[1], st = i + mm[0].length, e = findEnd(s, st, env); if (e > 0 && !/\\begin\{(itemize|enumerate)\}/.test(s.slice(st, e))) { const inner = s.slice(st, e); const items = inner.split(/\\item\b|\\question\b/).slice(1).map((x) => inl(x)); blocks.push(stripUndef({ t: 'list', ordered: env !== 'itemize', items, dir: items.length && arRatio(items.map(plain).join('')) > 0.5 ? 'rtl' : undefined })); i = e + ('\\end{' + env + '}').length; continue; } if (e > 0) { blocks.push({ t: 'raw', tex: s.slice(i, e + ('\\end{' + env + '}').length) }); i = e + ('\\end{' + env + '}').length; continue; } }
      if ((mm = /^\\begin\{(equation\*?|align\*?|gather\*?|multline\*?|eqnarray\*?)\}/.exec(r))) { endPara(); const env = mm[1], st = i + mm[0].length, e = findEnd(s, st, env); if (e > 0) { let tex = s.slice(st, e).trim(), label; const lb = /\\label\{([^}]*)\}/.exec(tex); if (lb) { label = lb[1]; tex = tex.replace(lb[0], '').trim(); } blocks.push(stripUndef({ t: 'equation', env, tex, label })); i = e + ('\\end{' + env + '}').length; continue; } }
      if (r.startsWith('\\[')) { const e = r.indexOf('\\]'); if (e > 0) { endPara(); blocks.push({ t: 'equation', env: '\\[', tex: r.slice(2, e).trim() }); i += e + 2; continue; } }
      if (r.startsWith('$$')) { const e = r.indexOf('$$', 2); if (e > 0 && !pend.trim()) { blocks.push({ t: 'equation', env: '\\[', tex: r.slice(2, e).trim() }); i += e + 2; continue; } }
      if ((mm = /^\\begin\{(figure\*?)\}/.exec(r))) { endPara(); const env = mm[1], st = i + mm[0].length, e = findEnd(s, st, env); if (e > 0) { const inner = s.slice(st, e); const ig = /\\includegraphics(?:\[([^\]]*)\])?\{([^}]*)\}/.exec(inner); const cp = inner.indexOf('\\caption{'); const lb = /\\label\{([^}]*)\}/.exec(inner); const okSimple = ig && !/\\begin\{(subfigure|minipage|tikzpicture)\}/.test(inner); if (okSimple) { const w = ig[1] && /width=([^,\]]+)/.exec(ig[1]); blocks.push(stripUndef({ t: 'figure', wide: env === 'figure*' || undefined, src: ig[2], width: w ? w[1] : '\\columnwidth', caption: cp >= 0 ? inl(readGroup(inner, cp + 8)[0]) : [], label: lb ? lb[1] : undefined, pos: (/^\s*\[([^\]]*)\]/.exec(inner) || [])[1] || 'htbp' })); i = e + ('\\end{' + env + '}').length; continue; } blocks.push({ t: 'raw', tex: s.slice(i, e + ('\\end{' + env + '}').length) }); i = e + ('\\end{' + env + '}').length; continue; } }
      if ((mm = /^\\begin\{(table\*?)\}/.exec(r))) { endPara(); const env = mm[1], st = i + mm[0].length, e = findEnd(s, st, env); if (e > 0) { const inner = s.slice(st, e); const tb = /\\begin\{tabular\}\{([^}]*)\}/.exec(inner); const te = inner.indexOf('\\end{tabular}'); const full = s.slice(i, e + ('\\end{' + env + '}').length); if (tb && te > 0 && !/\\(multirow|multicolumn|cline|midrule|toprule)\b/.test(inner)) { const grid = inner.slice(inner.indexOf(tb[0]) + tb[0].length, te); const lines = grid.split(/\\\\/); const hl = (grid.match(/\\hline/g) || []).length; const rows = lines.map((x) => x.replace(/\\hline/g, '').trim()).filter((x) => x).map((x) => x.split(/(?<!\\)&/).map((c) => inl(c))); const cp = inner.indexOf('\\caption{'); const lb = /\\label\{([^}]*)\}/.exec(inner); if (rows.length && (hl === 0 || hl === rows.length + 1)) { blocks.push(stripUndef({ t: 'table', wide: env === 'table*' || undefined, cols: tb[1], hlines: hl ? true : undefined, rows, caption: cp >= 0 ? inl(readGroup(inner, cp + 8)[0]) : [], label: lb ? lb[1] : undefined })); i += full.length; continue; } } blocks.push({ t: 'raw', tex: full }); i += full.length; continue; } }
      if ((mm = /^\\begin\{thebibliography\}\{[^}]*\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, 'thebibliography'); if (e > 0) { const items = s.slice(st, e).split(/\\bibitem\{/).slice(1).map((x) => { const k = x.indexOf('}'); return { key: x.slice(0, k), c: inl(x.slice(k + 1)) }; }); blocks.push({ t: 'bibitems', items }); i = e + '\\end{thebibliography}'.length; continue; } }
      if ((mm = /^\\bibliographystyle\{([^}]*)\}\s*\\bibliography\{([^}]*)\}/.exec(r))) { endPara(); blocks.push({ t: 'bibliography', style: mm[1], file: mm[2] }); i += mm[0].length; continue; }
      if ((mm = /^\\bibliography\{([^}]*)\}/.exec(r))) { endPara(); blocks.push({ t: 'bibliography', style: 'plain', file: mm[1] }); i += mm[0].length; continue; }
      if ((mm = /^\\begin\{(abstract)\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, 'abstract'); if (e > 0) { m.abstract = inl(s.slice(st, e)); i = e + '\\end{abstract}'.length; continue; } }
      if ((mm = /^\\begin\{(IEEEkeywords|keyword)\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, mm[1]); if (e > 0) { m.keywords = plain(inl(s.slice(st, e))); i = e + ('\\end{' + mm[1] + '}').length; continue; } }
      if ((mm = /^\\keywords\{/.exec(r))) { endPara(); const [g, nx] = readGroup(s, i + mm[0].length - 1); m.keywords = plain(inl(g)); i = nx; continue; }
      if ((mm = /^\\begin\{Arabic\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, 'Arabic'); if (e > 0) { const c = inl(s.slice(st, e)); blocks.push({ t: 'para', c, dir: 'rtl' }); i = e + '\\end{Arabic}'.length; continue; } }
      if ((mm = /^\\begin\{verbatim\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = s.indexOf('\\end{verbatim}', st); if (e > 0) { blocks.push({ t: 'verbatim', text: s.slice(st, e).replace(/^\n/, '').replace(/\n$/, '') }); i = e + '\\end{verbatim}'.length; continue; } }
      if ((mm = /^\\begin\{frame\}(?:\s*\{([^}]*)\})?/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, 'frame'); if (e > 0) { if (mm[1] != null) blocks.push({ t: 'heading', level: 2, c: inl(mm[1]) }); const sub = fromTex('\\begin{document}' + s.slice(st, e) + '\\end{document}'); sub.blocks.forEach((b) => blocks.push(b)); i = e + '\\end{frame}'.length; continue; } }
      if ((mm = /^\\begin\{letter\}\s*\{/.exec(r))) { endPara(); const [g, nx] = readGroup(s, i + mm[0].length - 1); m.recipient = plain(inl(g)); i = nx; continue; }
      if ((mm = /^\\end\{(letter|columns)\}|^\\begin\{columns\}|^\\column\{[^}]*\}/.exec(r))) { endPara(); i += mm[0].length; continue; }
      if ((mm = /^\\block\s*\{/.exec(r))) { endPara(); const [t1, n1] = readGroup(s, i + mm[0].length - 1); const g2 = skipWs(s, n1); if (s[g2] === '{') { const [bd, n2] = readGroup(s, g2); if (t1.trim()) blocks.push({ t: 'heading', level: 1, c: inl(t1) }); fromTex('\\begin{document}' + bd + '\\end{document}').blocks.forEach((b) => blocks.push(b)); i = n2; continue; } }
      if ((mm = /^\\begin\{frontmatter\}/.exec(r))) { endPara(); const st = i + mm[0].length, e = findEnd(s, st, 'frontmatter'); if (e > 0) { const inner = s.slice(st, e); const ab = /\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/.exec(inner); if (ab) m.abstract = inl(ab[1]); const kw = /\\begin\{keyword\}([\s\S]*?)\\end\{keyword\}/.exec(inner); if (kw) m.keywords = plain(inl(kw[1])); i = e + '\\end{frontmatter}'.length; continue; } }
      if ((mm = /^\\begin\{([A-Za-z*]+)\}/.exec(r))) { endPara(); const env = mm[1], e = findEnd(s, i + mm[0].length, env); if (e > 0) { const end = e + ('\\end{' + env + '}').length; blocks.push({ t: 'raw', tex: s.slice(i, end) }); i = end; continue; } }
      if ((mm = /^\\(maketitle|tableofcontents|newpage|clearpage|titlepage|noindent|centering)\b\s*/.exec(r))) { if (mm[1] === 'newpage' || mm[1] === 'clearpage') { endPara(); blocks.push({ t: 'pagebreak' }); } else if (mm[1] !== 'noindent') { endPara(); } i += mm[0].length; continue; }
      if ((mm = /^\\(opening|closing|signature|address)\{/.exec(r))) { endPara(); const [g, nx] = readGroup(s, i + mm[0].length - 1); if (mm[1] === 'opening') m.opening = plain(inl(g)); if (mm[1] === 'closing') m.closing = plain(inl(g)); i = nx; continue; }
      if (r.startsWith('%%WB-HEADER-BEGIN')) { const e = r.indexOf('%%WB-HEADER-END'); if (e > 0) { endPara(); i += e + '%%WB-HEADER-END'.length; continue; } }
      if ((mm = /^%%WB-AUTOBIB\s*\\bibliographystyle\{[^}]*\}\s*\\bibliography\{[^}]*\}/.exec(r))) { endPara(); doc.autoBib = true; i += mm[0].length; continue; }
      if (r.startsWith('%')) { const e = r.indexOf('\n'); const line = e < 0 ? r : r.slice(0, e); if (pend.trim()) { endPara(); } blocks.push({ t: 'comment', text: line.replace(/^%\s?/, '') }); i += line.length; continue; }
      if (/^\\(label|vspace|hspace|bigskip|medskip|smallskip|clearpage|pagebreak|newcommand|renewcommand|def|let|usepackage)\b/.test(r) && !pend.trim()) { endPara(); let e = i; const m2 = /^\\[A-Za-z]+\*?/.exec(r); e = i + m2[0].length; for (;;) { const g = skipWs(s, e); if (s[g] === '{') e = readGroup(s, g)[1]; else if (s[e] === '[') { const x = s.indexOf(']', e); if (x < 0) break; e = x + 1; } else break; } blocks.push({ t: 'raw', tex: s.slice(i, e) }); i = e; continue; }
      /* ordinary text: consume up to the next blank line or block-level command */
      const nxt = (() => { const re = /\n\s*\n|\n\s*\\(?:chapter|section|subsection|subsubsection|paragraph|begin\{(?:itemize|enumerate|questions|equation\*?|align\*?|gather\*?|figure\*?|table\*?|thebibliography|abstract|verbatim|Arabic|frame)\}|\[|bibliography)/; const x = re.exec(r); return x ? x.index : r.length; })();
      pend += (pend ? ' ' : '') + r.slice(0, nxt); i += nxt; endPara();
    }
    endPara();
    blocks.forEach((b) => b.t === 'para' && !b.dir && delete b.dir);
    return doc;
  }

  /* template starter content (generic placeholder text only) */
  function starter(template, ar) {
    const t = (s) => [T(s)];
    const doc = { meta: { template, title: ar ? 'عنوان البحث' : 'Title of the paper', authors: [{ name: ar ? 'اسم الباحث' : 'Author Name', affil: ar ? 'الجهة' : 'Institution', email: 'author@example.org' }], abstract: t(ar ? 'ملخص قصير للبحث في بضعة أسطر.' : 'A short summary of the work in a few sentences.'), keywords: ar ? 'كلمة، أخرى' : 'keyword one, keyword two' }, blocks: [], bib: [] };
    const H = (l, s) => ({ t: 'heading', level: l, c: t(s) });
    const P = (s) => ({ t: 'para', c: ar ? t(s) : parseInline(s), dir: ar ? 'rtl' : undefined });
    if (template === 'cv') { doc.meta.title = 'Your Name'; doc.blocks = [H(1, 'Education'), P('Degree, University, Year.'), H(1, 'Experience'), { t: 'list', ordered: false, items: [t('Role, Organisation, Dates'), t('Role, Organisation, Dates')] }, H(1, 'Skills'), P('Skill one, skill two, skill three.')]; }
    else if (template === 'beamer') doc.blocks = [H(1, 'Introduction'), H(2, 'Motivation'), { t: 'list', ordered: false, items: [t('First point'), t('Second point')] }, H(2, 'Key equation'), { t: 'equation', env: '\\[', tex: 'E = mc^2' }, H(1, 'Conclusion'), H(2, 'Summary'), P('Take-home message.')];
    else if (template === 'poster') doc.blocks = [H(1, 'Introduction'), P('Why this matters.'), H(1, 'Method'), P('What was done.'), H(1, 'Results'), P('What was found.'), H(1, 'Conclusion'), P('What it means.')];
    else if (template === 'exam') { doc.meta.title = 'Assignment 1'; doc.blocks = [P('Answer all questions. Show your work.'), { t: 'list', ordered: true, items: [t('First question.'), t('Second question.'), t('Third question.')] }]; }
    else if (template === 'letter') { doc.meta.recipient = 'Recipient Name'; doc.blocks = [P('This is the body of the letter.'), P('A second paragraph.')]; }
    else if (template === 'lab') doc.blocks = [H(1, 'Objective'), P('State the aim of the experiment.'), H(1, 'Apparatus'), { t: 'list', ordered: false, items: [t('Item one'), t('Item two')] }, H(1, 'Procedure'), { t: 'list', ordered: true, items: [t('Step one'), t('Step two')] }, H(1, 'Results'), { t: 'table', cols: 'lcc', hlines: true, rows: [[t('Trial'), t('Input'), t('Output')], [t('1'), t('0.5'), t('1.2')], [t('2'), t('1.0'), t('2.3')]], caption: t('Measured values.'), label: 'tab:results' }, H(1, 'Discussion'), P('Interpret the results.'), H(1, 'Conclusion'), P('Summarise the findings.')];
    else doc.blocks = [H(1, ar ? 'المقدمة' : 'Introduction'), P(ar ? 'نص تمهيدي عن المشكلة والهدف، مع كلمات English داخل الجملة.' : 'Introduce the problem and the goal. Cite related work~\\cite{key2020}.'), H(1, ar ? 'الطريقة' : 'Method'), P(ar ? 'نص الطريقة.' : 'Describe the method.'), { t: 'equation', env: 'equation', tex: 'f(x) = \\int_0^1 x^2\\,dx', label: 'eq:main' }, H(1, ar ? 'النتائج' : 'Results'), { t: 'table', cols: 'lcc', hlines: true, rows: [[t('Case'), t('A'), t('B')], [t('1'), t('0.1'), t('0.2')]], caption: t('Example table.'), label: 'tab:ex' }, H(1, ar ? 'الخاتمة' : 'Conclusion'), P(ar ? 'ملخص النتائج.' : 'Summarise.')];
    if (template !== 'letter' && template !== 'exam' && template !== 'cv' && template !== 'beamer' && template !== 'poster' && template !== 'lab') doc.bib = [{ type: 'article', key: 'key2020', fields: { author: 'Author, A.', title: 'An example reference', journal: 'Journal Name', year: '2020' } }];
    return doc;
  }
  const api = { toTex, fromTex, parseBib, bibToString, inlineTex, parseInline, plain, TEMPLATES, starter, isAr, arRatio, T };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WB_DOC = api;
})(typeof window !== 'undefined' ? window : globalThis);
