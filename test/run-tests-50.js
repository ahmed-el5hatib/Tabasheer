// Protocol simulator: the packet animation along selected connectors.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
// a small three-node path: two connectors, left to right
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;
  S.board.objs=[
    {id:'n1',t:'shape',kind:'rect',x:40,y:120,w:110,h:60,fill:'#e8f1fb',stroke:'#0078d7',text:'Client',layer:L},
    {id:'n2',t:'shape',kind:'rect',x:290,y:120,w:110,h:60,fill:'#e8f1fb',stroke:'#0078d7',text:'Server',layer:L},
    {id:'n3',t:'shape',kind:'rect',x:540,y:120,w:110,h:60,fill:'#e8f1fb',stroke:'#0078d7',text:'DB',layer:L},
    {id:'c1',t:'shape',kind:'arrow',x:150,y:150,w:140,h:0,stroke:'#2b2b2b',layer:L},
    {id:'c2',t:'shape',kind:'arrow',x:400,y:150,w:140,h:0,stroke:'#2b2b2b',layer:L}];
  S.board.view={x:60,y:60,z:1};S.sel=[];S.render();});
await sleep(300);
// 1. the panel opens from the More menu
await pg.click('#tMore');await sleep(300);
const opened=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>/^Protocol simulator/.test(x.textContent.trim()));if(!b)return false;b.click();return true;});
await sleep(300);
ok(opened&&!!(await pg.$('#protoPanel')),'More > Protocol simulator opens the panel');
// 2. nothing selected: Play explains instead of starting
await pg.click('#protoPlay');await sleep(200);
ok(await pg.evaluate(()=>WB.app.protoState().playing===false),'Play with no connectors selected does not start the packet');
// 3. two connectors selected in order, Play runs the packet
await pg.evaluate(()=>{const S=WB.app;S.sel=S.board.objs.filter(o=>o.id==='c1'||o.id==='c2');S.protoState().speed=320;});
await pg.click('#protoPlay');await sleep(200);
const st1=await pg.evaluate(()=>{const p=WB.app.protoState();return {playing:p.playing,path:p.path.slice(),i:p.i,u:p.u,label:p.label};});
ok(st1.playing&&st1.path.length===2&&st1.path[0]==='c1'&&st1.path[1]==='c2','Play follows the selection order ('+JSON.stringify(st1.path)+')');
ok(st1.u>0,'the packet has started moving (u='+st1.u.toFixed(3)+')');
// 4. the packet is drawn on the board at the computed point
const px=await pg.evaluate(()=>{const S=WB.app,p=S.protoState(),o=S.board.objs.find(x=>x.id===p.path[p.i]),at=WB.connAt(o,Math.min(1,p.u)),v=S.board.view;
  const c=document.getElementById('board'),x=c.getContext('2d');const sx=Math.round(at[0]*v.z+v.x),sy=Math.round(at[1]*v.z+v.y);
  let hit=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const d=x.getImageData(sx+dx,sy+dy,1,1).data;if(Math.abs(d[0]-15)<50&&Math.abs(d[1]-108)<35&&Math.abs(d[2]-189)<35)hit++;}
  return {hit,sx,sy};});
ok(px.hit>0,'the packet dot is drawn at the computed point ('+px.hit+' accent pixels at '+px.sx+','+px.sy+')');
// 5. it moves to the second connector
await sleep(700);
const st2=await pg.evaluate(()=>{const p=WB.app.protoState();return {i:p.i,u:p.u,playing:p.playing,done:p.done};});
ok(st2.i===1||st2.done,'the packet moves on to the second connector (i='+st2.i+', done='+st2.done+')');
// 6. Pause stops it (stop first so the run starts from a known state)
await pg.evaluate(()=>{WB.app.protoStop();WB.app.protoRestart();});
await pg.click('#protoPlay');await sleep(250);
await pg.click('#protoPlay');await sleep(150);
const a1=await pg.evaluate(()=>{const p=WB.app.protoState();return p.i+':'+p.u.toFixed(4)+':'+p.playing;});
await sleep(400);
const a2=await pg.evaluate(()=>{const p=WB.app.protoState();return p.i+':'+p.u.toFixed(4)+':'+p.playing;});
ok(a1===a2&&/:false$/.test(a1),'Pause stops the packet ('+a1+' -> '+a2+')');
// 7. Restart puts it back at the start, still stopped
await pg.click('#protoRestart');await sleep(200);
const st3=await pg.evaluate(()=>{const p=WB.app.protoState();return {i:p.i,u:p.u,playing:p.playing};});
ok(st3.i===0&&st3.u===0,'Restart returns the packet to the start of the run ('+JSON.stringify(st3)+')');
// 8. Loop keeps it running
await pg.evaluate(()=>{const b=document.getElementById('protoLoop');b.checked=true;b.dispatchEvent(new Event('change'));});
await pg.click('#protoPlay');await sleep(1500);
const st4=await pg.evaluate(()=>{const p=WB.app.protoState();return {playing:p.playing,done:p.done,i:p.i};});
ok(st4.playing&&!st4.done,'Loop keeps the packet running after the last connector');
const st5=await pg.evaluate(()=>{const p=WB.app.protoState();return {playing:p.playing,i:p.i};});
ok(st5.playing,'the loop run was still going at the check ('+JSON.stringify(st5)+')');
await pg.evaluate(()=>{WB.app.protoStop();const b=document.getElementById('protoLoop');b.checked=false;b.dispatchEvent(new Event('change'));});
// 9. the label is drawn and the panel keeps its value
await pg.evaluate(()=>{const i=document.getElementById('protoLabel');i.value='SYN';i.dispatchEvent(new Event('input'));});
ok(await pg.evaluate(()=>WB.app.protoState().label==='SYN'),'the packet label can be changed from the panel');
ok(await pg.evaluate(()=>document.getElementById('protoStatus').textContent.includes('connector')),'the panel shows the connector count');
// 10. closing the panel stops the animation
await pg.click('#protoPlay');await sleep(200);
await pg.evaluate(()=>{const b=document.querySelector('#protoPanel .lpx');b.click();});
await sleep(200);
ok(await pg.evaluate(()=>WB.app.protoState().playing===false),'closing the panel stops the animation');
ok(await pg.evaluate(()=>!document.getElementById('protoPanel')),'the panel closes');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
