<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/tabasheer-lockup-dark.png">
    <img src="assets/logo/tabasheer-lockup.png" alt="Tabasheer - تباشير" width="520">
  </picture>
</p>

# Tabasheer (تباشير) - an offline teaching and diagram tool

> Tabasheer is derived from [AbdulRahman-Whale/WhiteBoard_Clone](https://github.com/AbdulRahman-Whale/WhiteBoard_Clone).


An offline whiteboard for teachers, students and researchers, for any language. Pen, touch, shapes and a large diagram library, with first-class right-to-left (Arabic) support. Built with Electron and plain JavaScript, no framework.

The name Tabasheer is final (set in one place, `src/brand.js`). The installer file name `Whiteboard-Setup-<version>.exe`, the data folder `Whiteboard` and the package id are kept as they are on purpose, so existing installs keep their boards and the updater keeps working.

Current version: **1.3.18** (see CHANGELOG.md).

![The Tabasheer window with a board open: two stages, a two-way connector pair, an elbow connector, a sticky note, a text label and ink](docs/shots/tabasheer-board.png)

## What the improvements branch adds

| Area | What you get | Where |
|---|---|---|
| Diagram library | 270 original symbols: network, servers, IoT, sensors, actuators, UML, crypto and ledger basics | `src/devices.js` |
| Export | PNG, JPG, SVG, PDF; fixed-size paper figure mode (IEEE, Elsevier/Springer, A4, custom), pt line widths, minimum text size, embedded fonts, vector equations | `src/svgexport.js`, export dialog |
| Editing | Recolour any selection, align and distribute, panel labels (a)(b)(c), colour-blind safe palettes, line and arrowhead styles | `src/app.js` |
| Templates | 23 diagram templates: protocol sequences, UML class, ER, org chart, mind map, topologies, 3-tier, SDN, OSI, TCP/IP, scale bar, legend | `src/templates.js` |
| Text to diagram | Mermaid flowchart and sequence import with auto-layout, and board to text | `src/mermaid.js` |
| Paper editor | Visual and LaTeX source panes, two-way sync, 15 templates, .tex/.bib/zip export, .tex import, optional TeX engine for PDF | `src/doc-core.js`, `src/doc-ui.js`, `texengine.js` |
| Find | Ctrl+F searches the text on the board (text boxes, notes, shapes, stages, comments, alt text), counts the matches and walks them in reading order, selecting each and bringing it into view; Shift+Enter goes back, Esc closes, hidden layers are skipped | `src/app.js` |
| Gallery | Search boards by name as you type, with a live count and an empty state, and Duplicate a board (its objects and its thumbnail) from the card menu under "<name> (copy)", so a class can carry on from the board you taught last time | `src/app.js` |
| Presenter mode | Ctrl + Shift + P hides the toolbars and goes full screen, with a bar at the bottom for the pen, a red pen, a highlighter, the eraser, the laser pointer, undo and the timer (its countdown runs in the bar, and the button opens the timer panel or pauses and resumes it), a slide counter, and previous/next from Page Up and Page Down (or the arrow keys, Enter, Home and End), so a projector remote steps the deck and the slideshow starts on the slide the board is looking at; O opens a numbered grid of every slide and one click jumps to it, in the slideshow too; B blanks the screen for the class and a click or B brings the board back, S spotlight, L laser, Z then drag to zoom to a box, 0 to fit the board, I to hide the bar, Esc to leave | `src/app.js` |
| Slides | Blue 16:9 frames on the board with a Frames panel (add, rename, reorder, jump to, delete, present), slideshow with pan-and-zoom, fade or cut transitions, arrow keys, numbered reveal-step badges on the board, and More > Export slides as one PDF: one A4 page per frame in show order, ready to print or send round after a session (Export slides as PNG files still writes one image per frame) | `src/slides.js` |
| Protocol simulator | More > Protocol simulator: a labelled packet travels along the connectors you select, in the order you select them, following glued ends, elbow routes, side-by-side pairs and stage-edge attachments, and crossing the gap between two connectors at the same speed instead of jumping, with speed, loop and label controls | `src/app.js`, `src/core.js` |
| Stickers | More > Stickers opens a picker of 17 vector stickers (marks and feedback, teaching characters, fun) that drop onto the board, resize, copy, save and export as vectors | `src/core.js`, `src/app.js` |
| Swimlanes | More > Add swimlane (or Add vertical swimlane) drops a lane with a title band, or wraps the current selection in a lane if something is selected; double-click the title to rename it, drag it to move it, and the lane saves with the board and exports as vectors | `src/core.js`, `src/app.js` |
| Teaching calculators | IPv4 subnetting, CPU scheduling Gantt charts, truth tables | `src/cs-tools.js` |

### Paper editor and the TeX engine
The editor turns the document into LaTeX live and back. Unknown LaTeX is kept as raw blocks, never dropped (see `tests/doc-roundtrip.js` for the numbers). PDF compile needs a TeX engine, which is a separate optional install and is not bundled: [Tectonic](https://github.com/tectonic-typesetting/tectonic) (MIT, small), [TeX Live](https://tug.org/texlive/) or [MiKTeX](https://miktex.org/download). The editor detects what is installed and links only to official download pages.

### Tests
```
node tests/doc-roundtrip.js   # LaTeX round trip: parse, serialize, compare
node tests/cs-tools.js        # subnet, scheduling and logic against textbook results
node test/run-tests-backup.js && node test/run-tests-sanitize.js
```
Continuous integration: a ready workflow is in `docs/ci-workflow.yml`. Copy it to `.github/workflows/ci.yml` (a token without the `workflow` scope cannot push that path).

### Licences
Original code and artwork unless listed in `NOTICE-ICONS.md` (fonts SIL OFL, MathJax Apache-2.0, KaTeX MIT, and so on). See `CONTRIBUTING.md` before adding third-party code or assets.

---

## Original feature list (1.2.5)

**Drawing and inking**
- Pen with 15 ink colours and 10 thickness levels
- Highlighter with 15 colours and 10 thickness levels
- Eraser with partial-stroke and whole-stroke modes, plus a 1–10 size slider
- Straight line: hold Shift while inking
- Laser pointer with a smooth, single-pass trail
- Ruler that rotates with the mouse wheel and snaps ink to its edge
- Optional "Enhance inked shapes": a rough line, rectangle, ellipse, triangle, diamond, pentagon or hexagon drawn with the pen is replaced by a clean shape with straight edges (a scribble is left alone)
- Turn ink into a real shape: select a drawn outline and pick More > Turn ink into a shape (Alt+Shift+B) to get a shape object with a fill in the ink colour, ready for the shape tools; Alt+B only tidies the stroke

**Objects on the board**
- Sticky notes with 12 colours and a note grid layout
- 10 shapes (rectangle, oval, triangle, pentagon, block arrow, parallelogram, diamond, tube, star, hexagon) with 13 fill and 13 outline colours
- 5 line kinds: line, straight arrow, double arrow, dashed line, elbow connector
- Connectors glue to shapes: drop an end on a shape and it follows that shape when it moves or resizes
- Text boxes with font size, bold, and text styles (including the bundled Dune Rise font)
- Images: insert an image or paste one from the clipboard, then drag a corner to resize with the aspect kept
- Alt text on images and lines
- Reactions (8 emoji) and comments that stay on the board
- Bring to front, send to back, lock
- Big boards stay responsive: each frame draws only the objects the window shows (with a margin), so a board with thousands of objects does not pay for the ones off screen
- Layers: More > Layers adds, renames, reorders, hides and locks layers. New objects go on the active layer, "Move selection" sends the selection to it, hidden layers stay out of the drawing and of every export, and a locked layer cannot be picked
- Protocol simulator: More > Protocol simulator. Select one or more connectors in the order the packet should travel, press Play, and a labelled dot moves along them; set the label, the speed and looping in the panel
- Stickers: More > Stickers drops a vector sticker (star, tick, cross, medal, trophy, teacher, student, bulb, book, pencil, robot, rocket and more) in the middle of the board. They are drawn as vector shapes, so they stay sharp at any size and come out as vectors in SVG and PDF exports
- Swimlanes: More > Add swimlane puts a horizontal lane with a title band on the board (Add vertical swimlane turns it upright). Double-click the band to name the lane; Enter keeps the name. A lane is a normal object, so it moves, copies, saves with the board and comes out as vector shapes in SVG and PDF exports, which makes it a quick way to group a flow into stages. Moving or dragging a lane takes the objects inside it along, and copying a lane copies them too, so the stage stays together. A connector dropped on a lane attaches to the nearest lane edge at the point it was dropped and follows the lane, so links into a stage stay on the stage border and do not pile up on the midpoint. The Colours popup gives a lane a Fill, an Outline and its own Title band colour, so stages can be colour-coded, and a title longer than the band is shrunk to fit. More > Fit lane to contents sizes a lane to the objects inside it, the title colour follows the band so a dark band still reads, and the body stays a visible box in the dark themes, and aligning or distributing lanes carries their contents along.

**Selection and editing**
- Click, marquee, and lasso selection
- Shift-click to add to or remove from a selection
- Group selection with a frame and corner handles; a corner drag scales everything in the group together
- Groups: Ctrl+G groups the selection and Ctrl+Shift+G ungroups it; clicking any member selects the whole group
- Alignment guides: while you move or resize an object, edges and centres snap to other objects with blue dotted guides; hold Alt to move without snapping
- Equal-spacing arrows when a gap matches another gap
- Undo and redo (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
- Duplicate, copy, paste, delete, select all

**Boards and gallery**
- Home gallery with board cards, rename and delete
- 22 built-in templates across 9 categories (brainstorming, problem solving, design and research, strategy, project planning, games, retrospectives, workshops, learning), with template search and your own saved templates
- Board background: none, dots, lines, diagonal grid, grid, plus a few larger variants; optional default background for new boards

**Timer and presenting**
- Timer with minute and second inputs, one-click durations of 1, 5, 10 and 15 minutes, start, pause and stop, +1 / −1 minute, a ring that turns orange at half time and red at a quarter left, an alarm sound, and a reset to 05:00
- Present full screen (F11)

**Import and export**
- Export as PNG
- Export as PDF (one A4 page, landscape or portrait to match the board, whole board as one high-resolution picture)
- Save the board as a `.whiteboard.json` file and open it again on another machine
- Import a PDF: up to 60 pages, with a page picker; each page becomes a board image. Password-protected PDFs ask for the password locally and it is never stored
- Insert a text or code file: it becomes a text card on the board (first 1500 characters)

**Input**
- Mouse, pen, touchpad and touchscreen
- Two-finger pan and pinch-zoom from any tool; a 12 px dead zone stops a plain pan from zooming
- One finger draws with the pen; one finger pans with the Hand tool
- Space+drag, middle-drag or right-drag to pan
- Ctrl+wheel or pinch to zoom, Shift+wheel to pan sideways, optional plain-wheel zoom in Settings

## Requirements
Windows 10 or newer, 64-bit.

## Run from source
`npm ci`, then `npm start`. (`npm ci` also copies PDF.js into `src/vendor`.)

## Releases folder
Build output is collected in `Releases/`. On Windows, `build.bat` copies `Whiteboard-Setup-1.2.5.exe` there after the build. On Linux, run `npm run dist:linux` and then `npm run release:collect`; that copies the AppImage and deb from `dist/` into `Releases/` (it also copies a Setup exe if one is in `dist/`).
The files in `Releases/` are gitignored (only `.gitkeep` is tracked). They belong on GitHub Releases, not in commits: create a release with tag `v1.2.5` in AbdulRahman-Whale/WhiteBoard_Clone and attach the files. The updater looks for the asset named `Whiteboard-Setup-<version>.exe` on Windows and for `.AppImage` / `.deb` on Linux.

## Build the installer
Needs Node.js 22.12 or newer and NSIS 3.13 or newer (https://nsis.sourceforge.io/Download). 3.13 is the minimum this project chose: CVE-2023-37378 was fixed in NSIS 3.09 (https://security-tracker.debian.org/tracker/CVE-2023-37378), and 3.13 is the version used for the tested build. The build script refuses anything older; it reads the version from `makensis -VERSION`, and a self-compiled makensis that prints a date can be declared with `NSIS_VERSION_ASSERT=3.13`).
1. `npm ci` (uses the committed `package-lock.json`; all dev dependencies are pinned to exact versions).
2. Set `MAKENSIS` to the full path of `makensis.exe` if it is not in `%ProgramFiles(x86)%\NSIS` or on PATH.
3. `npm run dist` (or double-click `build.bat`, which does steps 1 to 3). Output: `dist\Whiteboard-Setup-1.2.5.exe`.

What `npm run dist` does: `electron-builder --win dir --x64` creates `dist\win-unpacked`; `scripts/after-pack.js` gives `Whiteboard.exe` the app icon and version text (pure JS, `resedit`); `makensis` then builds the installer (called without a shell, so folder names with spaces work) from `installer/whiteboard.nsi` with `installer/icon.ico`. electron-builder's own NSIS target is not used.
Internet is needed for: `npm ci`, the Electron binary download on the first build (electron-builder caches it), and installing NSIS. There is no offline build from a clean machine. The finished app needs no internet except for the optional update check.
The icon files (`build/icon.ico`, `installer/icon.ico`, `src/icon.png`) are included as files; `scripts/make-icon.js` regenerates them from `src/icon.png`. The icon generator for toolbar artwork and captured web reference data are not part of this source.

`npm audit` on the full dev tree reports 15 advisories (moderate/high) in build and test tooling (electron-builder, puppeteer-core and their dependencies); `npm audit --omit=dev` reports 0. None of that tooling is shipped in the installed app (it contains Electron, the app files and PDF.js). Run the build and tests on a machine you trust, and do not point the test browser at untrusted pages.

## Tests (Linux-run)
`npm test` runs the headless Chrome UI suites (set `CHROME` to a Chrome path). Suite 27 (PDF export) also needs poppler-utils (`pdfinfo`, `pdftoppm`, `pdftotext`) and Python with Pillow. Not in that list: suite 10 (PDF; needs fixture PDFs made with reportlab and qpdf), suite 18 (run under a virtual display such as xvfb) and `node test/electron-smoke.js` (real Electron: persistence, corrupt-file recovery, network audit; also needs a display on Linux). Passing tests show regressions against our own expectations. They are not proof of parity with Microsoft Whiteboard or of anything on Windows.

## Shortcuts
Alt+W pen, Alt+A arrow ink, Alt+Shift+A double arrow, Alt+H highlighter, Alt+X eraser, Shift while inking = straight line, Ctrl+Z / Ctrl+Y undo and redo, Ctrl+D duplicate, Ctrl+C / Ctrl+V, Delete, Ctrl+A, Ctrl+] bring to front, Ctrl+[ send to back, Ctrl+1 fit the board to the window, Ctrl+2 back to 100%, Ctrl+3 zoom to the selection, F5 starts the slideshow, Space+drag or middle/right drag = pan. Wheel or two-finger scroll = pan, Ctrl+wheel or pinch = zoom (Settings > "Mouse wheel zooms" makes a plain wheel zoom, for a mouse).

## Export
Text style also offers Dune Rise (bundled, SIL Open Font License, Latin only). Settings > Export: Export as PDF, Export as image (PNG), Save board as file, Open board file. The PDF is one A4 page, landscape or portrait to match the board's shape, with a 24 pt margin. The whole board plus padding is rendered as one lossless picture and placed at natural size (shrunk only if it does not fit, centred), so Arabic and other text look exactly as on screen but are NOT selectable or searchable in the PDF. The picture is rendered at up to 4 px per board unit (about 384 dpi at 100%; was 2 px per unit), capped at 8192 px on the long side and about 36 million pixels, so very large boards get fewer pixels per unit. It is still a picture, not vector: zooming in far enough in a PDF viewer will still show pixels. Empty boards are not exported. In the app the file goes through the normal Save As dialog. Checked on Linux with poppler (page size, parse, rendered pixels, margins) and through a real Electron run (menu click, download, file on disk, parsed and rendered); not opened in Windows PDF viewers, and the real Save As dialog itself was not clicked (the test sets `WB_TEST_DOWNLOAD_DIR` to skip it).

## Documents
PDF files import as one image per page (first 30 pages, raster, long side capped at 3000 px, offline via PDF.js; password-protected PDFs ask locally and the password is never stored). Text files become a text-preview card. Word, PowerPoint and Excel are NOT imported (placeholder card only).

## Updates and publishing (1.2.5)
The app is offline except for one thing: an update check. At start (switch it off in Settings > "Check for updates at start") and on Settings > "Check for updates", the app asks the public Releases of `AbdulRahman-Whale/WhiteBoard_Clone` (set in `update-config.json`) whether a newer version exists. Only the main process does this, only toward api.github.com and the release download hosts, with a plain GET and no data from your boards. If the Release is newer it asks "Update now / Later". Update now downloads the one file `Whiteboard-Setup-<version>.exe` from that repository's own Release, and refuses to install it unless its size and the SHA-256 GitHub publishes for it match (a Release without that digest is not installed automatically). It saves your boards, starts the installer (no shell, no arguments) and closes only if Windows really started it; on any failure it stays open, shows the reason and you can retry. Failures stay silent at start. The installer is not code-signed, so Windows shows an unknown publisher. Install only a file that came from your own Release (the app has just checked it); do not turn off Windows protection to get past a warning. The page itself still has no network access.

On Linux the check is the same, against the same repository and the same Releases, but the app never downloads or runs an installer: `update-config.json` has a `platforms.linux` entry (`openReleasePage: true`, matching `*.AppImage` and `*.deb`). When a newer Release exists the prompt offers "Open download page", which opens that Release's github.com page in the system browser, and you download the AppImage or .deb yourself. The download/install steps do nothing on this path. A config without a `platforms` section behaves exactly as older versions did (the Windows flow on every platform).

The repository is public. Everything the app ships is either original or open-licensed (see Third-party material and licensing below and `NOTICE-ICONS.md`); the publish script prints a short summary of the third-party artwork and its licences before it does anything.
Publish a new version (needs Node.js, Git and the GitHub CLI; run `gh auth login` once, browser sign-in, no token to paste):
1. Raise `version` in `package.json`, run `npm run dist`.
2. `node scripts/publish-release.js https://github.com/AbdulRahman-Whale/WhiteBoard_Clone.git` (or `publish.bat <url>`; it needs the URL as an argument, it does not ask). If you unzipped the combined download, the Setup exe sits next to the source folder, so add `--setup ..\Whiteboard-Setup-1.2.5.exe` (on Windows). Add `--dry-run` first to see the plan; nothing on GitHub changes. It shows a plan first (new files, existing files it would overwrite, untouched files) and waits for you to type `yes` (or pass `--yes`). It never deletes files that are in the repository but not part of the app and never forces a push; if the repository changed meanwhile, it stops. It pushes the source (no node_modules, dist or captured reference data; an existing repository README.md is overwritten, and the old one stays in git history) and creates Release `v<version>` with TWO files: `Whiteboard-Setup-<version>.exe` and `Whiteboard-Source-<version>.zip` (built by the script itself, no zip tool needed). It refuses to reuse an existing tag and requires the tag to equal the package.json version. Options: `--tag`, `--setup`, `--notes`, `--branch`, `--no-push-source`, `--yes`, `--dry-run`.
Installed copies find the new Release at their next start. Tested here only against a local stand-in for GitHub and a local bare git repo, never against the real repository.

## Not available offline
Sign-in, cloud sync, sharing links, co-authoring, Copilot, Teams, Loop components, videos, Send feedback. Collaborative cursors is shown off and disabled. Details in DIFFERENCES.md.

## Where your boards live

Boards are stored in one file in your user data folder:

```
%APPDATA%\Whiteboard\boards.json
```

Saving happens automatically after each change. The previous version is kept as `boards.json.bak`. If `boards.json` is ever corrupt, the app keeps it as `boards.json.corrupt-<timestamp>` and falls back to the backup.

If you used the earlier test build (folder `Whiteboard Faithful`), the app keeps using that folder so those boards stay.

## Offline behaviour and the update check

The app is offline by design. Chromium's background networking, component updates, sync, pings and connectivity probes are switched off, every host name is forced to fail DNS resolution, and any request that is not a local `app://` file is blocked and logged. The page gets no network permission and the spell checker is disabled.

The one network use is the update check, and it runs in the main process only:

- At start (switch it off in Settings > "Check for updates at start") and on Settings > "Check for updates", the app asks the public Releases of the repository in `update-config.json` whether a newer version exists.
- Only a plain GET is sent. Nothing from your boards leaves the computer.
- If a newer Release exists, it offers "Update now / Later". Update now downloads `Whiteboard-Setup-<version>.exe` and refuses to install it unless the file size and the SHA-256 digest that GitHub publishes both match.
- On any failure the app stays open and shows the reason.

The app checks `AbdulRahman-Whale/WhiteBoard` by default. Change `update-config.json` if you fork it.

## Publishing a release (optional)

`scripts/publish-release.js` pushes the source and creates a GitHub Release with two files: `Whiteboard-Setup-<version>.exe` and `Whiteboard-Source-<version>.zip`.

Needs Node.js, Git and the GitHub CLI (`gh auth login` once).

```
node scripts/publish-release.js https://github.com/<you>/<repo>.git --dry-run --setup ..\Whiteboard-Setup-1.2.5.exe
```

Drop `--dry-run` to actually publish. It shows a plan first and waits for you to type `yes` (`--yes` skips that). It never deletes files that exist in the repository but are not part of the app, and never forces a push. Other options: `--tag`, `--notes`, `--branch`, `--no-push-source`.

## Tests

```
npm test
```

Runs the headless Chrome UI suites in `test/`. Set `CHROME` to a Chrome path. Some suites need extra tools: the PDF export suite needs poppler-utils (`pdfinfo`, `pdftoppm`, `pdftotext`) and Python with Pillow. A few are not in `npm test`: `test/run-tests-10.js` (needs fixture PDFs), `test/run-tests-18.js` (needs a virtual display), and the Electron tests (`test/electron-smoke.js`, `electron-touch.js`, `electron-pad.js`, `electron-update.js`).

Passing tests are regression checks against this project's own expectations. They are not proof of parity with Microsoft Whiteboard.

## Known limitations

- The app and installer were built and tested on Linux only (headless Chrome UI tests plus real Electron under Xvfb, with synthetic input). They have not been installed or launched on Windows by the developer. Unverified on real hardware: install, launch, shortcuts, uninstall, SmartScreen, a physical touchpad, a real mouse wheel, a real pen or touchscreen, and Windows display scaling.
- It is not pixel-identical to Microsoft Whiteboard. `DIFFERENCES.md` in the source lists what was measured against the original, what was chosen, and what was never compared.
- PDF export is a picture of the board, not vector: text is not selectable or searchable in the PDF.
- PDF import renders pages as images. Word, PowerPoint and Excel files are not imported; they become a placeholder card.
- No accounts, no cloud sync, no sharing, no co-authoring, no Copilot, Teams or Loop components. Comment @mentions and sending comments do nothing offline.
- Settings > Collaborative cursors is shown off and cannot be switched on.
- 22 built-in templates, far fewer than the original app.
- A board has a single author: you.
- `npm audit` reports 15 advisories in build and test tooling (electron-builder, puppeteer-core and their dependencies); `npm audit --omit=dev` reports 0. None of that tooling ships in the installed app.

## Third-party material and licensing

- `THIRD_PARTY_NOTICES.txt` lists third-party components. Keep `LICENSE.electron.txt` and `LICENSES.chromium.html` with an installed app.
- Dune Rise font: SIL Open Font License, bundled in `src/fonts`, Latin characters only.
- PDF handling uses PDF.js (Apache 2.0).
- Icons: the line icons are Lucide (ISC, copyright Lucide Contributors, parts derived from Feather under MIT); the reaction faces are Twemoji graphics (CC-BY 4.0, copyright Twitter, Inc and other contributors); the header and panel icons are Microsoft Fluent UI System Icons (MIT, copyright Microsoft Corporation); the sticky-note swatches, arrows, stickers, the diagram symbols and the app mark are original to this project. `NOTICE-ICONS.md` says which is which and carries the licence texts, and `THIRD_PARTY_NOTICES.txt` lists the rest.
- Artwork that had been read from the web build of Microsoft Whiteboard during early development was replaced before this repository was published, so none of it ships and none of it is in this repository. The app is not affiliated with Microsoft (see below).
- This project's own code and artwork: MIT License, copyright (c) 2026 AbdulRahman-Whale, Ahmed El-khatib and Tabasheer contributors, full text in `LICENSE`. You may use, copy, modify, merge, publish, distribute, sublicense and sell copies of it, commercially included, as long as the copyright notice and the permission notice travel with it. It comes with no warranty.
- What that licence does not cover: the third-party material above keeps its own terms (Lucide ISC, Twemoji CC-BY 4.0, Fluent UI System Icons MIT, the Dune Rise font under the SIL OFL, PDF.js under Apache 2.0, KaTeX under MIT, and the rest listed in `THIRD_PARTY_NOTICES.txt`), so anyone redistributing the app or a fork has to carry those notices and licences too. The MIT licence also grants no right to the names "Microsoft", "Microsoft Whiteboard" or "Windows", which belong to Microsoft, or to use the "Tabasheer" name and app mark to suggest that a fork is this project or is endorsed by it.

## Not affiliated with Microsoft

This is an independent personal project. Microsoft, Microsoft Whiteboard, Windows and related marks belong to Microsoft Corporation. This project is not produced, endorsed or supported by Microsoft.

