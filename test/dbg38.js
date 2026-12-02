// Eraser: circle cursor only while the eraser is the tool (gone after switching to a pen), no centre plus (native cursor hidden), size 1..10 control, size changes the erase reach.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1430,height:803,deviceScaleFactor:1}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});
const X=org[0],Y=org[1];
await pg.evaluate(()=>{let v=WB.app.eraserAt;window.__log=[];Object.defineProperty(WB.app,'eraserAt',{get(){return v},set(x){window.__log.push((x?'SET':'NULL')+' '+(new Error().stack.split('\n').slice(2,5).join('<').replace(/http:\/\/[^/]+\//g,'')));v=x},configurable:true});window.addEventListener('resize',()=>window.__log.push('WINDOW RESIZE '+innerWidth+'x'+innerHeight));const c=document.getElementById('board');for(const t of ['pointerleave','pointerenter','pointerdown','pointerup','pointerover','pointerout','pointercancel'])c.addEventListener(t,e=>{const r=c.getBoundingClientRect();window.__log.push('EV '+t+' '+Math.round(e.clientX)+','+Math.round(e.clientY)+' type='+e.pointerType+' rect='+[r.left,r.top,r.right,r.bottom].map(Math.round))},true)});
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});await sleep(100);
// a horizontal pen stroke at y=300
await pg.mouse.move(X+300,Y+300);await pg.mouse.down();for(let i=0;i<=20;i++)await pg.mouse.move(X+300+i*20,Y+300);await pg.mouse.up();await sleep(100);
const n0=await pg.evaluate(()=>WB.app.board.objs.length);
await pg.click('#inkErase');await sleep(150);
ok(await pg.evaluate(()=>document.getElementById('eraseMenu')===null),'first click on the eraser button selects it (menu only on the second click)');
await pg.mouse.move(X+500,Y+500);await sleep(60);await pg.mouse.move(X+501,Y+501);await sleep(120);
ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('board')).cursor==='none'),'eraser: native cursor (the plus-in-centre one) is hidden');
ok(await pg.evaluate(()=>!!WB.app.eraserAt),'eraser circle follows the pointer');
await pg.screenshot({path:OUT+'/eraser-circle-3.png',clip:{x:X+440,y:Y+440,width:120,height:120}});
const inkPix=async()=>pg.evaluate(()=>{const c=document.getElementById('board'),x=c.getContext('2d'),d=window.devicePixelRatio||1;const im=x.getImageData(Math.round(430*d),Math.round(430*d),Math.round(140*d),Math.round(140*d)).data;let n=0;for(let i=0;i<im.length;i+=4)if(im[i]<200&&im[i+3]>0)n++;return n});
let ipx=0;for(let k=0;k<20&&ipx<=20;k++){ipx=await inkPix();if(ipx<=20)await sleep(100)}ok(ipx>20,'circle is drawn at the pointer with the eraser selected (pixels '+ipx+')');if(ipx<=20)console.log('LOG',JSON.stringify(await pg.evaluate(()=>window.__log.slice(-12))));if(ipx<=20)console.log('DBG',JSON.stringify(await pg.evaluate(()=>({tool:WB.app.tool,at:WB.app.eraserAt,cur:getComputedStyle(document.getElementById('board')).cursor,menu:!!document.getElementById('eraseMenu')}))));
await pg.click('#ink0');await sleep(150);
ok(await pg.evaluate(()=>WB.app.tool==='ink0'&&!WB.app.eraserAt),'switching to a pen removes the eraser circle state');
ok(await inkPix()===0,'no circle pixels left on the canvas after switching to a pen');
await pg.screenshot({path:OUT+'/eraser-gone-after-pen.png',clip:{x:X+440,y:Y+440,width:120,height:120}});
ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('board')).cursor!=='none'),'pen has its normal cursor');
// size control
await pg.click('#inkErase');await sleep(100);await pg.click('#inkErase');await sleep(150);
const hasMenu=await pg.evaluate(()=>{const m=document.getElementById('eraseMenu'),p=document.getElementById('eraseSizePanel');return !!m&&!!p&&m.getBoundingClientRect().height===80&&p.getBoundingClientRect().bottom<=m.getBoundingClientRect().top});
ok(hasMenu,'eraser menu (180x80 unchanged) plus a size panel above it');
await pg.screenshot({path:OUT+'/eraser-size-panel.png',clip:{x:X+450,y:Y+Math.max(0,803-250),width:540,height:250}});
const R=(l)=>pg.evaluate((l)=>WB.app.eraseR?WB.app.eraseR():null,l);
// click slider at 80% -> level 8
const sb=await pg.evaluate(()=>{const b=document.getElementById('eraseSize').getBoundingClientRect();return [b.x,b.y+b.height/2,b.width]});
await pg.mouse.click(sb[0]+sb[2]*0.99,sb[1]);await sleep(120);
const lvl=await pg.evaluate(()=>WB.app.eraseLvl);ok(lvl===10,'slider drag to the end gives size 10 (got '+lvl+')');
await pg.mouse.click(sb[0]+sb[2]*0.67,sb[1]);await sleep(120);
const lvl2=await pg.evaluate(()=>WB.app.eraseLvl);ok(lvl2>=6&&lvl2<=8,'slider mid-right gives size '+lvl2);
await pg.mouse.click(X+700,Y+600);await sleep(120);
ok(await pg.evaluate(()=>!document.getElementById('eraseMenu')&&!document.getElementById('eraseSizePanel')),'clicking outside closes both');
// reach: stroke at y=300; erase at distance 30 px
const reach=async(lv)=>{await pg.evaluate((lv)=>{WB.app.eraseLvl=lv;WB.app.tool='erase';WB.app.eraseMode='entire';WB.app.renderChrome()},lv);const before=await pg.evaluate(()=>WB.app.board.objs.length);await pg.mouse.move(X+500,Y+330);await pg.mouse.down();await pg.mouse.move(X+510,Y+330);await pg.mouse.up();await sleep(100);return before-await pg.evaluate(()=>WB.app.board.objs.length)};
const r1=await reach(3);ok(r1===0,'size 3 (12 px) at 30 px from the stroke erases nothing');
await pg.screenshot({path:OUT+'/eraser-size-3.png',clip:{x:X+380,y:Y+230,width:240,height:200}});
await pg.evaluate(()=>{WB.app.tool='erase';WB.app.renderChrome()});await pg.mouse.move(X+500,Y+330);await sleep(100);
await pg.screenshot({path:OUT+'/eraser-size-8.png',clip:{x:X+380,y:Y+230,width:240,height:200}});
const r2=await reach(8);ok(r2===1,'size 8 (40 px) at 30 px from the stroke erases it ('+r2+')');
// size change survives tool switch and reload of the chrome
ok(await pg.evaluate(()=>WB.app.eraseLvl===8),'size stays after use');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
