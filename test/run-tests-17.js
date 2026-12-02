// Partial-stroke eraser: surviving segments, removed gap, undo/redo, reload persistence, PNG export (regression tests, not parity)
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8500+Math.floor(Math.random()*100));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:672}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
await ev(()=>{const A=WB.app;A.board.view={x:0,y:0,z:1};const pts=[];for(let x=100;x<=500;x+=20)pts.push([x,300,0.5]);A.board.objs.push({id:WB.uid(),t:'stroke',pts,color:'#000000',w:4,alpha:100});A.commit&&A.commit();A.render();});
const segs=()=>ev(()=>WB.app.board.objs.filter(o=>o.t==='stroke').map(o=>({n:o.pts.length,x0:Math.min(...o.pts.map(p=>p[0])),x1:Math.max(...o.pts.map(p=>p[0])),w:o.w,c:o.color})).sort((a,b)=>a.x0-b.x0));
const r=await ev(()=>{const c=document.getElementById('board').getBoundingClientRect();return {x:c.x,y:c.y}});
await pg.click('#tInk');await sleep(100);await pg.click('#inkErase');await sleep(100);
await pg.mouse.move(r.x+300,r.y+292);await pg.mouse.down();await pg.mouse.move(r.x+300,r.y+308,{steps:4});await pg.mouse.up();await sleep(200);
const s=await segs();
// eraser radius 12 + half stroke width 2 = 14 around x=300: removed span is (286,314)
ok(s.length===2,'two surviving segments '+JSON.stringify(s));
ok(s[0]&&s[0].x0===100&&s[0].x1<=286.01&&s[0].x1>=270,'left segment keeps 100..~286 (x1='+(s[0]&&s[0].x1)+')');
ok(s[1]&&s[1].x1===500&&s[1].x0>=313.99&&s[1].x0<=330,'right segment keeps ~314..500 (x0='+(s[1]&&s[1].x0)+')');
ok(s.every(x=>x.w===4&&x.c==='#000000'),'pieces keep colour and width');
const hit=await ev(()=>WB.app.board.objs.some(o=>o.pts.some(p=>Math.abs(p[0]-300)<13)));
ok(!hit,'no point remains inside the erased span');
const png=()=>ev(async()=>{await new Promise(r=>setTimeout(r,400));const c=WB.renderBoard(WB.app.board,1200,600,20);const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const cols=new Array(c.width).fill(0);for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i+3]>60&&d[i]<80)cols[x]++}let runs=0,inRun=false;for(const v of cols){if(v>0&&!inRun){runs++;inRun=true}else if(v===0&&inRun)inRun=false}return {w:c.width,runs}});
const p=await png();ok(p.runs===2,'PNG export shows two separate ink runs (gap present) '+JSON.stringify(p));
await pg.click('#inkClose');await sleep(100);await pg.click('#bUndo');await sleep(150);
const u=await segs();ok(u.length===1&&u[0].x0===100&&u[0].x1===500&&u[0].n===21,'undo restores the original single 21-point stroke '+JSON.stringify(u));
const pu=await png();ok(pu.runs===1,'PNG export after undo is one continuous run');
await ev(()=>WB.app.redo());await sleep(150);
const rd=await segs();ok(rd.length===2,'redo re-applies the erase (2 segments)');
await sleep(900);await pg.reload();await pg.waitForSelector('body[data-ready]');await sleep(500);
const cards=await pg.$$('.card');if(cards.length){await cards[0].click();await pg.waitForSelector('#board');await sleep(500);}
const rl=await segs();ok(rl.length===2&&rl[0].x1<=286.01&&rl[1].x0>=313.99,'erased gap persists across reload');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close&&srv.close();process.exit(fail?1:0)})().catch(e=>{console.error('CRASH',e.message);process.exit(1)});
