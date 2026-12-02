// Touchscreen: two fingers pan from any tool (no zoom, no marks, no object moves); one finger pans with the Hand tool; one finger still draws/selects otherwise. Synthetic touch via DevTools (not a physical touchscreen).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720,hasTouch:true}});
const pg=await br.newPage();const cdp=await pg.createCDPSession();
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
const T=async(type,pts)=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p[0],y:p[1],id:p[2]===undefined?i:p[2]}))});await sleep(30)};
const st=()=>pg.evaluate(()=>{const S=WB.app;return {n:S.board.objs.length,vx:S.board.view.x,vy:S.board.view.y,z:S.board.view.z,live:!!S.live,sel:S.sel.length,tool:S.tool}});
const line=async(pts)=>{await T('touchStart',[pts[0]]);for(const p of pts.slice(1))await T('touchMove',[p]);await T('touchEnd',[])};
// 1. ink tool, one finger draws
await pg.click('#tInk');await sleep(300);let a=await st();
await line([[300,300],[340,320],[380,330],[420,320],[460,300]]);let b=await st();
ok(b.n===a.n+1&&b.vx===a.vx,'ink tool: one finger still draws one stroke (objs '+a.n+' -> '+b.n+', view unchanged)');
// 2. ink tool, two fingers pan, nothing drawn
a=await st();
await T('touchStart',[[400,300,0],[500,300,1]]);
for(let i=1;i<=6;i++)await T('touchMove',[[400+i*10,300+i*5,0],[500+i*10,300+i*5,1]]);
await T('touchEnd',[]);b=await st();
ok(b.n===a.n&&b.live===false,'ink tool: two-finger move draws nothing');
ok(Math.abs((b.vx-a.vx)-60)<2&&Math.abs((b.vy-a.vy)-30)<2&&b.z===a.z,'ink tool: board panned by the finger movement ('+(b.vx-a.vx).toFixed(1)+', '+(b.vy-a.vy).toFixed(1)+' for 60, 30) and zoom unchanged');
// 3. first finger already drawing, second joins: stroke dropped, then pan
a=await st();
await T('touchStart',[[300,400,0]]);await T('touchMove',[[320,410,0]]);await T('touchMove',[[340,420,0]]);
await T('touchStart',[[340,420,0],[440,420,1]]);
for(let i=1;i<=4;i++)await T('touchMove',[[340-i*10,420,0],[440-i*10,420,1]]);
await T('touchEnd',[]);b=await st();
ok(b.n===a.n&&!b.live,'second finger joining mid-stroke: partial stroke dropped, no mark left');
ok(b.vx-a.vx<-30,'... and the two fingers then pan the board (dx '+(b.vx-a.vx).toFixed(1)+')');
// 4. lift one finger, keep moving the other: must not draw or pan
a=await st();
await T('touchStart',[[400,500,0],[500,500,1]]);await T('touchMove',[[410,500,0],[510,500,1]]);
await T('touchEnd',[[500,500,1]]);
for(let i=1;i<=5;i++)await T('touchMove',[[410+i*15,500+i*5,0]]);
await T('touchEnd',[]);b=await st();
ok(b.n===a.n,'one finger left after the pair: no stray stroke');
// 5. after all fingers lifted, drawing works again
a=await st();await line([[300,600],[350,620],[400,610],[450,600]]);b=await st();
ok(b.n===a.n+1,'after every finger is lifted one finger draws again');
// 6. select tool with an object: two fingers pan, object stays
await pg.click('#tSelect');await sleep(200);
await pg.evaluate(()=>{const S=WB.app;S.board.objs.push({id:WB.uid(),t:'shape',kind:'rect',x:700,y:300,w:150,h:100,color:'#e81123',fill:null,sw:3});S.render&&S.render()});
const pos0=await pg.evaluate(()=>{const o=WB.app.board.objs.slice(-1)[0];return [o.x,o.y]});a=await st();
await T('touchStart',[[720,330,0],[800,330,1]]);for(let i=1;i<=6;i++)await T('touchMove',[[720+i*8,330+i*8,0],[800+i*8,330+i*8,1]]);await T('touchEnd',[]);
b=await st();const pos1=await pg.evaluate(()=>{const o=WB.app.board.objs.slice(-1)[0];return [o.x,o.y]});
ok(pos0[0]===pos1[0]&&pos0[1]===pos1[1]&&b.sel===a.sel,'select tool: two fingers on an object pan the board, object not moved or selected');
ok(Math.abs((b.vx-a.vx)-48)<2,'select tool: pan distance matches (dx '+(b.vx-a.vx).toFixed(1)+' for 48)');
await pg.screenshot({path:OUT+'/touch-pan-after.png'});
// 8. first finger already moving / resizing an object, second finger lands: geometry restored, then pan
await pg.click('#tSelect');await sleep(200);
await pg.evaluate(()=>{const S=WB.app;S.board.objs=[];S.board.objs.push({id:WB.uid(),t:'shape',kind:'rect',x:300,y:200,w:160,h:100,color:'#e81123',fill:null,sw:3});S.sel=[];S.render&&S.render();S.histReset&&S.histReset();});
const geo=()=>pg.evaluate(()=>{const o=WB.app.board.objs[0];return [o.x,o.y,o.w,o.h,WB.app.hist.length]});
const getScr=()=>pg.evaluate(()=>{const S=WB.app,v=S.board.view,r=document.getElementById('board').getBoundingClientRect();return {x:r.x+v.x,y:r.y+v.y,z:v.z}});
let scr=await getScr();const P=(x,y)=>[scr.x+x*scr.z,scr.y+y*scr.z];
await pg.mouse.click(...P(380,250));await sleep(300);
const g0=await geo();
let pt=P(380,250);await T('touchStart',[[pt[0],pt[1],0]]);await T('touchMove',[[pt[0]+30,pt[1]+20,0]]);await T('touchMove',[[pt[0]+60,pt[1]+40,0]]);
const mid=await geo();
await T('touchStart',[[pt[0]+60,pt[1]+40,0],[pt[0]+200,pt[1]+40,1]]);for(let i=1;i<=3;i++)await T('touchMove',[[pt[0]+60+i*5,pt[1]+40,0],[pt[0]+200+i*5,pt[1]+40,1]]);await T('touchEnd',[]);
const g1=await geo();
ok(mid[0]!==g0[0],'sanity: one finger dragging really moved the object ('+g0[0]+' -> '+mid[0]+')');
ok(g1[0]===g0[0]&&g1[1]===g0[1]&&g1[2]===g0[2]&&g1[3]===g0[3]&&g1[4]===g0[4],'second finger joining a MOVE: object back at its original place, no history entry ('+g1.join(',')+')');
// resize: se handle at bottom right + 3
scr=await getScr();await pg.mouse.click(...P(380,250));await sleep(300);
const g2=await geo();const hh=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[0],b=WB.bbox(o);return [S.sel.length,b.x+b.w+3,b.y+b.h+3]});let hp=P(hh[1],hh[2]);
await T('touchStart',[[hp[0],hp[1],0]]);await T('touchMove',[[hp[0]+20,hp[1]+15,0]]);await T('touchMove',[[hp[0]+50,hp[1]+40,0]]);
const mid2=await geo();
await T('touchStart',[[hp[0]+50,hp[1]+40,0],[hp[0]+200,hp[1]+40,1]]);for(let i=1;i<=3;i++)await T('touchMove',[[hp[0]+50+i*5,hp[1]+40,0],[hp[0]+200+i*5,hp[1]+40,1]]);await T('touchEnd',[]);
const g3=await geo();
ok(mid2[2]>g2[2],'sanity: one finger on the corner handle really resized ('+g2[2]+' -> '+mid2[2]+')');
ok(g3[0]===g2[0]&&g3[2]===g2[2]&&g3[3]===g2[3]&&g3[4]===g2[4],'second finger joining a RESIZE: size restored, no history entry ('+g3.join(',')+')');
// 7. Hand tool one finger pans
await pg.click('#tPan');await sleep(200);a=await st();
await line([[500,500],[520,510],[540,520],[560,530]]);b=await st();
ok(b.n===a.n&&Math.abs((b.vx-a.vx)-60)<3,'Hand tool: one finger pans (dx '+(b.vx-a.vx).toFixed(1)+' for 60)');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
