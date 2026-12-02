// Touchscreen pinch zoom (+ pan in the same gesture) and gesture conflicts. Synthetic touch/pen via DevTools (NOT a physical touchscreen).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720,hasTouch:true}});
const pg=await br.newPage();const cdp=await pg.createCDPSession();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
const T=async(type,pts)=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p[0],y:p[1],id:p[2]===undefined?i:p[2]}))});await sleep(40)};
const st=()=>pg.evaluate(()=>{const S=WB.app;return {n:S.board.objs.length,vx:S.board.view.x,vy:S.board.view.y,z:S.board.view.z,live:!!S.live,sel:S.sel.length,tool:S.tool,ti:S.touchInfo()}});
const reset=()=>pg.evaluate(()=>{const S=WB.app;S.board.view={z:1,x:0,y:0};S.board.objs=[];S.sel=[];S.draw&&S.draw()});
const rect=()=>pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return {l:r.left,t:r.top}});
// pinch: fingers start at distance d0 around (cx,cy), end at d1, moving the centre by (dx,dy), in steps
async function pinch(cx,cy,d0,d1,dx=0,dy=0,steps=10){await T('touchStart',[[cx-d0/2,cy,0],[cx+d0/2,cy,1]]);for(let i=1;i<=steps;i++){const f=i/steps,d=d0+(d1-d0)*f;await T('touchMove',[[cx+dx*f-d/2,cy+dy*f,0],[cx+dx*f+d/2,cy+dy*f,1]])}await T('touchEnd',[])}
// world point under a screen point
const under=(sx,sy)=>pg.evaluate(([sx,sy])=>{const r=document.getElementById('board').getBoundingClientRect(),v=WB.app.board.view;return [(sx-r.left-v.x)/v.z,(sy-r.top-v.y)/v.z]},[sx,sy]);
// 1. pinch out doubles the zoom about the centre
await pg.click('#tSelect');await reset();let a=await st();let w0=await under(640,360);
await pinch(640,360,100,300);let b=await st();let w1=await under(640,360);
ok(b.z>1.5&&b.z<3.2,'pinch out zooms in (z '+a.z.toFixed(2)+' -> '+b.z.toFixed(2)+')');
ok(Math.hypot(w1[0]-w0[0],w1[1]-w0[1])<2,'board point under the fingers stays under them (drift '+Math.hypot(w1[0]-w0[0],w1[1]-w0[1]).toFixed(2)+'px)');
ok(b.n===0&&!b.live&&b.sel===0,'nothing drawn/selected');
await pg.screenshot({path:OUT+'/pinch-out.png'});
// 2. pinch in
a=await st();await pinch(640,360,300,100);b=await st();ok(b.z<a.z*0.7,'pinch in zooms out (z '+a.z.toFixed(2)+' -> '+b.z.toFixed(2)+')');
// 3. dead zone: plain two-finger pan with small spread jitter does not zoom
await reset();a=await st();await pinch(640,360,200,206,80,40);b=await st();
ok(Math.abs(b.z-1)<1e-9,'two-finger pan with 6px spread jitter does not zoom (z '+b.z+')');ok(Math.abs(b.vx-80-0)<4&&Math.abs(b.vy-40)<3,'... and it pans ('+b.vx.toFixed(1)+','+b.vy.toFixed(1)+' for 80,40)');
// 4. pinch + pan at once
await reset();w0=await under(600,300);await pinch(600,300,100,250,120,60);w1=await under(720,360);
ok(Math.hypot(w1[0]-w0[0],w1[1]-w0[1])<3,'pinch + drag in one gesture: the board point under the start centre follows the centre (drift '+Math.hypot(w1[0]-w0[0],w1[1]-w0[1]).toFixed(2)+'px)');
// 5. clamps
await reset();await pinch(640,360,40,1200,0,0,20);await pinch(640,360,40,1200,0,0,20);await pinch(640,360,40,1200,0,0,20);b=await st();ok(b.z<=5+1e-9&&b.z>4,'zoom clamped at 500% (z '+b.z.toFixed(3)+')');
for(let i=0;i<8;i++)await pinch(640,360,1200,40,0,0,20);b=await st();ok(b.z>=0.01-1e-9&&b.z<0.05,'zoom clamped at the minimum (z '+b.z.toFixed(3)+')');ok(isFinite(b.vx)&&isFinite(b.vy),'view stays finite');
// 6. third finger joins and leaves: no jump
await reset();await T('touchStart',[[540,360,0],[740,360,1]]);for(let i=1;i<=6;i++)await T('touchMove',[[540-i*10,360,0],[740+i*10,360,1]]);a=await st();
await T('touchStart',[[480,360,0],[800,360,1],[640,500,2]]);b=await st();ok(Math.abs(b.z-a.z)<1e-9&&Math.abs(b.vx-a.vx)<1e-9,'3rd finger landing: no jump');
await T('touchMove',[[480,360,0],[800,360,1],[640,505,2]]);let c=await st();ok(Math.abs(c.z-a.z)<0.05,'3rd finger wiggle barely changes zoom (z '+a.z.toFixed(3)+' -> '+c.z.toFixed(3)+')');
await T('touchEnd',[[640,505,2]]);let d=await st();ok(Math.abs(d.z-c.z)<1e-9&&Math.abs(d.vx-c.vx)<1e-9,'3rd finger lifting: no jump');
await T('touchEnd',[]);b=await st();ok(b.ti.n===0&&!b.ti.lock,'all fingers up: gesture state cleared');ok(b.n===0,'no marks');
// 7. lift to one finger then add another: re-based, no jump, 1 finger does nothing
await reset();await T('touchStart',[[540,360,0],[740,360,1]]);for(let i=1;i<=4;i++)await T('touchMove',[[540-i*10,360,0],[740+i*10,360,1]]);await T('touchEnd',[[740,360,1]]);a=await st();
for(let i=1;i<=4;i++)await T('touchMove',[[500-i*20,360+i*10,0]]);b=await st();ok(Math.abs(b.vx-a.vx)<1e-9&&Math.abs(b.z-a.z)<1e-9&&b.n===0,'one finger left of a gesture: board does not move, nothing drawn');
await T('touchStart',[[400,400,0],[600,400,2]]);c=await st();ok(Math.abs(c.z-a.z)<1e-9&&Math.abs(c.vx-a.vx)<1e-9,'finger re-added: no jump');await T('touchEnd',[]);
// 8. every tool: pinch zooms, nothing drawn/moved
for(const [sel,name] of [['#tSelect','select'],['#tPan','hand'],['#tInk','ink'],['#tNote','sticky'],['#tText','text'],['#tShape','shape']]){
  const ex=await pg.evaluate(s=>!!document.querySelector(s),sel);if(!ex){console.log('SKIP '+name);continue}
  await pg.click(sel);await sleep(150);await reset();await pinch(640,360,100,260);b=await st();ok(b.z>1.3&&b.n===0&&!b.live,name+' tool: pinch zooms, nothing created (z '+b.z.toFixed(2)+', objs '+b.n+')');}
