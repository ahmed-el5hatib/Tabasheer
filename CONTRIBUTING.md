# Contributing

- One logical change per commit, with a clear message. Keep history clean so branches stay mergeable.
- Open or original assets only. Record the source and licence of anything third-party in `NOTICE-ICONS.md`.
- Do not copy code from GPL or AGPL projects (TeXstudio, Overleaf, SwiftLaTeX, LyX). MIT, Apache-2.0 and BSD libraries are fine when recorded.
- Run the tests listed in README.md before pushing. Add a test for new pure logic (parsers, calculators).
- Check UI changes in a headless browser and in Arabic (right-to-left) as well as English. Strings live in `src/i18n.js`.
- Keep the data model backward compatible: old boards must still open.
