// Fit lane to contents: a lane shrinks (or grows) to hold what sits inside it, with the band clear of the content.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const ids=await pg.evaluate(()=>{const S=WB.app;S.addSwimlane('h');S.addSwimlane('v');
  const [v,h]=S.board.objs; h.kind='h';v.kind='v';
  h.text='Client';h.x=100;h.y=100;h.w=900;h.h=400;
  v.text='Server';v.x=1200;v.y=100;v.w=300;v.h=600;
  const mk=(x,y,w,hh)=>{const o={id:WB.uid(),t:'shape',kind:'rect',x:x,y:y,w:w,h:hh,fill:'#cfe6fb',text:'b'};o.layer=S.board.activeLayer;S.board.objs.push(o);return o.id;};
  const a=mk(160,200,140,60), b=mk(400,320,140,60), c=mk(1250,300,120,60);
  S.sel=[];S.renderChrome();S.render();return {h:h.id,v:v.id,a:a,b:b,c:c};});
// 1. the menu entry is there and is only enabled when a lane is selected
await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs.find(o=>o.t==='shape')];S.renderChrome();S.render();});
await pg.evaluate(()=>document.getElementById('tMore').click());await sleep(300);
const dis1=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');return b?b.classList.contains('dis'):'missing';});
await pg.evaluate(()=>{document.querySelectorAll('.menu').forEach(e=>e.remove());});
await pg.evaluate((ids)=>{const S=WB.app;S.sel=[S.board.objs.find(o=>o.id===ids.h)];S.renderChrome();S.render();},ids);
await pg.evaluate(()=>document.getElementById('tMore').click());await sleep(300);
const dis2=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');return b?b.classList.contains('dis'):'missing';});
ok(dis1===true&&dis2===false,'the More menu offers Fit lane to contents, disabled unless a lane is selected ('+dis1+'/'+dis2+')');
// 2. run it on the horizontal lane
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');b.click();});await sleep(350);
const fit=await pg.evaluate((ids)=>{const S=WB.app;const l=S.board.objs.find(o=>o.id===ids.h),a=S.board.objs.find(o=>o.id===ids.a),b=S.board.objs.find(o=>o.id===ids.b);
  return {l:{x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h)},a:{x:Math.round(a.x),y:Math.round(a.y)},b:{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.w),h:Math.round(b.h)}};},ids);
ok(fit.l.x===fit.a.x-24,'the lane starts one padding step left of its leftmost box ('+fit.l.x+' = '+fit.a.x+'-24)');
ok(fit.l.y+30<=fit.a.y&&fit.l.y+30<=fit.b.y,'the title band sits above every box in the lane (band ends '+fit.l.y+'+30)');
ok(fit.l.x+fit.l.w===fit.b.x+fit.b.w+24,'the lane ends one padding step right of its rightmost box ('+(fit.l.x+fit.l.w)+')');
ok(fit.l.y+fit.l.h===fit.b.y+fit.b.h+24,'the lane ends one padding step below its lowest box ('+(fit.l.y+fit.l.h)+')');
// 3. a vertical lane puts the band on its left
await pg.evaluate((ids)=>{const S=WB.app;S.sel=[S.board.objs.find(o=>o.id===ids.v)];S.renderChrome();S.render();
  const b=[...document.querySelectorAll('.menu.moregrid .mi')];},ids);
await pg.evaluate(()=>document.getElementById('tMore').click());await sleep(250);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');b.click();});await sleep(350);
const vfit=await pg.evaluate((ids)=>{const S=WB.app;const l=S.board.objs.find(o=>o.id===ids.v),c=S.board.objs.find(o=>o.id===ids.c);
  return {lx:Math.round(l.x),ly:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h),c:{x:Math.round(c.x),y:Math.round(c.y),h:Math.round(c.h)}};},ids);