for(const t of ['erase','lasso','laser']){await pg.evaluate(t=>{WB.app.tool=t;WB.app.renderChrome()},t);await reset();await pinch(640,360,100,260);b=await st();ok(b.z>1.3&&b.n===0,t+' tool: pinch zooms, nothing created (z '+b.z.toFixed(2)+')');}
// 9. eraser: pinch over objects must not erase them
await pg.click('#tSelect');await reset();await pg.evaluate(()=>{const S=WB.app;S.board.objs.push({id:WB.uid(),t:'shape',kind:'rect',x:500,y:300,w:300,h:120,color:'#e81123',fill:null,sw:3});S.tool='erase';S.renderChrome();S.draw&&S.draw()});
await pinch(650,360,100,260,30,10);b=await st();ok(b.n===1,'eraser tool: pinch across an object does not erase it');
// 9b. eraser: first finger already ERASED a stroke, second finger lands: stroke comes back, no history entry
await reset();await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});
await T('touchStart',[[300,500,0]]);for(let i=1;i<=12;i++)await T('touchMove',[[300+i*20,500+(i%3)*12,0]]);await T('touchEnd',[]);
await pg.evaluate(()=>{WB.app.tool='erase';WB.app.renderChrome()});const hl=()=>pg.evaluate(()=>WB.app.hist.length);const h0=await hl();const n0=(await st()).n;
await T('touchStart',[[300,500,0]]);for(let i=1;i<=12;i++)await T('touchMove',[[300+i*20,500+(i%3)*12,0]]);
const mid2=await st();
await T('touchStart',[[540,500,0],[640,520,1]]);for(let i=1;i<=5;i++)await T('touchMove',[[540-i*6,520,0],[640+i*6,520,1]]);await T('touchEnd',[]);await sleep(80);b=await st();
ok(n0===1&&mid2.n!==1,'sanity: one finger with the eraser really erased the stroke (objs '+n0+' -> '+mid2.n+')');
ok(b.n===1&&(await hl())===h0,'second finger landing restores what the eraser removed, no history entry (objs '+b.n+', hist '+h0+' -> '+(await hl())+')');
ok(b.z>1.05,'... and the two fingers then zoom (z '+b.z.toFixed(2)+')');
// 10. first finger already inking, second lands, pinch: stroke dropped
await pg.click('#tInk');await reset();await T('touchStart',[[300,400,0]]);await T('touchMove',[[330,410,0]]);await T('touchMove',[[360,420,0]]);
await T('touchStart',[[360,420,0],[460,420,1]]);for(let i=1;i<=8;i++)await T('touchMove',[[360-i*8,420,0],[460+i*8,420,1]]);await T('touchEnd',[]);b=await st();ok(b.n===0&&!b.live&&b.z>1.2,'stroke started by 1st finger dropped; pinch then zooms (z '+b.z.toFixed(2)+')');
// 11. text editing open, pinch: editing closes, no crash
await pg.click('#tSelect');await reset();await pg.mouse.click(500,300,{clickCount:2});await sleep(250);const ed1=await pg.evaluate(()=>!!WB.app.editing);
await pinch(640,360,100,220);const ed2=await pg.evaluate(()=>!!WB.app.editing);b=await st();ok(!ed2&&b.z>1.1,'text editing ('+ed1+') closed by the gesture, pinch zooms');
// 11b. editor really open, two fingers land ON the editor text box (and one on the board): gesture still works, text kept
await pg.evaluate(()=>{const S=WB.app;S.tool='select';S.renderChrome();S.board.view={z:1,x:0,y:0};S.board.objs=[{id:WB.uid(),t:"text",x:450,y:250,w:400,size:32,color:"#201f1e",text:"hello touch"}];S.editText(S.board.objs[0])});await sleep(250);
const ed3=await pg.evaluate(()=>{const e=document.getElementById('inlineEdit');if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
ok(!!ed3,'editor is open for the test');
if(ed3){await T('touchStart',[[ed3[0]-40,ed3[1],0],[ed3[0]+40,ed3[1],1]]);for(let i=1;i<=10;i++)await T('touchMove',[[ed3[0]-40-i*12,ed3[1],0],[ed3[0]+40+i*12,ed3[1],1]]);await T('touchEnd',[]);await sleep(100);
b=await st();const txt=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return [WB.app.board.objs.length,o&&o.text,!!document.getElementById('inlineEdit'),!!WB.app.editing]});
ok(b.z>1.5,'pinch with both fingers on the open text editor zooms (z '+b.z.toFixed(2)+')');ok(txt[0]===1&&txt[1]==='hello touch','text kept, no extra object ('+txt[0]+', "'+txt[1]+'")');ok(!txt[2]&&!txt[3],'editor closed cleanly afterwards');}
// 12. pen drawing with a resting palm (in-page PointerEvents: DevTools cannot send touch and pen together)
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});await reset();a=await st();
const pe=(type,id,pt,x,y,btn)=>pg.evaluate(([type,id,pt,x,y,btn])=>{const c=document.getElementById('board');c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:pt,clientX:x,clientY:y,buttons:btn,button:0,pressure:btn?0.5:0,bubbles:true,cancelable:true,isPrimary:id===11}))},[type,id,pt,x,y,btn]);
await pe('pointerdown',11,'pen',300,300,1);for(let i=1;i<=5;i++)await pe('pointermove',11,'pen',300+i*20,300+Math.round(40*Math.sin(i/1.5)),1);
await pe('pointerdown',5,'touch',700,500,1);await pe('pointermove',5,'touch',710,520,1);await pe('pointerdown',6,'touch',800,500,1);for(let i=1;i<=4;i++){await pe('pointermove',5,'touch',700-i*20,500,1);await pe('pointermove',6,'touch',800+i*20,500,1)}
const mid=await st();
for(let i=6;i<=10;i++)await pe('pointermove',11,'pen',300+i*20,300+Math.round(40*Math.sin(i/1.5)),1);
await pe('pointerup',11,'pen',500,325,0);await pe('pointerup',5,'touch',620,500,0);await pe('pointerup',6,'touch',880,500,0);await sleep(100);b=await st();
ok(mid.ti.n===0&&mid.ti.ignored===2&&!mid.ti.lock,'palm touches while the pen is down are ignored (ignored='+mid.ti.ignored+')');
ok(b.n===1&&b.z===1&&b.vx===0&&b.vy===0,'pen stroke completes as ONE stroke; palm touches did not zoom, pan or break it (objs '+b.n+', z '+b.z+')');
const pts=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return o&&o.pts?o.pts.length:0});ok(pts>=5,'pen stroke has its full set of points ('+pts+')');
b=await st();ok(b.ti.n===0&&!b.ti.lock&&b.ti.ignored===0,'touch state clean afterwards');
// 12b. pen lifts, then two real fingers pinch: works (pen state is not stuck)
await reset();await pinch(640,360,100,260);b=await st();ok(b.z>1.3,'after the pen: two fingers pinch again (z '+b.z.toFixed(2)+')');
// 12c. a lost finger (window loses focus mid-gesture): state resets, drawing works again, touchpad zoom unaffected
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});await reset();
await T('touchStart',[[400,300,0],[500,300,1]]);await T('touchMove',[[390,300,0],[510,300,1]]);let lk=await st();
await pg.evaluate(()=>window.dispatchEvent(new Event('blur')));let lk2=await st();
ok(lk.ti.lock&&!lk2.ti.lock&&lk2.ti.n===0,'window blur mid-gesture clears the gesture state');
await T('touchEnd',[]);a=await st();await T('touchStart',[[300,450,0]]);for(let i=1;i<=8;i++)await T('touchMove',[[300+i*15,450+(i%2)*10,0]]);await T('touchEnd',[]);b=await st();ok(b.n===a.n+1,'after the blur one finger draws normally');
// 13. mouse and trackpad still work
await reset();await pg.mouse.move(640,360);await cdp.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:640,y:360,deltaX:0,deltaY:-100,modifiers:2});await sleep(80);b=await st();ok(b.z>1.05,'Ctrl+wheel / trackpad pinch still zooms (z '+b.z.toFixed(3)+')');
await cdp.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:640,y:360,deltaX:30,deltaY:40});await sleep(80);c=await st();ok(c.z===b.z&&c.vy<b.vy,'plain two-finger trackpad scroll still pans');
// 14. whole-page zoom never happens
const vv=await pg.evaluate(()=>window.visualViewport.scale);ok(vv===1,'page (visual viewport) scale stays 1 ('+vv+')');
// 15.
// 15. one finger still draws afterwards
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});await reset();a=await st();await T('touchStart',[[300,300,0]]);for(let i=1;i<=8;i++)await T('touchMove',[[300+i*15,300+(i%2)*10,0]]);await T('touchEnd',[]);b=await st();ok(b.n===1,'afterwards one finger still draws');
// 16. zoomed view
await pg.evaluate(()=>{WB.app.tool='ink0';WB.app.renderChrome()});await reset();await pinch(640,360,100,300);a=await st();const wp=await under(500,400);await T('touchStart',[[500,400,0]]);for(let i=1;i<=6;i++)await T('touchMove',[[500+i*10,400,0]]);await T('touchEnd',[]);
const first=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return o&&o.pts?o.pts[0]:null});ok(first&&Math.hypot(first[0]-wp[0],first[1]-wp[1])<3,'stroke after zoom starts under the finger (diff '+(first?Math.hypot(first[0]-wp[0],first[1]-wp[1]).toFixed(2):'?')+'px in board units)');
await pg.screenshot({path:OUT+'/pinch-final.png'});
ok(errs.length===0,'no page errors '+errs.slice(0,2).join('|'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
