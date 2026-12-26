// Frames panel (add, rename, reorder, go to, delete) and the reveal-step badges on the board.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const frames=()=>pg.evaluate(()=>(WB.app.board.frames||[]).map(f=>f.name));
await pg.click('#tMore');await sleep(300);
const opened=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>/^Frames and reveal steps/.test(x.textContent.trim()));if(!b)return false;b.click();return true;});
await sleep(250);
ok(opened&&!!(await pg.$('#framesPanel')),'More > Frames and reveal steps opens the panel');
ok(await pg.evaluate(()=>!!document.querySelector('#framesPanel .lpempty')),'the empty panel explains what to do');
await pg.click('#frAdd');await sleep(250);
ok((await frames()).length===1,'the panel adds a slide frame');
ok(await pg.evaluate(()=>document.querySelectorAll('#framesPanel .lprow').length)===1,'the new frame is listed');
await pg.evaluate(()=>document.querySelector('#framesPanel .lpname').click());await sleep(200);
await pg.evaluate(()=>{document.querySelector('.modal input').value='Intro';});await sleep(100);
await pg.click('#dlgOk');await sleep(250);
ok((await frames())[0]==='Intro','clicking the name renames the frame');
await pg.click('#frAdd');await sleep(250);
ok((await frames()).length===2,'a second frame is added');
await pg.evaluate(()=>{const rows=document.querySelectorAll('#framesPanel .lprow');rows[1].querySelectorAll('.lpb')[0].click();});await sleep(250);
let f=await frames();
ok(f[0]==='Slide 2'&&f[1]==='Intro','the up arrow moves the frame earlier in the show order');
await pg.evaluate(()=>{const rows=document.querySelectorAll('#framesPanel .lprow');rows[0].querySelectorAll('.lpb')[1].click();});await sleep(250);
f=await frames();
ok(f[0]==='Intro'&&f[1]==='Slide 2','the down arrow moves it back');
const zBefore=await pg.evaluate(()=>WB.app.board.view.z);
await pg.evaluate(()=>document.querySelectorAll('#framesPanel .lprow')[0].click());await sleep(300);
const zoom=await pg.evaluate(()=>{const b=WB.app.board,S=document.getElementById('board');const c=WB_SLIDES.cameraFor(b.frames[0],S.clientWidth,S.clientHeight,0.04);return{z:b.view.z,want:c.z};});
ok(Math.abs(zoom.z-zoom.want)<1e-6&&Math.abs(zoom.z-zBefore)>1e-9,'clicking a frame flies the view to it');
await pg.evaluate(()=>{const row=document.querySelectorAll('#framesPanel .lprow')[1];[...row.querySelectorAll('.lpb')].find(b=>/delete/i.test(b.title||'')).click();});await sleep(250);
ok((await frames()).length===1,'the trash button deletes that frame');
// reveal steps: one shape with step 1, badge drawn in #0f6cbd at its top-left corner
await pg.evaluate(()=>{const S=WB.app;S.board.objs.push({id:'st1',t:'shape',kind:'rect',x:0,y:0,w:160,h:160,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:S.board.layers[0].id,step:1});S.board.view={x:220,y:90,z:1};S.sel=[];S.render();S.framesPanel();});
await sleep(300);
/* count pixels of the badge colour (#0f6cbd) in the corner square; the shape's own #0078d7 stroke is a different blue */
const badgePixels=()=>pg.evaluate(()=>{const c=document.getElementById('board'),x=c.getContext('2d'),v=WB.app.board.view;let n=0;
  for(let py=Math.round(-22*v.z+v.y);py<Math.round(14*v.z+v.y);py++)for(let px=Math.round(-22*v.z+v.x);px<Math.round(14*v.z+v.x);px++){const d=x.getImageData(px,py,1,1).data;if(Math.abs(d[0]-15)<40&&Math.abs(d[1]-108)<20&&Math.abs(d[2]-189)<20)n++;}
  return n;});
