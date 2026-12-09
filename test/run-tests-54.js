// Ctrl+1 fit, Ctrl+2 100%, F5 present.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;S.board.objs=[];
  for(let i=0;i<4;i++)S.board.objs.push({id:'o'+i,t:'shape',kind:'rect',x:i*400,y:i*300,w:200,h:120,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:L});
  S.board.view={x:0,y:0,z:0.4};S.sel=[];S.render();});
await sleep(200);
// Ctrl+1 fits every object in the window
await pg.keyboard.down('Control');await pg.keyboard.press('1');await pg.keyboard.up('Control');await sleep(300);
const fit=await pg.evaluate(()=>{const S=WB.app,v=S.board.view;const pts=S.board.objs.map(o=>[o.x,o.y,o.x+o.w,o.y+o.h]);
  const xs=pts.flatMap(p=>[p[0]*v.z+v.x,p[2]*v.z+v.x]),ys=pts.flatMap(p=>[p[1]*v.z+v.y,p[3]*v.z+v.y]);
  return {z:+v.z.toFixed(3),inX:Math.min(...xs)>=0&&Math.max(...xs)<=innerWidth,inY:Math.min(...ys)>=0&&Math.max(...ys)<=innerHeight};});
ok(fit.z!==0.4&&fit.inX&&fit.inY,'Ctrl+1 fits the whole board in the window '+JSON.stringify(fit));
// Ctrl+2 goes to 100% and keeps the middle of the view
const mid=await pg.evaluate(()=>{const v=WB.app.board.view,r=document.getElementById('board').getBoundingClientRect();return {x:((r.width/2)-v.x)/v.z,y:((r.height/2)-v.y)/v.z};});
await pg.keyboard.down('Control');await pg.keyboard.press('2');await pg.keyboard.up('Control');await sleep(250);
const z2=await pg.evaluate(()=>{const v=WB.app.board.view,r=document.getElementById('board').getBoundingClientRect();return {z:v.z,x:((r.width/2)-v.x)/v.z,y:((r.height/2)-v.y)/v.z};});
ok(z2.z===1,'Ctrl+2 goes back to 100% (z='+z2.z+')');
ok(Math.abs(z2.x-mid.x)<1&&Math.abs(z2.y-mid.y)<1,'Ctrl+2 keeps the middle of the view in place');
// F5 with no frames explains instead of starting
await pg.keyboard.press('F5');await sleep(250);
ok(await pg.evaluate(()=>!WB.app.show),'F5 without slide frames does not start a slideshow');
// with a frame it presents
await pg.evaluate(()=>{const S=WB.app;S.board.frames=[{id:'f1',name:'Slide 1',x:0,y:0,w:960,h:540}];S.render();});
await pg.keyboard.press('F5');await sleep(600);
const show=await pg.evaluate(()=>({on:!!WB.app.show,tag:!!document.getElementById('slideTag')}));
ok(show.on&&show.tag,'F5 starts the slideshow ('+JSON.stringify(show)+')');
await pg.keyboard.press('Escape');await sleep(300);
ok(await pg.evaluate(()=>!WB.app.show),'Escape leaves the slideshow');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
