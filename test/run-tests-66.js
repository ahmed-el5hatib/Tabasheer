// Adding a lane with a selection wraps that selection instead of dropping a default lane in the middle.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const ids=await pg.evaluate(()=>{const S=WB.app;S.sel=[];
  const mk=(x,y,w,h)=>{const o={id:WB.uid(),t:'shape',kind:'rect',x:x,y:y,w:w,h:h,fill:'#cfe6fb',text:'k'};o.layer=S.board.activeLayer;S.board.objs.push(o);return o.id;};
  const a=mk(300,400,140,60), b=mk(520,500,140,60);
  S.sel=[];S.renderChrome();S.render();return {a:a,b:b};});
// 1. nothing selected: a default lane
const def=await pg.evaluate(()=>{const S=WB.app;S.sel=[];const l=S.addSwimlane('h');return {w:Math.round(l.w),h:Math.round(l.h),x:Math.round(l.x)};});
ok(def.w===640&&def.h===220,'with nothing selected a lane arrives at its default size ('+JSON.stringify(def)+')');
// 2. a selection is wrapped
const wrap=await pg.evaluate((ids)=>{const S=WB.app;S.board.objs=S.board.objs.filter(o=>o.t!=='swimlane');
  const a=S.board.objs.find(o=>o.id===ids.a),b=S.board.objs.find(o=>o.id===ids.b);
  S.sel=[a,b];const l=S.addSwimlane('h');
  return {l:{x:Math.round(l.x),y:Math.round(l.y),w:Math.round(l.w),h:Math.round(l.h)},a:{x:a.x,y:a.y,w:a.w,h:a.h},b:{x:b.x,y:b.y,w:b.w,h:b.h},sel:S.sel.length===1&&S.sel[0]===l,z:S.board.objs[0]===l};},ids);
ok(wrap.l.x===wrap.a.x-24,'the lane starts one padding step left of the selection ('+wrap.l.x+' = '+wrap.a.x+'-24)');
ok(wrap.l.y+30<=wrap.a.y&&wrap.l.y+30<=wrap.b.y,'the band sits above the selection (band ends '+(wrap.l.y+30)+')');
ok(wrap.l.x+wrap.l.w===wrap.b.x+wrap.b.w+24,'the lane ends one padding step right of the selection ('+(wrap.l.x+wrap.l.w)+')');
ok(wrap.l.y+wrap.l.h===wrap.b.y+wrap.b.h+24,'the lane ends one padding step below the selection ('+(wrap.l.y+wrap.l.h)+')');
ok(wrap.sel,'the new lane is selected');
ok(wrap.z,'the lane goes behind the objects it wraps');
// 3. a vertical lane puts its band on the left of the selection
const vert=await pg.evaluate((ids)=>{const S=WB.app;S.board.objs=S.board.objs.filter(o=>o.t!=='swimlane');
  const a=S.board.objs.find(o=>o.id===ids.a);S.sel=[a];const l=S.addSwimlane('v');
  return {lx:Math.round(l.x),ly:Math.round(l.y),lw:Math.round(l.w),lh:Math.round(l.h),a:{x:a.x,y:a.y,w:a.w,h:a.h}};},ids);
ok(vert.lx+30<=vert.a.x,'the vertical band sits left of the selection (band ends '+(vert.lx+30)+', box at '+vert.a.x+')');
ok(vert.ly===vert.a.y-24&&vert.lh===vert.a.h+48,'the vertical lane hugs the selection top and bottom ('+JSON.stringify(vert)+')');
// 4. a lane in the selection does not stretch the next lane
const again=await pg.evaluate(()=>{const S=WB.app;const l=S.board.objs.find(o=>o.t==='swimlane');S.sel=[l];const n=S.addSwimlane('h');return {w:Math.round(n.w),h:Math.round(n.h)};});
ok(again.w===640&&again.h===220,'a selected lane is ignored when the next lane is placed ('+JSON.stringify(again)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
