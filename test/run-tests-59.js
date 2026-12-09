// Connectors attach to lanes: a link into a stage lands on the lane edge and follows it.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
// a lane with a box inside it, and a plain box outside
const ids=await pg.evaluate(()=>{const S=WB.app;S.addSwimlane('h');
  const lane=S.board.objs[0];lane.text='Client';lane.x=200;lane.y=200;lane.w=640;lane.h=220;
  const mk=(x,y,w,h,fill,text)=>{const o={id:WB.uid(),t:'shape',kind:'rect',x:x,y:y,w:w,h:h,fill:fill,text:text};o.layer=S.board.activeLayer;S.board.objs.push(o);return o.id;};
  const inside=mk(240,290,160,70,'#cfe6fb','in lane');
  const outside=mk(900,320,140,70,'#d7ecd9','outside');
  S.sel=[];S.renderChrome();S.render();
  return {lane:lane.id,inside:inside,outside:outside};});
// 1. a connector dropped inside the lane attaches to it
const at=await pg.evaluate((ids)=>{const S=WB.app;
  const line={id:WB.uid(),t:'shape',kind:'arrow',x:0,y:0,w:10,h:10,stroke:'#2b2b2b'};S.board.objs.push(line);
  const hit=WB.attachAt(S.board.objs,line,'p1',{x:ids.lane?700:700,y:380},20);
  return {hit:hit,a1:line.a1,site:line.s1,id:line.id};},ids);
ok(at.hit===true,'a connector endpoint dropped in the empty part of a lane attaches to the lane');
// 2. after the reflow the endpoint sits on the lane edge
const pos=await pg.evaluate((ids)=>{const S=WB.app;WB.relink(S.board.objs);
  const l=S.board.objs.find(o=>o.id===ids.lane);const ln=S.board.objs.find(o=>o.t==='shape'&&o.kind==='arrow'&&o.a1===ids.lane);
  return ln?{x:Math.round(ln.x),y:Math.round(ln.y),a1:ln.a1,edgeR:Math.round(l.x+l.w),midY:Math.round(l.y+l.h/2)}:{gone:true};},ids);
ok(!pos.gone&&pos.x===pos.edgeR&&pos.y===380,'the endpoint lands on the lane edge, at the point it was dropped, and the attachment survives the reflow ('+JSON.stringify(pos)+')');
// 3. moving the lane takes the endpoint with it
const moved=await pg.evaluate((ids)=>{const S=WB.app;const l=S.board.objs.find(o=>o.id===ids.lane);
  l.x+=120;l.y+=40;WB.relink(S.board.objs);
  const ln=S.board.objs.find(o=>o.t==='shape'&&o.kind==='arrow'&&o.a1===ids.lane);
  return {x:Math.round(ln.x),y:Math.round(ln.y),edgeR:Math.round(l.x+l.w),midY:Math.round(l.y+l.h/2)};},ids);
ok(moved.x===moved.edgeR&&moved.y===420,'moving the lane moves the attached endpoint with it, at the same point along the edge ('+JSON.stringify(moved)+')');
// 4. a shape inside the lane wins over the lane itself
const inner=await pg.evaluate((ids)=>{const S=WB.app;
  const line={id:WB.uid(),t:'shape',kind:'arrow',x:0,y:0,w:10,h:10,stroke:'#2b2b2b'};S.board.objs.push(line);
  const box=S.board.objs.find(o=>o.id===ids.inside);const cx=box.x+box.w/2,cy=box.y+box.h/2;
  WB.attachAt(S.board.objs,line,'p1',{x:cx,y:cy},20);
  return {a1:line.a1,want:ids.inside,lane:ids.lane};},ids);
ok(inner.a1===inner.want,'a connector dropped on a box inside a lane attaches to the box, not the lane');
// 5. an elbow connector attached to a lane keeps its attachment
const elb=await pg.evaluate((ids)=>{const S=WB.app;
  const e={id:WB.uid(),t:'shape',kind:'elbow',x:0,y:0,w:10,h:10,stroke:'#2b2b2b'};S.board.objs.push(e);
  WB.attachAt(S.board.objs,e,'p1',{x:800,y:300},20);WB.attachAt(S.board.objs,e,'p2',{x:960,y:350},20);
  WB.relink(S.board.objs);
  const l=S.board.objs.find(o=>o.id===ids.lane);
  return {a1:e.a1,a2:e.a2,lane:ids.lane,out:e.a2===ids.outside||e.a2===ids.inside};},ids);
ok(elb.a1===elb.lane&&elb.a2!==undefined,'an elbow connector can end on a lane and keeps that attachment');
// 6. the board still saves and exports with the lane attachment in place
const saved=await pg.evaluate(()=>{const S=WB.app;S.saveNow&&S.saveNow();const d=JSON.parse(localStorage.getItem('wb.boards.v1'));const objs=d.boards[S.board.id].objs||[];return objs.filter(o=>o.a1||o.a2).length;});
ok(saved>0,'connectors with a lane attachment are saved with the board ('+saved+')');
const svg=await pg.evaluate(async()=>{const S=WB.app;const r=await WB.exportSvg(S.board,S.board.objs,{embedFonts:false});const str=String(r&&r.svg||'');return (str.match(/<path/g)||[]).length;});
ok(svg>0,'the board still exports as vectors ('+svg+' paths)');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
