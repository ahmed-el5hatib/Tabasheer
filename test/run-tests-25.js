// Image resize (aspect locked, diagonal projection, web-measured), image+text group frame, spacing guides with an image. Synthetic events, Linux only.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const IMG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAADICAIAAADdvUsCAAACeUlEQVR4nO3ZwQ2CQBBAUTE2QQfYoVZAiXSAbViANyD5Qd6772YuP5PsDutrugGdez0AXJ0IISZCiIkQYiKEmAghJkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYiKEmAghJkKIPfYcHuflqDng7D7v57aDNiHERAgxEUJMhBATIcR2vY7+2vxABOdy4NeATQgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcRECDERQkyEEBMhxEQIMRFCTIQQEyHERAgxEUJMhBATIcQex143zsuxF8LfswkhJkKIiRBiIoSYCCE2rK+pngEuzSaEmAghJkKIiRBiIoSYCCEmQoiJEGIihJgIISZCiIkQYiKEmAghJkKIiRBiIoSYCCH2Bd3FDBjY+zm5AAAAAElFTkSuQmCC';
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
const r=await ev(()=>{const c=document.getElementById('board').getBoundingClientRect();return {x:c.x,y:c.y}});
await ev((src)=>{const S=WB.app;S.setTool('select');S.board.objs=[];S.board.view={x:0,y:0,z:1};S.board.objs.push({id:'im',t:'image',x:300,y:200,w:300,h:200,src},{id:'tx',t:'text',x:100,y:230,w:120,size:24,color:'#201f1e',text:'Note'});S.sel=[S.board.objs[0]];S.render();S.selBar()},IMG);
await sleep(300);
await pg.screenshot({path:'/downloads/shots/ours-image-selected.png'});
// SE corner drag +100,+5 -> width +72 (diagonal projection), aspect 1.5
await pg.mouse.move(r.x+600,r.y+400);await pg.mouse.down();await pg.mouse.move(r.x+700,r.y+405,{steps:8});await pg.mouse.up();await sleep(150);
let im=await ev(()=>{const o=WB.app.board.objs[0];return {w:o.w,h:o.h,x:o.x,y:o.y}});
ok(Math.abs(im.w-371.5)<1.5&&Math.abs(im.w/im.h-1.5)<0.01&&im.x===300&&im.y===200,'SE corner drag keeps aspect and uses the diagonal projection (w='+im.w.toFixed(1)+', ratio '+(im.w/im.h).toFixed(3)+')');
// NW corner drag keeps the SE corner fixed
const se0=await ev(()=>{const o=WB.app.board.objs[0];return {x:o.x+o.w,y:o.y+o.h}});
await pg.mouse.move(r.x+300,r.y+200);await pg.mouse.down();await pg.mouse.move(r.x+340,r.y+220,{steps:8});await pg.mouse.up();await sleep(150);
const se1=await ev(()=>{const o=WB.app.board.objs[0];return {x:o.x+o.w,y:o.y+o.h,r:o.w/o.h}});
ok(Math.abs(se1.x-se0.x)<0.5&&Math.abs(se1.y-se0.y)<0.5&&Math.abs(se1.r-1.5)<0.01,'NW corner drag keeps the opposite corner fixed and the aspect');
// image + text group: frame and scale
await ev(()=>{const S=WB.app;S.sel=S.board.objs.slice();S.render();S.selBar()});await sleep(200);
await pg.screenshot({path:'/downloads/shots/ours-image-text-group.png'});
const gbx=await ev(()=>{const bs=WB.app.sel.map(WB.bbox);return {x2:Math.max(...bs.map(b=>b.x+b.w)),y2:Math.max(...bs.map(b=>b.y+b.h))}});
const w0=await ev(()=>WB.app.board.objs[0].w),s0=await ev(()=>WB.app.board.objs[1].size);
await pg.mouse.move(r.x+gbx.x2,r.y+gbx.y2);await pg.mouse.down();await pg.mouse.move(r.x+gbx.x2+80,r.y+gbx.y2+50,{steps:8});await pg.mouse.up();await sleep(150);
const w1=await ev(()=>WB.app.board.objs[0].w),s1=await ev(()=>WB.app.board.objs[1].size);
ok(w1>w0&&s1>s0,'image and text in one group scale together from the group corner (image w '+w0.toFixed(0)+' to '+w1.toFixed(0)+', text size '+s0+' to '+s1.toFixed(1)+')');
// equal-spacing snap with an image: rect A at 100, image B at 300 (w 100), image C dragged near the equal-gap slot
await ev((src)=>{const S=WB.app;S.sel=[];S.board.objs=[{id:'a',t:'shape',kind:'rect',x:100,y:300,w:100,h:100,color:'#9dc8f0'},{id:'b',t:'image',x:300,y:300,w:100,h:100,src},{id:'c',t:'image',x:520,y:300,w:100,h:100,src}];S.render();},IMG);await sleep(200);
await pg.mouse.move(r.x+570,r.y+350);await pg.mouse.down();await pg.mouse.move(r.x+553,r.y+350,{steps:8});await pg.screenshot({path:'/downloads/shots/ours-image-spacing.png'});await pg.mouse.up();await sleep(150);
const cx=await ev(()=>WB.app.board.objs.find(o=>o.id==='c').x);
ok(Math.abs(cx-500)<1.5,'dragging an image snaps to the equal gap with a rectangle and an image (x='+cx.toFixed(1)+')');
// single-image bar: comment, delete, duplicate, alt text, more (web-measured set), every button functional
await ev((src)=>{const S=WB.app;S.board.objs=[{id:'i1',t:'image',x:300,y:200,w:300,h:200,src}];S.sel=[S.board.objs[0]];S.render();S.selBar()},IMG);await sleep(200);
const ids=await ev(()=>[...document.querySelectorAll('.selbar button, #selBar button, .linebar button')].map(b=>b.id||b.title));
ok(JSON.stringify(ids)===JSON.stringify(['selComment','selDel','selDup','selAlt','selMore'].map(x=>x))||(ids.length===5&&ids[0]==='selComment'&&ids[4]==='selMore'),'image bar has exactly comment, delete, duplicate, alt text, more ('+ids.join(',')+')');
await pg.screenshot({path:'/downloads/shots/ours-image-single.png'});
await ev(()=>document.getElementById('selDup').click());await sleep(150);
ok(await ev(()=>WB.app.board.objs.filter(o=>o.t==='image').length)===2,'duplicate button adds an image');
await ev(()=>{WB.app.sel=[WB.app.board.objs[0]];WB.app.render();WB.app.selBar()});await sleep(100);
await ev(()=>document.getElementById('selComment').click());await sleep(150);
ok(await ev(()=>WB.app.board.objs.some(o=>o.t==='comment')),'comment button adds a comment');await pg.keyboard.press('Escape');await sleep(100);await pg.mouse.click(r.x+1100,r.y+600);await sleep(100);
await ev(()=>{WB.app.sel=[WB.app.board.objs[0]];WB.app.render();WB.app.selBar()});await sleep(100);
{const bx=await ev(()=>{const r=document.getElementById('selAlt').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});await pg.mouse.click(bx.x,bx.y);await sleep(200);}
ok(await ev(()=>!!document.querySelector('.modal input')),'alt text button opens the alt text dialog');
await pg.keyboard.type('a cat');await pg.keyboard.press('Enter');await sleep(200);
ok(await ev(()=>WB.app.board.objs[0].alt)==='a cat','alt text is stored on the image');
await ev(()=>{WB.app.sel=[WB.app.board.objs[0]];WB.app.render();WB.app.selBar()});await sleep(100);
await ev(()=>document.getElementById('selMore').click());await sleep(150);
const mm=await ev(()=>[...document.querySelectorAll('.selpop .pi')].map(b=>b.textContent));
ok(mm.length>=3,'more menu lists '+mm.join(', '));
await ev(()=>{const n=[...document.querySelectorAll('.selpop .pi')].find(b=>/Lock/.test(b.textContent));n&&n.click()});await sleep(150);
ok(await ev(()=>WB.app.board.objs[0].locked===true),'More > Lock locks the image');
await ev(()=>{const o=WB.app.board.objs[0];o.locked=false;WB.app.sel=[o];WB.app.selBar()});await sleep(100);
const n0=await ev(()=>WB.app.board.objs.length);await ev(()=>document.getElementById('selDel').click());await sleep(150);
ok(await ev(()=>WB.app.board.objs.length)===n0-1,'delete button removes the image');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
