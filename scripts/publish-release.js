#!/usr/bin/env node
// Publishes Whiteboard to GitHub: pushes the (sanitized) source to the repository and creates a Release whose
// attached file is the Setup exe. The installed app finds that Release through its "Check for updates".
//
//   node scripts/publish-release.js https://github.com/OWNER/REPO.git [--dry-run] [--tag v1.2.5] [--setup PATH]
//                                   [--notes "text"] [--no-push-source] [--branch main] [--yes]
//
// Needs: Node.js, git, and the GitHub CLI (gh). Sign in once with `gh auth login` (browser flow, no token to paste).
// Nothing is pushed or created without it. --dry-run shows the plan and changes nothing on GitHub. Without --yes the plan is shown
// and you must type yes. Files in the repository that are not part of the app are never deleted; files the app also has are
// overwritten and listed first. The Release gets two files: the Setup exe and the source zip.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), readline = require('readline');
const { writeZip } = require('./zip.js');
const ROOT = path.resolve(__dirname, '..');
const EXCLUDE_DIRS = new Set(['node_modules', 'dist', 'assets-original', '.git']);
const EXCLUDE_PATHS = [/^test\/shots(\/|$)/, /^scripts\/web-r/, /^scripts\/gen-webicons\.py$/, /\.log$/, /\.exe$/];

function parseRepo(s) {
  s = String(s || '').trim();
  const m = /^(?:https?:\/\/(?:www\.)?github\.com\/|git@github\.com:|github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(s);
  return m ? { owner: m[1], name: m[2], slug: m[1] + '/' + m[2], url: 'https://github.com/' + m[1] + '/' + m[2] + '.git' } : null;
}
function parseArgs(argv) {
  const o = { flags: {}, pos: [] };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); if (['tag', 'setup', 'notes', 'branch'].includes(k)) o.flags[k] = argv[++i]; else o.flags[k] = true; } else o.pos.push(a); }
  return o;
}
function listSource(root, all) {
  const out = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const full = path.join(d, e.name), rel = path.relative(root, full).split(path.sep).join('/'); if (all ? (e.name === '.git' || e.isSymbolicLink()) : (EXCLUDE_DIRS.has(e.name) || e.isSymbolicLink())) continue; if (e.isDirectory()) { if (!all && EXCLUDE_PATHS.some((r) => r.test(rel))) continue; walk(full); } else if (all || !EXCLUDE_PATHS.some((r) => r.test(rel))) out.push(rel); } })(root);
  return out.sort();
}
function run(cmd, args, opts = {}) { const r = cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8', shell: false }, opts)); if (r.error) throw new Error(cmd + ': ' + r.error.message); return r; }
function need(cmd, hint) { const r = cp.spawnSync(cmd, ['--version'], { encoding: 'utf8' }); if (r.error || r.status !== 0) { console.error('Missing: ' + cmd + '. ' + hint); process.exit(2); } }

const same = (a, b) => { try { return fs.statSync(a).size === fs.statSync(b).size && fs.readFileSync(a).equals(fs.readFileSync(b)); } catch (e) { return false; } };
function ask(q) { return new Promise((res) => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); let done = false; rl.question(q, (a) => { done = true; rl.close(); res(a.trim()); }); rl.on('close', () => { if (!done) res(''); }); }); }

