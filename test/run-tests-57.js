// Ctrl+3 zooms to the selection, and falls back to fitting the whole board when nothing is selected.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;S.board.objs=[];
  for(let i=0;i<30;i++)S.board.objs.push({id:'o'+i,t:'shape',kind:'rect',x:(i%6)*300,y:Math.floor(i/6)*220,w:160,h:100,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:L});
  S.board.view={x:0,y:0,z:0.3};S.sel=[];S.render();});
await sleep(200);
// select two far apart objects
await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs[0],S.board.objs[29]];S.renderChrome();S.render();});
await sleep(200);
await pg.keyboard.down('Control');await pg.keyboard.press('3');await pg.keyboard.up('Control');await sleep(350);
const zoomed=await pg.evaluate(()=>{const S=WB.app,v=S.board.view,r=document.getElementById('board').getBoundingClientRect();
  const inView=(o)=>{const x0=o.x*v.z+v.x,y0=o.y*v.z+v.y,x1=(o.x+o.w)*v.z+v.x,y1=(o.y+o.h)*v.z+v.y;return x0>=-1&&y0>=-1&&x1<=r.width+1&&y1<=r.height+1;};
  return {z:+v.z.toFixed(3),both:[S.board.objs[0],S.board.objs[29]].every(inView),all:inView(S.board.objs[14])};});
ok(zoomed.both,'Ctrl+3 puts the whole selection in the window '+JSON.stringify(zoomed));
ok(zoomed.z>0.3,'it zooms in rather than out ('+zoomed.z+')');
// with nothing selected it falls back to the whole board
await pg.evaluate(()=>{const S=WB.app;S.sel=[];S.board.view={x:0,y:0,z:0.3};S.renderChrome();S.render();});
await pg.keyboard.down('Control');await pg.keyboard.press('3');await pg.keyboard.up('Control');await sleep(350);
const fit=await pg.evaluate(()=>{const S=WB.app,v=S.board.view,r=document.getElementById('board').getBoundingClientRect();
  const xs=S.board.objs.flatMap(o=>[o.x*v.z+v.x,(o.x+o.w)*v.z+v.x]),ys=S.board.objs.flatMap(o=>[o.y*v.z+v.y,(o.y+o.h)*v.z+v.y]);
  return {all:Math.min(...xs)>=0&&Math.max(...xs)<=r.width&&Math.min(...ys)>=0&&Math.max(...ys)<=r.height};});
ok(fit.all,'with nothing selected Ctrl+3 fits the whole board');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
