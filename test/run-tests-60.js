// Lane colours: a swimlane can be recoloured from the selection bar, including its title band.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.evaluate(()=>{const S=WB.app;S.addSwimlane('h');const l=S.board.objs[0];l.text='Client';l.x=240;l.y=200;l.w=640;l.h=220;
  const box={id:WB.uid(),t:'shape',kind:'rect',x:280,y:290,w:150,h:60,fill:'#cfe6fb',text:'box'};box.layer=S.board.activeLayer;S.board.objs.push(box);
  S.sel=[l];S.renderChrome();S.render();window.__box=box.id;});
await sleep(250);
// 1. the Colours button appears for a lane
ok(await pg.evaluate(()=>!!document.getElementById('selRecolor')),'selecting a lane offers the Colours button');
// 2. the popup carries Fill, Outline and Title band
await pg.evaluate(()=>document.getElementById('selRecolor').click());await sleep(250);
const rows=await pg.evaluate(()=>[...document.querySelectorAll('.recolorpop .rrow')].map(r=>r.dataset.kind+':'+r.querySelector('div').textContent.trim()));
ok(rows.includes('fill:Fill')&&rows.includes('stroke:Outline')&&rows.includes('head:Title band'),'the popup has Fill, Outline and Title band rows ('+rows.join(', ')+')');
// the popup never runs off the window: it opens on the roomier side and scrolls
const fit=await pg.evaluate(()=>{const p=document.querySelector('.recolorpop'),r=p.getBoundingClientRect();
  return {top:Math.round(r.top),bottom:Math.round(r.bottom),vh:window.innerHeight,scroll:p.scrollHeight>p.clientHeight+1};});
ok(fit.bottom<=fit.vh+1&&fit.top>=0,'the colours popup stays inside the window ('+JSON.stringify(fit)+')');
// 3. a fill colour paints the lane body
const fillC=await pg.evaluate(()=>{const r=[...document.querySelectorAll('.recolorpop .rrow')].find(x=>x.dataset.kind==='fill');const d=r.querySelectorAll('.dot')[2];const c=d.dataset.color;d.click();return c;});await sleep(300);
const fill=await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.t==='swimlane'),v=S.board.view,c=document.getElementById('board'),x=c.getContext('2d');
  const at=(wx,wy)=>Array.from(x.getImageData(Math.round(wx*v.z+v.x),Math.round(wy*v.z+v.y),1,1).data).slice(0,3);
  return {fill:l.fill,px:at(l.x+l.w*0.5,l.y+l.h*0.7)};});
ok(fill.fill===fillC&&fill.px.join(',')!=='255,255,255','a fill colour paints the lane body ('+fillC+' -> '+JSON.stringify(fill)+')');
// 4. the band has its own colour
const bandC=await pg.evaluate(()=>{const r=[...document.querySelectorAll('.recolorpop .rrow')].find(x=>x.dataset.kind==='head');const d=r.querySelectorAll('.dot')[3];const c=d.dataset.color;d.click();return c;});await sleep(300);
const band=await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.t==='swimlane'),v=S.board.view,c=document.getElementById('board'),x=c.getContext('2d');
  const at=(wx,wy)=>Array.from(x.getImageData(Math.round(wx*v.z+v.x),Math.round(wy*v.z+v.y),1,1).data).slice(0,3);
  return {head:l.headfill,band:at(l.x+l.w*0.8,l.y+8),body:at(l.x+l.w*0.5,l.y+l.h*0.7)};});
ok(band.head===bandC&&band.band.join(',')!==band.body.join(','),'the title band takes its own colour and the body keeps its fill ('+bandC+' -> '+JSON.stringify(band)+')');
// 5. the outline colour follows too
const strokeC=await pg.evaluate(()=>{const r=[...document.querySelectorAll('.recolorpop .rrow')].find(x=>x.dataset.kind==='stroke');const d=r.querySelectorAll('.dot')[1];const c=d.dataset.color;d.click();return c;});await sleep(250);
ok(await pg.evaluate((c)=>WB.app.board.objs.find(o=>o.t==='swimlane').stroke===c,strokeC),'the lane outline takes the outline colour');
// 6. a lane and a shape selected together take the same fill, and the lane keeps its band
const mixed=await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.t==='swimlane'),b=S.board.objs.find(o=>o.id===window.__box);
  S.sel=[l,b];S.renderChrome();S.render();return true;});
await pg.evaluate(()=>{document.querySelector('.recolorpop')&&document.querySelector('.recolorpop').remove();document.getElementById('selRecolor').click();});await sleep(250);
const mixC=await pg.evaluate(()=>{const r=[...document.querySelectorAll('.recolorpop .rrow')].find(x=>x.dataset.kind==='fill');const d=r.querySelectorAll('.dot')[4];const c=d.dataset.color;d.click();return c;});await sleep(300);
const both=await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.t==='swimlane'),b=S.board.objs.find(o=>o.id===window.__box);return {lane:l.fill,box:b.fill,head:l.headfill};});
ok(both.lane===mixC&&both.box===mixC&&both.head===bandC,'a lane and a shape selected together both take the fill, and the band colour is kept ('+mixC+' -> '+JSON.stringify(both)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