const n1=await badgePixels();
ok(n1>100,'the step badge is drawn at the object corner ('+n1+' badge pixels)');
await pg.evaluate(()=>{const b=document.getElementById('frSteps');b.checked=false;b.dispatchEvent(new Event('change'));});await sleep(250);
const n2=await badgePixels();
ok(n2===0,'unticking "Show step numbers" removes the badge ('+n2+' badge pixels left)');
ok(await pg.evaluate(()=>WB.app.data.settings.steps===false),'the setting is remembered on the board data');
// a stage that has a reveal step of its own takes its contents with it
const ink = async (reveal) => pg.evaluate((r) => {
  const S = WB.app; S.show = { i: 0, mode: 'pan', busy: false, reveal: r }; S.render();
  const c = document.getElementById('board'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) n++;
  return n;
}, reveal);
await pg.evaluate(()=>{const S=WB.app,b=S.board;b.objs.length=0;
  const L={id:'SL',t:'swimlane',kind:'h',x:200,y:200,w:520,h:240,band:30,text:'Stage',step:2,layer:b.activeLayer};
  const A={id:'SA',t:'shape',kind:'rect',x:260,y:270,w:120,h:70,fill:'#cfe6fb',stroke:'#1f1f1f',text:'A',layer:b.activeLayer};
  const B={id:'SB',t:'shape',kind:'rect',x:460,y:270,w:120,h:70,fill:'#b8e6a0',stroke:'#1f1f1f',text:'B',layer:b.activeLayer};
  const C={id:'SC',t:'shape',kind:'rect',x:200,y:560,w:120,h:70,fill:'#ffe6a1',stroke:'#1f1f1f',text:'C',layer:b.activeLayer};
  b.objs.push(L,A,B,C);
  b.objs.push({id:'SX',t:'shape',kind:'arrow',x:0,y:0,w:0,h:0,a1:'SA',s1:0,a2:'SB',s2:3,layer:b.activeLayer});
  b.objs.push({id:'SY',t:'shape',kind:'arrow',x:0,y:0,w:0,h:0,a1:'SB',s1:1,a2:'SC',s2:2,layer:b.activeLayer});
  WB.relink(b.objs);S.sel=[];S.commit();S.renderChrome();S.render();});
const before2 = await ink(0);
const after2 = await ink(2);
ok(before2 < 12000, 'a stage that has not been reached yet hides its boxes and its arrows too (' + before2 + ' ink pixels at step 1, only the box outside the stage)');
ok(after2 > 1000, 'the stage and its boxes appear together at its step (' + after2 + ' ink pixels)');
await pg.evaluate(()=>{WB.app.show=null;WB.app.render();});
// in a show the slide frame is the edge of the slide: a box outside the frame must not bleed into the picture
const showInk = async (reveal) => pg.evaluate((r) => {
  const S = WB.app; S.show = { i: 0, mode: 'pan', busy: false, reveal: r }; S.render();
  const c = document.getElementById('board'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) n++;
  return n;
}, reveal);
await pg.evaluate(()=>{const S=WB.app,b=S.board;b.objs.length=0;b.frames=[{id:'F1',name:'Slide 1',x:140,y:170,w:260,h:190}];
  b.objs.push({id:'FA',t:'shape',kind:'rect',x:170,y:200,w:200,h:120,fill:'#cfe6fb',stroke:'#1f1f1f',text:'inside',layer:b.activeLayer});
  b.objs.push({id:'FB',t:'shape',kind:'rect',x:520,y:200,w:200,h:120,fill:'#ff9f9f',stroke:'#1f1f1f',text:'outside',layer:b.activeLayer});
  S.sel=[];S.commit();S.renderChrome();S.render();});
const withOutside = await showInk(0);
await pg.evaluate(()=>{const b=WB.app.board;b.objs=b.objs.filter(o=>o.id!=='FB');WB.app.render();});
const without = await showInk(0);
ok(withOutside === without, 'a box outside the slide frame does not show in the slide (' + withOutside + ' ink pixels with it, ' + without + ' without it)');
await pg.evaluate(()=>{WB.app.show=null;WB.app.board.frames=[];WB.app.render();});
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
