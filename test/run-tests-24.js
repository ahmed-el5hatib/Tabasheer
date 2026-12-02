// Synthetic-event checks only (puppeteer mouse + dispatched WheelEvents). NOT physical trackpad/Windows validation.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
const r=await ev(()=>{const c=document.getElementById('board').getBoundingClientRect();const S=WB.app;S.setTool('select');S.board.view={x:0,y:0,z:1};S.addObjs([{id:'z',t:'shape',kind:'rect',x:0,y:0,w:160,h:100,fill:'#99c9ef'}]);S.render();return {x:c.x,y:c.y}});
const view=()=>ev(()=>({...WB.app.board.view}));const objx=()=>ev(()=>WB.app.board.objs.find(o=>o.t==='shape').x);
const wheel=(dx,dy)=>ev((dx,dy)=>{document.getElementById('board').dispatchEvent(new WheelEvent('wheel',{deltaX:dx,deltaY:dy,clientX:600,clientY:360,bubbles:true,cancelable:true}))},dx,dy);
// Select stays active during a two-finger pan
const v0=await view();await wheel(24,36);await sleep(80);const v1=await view();const tool=await ev(()=>WB.app.tool);
ok(tool==='select'&&Math.abs(v1.x-(v0.x-24))<0.01&&v1.z===v0.z,'two-finger pan moves the board and Select stays the active tool, zoom unchanged (synthetic wheel)');
// object select and drag still work after panning
const b=await ev(()=>{const o=WB.app.board.objs.find(o=>o.t==='shape'),v=WB.app.board.view;return {x:(o.x+o.w/2)*v.z+v.x,y:(o.y+o.h/2)*v.z+v.y}});
const x0=await objx();await pg.mouse.move(r.x+b.x,r.y+b.y);await pg.mouse.down();await pg.mouse.move(r.x+b.x+50,r.y+b.y+20,{steps:5});await pg.mouse.up();await sleep(100);
ok(Math.abs((await objx())-x0-50)<2,'after a pan, dragging the object in Select still moves it by the drag distance');
// Space+drag in pen mode pans without ink
await ev(()=>WB.app.setTool('ink'));const n0=await ev(()=>WB.app.board.objs.length);const v2=await view();
await pg.keyboard.down('Space');await pg.mouse.move(r.x+400,r.y+300);await pg.mouse.down();await pg.mouse.move(r.x+460,r.y+330,{steps:6});await pg.mouse.up();await pg.keyboard.up('Space');await sleep(150);
const v3=await view(),n1=await ev(()=>WB.app.board.objs.length),t2=await ev(()=>WB.app.tool);
ok(n1===n0&&Math.abs(v3.x-v2.x-60)<2&&Math.abs(v3.y-v2.y-30)<2&&String(t2).startsWith('ink'),'Space+drag in pen mode pans (60,30), adds no stroke, pen stays active (synthetic events)');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
