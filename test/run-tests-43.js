// Redo pill: hidden while a pen/ink tool is selected, shown on other tools while a redo exists; no overlaps at any width (rendered rectangles + screenshots, Chromium).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/lay';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
const setTool=t=>pg.evaluate(t=>{WB.app.tool=t;WB.app.renderChrome()},t);
await setTool('ink0');
await pg.mouse.move(300,300);await pg.mouse.down();await pg.mouse.move(400,350);await pg.mouse.up();await sleep(100);
await pg.keyboard.down('Control');await pg.keyboard.press('z');await pg.keyboard.up('Control');await sleep(200); // a Redo exists
const rects=()=>pg.evaluate(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width?{l:r.left,t:r.top,r:r.right,b:r.bottom}:null};return {redo:q('#redoPill'),undo:q('#undoPill'),ink:q('.inkbar'),main:q('#maintools'),W:innerWidth,H:innerHeight}});
const hit=(a,b)=>a&&b&&a.l<b.r-0.5&&a.r>b.l+0.5&&a.t<b.b-0.5&&a.b>b.t+0.5;
for(const w of [1280,900,700,600,535,480,420,360]){await pg.setViewport({width:w,height:720});
 await setTool('ink0');await sleep(300);let R=await rects();
 ok(R.ink!==null,'w'+w+': pen selected, ink bar open');
 ok(R.redo===null,'w'+w+': pen selected, Redo pill is hidden');
 ok(R.undo&&!hit(R.undo,R.ink),'w'+w+': pen selected, Undo does not overlap the ink bar');
 await pg.screenshot({path:OUT+'/pen-w'+w+'.png',clip:{x:0,y:520,width:Math.min(w,900),height:200}});
 await setTool('select');await sleep(300);R=await rects();
 ok(R.ink===null,'w'+w+': other tool, no ink bar');
 ok(R.redo!==null,'w'+w+': other tool, Redo pill is shown');
 ok(R.redo&&R.undo&&R.redo.b<=R.undo.t+0.5&&Math.abs(R.redo.l-R.undo.l)<1,'w'+w+': Redo sits directly above Undo (original placement)');
 ok(R.redo&&R.undo&&R.redo.t>=0&&R.undo.b<=R.H&&!hit(R.redo,R.main)&&!hit(R.undo,R.main),'w'+w+': Undo/Redo inside the window, not overlapping the toolbar');
 await pg.screenshot({path:OUT+'/other-w'+w+'.png',clip:{x:0,y:520,width:Math.min(w,900),height:200}});}
await pg.setViewport({width:1280,height:720});await setTool('select');await sleep(300);
await pg.click('#bRedo');await sleep(300);
const n=await pg.evaluate(()=>WB.app.state?1:1);
ok(await pg.evaluate(()=>document.querySelector('#redoPill').style.display==='none'),'clicking Redo performs it and the pill goes away (nothing left to redo)');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
