// Lane titles: a long title is drawn to the width of the band, so it cannot run out of the lane.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const LONG='Payments team, second shift, European region and partners, plus the weekend rota and the on-call rotation for the quarter';
await pg.evaluate(([LONG,LONG2])=>{const S=WB.app;S.addSwimlane('h');S.addSwimlane('h');S.addSwimlane('v');
  const [v,b,a]=S.board.objs;
  a.x=120;a.y=120;a.w=260;a.h=180;a.text=LONG;
  b.x=120;b.y=360;b.w=260;b.h=180;b.text='Short';
  v.x=640;v.y=120;v.w=160;v.h=180;v.text=LONG2;
  S.sel=[];S.renderChrome();S.render();},[LONG,LONG+LONG.slice(0,20)]);
await sleep(300);
// record what the renderer asks the canvas to draw for each title
const calls=await pg.evaluate(()=>{const S=WB.app,proto=CanvasRenderingContext2D.prototype,orig=proto.fillText,seen=[];
  proto.fillText=function(t,x,y,mw){seen.push({t:String(t),x:x,y:y,mw:mw===undefined?null:mw});return orig.apply(this,arguments);};
  S.render();proto.fillText=orig;
  const lanes=S.board.objs.filter(o=>o.t==='swimlane');
  return {seen:seen,lanes:lanes.map(o=>({id:o.id,kind:o.kind,w:o.w,h:o.h,text:o.text}))};});
const longLane=calls.lanes.find(o=>o.kind==='h'&&o.text.length>50);
const shortLane=calls.lanes.find(o=>o.kind==='h'&&o.text==='Short');
const vertLane=calls.lanes.find(o=>o.kind==='v');
const callFor=(lane)=>calls.seen.filter(c=>c.t===lane.text);
/* a title that fits is drawn whole; one that does not is drawn cut with an ellipsis, so a drawn title is the lane's own text
   or a prefix of it ending in an ellipsis */
const drawnFor=(lane)=>calls.seen.filter(c=>c.t===lane.text||(/\u2026$/.test(c.t)&&lane.text.startsWith(c.t.replace(/\u2026$/,'').trimEnd())));
ok(drawnFor(longLane).length>0,'the long title is drawn');
ok(drawnFor(longLane).every(c=>c.mw!==null&&c.mw<=longLane.w),'the long title is drawn to the band width, so it cannot leave the lane (maxWidth='+drawnFor(longLane).map(c=>c.mw).join(',')+', lane '+longLane.w+')');
ok(drawnFor(vertLane).some(c=>c.mw!==null&&c.mw<=vertLane.h),'a vertical lane title is drawn to the band length ('+drawnFor(vertLane).filter(c=>c.mw<=vertLane.h).map(c=>c.mw).join(',')+', lane '+vertLane.h+')');
ok(drawnFor(longLane).some(c=>/\u2026$/.test(c.t)),'a title far too long for the band is cut with an ellipsis rather than squashed flat ('+drawnFor(longLane).map(c=>c.t).join(' | ').slice(0,90)+')');
ok(callFor(shortLane).length>0,'a short title is still drawn');
// the title survives a save and comes out in the vector export
const exp=await pg.evaluate(async()=>{const S=WB.app;const r=await WB.exportSvg(S.board,S.board.objs,{embedFonts:false});const str=String(r&&r.svg||'');return /Payments team/.test(str)&&/Short/.test(str);});
ok(exp,'lane titles are in the vector export');
// the export shrinks an over-long title the same way the canvas does, and leaves a short one alone
const expk=await pg.evaluate(async()=>{const S=WB.app;const r=await WB.exportSvg(S.board,S.board.objs,{embedFonts:false});const str=String(r&&r.svg||'');
  const m=/scale\(([\d.]+) 1\)/g;let n=0,v=[];let x;while((x=m.exec(str))){n++;v.push(+x[1]);}
  const lane=S.board.objs.find(o=>o.t==='swimlane'&&o.kind!=='v');const keep=lane.text;
  lane.text='A title a little too long for the band';const r2=await WB.exportSvg(S.board,S.board.objs,{embedFonts:false});const s2=String(r2&&r2.svg||'');lane.text=keep;
  const m2=/scale\(([\d.]+) 1\)/g;const mild=[];let y;while((y=m2.exec(s2)))mild.push(+y[1]);
  return {scaled:n,factors:v,cut:/\u2026/.test(str),mild:mild};});
ok(expk.cut&&expk.factors.every(f=>f>=0.7),'an over-long title is cut in the vector export, not squashed flat ('+JSON.stringify(expk)+')');
ok(expk.mild.length>0&&expk.mild.every(f=>f<1&&f>=0.7),'a slightly over-long title is still condensed to the band in the export ('+JSON.stringify(expk)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
