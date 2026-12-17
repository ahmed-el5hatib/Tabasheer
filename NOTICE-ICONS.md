# Icon and artwork notices

The toolbar, menu and panel artwork is original or open-licensed. Artwork read from Microsoft Whiteboard was removed.

- Lucide icons (line icons in `src/icons-open.js`): ISC licence, copyright (c) Lucide Contributors, parts derived from Feather (MIT, copyright (c) Cathy Lim). https://lucide.dev
- Twemoji graphics (reaction faces in `src/icons-open.js`): copyright Twitter, Inc and other contributors, licensed CC-BY 4.0. https://creativecommons.org/licenses/by/4.0/ . Source: the `@twemoji/svg` package.
- Fluent UI System Icons (`src/fluent.js`, and the header, timer-panel and panel glyphs written inline in `src/app.js` from that family): MIT, copyright (c) Microsoft Corporation. https://github.com/microsoft/fluentui-system-icons
- Sticky-note swatches, arrow icons and pen drawings: original to this project.

Lucide licence text:

ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Fonts
Noto Sans Arabic UI (Regular, Bold), Google, SIL Open Font License 1.1. Files and license text in src/fonts/.

## Math rendering
KaTeX (MIT License, Khan Academy and contributors): src/katex/ with its LICENSE.txt. Loaded only when the user inserts an equation.

## Font library
51 families (29 Arabic-capable, 22 Latin), regular and bold where available, in src/fontpack/ with src/fontpack.css. SIL OFL 1.1 except Permanent Marker (Apache 2.0); license texts in src/fontpack/LICENSES.txt. About 4.2 MB. Files load only when a text object uses the family.

## Device and IT symbols (src/devices.js)
248 symbols drawn for this project from simple geometry (rectangles, circles, arcs). Original artwork, no vendor icons and no third-party sources, same licence as the project.

## Paper editor (src/doc-core.js, src/doc-ui.js, texengine.js)
Original code written for this project: LaTeX parser/serializer, BibTeX reader, editor UI, store-only zip writer. No code copied from TeXstudio, Overleaf, SwiftLaTeX, LyX or similar projects (GPL/AGPL).
Templates only write `\documentclass{...}` lines. The class files (IEEEtran, acmart, llncs, elsarticle, apa7, beamer, exam, tikzposter) are NOT redistributed; they come from the user's own TeX installation under their own licences (LPPL or similar).
The TeX engine is a separate optional download, not bundled. Official sources linked by the app: Tectonic (MIT, github.com/tectonic-typesetting/tectonic, LICENSE file checked), TeX Live (tug.org/texlive), MiKTeX (miktex.org).

## Crypto and ledger basics (22 symbols in src/devices.js)
Generic textbook symbols (hash, keys, encrypt/decrypt, signature, block, chain, ledger, Merkle tree, peer node, consensus, IoT gateway, timestamp, wallet, transaction, ciphertext/plaintext). Original artwork, no protocol-specific content.

## Teaching calculators (src/cs-tools.js)
Original code: IPv4 subnet calculator and splitter, CPU scheduling (FCFS, SJF, SRTF, round robin, priority) with Gantt chart, truth-table generator with a hand-written expression parser. Checked against textbook results in tests/cs-tools.js.

## Function plotting and CSV charts (src/plot.js)
Original code: safe expression compiler (no eval), axes and grid, discontinuity breaks, bar chart from CSV. Colours from the Okabe-Ito palette.