async function main(argv, env = process.env) {
  const { flags, pos } = parseArgs(argv);
  const repo = parseRepo(pos[0]);
  if (!repo) { console.error('Usage: node scripts/publish-release.js https://github.com/OWNER/REPO.git [--dry-run] [--yes] [--tag vX.Y.Z] [--setup PATH] [--notes TEXT] [--no-push-source] [--branch NAME]'); process.exit(1); }
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const tag = flags.tag || 'v' + pkg.version, dry = !!flags['dry-run'];
  const setup = path.resolve(flags.setup || path.join(ROOT, 'dist', 'Whiteboard-Setup-' + pkg.version + '.exe'));
  if (!/^v\d+\.\d+\.\d+$/.test(tag)) { console.error('Tag must look like v1.2.5 (the app compares it with its own version).'); process.exit(1); }
  if (tag.slice(1) !== pkg.version) { console.error('The tag ' + tag + ' differs from package.json version ' + pkg.version + '. The app looks for Whiteboard-Setup-' + tag.slice(1) + '.exe, so rebuild with that version or use the matching tag.'); process.exit(1); }
  if (!fs.existsSync(setup)) { console.error('Setup file not found: ' + setup + '\nBuild it first (npm run dist), or pass --setup PATH.'); process.exit(1); }
  const wantName = 'Whiteboard-Setup-' + pkg.version + '.exe';
  if (path.basename(setup) !== wantName) { console.error('The Setup file must be named ' + wantName + ' (the app only installs that exact name). Found: ' + path.basename(setup)); process.exit(1); }
  need('git', 'Install Git for Windows.'); need('gh', 'Install the GitHub CLI (winget install GitHub.cli), then run: gh auth login');
  if (!dry) { const a = run('gh', ['auth', 'status']); if (a.status !== 0) { console.error('Not signed in to GitHub. Run: gh auth login   (then run this command again)'); process.exit(3); } }
  const ghRepoFlag = ['--repo', repo.slug];
  if (!dry) { const ex = run('gh', ['release', 'view', tag, ...ghRepoFlag]); if (ex.status === 0) { console.error('Release ' + tag + ' already exists in ' + repo.slug + '. Raise the version in package.json (and rebuild), or pass a new --tag. Nothing was changed.'); process.exit(4); } }
  const files = listSource(ROOT);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-publish-')), tmp = path.join(work, 'repo'), zipPath = path.join(work, 'Whiteboard-Source-' + pkg.version + '.zip');
  const cleanup = () => { try { fs.rmSync(work, { recursive: true, force: true }); } catch (e) { } };
  const cred = env.WB_TEST_CLONE_URL ? [] : ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
  const git = (args, o) => { const r = run('git', cred.concat(args), Object.assign({ cwd: tmp }, o)); if (r.status !== 0) { console.error('git ' + args[0] + ' failed:\n' + (r.stderr || r.stdout)); cleanup(); process.exit(5); } return r.stdout.trim(); };
  writeZip(ROOT, files, zipPath);
  const zsz = fs.statSync(zipPath).size;
  let target = null, plan = { add: [], over: [], same: 0, remoteOnly: 0 }, branch = flags.branch;
  if (!flags['no-push-source']) {
    const cl = run('git', cred.concat(['clone', '--quiet', env.WB_TEST_CLONE_URL || repo.url, tmp])); if (cl.status !== 0) { console.error('git clone failed:\n' + cl.stderr); cleanup(); process.exit(5); }
    branch = branch || git(['symbolic-ref', '--short', 'HEAD'], {});
    const have = new Set(listSource(tmp, true));
    for (const rel of files) { const dst = path.join(tmp, rel); if (!fs.existsSync(dst)) plan.add.push(rel); else if (same(path.join(ROOT, rel), dst)) plan.same++; else plan.over.push(rel); }
    const ours = new Set(files); plan.remoteOnly = [...have].filter((x) => !ours.has(x)).length;
  }
  console.log('Repository : ' + repo.slug + (branch ? ' (branch ' + branch + ')' : '') + '\nRelease    : ' + tag + ' with 2 files: ' + wantName + ' (' + (fs.statSync(setup).size / 1048576).toFixed(1) + ' MB) and ' + path.basename(zipPath) + ' (' + (zsz / 1048576).toFixed(1) + ' MB, ' + files.length + ' source files)');
  if (flags['no-push-source']) console.log('Source     : not pushed (--no-push-source); only the Release is created');
  else { console.log('Source push: ' + plan.add.length + ' new, ' + plan.over.length + ' existing files overwritten, ' + plan.same + ' identical, ' + plan.remoteOnly + ' files in the repository that are not part of the app stay untouched (nothing is deleted).'); if (plan.over.length) console.log('Overwritten (the old version stays in git history):\n  ' + plan.over.slice(0, 25).join('\n  ') + (plan.over.length > 25 ? '\n  ... and ' + (plan.over.length - 25) + ' more' : '')); }
  console.log('NOTICE     : the toolbar and selection icons and some textures are Microsoft artwork (see README). They are not licensed for redistribution. Publishing the source and installer makes them downloadable by anyone if the repository is public; this script grants no licence for them.');
  if (dry) { console.log('DRY RUN: nothing was pushed or created.'); cleanup(); return 0; }
  if (!flags.yes) { const a = await ask('Type yes to push and publish this, anything else cancels: '); if (a.toLowerCase() !== 'yes') { console.error('Cancelled. Nothing was changed.'); cleanup(); process.exit(7); } }
  if (!flags['no-push-source']) {
    for (const rel of files) { const to = path.join(tmp, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), to); }
    git(['add', '-A']);
    const changed = git(['status', '--porcelain']);
    if (changed) { git(['-c', 'user.name=' + (env.GIT_AUTHOR_NAME || 'Whiteboard publisher'), '-c', 'user.email=' + (env.GIT_AUTHOR_EMAIL || 'noreply@users.noreply.github.com'), 'commit', '--quiet', '-m', 'Whiteboard ' + pkg.version]); const pr = run('git', cred.concat(['push', '--quiet', 'origin', 'HEAD:' + branch]), { cwd: tmp }); if (pr.status !== 0) { console.error('git push was refused (the repository changed meanwhile, or you have no write access). Nothing was forced and no Release was created.\n' + (pr.stderr || '')); cleanup(); process.exit(5); } console.log('Source pushed to ' + branch + '.'); } else console.log('Source in the repository is already identical; no commit.');
    target = git(['rev-parse', 'HEAD']);
  }
  const args = ['release', 'create', tag, setup, zipPath, ...ghRepoFlag, '--title', 'Whiteboard ' + pkg.version, '--notes', flags.notes || 'Whiteboard ' + pkg.version + '. Download the Setup file and run it; installed copies of the app offer this update themselves. The installer is not code-signed, so Windows shows an unknown publisher.'];
  if (target) args.push('--target', target);
  const r = run('gh', args, { stdio: ['ignore', 'pipe', 'inherit'] });
  if (r.status !== 0) { console.error('gh release create failed.' + (target ? ' The source was already pushed; run the same command again to retry just the Release.' : '')); cleanup(); process.exit(6); }
  console.log('Release created: ' + r.stdout.trim());
  cleanup(); return 0;
}
if (require.main === module) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { parseRepo, listSource, parseArgs, main };
