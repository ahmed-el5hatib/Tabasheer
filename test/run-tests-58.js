// Swimlanes: a lane object with a title band, horizontal or vertical, that behaves like any other object.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.click('#tMore');await sleep(300);
const items=await pg.evaluate(()=>[...document.querySelectorAll('.menu.moregrid .mi')].map(x=>x.textContent.trim()));
ok(items.includes('Add swimlane')&&items.includes('Add vertical swimlane'),'More lists both swimlane commands');
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Add swimlane');b.click();});
await sleep(300);
const lane=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[0];return {t:o.t,kind:o.kind,text:o.text,w:Math.round(o.w),h:Math.round(o.h),sel:S.sel.length===1};});
ok(lane.t==='swimlane'&&lane.kind==='h','a horizontal lane is added ('+JSON.stringify(lane)+')');
ok(lane.text==='Lane 1'&&lane.w===640&&lane.h===220,'it arrives with a title and a lane size');
// the band is painted at the top and the body is white
const px=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[0],v=S.board.view,c=document.getElementById('board'),x=c.getContext('2d');
  const at=(wx,wy)=>Array.from(x.getImageData(Math.round(wx*v.z+v.x),Math.round(wy*v.z+v.y),1,1).data);
  return {band:at(o.x+o.w*0.7,o.y+8),body:at(o.x+o.w*0.5,o.y+o.h*0.7)};});
ok(px.band[2]>230&&px.band[0]<245,'the title band is drawn ('+px.band.slice(0,3).join(',')+')');
ok(px.body[0]>250&&px.body[1]>250&&px.body[2]>250,'the lane body is white ('+px.body.slice(0,3).join(',')+')');
// vertical lane puts its band on the left
await pg.evaluate(()=>{WB.app.addSwimlane('v');});
await sleep(250);
const vl=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return {kind:o.kind,w:Math.round(o.w),h:Math.round(o.h),text:o.text};});
ok(vl.kind==='v'&&vl.w===200&&vl.h===520,'a vertical lane is added ('+JSON.stringify(vl)+')');
// it moves with the arrow keys and copies with Ctrl+D, like any object
const x0=await pg.evaluate(()=>Math.round(WB.app.board.objs[0].x));
await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');await sleep(200);
const x1=await pg.evaluate(()=>Math.round(WB.app.board.objs[0].x));
ok(x1===x0+16,'the lane moves with the arrow keys ('+x0+' -> '+x1+')');
await pg.keyboard.down('Control');await pg.keyboard.press('d');await pg.keyboard.up('Control');await sleep(250);
ok(await pg.evaluate(()=>WB.app.board.objs.filter(o=>o.t==='swimlane').length===3),'Ctrl+D copies a lane');
// lanes save with the board and come out of the vector export
const saved=await pg.evaluate(()=>{const S=WB.app;S.saveNow&&S.saveNow();const d=JSON.parse(localStorage.getItem('wb.boards.v1'));return (d.boards[S.board.id].objs||[]).filter(o=>o.t==='swimlane').length;});
ok(saved>=3,'lanes are saved with the board ('+saved+')');
const svg=await pg.evaluate(async()=>{const S=WB.app;const r=await WB.exportSvg(S.board,S.board.objs.filter(o=>o.t==='swimlane'),{embedFonts:false});const str=String(r&&r.svg||'');return {paths:(str.match(/<path/g)||[]).length,txt:/Lane/.test(str)};});
ok(svg.paths>0&&svg.txt,'lanes export as vectors with their titles ('+JSON.stringify(svg)+')');
// the title can be edited by double-clicking the lane
await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs[0]];S.renderChrome();S.render();});
const pt=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[0],v=S.board.view;return {x:(o.x+o.w/2)*v.z+v.x,y:(o.y+o.h/2)*v.z+v.y};});
await pg.mouse.move(pt.x,pt.y);await pg.mouse.down({clickCount:1});await pg.mouse.up({clickCount:1});await sleep(60);await pg.mouse.down({clickCount:2});await pg.mouse.up({clickCount:2});await sleep(300);
const editing=await pg.evaluate(()=>!!document.getElementById('inlineEdit'));
ok(editing,'double-clicking a lane opens its title for editing');
if(editing){await pg.keyboard.down('Control');await pg.keyboard.press('a');await pg.keyboard.up('Control');await pg.keyboard.type('Client side');await pg.keyboard.press('Enter');await sleep(300);}
ok(await pg.evaluate(()=>WB.app.board.objs.some(o=>o.t==='swimlane'&&o.text==='Client side')),'the lane title takes the new text');
// a lane carries the objects inside it when it moves, and leaves the rest alone
await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.t==='swimlane'&&o.text==='Client side');
  const inside={id:WB.uid(),t:'shape',kind:'rect',x:l.x+60,y:l.y+90,w:120,h:60,fill:'#cfe6fb',text:'in'};
  const outside={id:WB.uid(),t:'shape',kind:'rect',x:l.x-400,y:l.y+90,w:120,h:60,fill:'#cfe6fb',text:'out'};
  S.board.objs.push(inside,outside);S.sel=[l];S.renderChrome();S.render();window.__k={l:l.id,i:inside.id,o:outside.id};});
