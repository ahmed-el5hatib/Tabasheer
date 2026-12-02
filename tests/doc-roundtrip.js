/* Round-trip tests for the LaTeX <-> document model converter. Run: node tests/doc-roundtrip.js */
const D = require('../src/doc-core.js'); const assert = require('assert');
const C = [
  ['section', '\\section{Introduction}'], ['subsection', '\\subsection{Background}'], ['subsubsection', '\\subsubsection{Detail}'], ['star section', '\\section*{Acknowledgements}'],
  ['section label', '\\section{Method}\\label{sec:method}'], ['plain paragraph', 'This is a simple paragraph of text.'],
  ['two paragraphs', 'First paragraph.\n\nSecond paragraph.'], ['bold', 'Some \\textbf{bold} text.'], ['italic emph', 'Some \\emph{emphasised} text.'], ['monospace', 'Use \\texttt{printf} here.'],
  ['nested', 'A \\textbf{bold \\emph{and italic}} run.'], ['inline math', 'Let $x^2 + y^2 = z^2$ hold.'], ['math fraction', 'We have $\\frac{a}{b} \\leq \\sum_{i=1}^{n} x_i$.'],
  ['cite', 'As shown in~\\cite{smith2020}.'], ['cite multi', 'See \\cite{a,b,c}.'], ['ref', 'See Section~\\ref{sec:method}.'], ['eqref', 'By \\eqref{eq:main} we get it.'],
  ['footnote', 'Text\\footnote{A note.} continues.'], ['href', 'Visit \\href{https://example.org}{the site}.'], ['escapes', 'Costs 50\\% of \\$10 \\& \\#1 \\_x\\_.'],
  ['dashes', 'Pages 10--20 and a long---dash.'], ['itemize', '\\begin{itemize}\n  \\item First\n  \\item Second\n\\end{itemize}'], ['enumerate', '\\begin{enumerate}\n  \\item One\n  \\item Two\n\\end{enumerate}'],
  ['item with math', '\\begin{itemize}\n  \\item Value $x$\n\\end{itemize}'], ['equation', '\\begin{equation}\n\\label{eq:main}\nE = mc^2\n\\end{equation}'], ['equation star', '\\begin{equation*}\na^2 + b^2 = c^2\n\\end{equation*}'],
  ['display bracket', '\\[\nx = 1\n\\]'], ['align', '\\begin{align}\na &= b \\\\\nc &= d\n\\end{align}'],
  ['figure', '\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=\\columnwidth]{fig1.pdf}\n  \\caption{A figure.}\n  \\label{fig:one}\n\\end{figure}'],
  ['figure wide', '\\begin{figure*}[htbp]\n  \\centering\n  \\includegraphics[width=0.8\\textwidth]{fig2.pdf}\n  \\caption{Wide.}\n\\end{figure*}'],
  ['table hline', '\\begin{table}[htbp]\n  \\centering\n  \\caption{Results.}\n  \\label{tab:r}\n  \\begin{tabular}{lcc}\n    \\hline\n    A & B & C \\\\\n    \\hline\n    1 & 2 & 3 \\\\\n    \\hline\n  \\end{tabular}\n\\end{table}'],
  ['table plain', '\\begin{table}[htbp]\n  \\centering\n  \\begin{tabular}{ll}\n    a & b \\\\\n    c & d \\\\\n  \\end{tabular}\n\\end{table}'],
  ['bibitems', '\\begin{thebibliography}{99}\n\\bibitem{a} A. Author, Title, 2020.\n\\end{thebibliography}'], ['bibtex', '\\bibliographystyle{plain}\n\\bibliography{references}'],
  ['verbatim', '\\begin{verbatim}\nint main() { return 0; }\n\\end{verbatim}'], ['comment', '% a note to self'], ['pagebreak', '\\newpage'],
  ['arabic paragraph', '\\begin{Arabic}\nهذا نص عربي بسيط.\n\\end{Arabic}'], ['arabic inline', 'The word \\textarabic{مرحبا} means hello.'],
  ['arabic with english', '\\begin{Arabic}\nنستخدم \\textenglish{TLS} في الاتصال.\n\\end{Arabic}'],
  ['unknown env (raw)', '\\begin{tikzpicture}\n\\draw (0,0) -- (1,1);\n\\end{tikzpicture}'], ['unknown command inline (raw)', 'Text with \\mycmd{arg} inside.'],
  ['subfigure (raw)', '\\begin{figure}\n\\begin{subfigure}{0.5\\textwidth}\\includegraphics{a.pdf}\\end{subfigure}\n\\caption{Two.}\n\\end{figure}'],
  ['multicolumn table (raw)', '\\begin{table}\n\\begin{tabular}{cc}\n\\multicolumn{2}{c}{Head} \\\\\n\\end{tabular}\n\\end{table}'],
  ['newcommand (raw)', '\\newcommand{\\R}{\\mathbb{R}}'], ['custom env w/ math', '\\begin{theorem}\nFor all $n$, $n \\ge 0$.\n\\end{theorem}']
];
const wrap = (b) => '\\documentclass{article}\n\\begin{document}\n' + b + '\n\\end{document}\n';
const bodyOf = (t) => t.slice(t.indexOf('\\begin{document}') + 16, t.lastIndexOf('\\end{document}')).trim();
const norm = (s) => s.replace(/\\maketitle/g, '').replace(/\\usepackage[^\n]*\n/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
const strip = (o) => JSON.parse(JSON.stringify(o));
let exact = 0, semantic = 0, raws = 0, fail = []; const rows = [];
for (const [name, tex] of C) {
  const d1 = D.fromTex(wrap(tex)); const out = D.toTex(d1); const b = bodyOf(out); const d2 = D.fromTex(out);
  const sem = JSON.stringify(strip(d1.blocks)) === JSON.stringify(strip(d2.blocks)) && JSON.stringify(strip(d1.meta.abstract || [])) === JSON.stringify(strip(d2.meta.abstract || []));
  const ex = norm(b) === norm(tex); const hasRaw = JSON.stringify(d1.blocks).includes('"t":"raw"');
  if (ex) exact++; if (sem) semantic++; if (hasRaw) raws++; if (!sem) fail.push(name);
  rows.push([name, ex ? 'exact' : sem ? 'stable' : 'UNSTABLE', hasRaw ? 'raw kept' : '']);
}
const exactNames = rows.filter((r) => r[1] === 'exact').length;
rows.filter((r) => r[1] !== 'exact' || r[2]).forEach((r) => console.log('  ' + r.join(' | ')));
console.log('cases: ' + C.length + ', byte-exact after parse+serialize: ' + exact + ', semantically stable (second round trip identical): ' + semantic + ', contain raw-preserved parts: ' + raws);
if (fail.length) { console.log('UNSTABLE: ' + fail.join(', ')); process.exitCode = 1; }
/* nothing dropped: every unknown command text must survive in the output */
for (const [name, tex] of C) { if (/unknown|raw|subfig|newcommand|multicolumn|custom/.test(name)) { const out = D.toTex(D.fromTex(wrap(tex))); const key = (/\\(?:draw|mycmd|includegraphics|newcommand|multicolumn|begin\{theorem\})/.exec(tex) || [])[0]; if (key && !out.includes(key)) { console.log('DROPPED in ' + name); process.exitCode = 1; } } }
/* templates: every template serialises and re-parses with the same block count */
let tp = 0; for (const k of Object.keys(D.TEMPLATES)) { const doc = D.starter(k, false); const t = D.toTex(doc); const back = D.fromTex(t); const same = back.blocks.filter((b) => b.t !== 'comment').length; const was = doc.blocks.length; if (same === was) tp++; else console.log('  template ' + k + ': blocks ' + was + ' -> ' + same); }
console.log('templates: ' + Object.keys(D.TEMPLATES).length + ', blocks preserved on re-import: ' + tp);
const ar = D.starter('article', true); const at = D.toTex(ar); console.log('arabic starter uses xelatex+polyglossia: ' + /polyglossia/.test(at) + ', \\begin{Arabic}: ' + /begin\{Arabic\}/.test(at));
/* messy real-world style input: only semantic stability is required */
const MESSY = [
  'Intro text that spans\nseveral lines in the source,\nwith a comment % trailing note\nand more text.',
  '\\section{A}\nText right after the heading.\n\\subsection{B}\nMore text.',
  '\\begin{itemize}\n\\item one\n\\item two with $x$ and \\textbf{bold}\n\n\\item three\n\\end{itemize}\nAfter the list.',
  'Line one \\\\ line two with a forced break.',
  '\\begin{equation}\n  x = \\begin{cases} 1 & a \\\\ 0 & b \\end{cases}\n\\end{equation}',
  '\\begin{center}\nCentered text\n\\end{center}',
  'Text with \\cite[p.~3]{key} optional argument.', 'A \\textcolor{red}{coloured} word.', '$$a+b=c$$', 'Unicode: café, naïve, 5 × 3 ≤ 20.',
  '\\begin{figure}\\centering\\includegraphics{x.png}\\caption{Short}\\end{figure}', '\\begin{enumerate}\\item A\\begin{itemize}\\item nested\\end{itemize}\\end{enumerate}'
];
let ms = 0; const mf = []; MESSY.forEach((x, i) => { const d1 = D.fromTex(wrap(x)); const t = D.toTex(d1); const d2 = D.fromTex(t); const ok = JSON.stringify(d1.blocks) === JSON.stringify(d2.blocks); if (ok) ms++; else mf.push(i); const lost = x.replace(/\s+/g, '').length > 0 && !/\S/.test(bodyOf(t)); if (lost) mf.push('empty' + i); });
console.log('messy inputs: ' + MESSY.length + ', stable after round trip: ' + ms + (mf.length ? ', unstable: ' + mf.join(',') : ''));
