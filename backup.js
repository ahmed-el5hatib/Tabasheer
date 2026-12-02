/* Rolling backups of the boards file. At most one copy per hour while saving, the newest 24 are kept, in <userData>/backups.
   Restore by copying a file back over boards.json while the app is closed. */
const fs = require('fs'), path = require('path');
function rollingBackup(file, now, opts) {
  const o = Object.assign({ gapMs: 3600e3, keep: 24 }, opts), dir = path.join(path.dirname(file), 'backups');
  if (!fs.existsSync(file)) return null;
  fs.mkdirSync(dir, { recursive: true });
  const names = fs.readdirSync(dir).filter((n) => /^boards-\d+\.json$/.test(n)).sort();
  const last = names.length ? Number(names[names.length - 1].slice(7, -5)) : 0;
  let made = null;
  if (now - last >= o.gapMs) { made = path.join(dir, 'boards-' + String(now).padStart(14, '0') + '.json'); fs.copyFileSync(file, made); names.push(path.basename(made)); }
  while (names.length > o.keep) { try { fs.unlinkSync(path.join(dir, names.shift())); } catch (e) { names.length && 0; } }
  return made;
}
module.exports = { rollingBackup };
