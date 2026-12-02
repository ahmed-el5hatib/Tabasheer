const S = require('../src/slides.js'); let ok = 0, bad = 0; const t = (n, c) => { if (c) ok++; else { bad++; console.log('FAIL', n); } };
const f = { x: 100, y: 50, w: 960, h: 540 }; const c = S.cameraFor(f, 1920, 1080, 0);
t('fit scale', Math.abs(c.z - 2) < 1e-9); t('left edge', Math.abs(f.x * c.z + c.x) < 1e-9); t('centred', Math.abs((f.x + f.w / 2) * c.z + c.x - 960) < 1e-9 && Math.abs((f.y + f.h / 2) * c.z + c.y - 540) < 1e-9);
const a = { x: 0, y: 0, z: 1 }, b = S.cameraFor(f, 1920, 1080, 0.04); const m0 = S.lerpCam(a, b, 0, 1920, 1080), m1 = S.lerpCam(a, b, 1, 1920, 1080); t('t0', Math.abs(m0.z - 1) < 1e-9 && Math.abs(m0.x) < 1e-6); t('t1', Math.abs(m1.z - b.z) < 1e-9 && Math.abs(m1.x - b.x) < 1e-6 && Math.abs(m1.y - b.y) < 1e-6);
const mid = S.lerpCam(a, b, 0.5, 1920, 1080); t('mid zoom between', mid.z > 1 && mid.z < b.z);
t('ease', S.ease(0) === 0 && S.ease(1) === 1 && S.ease(0.5) === 0.5); const nf = S.newFrame([], { x: 0, y: 0 }); t('16:9', nf.w / nf.h > 1.77 && nf.w / nf.h < 1.78);
console.log('slides tests: ' + ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
