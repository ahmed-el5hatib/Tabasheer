// User-requested behaviours (2026-11-25 08:33): alignment guides while moving, trackpad pan vs zoom, Space+drag pan, single-press tool activation. Chosen behaviour, not measured on the original.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
const r=await ev(()=>{const c=document.getElementById('board').getBoundingClientRect();return {x:c.x,y:c.y}});
const wheel=(dx,dy,ctrl)=>ev((dx,dy,ctrl)=>{document.getElementById('board').dispatchEvent(new WheelEvent('wheel',{deltaX:dx,deltaY:dy,ctrlKey:ctrl,clientX:600,clientY:360,bubbles:true,cancelable:true}))},dx,dy,ctrl);
const view=()=>ev(()=>({...WB.app.board.view}));
// tool activation: one press switches once
await pg.mouse.click(r.x+0,r.y+0);
const inkBefore=await ev(()=>WB.app.tool||WB.app.S&&WB.app.S.tool);
await pg.click('#tInk');await sleep(150);
const t1=await ev(()=>document.querySelector('#tInk').classList.contains('on'));ok(t1,'one press on the pen button activates ink mode (no double toggle)');
await pg.click('#tSelect');await sleep(100);
const t2=await ev(()=>document.querySelector('#tSelect').classList.contains('on')&&!document.querySelector('#tInk').classList.contains('on'));ok(t2,'one press on Select returns to select');
// trackpad pan
let v0=await view();await wheel(30,45,false);await sleep(60);let v1=await view();
ok(Math.abs(v1.x-(v0.x-30))<0.01&&Math.abs(v1.y-(v0.y-45))<0.01&&v1.z===v0.z,'two-finger scroll (small deltas) pans the board and keeps the zoom');
await sleep(500);await wheel(0,-100,false);await sleep(60);let v1b=await view();ok(v1b.z===v1.z&&v1b.y===v1.y+100,'by default even a large whole-number wheel event (like some trackpads send) pans and never zooms');
await sleep(500);await ev(()=>{WB.app.data.settings.wheelZoom=true});await wheel(0,-100,false);await sleep(60);let v2=await view();ok(v2.z>v1.z,'with the Mouse wheel zooms setting on, a notch zooms in');await ev(()=>{WB.app.data.settings.wheelZoom=false});
await wheel(0,-8,true);await sleep(60);let v3=await view();ok(v3.z>v2.z,'pinch (ctrl+wheel) zooms in');
// shapes and alignment guides
await ev(()=>{const v=WB.app.board.view;v.x=0;v.y=0;v.z=1});
const shape=async(k,x,y)=>{await pg.click('#tShape');await sleep(200);await pg.click('[data-shape='+k+']');await sleep(100);await pg.mouse.click(r.x+x,r.y+y);await sleep(200)};
await shape('rect',300,200);await shape('rect',700,330);
await pg.click('#tSelect');await sleep(100);
const rects=()=>ev(()=>WB.app.board.objs.filter(x=>x.t==='shape').map(o=>({x:o.x,y:o.y,w:o.w,h:o.h})));
let R=await rects();const A=R[0],B=R[1];
// drag B so its top is 3px below A's top: should snap to equal tops, guide visible during the drag
const bx=B.x+B.w/2,by=B.y+B.h/2;const dy=(A.y-B.y)+3;
await pg.mouse.move(r.x+bx,r.y+by);await pg.mouse.down();await pg.mouse.move(r.x+bx+40,r.y+by+dy/2,{steps:4});await pg.mouse.move(r.x+bx+80,r.y+by+dy,{steps:4});await sleep(100);
const g=await ev(()=>WB.app.guides?WB.app.guides.length:0);const S=await ev(()=>WB.app.S?1:0);
const live=await rects();const gd=await ev(()=>!!(window.WB&&WB.app&&WB.app.guides));
ok(Math.abs(live[1].y-A.y)<0.01,'moved shape snaps its top edge to the other shape ('+live[1].y.toFixed(2)+' vs '+A.y.toFixed(2)+')');
ok(g>0,'a guide line is active during the drag');
await pg.mouse.up();await sleep(100);
ok(await ev(()=>!WB.app.guides),'guides disappear when the drag ends');
// Alt disables snapping
await pg.keyboard.down('Alt');await pg.mouse.move(r.x+bx+80,r.y+by+dy);await pg.mouse.down();await pg.mouse.move(r.x+bx+90,r.y+by+dy+25,{steps:3});await pg.mouse.move(r.x+bx+90,r.y+by+dy+3,{steps:3});await sleep(60);
const live2=await rects();await pg.mouse.up();await pg.keyboard.up('Alt');await sleep(100);
ok(Math.abs(live2[1].y-A.y)>1,'holding Alt moves freely without snapping');
// undo restores position before the last committed move
// Space + drag pans while Select is active
await ev(()=>{const v=WB.app.board.view;v.x=0;v.y=0});
await pg.keyboard.down('Space');await pg.mouse.move(r.x+900,r.y+600);await pg.mouse.down();await pg.mouse.move(r.x+960,r.y+640,{steps:4});await pg.mouse.up();await pg.keyboard.up('Space');await sleep(100);
const v4=await view();ok(Math.abs(v4.x-60)<1&&Math.abs(v4.y-40)<1,'holding Space and dragging pans the board in Select mode ('+v4.x+','+v4.y+')');
const sel=await ev(()=>WB.app.sel.length);
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close&&srv.close();process.exit(fail?1:0)})();