ok(vfit.lx+vfit.w===vfit.c.x+120+24,'the vertical lane ends one padding step right of its box ('+(vfit.lx+vfit.w)+' = '+vfit.c.x+'+120+24)');
ok(vfit.lx+30<=vfit.c.x,'the vertical band sits left of the box (band ends '+(vfit.lx+30)+', box at '+vfit.c.x+')');
// 3b. a connector that leaves the stage does not stretch it: the stage wraps its boxes, not the arrow's far end
const out=await pg.evaluate(()=>{const S=WB.app,b=S.board;
  const L={id:'FL',t:'swimlane',kind:'h',x:900,y:900,w:520,h:240,band:30,text:'Stage',layer:b.activeLayer};
  const P={id:'P1',t:'shape',kind:'rect',x:960,y:960,w:120,h:70,fill:'#cfe6fb',stroke:'#1f1f1f',text:'A',layer:b.activeLayer};
  const Q={id:'P2',t:'shape',kind:'rect',x:1140,y:960,w:120,h:70,fill:'#b8e6a0',stroke:'#1f1f1f',text:'B',layer:b.activeLayer};
  const R={id:'P3',t:'shape',kind:'rect',x:960,y:1220,w:120,h:70,fill:'#ffe6a1',stroke:'#1f1f1f',text:'outside',layer:b.activeLayer};
  b.objs.push(L,P,Q,R);
  b.objs.push({id:'AX',t:'shape',kind:'arrow',x:0,y:0,w:0,h:0,a1:'P2',s1:1,a2:'P3',s2:2,layer:b.activeLayer});
  WB.relink(b.objs);
  S.sel=[L];S.renderChrome();S.render();
  return {lx:Math.round(L.x),ly:Math.round(L.y),lw:Math.round(L.w),lh:Math.round(L.h)};});
await pg.evaluate(()=>document.getElementById('tMore').click());await sleep(250);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');b.click();});await sleep(350);
const fitted=await pg.evaluate(()=>{const l=WB.app.board.objs.find(o=>o.id==='FL');return {x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h)};});
ok(fitted.x===960-24&&fitted.x+fitted.w===1140+120+24,'the stage wraps its two boxes left to right ('+JSON.stringify(fitted)+')');
ok(fitted.y+30<=960&&fitted.y+fitted.h===960+70+24,'the stage ends one padding step below its lowest box, not at the far end of the arrow ('+(fitted.y+fitted.h)+' against '+(960+70+24)+')');
// 4. an empty lane is left alone and says so
const empty=await pg.evaluate(()=>{const S=WB.app;S.addSwimlane('h');const l=S.board.objs[0];l.x=2000;l.y=2000;l.w=400;l.h=200;S.sel=[l];S.renderChrome();S.render();
  const before={x:l.x,y:l.y,w:l.w,h:l.h};
  const b=[...document.querySelectorAll('.menu.moregrid .mi')];return before;});
await pg.evaluate(()=>document.getElementById('tMore').click());await sleep(250);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Fit lane to contents');b.click();});await sleep(300);
const after=await pg.evaluate(()=>{const l=WB.app.board.objs[0];return {x:l.x,y:l.y,w:l.w,h:l.h};});
ok(JSON.stringify(empty)===JSON.stringify(after),'an empty lane is left where it is ('+JSON.stringify(after)+')');
// 5. the right-click menu offers it on a lane too
await pg.evaluate(()=>WB.app.fitView());await sleep(250); /* adding a lane can pan the view, so fit everything before clicking a lane */
const pt=await pg.evaluate((ids)=>{const S=WB.app,o=S.board.objs.find(x=>x.id===ids.h),v=S.board.view,r=document.getElementById('board').getBoundingClientRect();return {x:r.left+(o.x+o.w/2)*v.z+v.x,y:r.top+(o.y+o.h/2)*v.z+v.y};},ids);
await pg.mouse.click(pt.x,pt.y,{button:'right'});await sleep(350);
const ctx=await pg.evaluate(()=>[...document.querySelectorAll('.menu button, .menu .mi')].map(b=>b.textContent.trim()));
ok(ctx.includes('Fit lane to contents'),'the right-click menu offers Fit lane to contents on a lane ('+ctx.length+' items)');
await pg.keyboard.press('Escape');await sleep(150);
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
