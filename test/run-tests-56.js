// Ink to a real shape: a drawn outline becomes a filled shape object, not just a cleaned stroke.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
// synthetic hand-drawn outlines, the way the pen leaves them
await pg.evaluate(()=>{
  window.mkStroke=(verts,close)=>{const o=[];for(let s=0;s<(close?verts.length:verts.length-1);s++){const a=verts[s],b=verts[(s+1)%verts.length];
    for(let i=0;i<20;i++){const t=i/20;o.push([a[0]+(b[0]-a[0])*t+(Math.random()-.5)*1.6,a[1]+(b[1]-a[1])*t+(Math.random()-.5)*1.6,1]);}}
    if(close)o.push([verts[0][0],verts[0][1],1]);return o;};
  const S=WB.app,L=S.board.layers[0].id;
  const tri=mkStroke([[60,60],[260,60],[160,240]],true), rect=mkStroke([[340,60],[540,60],[540,200],[340,200]],true),
        dia=mkStroke([[640,60],[760,160],[640,260],[520,160]],true), circ=(()=>{const o=[];for(let i=0;i<=100;i++){const a=i/100*Math.PI*2;o.push([940+Math.cos(a)*80,160+Math.sin(a)*80+(Math.random()-.5)*1.5,1]);}return o;})(),
        scribble=(()=>{const o=[];for(let i=0;i<70;i++)o.push([160+Math.sin(i*0.9)*60+Math.sin(i*2.7)*20,380+Math.cos(i*1.7)*50+Math.cos(i*3.1)*20,1]);o.push(o[0]);return o;})();
  S.board.objs=[{id:'tri',t:'stroke',pts:tri,color:'#0078d7',w:3,layer:L},{id:'rect',t:'stroke',pts:rect,color:'#107c10',w:3,layer:L},
    {id:'dia',t:'stroke',pts:dia,color:'#e81123',w:3,layer:L},{id:'circ',t:'stroke',pts:circ,color:'#ffb900',w:3,layer:L},
    {id:'scr',t:'stroke',pts:scribble,color:'#605e5c',w:3,layer:L}];
  S.sel=[];S.render();});
await sleep(300);
// 1. the menu entry exists
await pg.click('#tMore');await sleep(300);
const hasItem=await pg.evaluate(()=>[...document.querySelectorAll('.menu.moregrid .mi')].some(x=>x.textContent.trim()==='Turn ink into a shape'));
ok(hasItem,'More lists "Turn ink into a shape"');
await pg.keyboard.press('Escape');await sleep(200);
// 2. convert the four clean outlines
await pg.evaluate(()=>{const S=WB.app;S.sel=S.board.objs.filter(o=>o.id!=='scr');S.inkToShape();});
await sleep(300);
const got=await pg.evaluate(()=>{const S=WB.app;const m={};for(const o of S.board.objs)m[o.id]={t:o.t,kind:o.kind,fill:o.fill,stroke:o.stroke,w:Math.round(o.w||0),h:Math.round(o.h||0)};return m;});
ok(got.tri.t==='shape'&&got.tri.kind==='triangle','a drawn triangle becomes a triangle shape ('+JSON.stringify(got.tri)+')');
ok(got.rect.t==='shape'&&got.rect.kind==='rect','a drawn rectangle becomes a rectangle shape');
ok(got.dia.t==='shape'&&got.dia.kind==='diamond','a drawn diamond becomes a diamond shape ('+JSON.stringify(got.dia)+')');
ok(got.circ.t==='shape'&&got.circ.kind==='ellipse','a drawn circle becomes an ellipse shape');
ok(got.tri.fill&&got.tri.fill!=='#0078d7'&&got.tri.stroke==='#0078d7','the shape keeps the ink colour as its outline and gets a light fill ('+got.tri.fill+')');
ok(got.tri.w>150&&got.tri.w<260,'the shape lands on the drawn size ('+got.tri.w+' wide)');
ok(got.scr.t==='stroke','a scribble is left as ink');
// 3. nothing selected explains itself
await pg.evaluate(()=>{WB.app.sel=[];WB.app.inkToShape();});
await sleep(150);
ok(await pg.evaluate(()=>WB.app.board.objs.filter(o=>o.t==='shape').length===4),'with nothing selected nothing changes');
// 4. Alt+Shift+B does the same for a fresh stroke
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;const o={id:'t2',t:'stroke',pts:mkStroke([[300,420],[500,420],[400,580]],true),color:'#0f6cbd',w:3,layer:L};S.board.objs.push(o);S.sel=[o];S.renderChrome();S.render();});
await sleep(200);
await pg.keyboard.down('Alt');await pg.keyboard.down('Shift');await pg.keyboard.press('b');await pg.keyboard.up('Shift');await pg.keyboard.up('Alt');
await sleep(300);
ok(await pg.evaluate(()=>{const o=WB.app.board.objs.find(x=>x.id==='t2');return o&&o.t==='shape'&&o.kind==='triangle';}),'Alt+Shift+B turns the selected ink into a shape');
// 5. the filled shape really paints its fill
const px=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs.find(x=>x.id==='t2'),v=S.board.view;
  const c=document.getElementById('board'),x=c.getContext('2d');const sx=Math.round((o.x+o.w/2)*v.z+v.x),sy=Math.round((o.y+o.h*0.62)*v.z+v.y);
  const d=x.getImageData(sx,sy,1,1).data;return [d[0],d[1],d[2]];});
ok(px[2]>200&&px[0]>150,'the shape is filled, not just outlined ('+px.join(',')+')');
// 6. a stroke the pen already cleaned up (few points, closed) converts too
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;const o={id:'t3',t:'stroke',snap:1,color:'#605e5c',w:3,layer:L,pts:[[700,420,1],[880,420,1],[880,560,1],[700,560,1],[700,420,1]]};S.board.objs.push(o);S.sel=[o];S.inkToShape();});
await sleep(200);
ok(await pg.evaluate(()=>{const o=WB.app.board.objs.find(x=>x.id==='t3');return o&&o.t==='shape'&&o.kind==='rect';}),'an already-cleaned stroke converts to a shape as well');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
