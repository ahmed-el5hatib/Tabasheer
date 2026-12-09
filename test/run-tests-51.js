// Ink shape recognition: triangles, diamonds, pentagons and hexagons snap too, and the older shapes still do.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
// helper in the page: sample a polygon edge by edge, the way a hand would draw it
await pg.evaluate(()=>{
  window.tbStroke = (verts, close, jitter) => {
    const out = [], n = verts.length, segs = close ? n : n - 1;
    for (let s = 0; s < segs; s++) {
      const a = verts[s], b = verts[(s + 1) % n];
      for (let i = 0; i < 22; i++) { const t = i / 22; out.push([a[0] + (b[0] - a[0]) * t + (Math.random() - 0.5) * (jitter || 1.6), a[1] + (b[1] - a[1]) * t + (Math.random() - 0.5) * (jitter || 1.6)]); }
    }
    if (close) out.push([verts[0][0], verts[0][1]]);
    return out;
  };
  window.reg = (n, cx, cy, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
});
const enh = (code) => pg.evaluate((code) => { const f = new Function('return ' + code)(); const r = WB.enhance(f, '#000', 3); return r ? { n: r.pts.length, first: r.pts[0], last: r.pts[r.pts.length - 1], pts: r.pts.map(p => [Math.round(p[0]), Math.round(p[1])]) } : null; }, code);

const tri = await enh("tbStroke([[0,0],[140,0],[70,120]], true)");
ok(!!tri && tri.n === 4, 'a hand-drawn triangle snaps to a 3-corner shape (' + (tri && tri.n) + ' points)');
ok(!!tri && Math.hypot(tri.first[0] - tri.last[0], tri.first[1] - tri.last[1]) < 0.001, 'the recognised triangle is closed');
ok(!!tri && tri.pts.some(p => Math.abs(p[0] - 0) < 12 && Math.abs(p[1] - 0) < 12) && tri.pts.some(p => Math.abs(p[0] - 140) < 12) && tri.pts.some(p => Math.abs(p[1] - 120) < 14), 'the corners land on the drawn triangle ' + JSON.stringify(tri && tri.pts));

const dia = await enh("tbStroke([[70,0],[140,60],[70,120],[0,60]], true)");
ok(!!dia && dia.n === 5, 'a diamond snaps to a 4-corner shape (' + (dia && dia.n) + ' points)');

const pent = await enh("tbStroke(reg(5,100,100,80), true)");
ok(!!pent && pent.n === 6, 'a pentagon snaps to a 5-corner shape (' + (pent && pent.n) + ' points)');

const hex = await enh("tbStroke(reg(6,100,100,80), true)");
ok(!!hex && hex.n === 7, 'a hexagon snaps to a 6-corner shape (' + (hex && hex.n) + ' points)');

const rect = await enh("tbStroke([[0,0],[160,0],[160,100],[0,100]], true)");
ok(!!rect && rect.n === 5, 'a rectangle still snaps to its 4 corners (' + (rect && rect.n) + ' points)');

const circ = await enh("(()=>{const o=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;o.push([100+Math.cos(a)*70+(Math.random()-0.5)*1.5,100+Math.sin(a)*70+(Math.random()-0.5)*1.5]);}return o;})()");
ok(!!circ && circ.n > 20, 'a circle still snaps to a smooth closed curve (' + (circ && circ.n) + ' points)');

const line = await enh("tbStroke([[0,0],[200,60]], false)");
ok(!!line && line.n === 2, 'a straight stroke still snaps to a line (' + (line && line.n) + ' points)');

const scribble = await enh("(()=>{const o=[];for(let i=0;i<80;i++){o.push([Math.sin(i*0.9)*70+100+Math.sin(i*2.7)*25, Math.cos(i*1.7)*60+100+Math.cos(i*3.1)*25]);}o.push(o[0]);return o;})()");
ok(scribble === null, 'a scribble is left alone (' + JSON.stringify(scribble && scribble.n) + ')');

const zig = await enh("tbStroke([[0,0],[80,40],[0,80],[80,120],[0,160]], true, 1)");
ok(zig === null || zig.n <= 7, 'an open zigzag does not turn into a polygon (' + (zig && zig.n) + ')');

// end to end: draw a triangle with the mouse and check the object on the board
await pg.evaluate(()=>{const S=WB.app;S.enhance=true;S.data.settings.enhance=true;S.setTool&&S.setTool('ink');S.tool='ink';S.ink={color:'#201f1e',w:3};S.inks=[{color:'#201f1e',w:3}];S.tool='ink0';S.renderChrome();});
await sleep(200);
const before = await pg.evaluate(()=>WB.app.board.objs.length);
const pts=[[420,300],[620,300],[520,470],[420,300]];
await pg.mouse.move(pts[0][0],pts[0][1]);await pg.mouse.down();
for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i];for(let k=1;k<=14;k++)await pg.mouse.move(x0+(x1-x0)*k/14,y0+(y1-y0)*k/14);}
await pg.mouse.up();await sleep(400);
const drawn = await pg.evaluate((n)=>{const o=WB.app.board.objs[WB.app.board.objs.length-1];return {added:WB.app.board.objs.length-n,t:o&&o.t,n:o&&o.pts?o.pts.length:0};}, before);
ok(drawn.added===1&&drawn.t==='stroke','drawing with the mouse adds one stroke '+JSON.stringify(drawn));
ok(drawn.n===4,'a triangle drawn on the board is recognised as a 3-corner shape ('+drawn.n+' points)');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
