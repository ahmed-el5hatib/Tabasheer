// Single-build regression: one app, one installer path, pinned NSIS check, lockfile matches package.json (regression, not parity)
const fs=require('fs'),path=require('path');let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const root=path.join(__dirname,'..'),rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const pkg=JSON.parse(rd('package.json')),lock=JSON.parse(rd('package-lock.json')),bat=rd('build.bat'),bi=rd('scripts/build-installer.js'),main=rd('main.js');
ok(/setName\('Whiteboard'\)/.test(main)&&/Whiteboard Faithful/.test(main)&&/setPath\('userData'/.test(main),'main.js names the app Whiteboard and keeps the earlier test build data folder if present');
ok(!/portable|faithful|enhanced/i.test(bat)&&/build-installer\.js/.test(bat)&&bat.includes(pkg.version),'build.bat builds one installer for the package version');
const nsi=rd('installer/whiteboard.nsi');
ok(/!ifndef VER[\s\S]{0,60}!define VER/.test(nsi)&&/-DVER=' \+ ver/.test(bi),'the installer takes its version from package.json instead of a hardcoded string');
ok(/VIProductVersion "\$\{VER\}/.test(nsi),'the installer file version follows the same value');
ok(pkg.scripts.dist==='node scripts/build-installer.js'&&!pkg.build.nsis&&pkg.build.win.target[0].target==='dir','npm run dist uses the pinned custom NSIS path, not electron-builder NSIS');
ok(/3\.13/.test(bi)&&/CVE-2023-37378/.test(bi),'build-installer refuses NSIS older than 3.13');
ok(!/shell\s*:/.test(bi)&&/process\.execPath/.test(bi)&&/'-DSRC=' \+ path\.join/.test(bi),'build-installer passes arguments without a shell (paths with spaces)');
ok(Object.entries(pkg.devDependencies).every(([k,v])=>/^\d/.test(v)&&lock.packages['node_modules/'+k]&&lock.packages['node_modules/'+k].version===v),'devDependencies are exact and match package-lock.json');
ok(lock.version===pkg.version&&/WB_EDITION = 'faithful'/.test(rd('src/edition.js')),'lockfile version matches and the inert edition flag is the default');
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