const before=await pg.evaluate(()=>{const g=id=>{const o=WB.app.board.objs.find(x=>x.id===id);return {x:Math.round(o.x),y:Math.round(o.y)}};return {l:g(window.__k.l),i:g(window.__k.i),o:g(window.__k.o)};});
await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');await sleep(250);
const after=await pg.evaluate(()=>{const g=id=>{const o=WB.app.board.objs.find(x=>x.id===id);return {x:Math.round(o.x),y:Math.round(o.y)}};return {l:g(window.__k.l),i:g(window.__k.i),o:g(window.__k.o)};});
ok(after.l.x===before.l.x+16&&after.i.x===before.i.x+16,'moving a lane carries the objects inside it ('+before.l.x+'->'+after.l.x+', '+before.i.x+'->'+after.i.x+')');
ok(after.o.x===before.o.x,'an object outside the lane stays put ('+before.o.x+'->'+after.o.x+')');
// dragging the lane by its body carries them too
const g1=await pg.evaluate(()=>{const g=id=>Math.round(WB.app.board.objs.find(x=>x.id===id).x);return {l:g(window.__k.l),i:g(window.__k.i)};});
const dpt=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs.find(x=>x.id===window.__k.l),v=S.board.view;return {x:(o.x+o.w*0.6)*v.z+v.x,y:(o.y+o.h*0.8)*v.z+v.y};});
await pg.mouse.move(dpt.x,dpt.y);await pg.mouse.down();await pg.mouse.move(dpt.x+40,dpt.y+20);await pg.mouse.up();await sleep(300);
const g2=await pg.evaluate(()=>{const g=id=>Math.round(WB.app.board.objs.find(x=>x.id===id).x);return {l:g(window.__k.l),i:g(window.__k.i)};});
ok(g2.l>g1.l+20&&g2.i>g1.i+20,'dragging the lane by its body carries the objects inside it ('+g1.l+'->'+g2.l+', '+g1.i+'->'+g2.i+')');
// Ctrl+D on a lane copies the lane and what sits inside it
await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs.find(o=>o.id===window.__k.l)];S.renderChrome();S.render();});
await pg.keyboard.down('Control');await pg.keyboard.press('d');await pg.keyboard.up('Control');await sleep(300);
const dup=await pg.evaluate(()=>({lanes:WB.app.board.objs.filter(o=>o.t==='swimlane'&&o.text==='Client side').length,inside:WB.app.board.objs.filter(o=>o.t==='shape'&&o.text==='in').length}));
ok(dup.lanes===2&&dup.inside===2,'Ctrl+D on a lane copies the lane and the objects inside it ('+JSON.stringify(dup)+')');



ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
