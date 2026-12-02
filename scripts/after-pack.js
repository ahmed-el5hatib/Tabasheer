// Build-time step: gives Whiteboard.exe our own icon and version text (instead of Electron's), using the pure-JS "resedit"
// package. Works on Windows and Linux, needs no Wine and no admin rights. Runs automatically from electron-builder (afterPack).
const fs = require('fs'), path = require('path');
const R = require('resedit');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const exePath = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const exe = R.NtExecutable.from(fs.readFileSync(exePath));
  const res = R.NtExecutableResource.from(exe);
  const ico = R.Data.IconFile.from(fs.readFileSync(path.join(ctx.packager.projectDir, 'build', 'icon.ico')));
  const grp = res.entries.find(e => e.type === 14);
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, grp ? grp.id : 1, grp ? grp.lang : 1033, ico.icons.map(i => i.data));
  const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0];
  const lang = vi.getAllLanguagesForStringValues()[0];
  const ver = require('../package.json').version, vp = ver.split('.').map(Number); vi.setFileVersion(vp[0], vp[1], vp[2], 0, lang.lang); vi.setProductVersion(vp[0], vp[1], vp[2], 0, lang.lang);
  vi.setStringValues(lang, { FileVersion: ver, ProductVersion: ver, CompanyName: '', FileDescription: 'Whiteboard', InternalName: 'Whiteboard', OriginalFilename: 'Whiteboard.exe', ProductName: 'Whiteboard', LegalCopyright: 'Personal project. Includes Electron (MIT) and PDF.js (Apache-2.0); see THIRD_PARTY_NOTICES.txt' });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('  • after-pack: icon and version info set on ' + path.basename(exePath));
};
