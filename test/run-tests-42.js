// Stale finger: a touch whose up/cancel event never arrived must not block the next single finger from drawing. Synthetic PointerEvents.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});
const ev=(type,id,x,y,prim)=>pg.evaluate(([type,id,x,y,prim])=>{const c=document.getElementById('board');const t=type==='pointerdown'?c:window;(type==='pointerdown'?c:c).dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:prim,clientX:x,clientY:y,bubbles:true,cancelable:true,buttons:type==='pointerup'?0:1,button:0,width:2,height:2,pressure:.5}))},[type,id,x,y,prim]);
const n=()=>pg.evaluate(()=>WB.app.board.objs.length);
// clean single finger
await ev('pointerdown',1,300,300,true);for(let i=1;i<8;i++)await ev('pointermove',1,300+i*20,300+i*3,true);await ev('pointerup',1,440,321,true);await sleep(100);
ok(await n()===1,'clean one-finger stroke draws');
// finger 2 goes down and its up is lost; then a new finger (primary) draws
await ev('pointerdown',2,100,500,true);await ev('pointermove',2,110,500,true);
await ev('pointerdown',3,600,300,true);for(let i=1;i<8;i++)await ev('pointermove',3,600+i*20,300+i*3,true);await ev('pointerup',3,740,321,true);await sleep(100);
const a=await pg.evaluate(()=>({n:WB.app.board.objs.length,ti:WB.app.touchInfo()}));console.log(JSON.stringify(a));
ok(a.n>=2,'after a finger whose up event was lost, the next single finger still draws (objects '+a.n+')');

// real two-finger sequencing: primary + non-primary lock the gesture; lift/re-enter keeps it; after all up one finger draws again
await ev('pointerdown',10,300,500,true);await ev('pointerdown',11,400,500,false);let s1=await pg.evaluate(()=>WB.app.touchInfo());ok(s1.lock&&s1.n===2,'second (non-primary) finger locks the gesture');
await ev('pointerup',10,300,500,true);await ev('pointerdown',12,300,500,false);let s2=await pg.evaluate(()=>WB.app.touchInfo());ok(s2.lock&&s2.n===2,'lift and re-enter of a finger keeps the gesture (no stale reset by non-primary)');
await ev('pointerup',11,400,500,false);await ev('pointerup',12,300,500,false);await sleep(50);let s3=await pg.evaluate(()=>WB.app.touchInfo());ok(!s3.lock&&s3.n===0,'all fingers up: gesture state clear');
const before=await n();await ev('pointerdown',13,200,200,true);for(let i=1;i<8;i++)await ev('pointermove',13,200+i*20,200,true);await ev('pointerup',13,340,200,true);await sleep(100);ok(await n()===before+1,'one finger draws again after a gesture');
// pen is drawing, palm touch is ignored and a new pen stroke still works
await pg.evaluate(()=>{const c=document.getElementById('board');c.dispatchEvent(new PointerEvent('pointerdown',{pointerId:50,pointerType:'pen',isPrimary:true,clientX:700,clientY:500,bubbles:true,cancelable:true,buttons:1,button:0,pressure:.5}))});
await ev('pointerdown',14,900,600,true);const s4=await pg.evaluate(()=>WB.app.touchInfo());ok(s4.ignored>=1||!s4.lock,'palm while pen is down does not start a gesture (ignored '+s4.ignored+', lock '+s4.lock+')');
await pg.evaluate(()=>{const c=document.getElementById('board');c.dispatchEvent(new PointerEvent('pointerup',{pointerId:50,pointerType:'pen',isPrimary:true,clientX:700,clientY:500,bubbles:true,cancelable:true,buttons:0,button:0}))});await ev('pointerup',14,900,600,true);
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
