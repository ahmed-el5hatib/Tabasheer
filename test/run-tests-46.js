// Layers (add, hide, lock, reorder) and groups (Ctrl+G / Ctrl+Shift+G).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1200,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const st=()=>pg.evaluate(()=>({layers:WB.app.board.layers.map(l=>({id:l.id,name:l.name,visible:l.visible!==false,locked:!!l.locked})),active:WB.app.board.activeLayer,order:WB.layerOrder(WB.app.board).map(o=>o.id),sel:WB.app.sel.map(o=>o.id),n:WB.app.board.objs.length}));
const W=(wx,wy)=>pg.evaluate((wx,wy)=>{const S=WB.app,r=document.getElementById('board').getBoundingClientRect(),v=S.board.view;return{x:r.left+wx*v.z+v.x,y:r.top+wy*v.z+v.y};},wx,wy);
const clickWorld=async(wx,wy,mods)=>{const p=await W(wx,wy);for(const m of (mods||[]))await pg.keyboard.down(m);await pg.mouse.click(p.x,p.y);for(const m of (mods||[]))await pg.keyboard.up(m);await sleep(150);};
const placeShape=async(wx,wy)=>{await pg.evaluate(()=>{WB.app.pending={t:'shape',kind:'rect'};WB.app.renderChrome();});await clickWorld(wx,wy);};

let s=await st();
ok(s.layers.length===1&&s.active===s.layers[0].id,'a new board opens with one layer, set active');
const L1=s.layers[0].id;
await placeShape(80,80);
s=await st();
ok(s.n===1&&(await pg.evaluate(()=>WB.app.board.objs[0].layer))===L1,'a placed shape lands on the active layer');

await pg.click('#tMore');await sleep(250);
const opened=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Layers');if(!b)return false;b.click();return true;});
await sleep(200);
ok(opened&&!!(await pg.$('#layersPanel')),'More > Layers opens the layers panel');
await pg.click('#lpAdd');await sleep(200);
s=await st();
ok(s.layers.length===2&&s.active===s.layers[1].id,'New layer adds a layer and makes it active');
const L2=s.layers[1].id;
await placeShape(400,80);
s=await st();
const l2obj=await pg.evaluate(()=>WB.app.board.objs[1].layer);
ok(l2obj===L2,'a shape placed after the switch lands on the new layer');
ok(s.order.length===2&&s.order[1]===s.sel[0],'the newer layer is drawn on top');

await clickWorld(80,80);s=await st();ok(s.sel.length===1,'a shape on the bottom layer is pickable');
const rowBtn=(id,i)=>pg.evaluate((id,i)=>{const r=document.querySelector('.lprow[data-layer="'+id+'"]');if(!r)return false;r.querySelectorAll('.lpb')[i].click();return true;},id,i);
await rowBtn(L1,0);await sleep(200);
s=await st();
ok(s.layers[0].visible===false&&s.order.length===1&&s.sel.length===0,'hiding a layer hides its objects and clears them from the selection');
await clickWorld(80,80);s=await st();ok(s.sel.length===0,'a hidden layer cannot be picked');
await rowBtn(L1,0);await sleep(200);
await clickWorld(80,80);s=await st();ok(s.sel.length===1,'showing the layer again makes it pickable');
await rowBtn(L1,1);await sleep(200);
await clickWorld(80,80);s=await st();
ok(s.layers[0].locked===true&&s.sel.length===0,'a locked layer cannot be picked');
await rowBtn(L1,1);await sleep(200);
await rowBtn(L1,2);await sleep(200);   /* move layer up */
s=await st();
ok(s.layers[1].id===L1&&s.order[0]!==s.order[1],'moving a layer up changes what is drawn on top');
await rowBtn(L1,3);await sleep(200);

await clickWorld(200,420);s=await st();ok(s.sel.length===0,'clicking empty canvas clears the selection');
await clickWorld(80,80);await clickWorld(400,80,['Shift']);s=await st();ok(s.sel.length===2,'shift-click selects two shapes');
await pg.keyboard.down('Control');await pg.keyboard.press('g');await pg.keyboard.up('Control');await sleep(200);
const gs=await pg.evaluate(()=>WB.app.sel.map(o=>o.g));
ok(gs.length===2&&gs[0]&&gs[0]===gs[1],'Ctrl+G groups the selection');
await clickWorld(200,420);s=await st();ok(s.sel.length===0,'deselect after grouping');
await clickWorld(80,80);s=await st();ok(s.sel.length===2,'clicking one member selects the whole group');
await pg.keyboard.down('Control');await pg.keyboard.down('Shift');await pg.keyboard.press('g');await pg.keyboard.up('Shift');await pg.keyboard.up('Control');await sleep(200);
const gs2=await pg.evaluate(()=>WB.app.sel.map(o=>o.g||null));
ok(gs2.length===2&&!gs2[0]&&!gs2[1],'Ctrl+Shift+G ungroups the selection');
await clickWorld(200,420);await clickWorld(80,80);s=await st();
ok(s.sel.length===1,'after ungrouping a click selects one object');

// an object with no layer of its own belongs to the bottom layer, so hiding that layer drops it from the selection too
const baseSel=await pg.evaluate(()=>{const S=WB.app,b=S.board;
  const o={id:'NL',t:'shape',kind:'rect',x:1500,y:1500,w:100,h:60,fill:'#cfe6fb',stroke:'#1f1f1f',text:'no layer'};
  b.objs.push(o);b.activeLayer=b.layers[0].id;S.sel=[o];S.renderChrome();S.render();
  return {id:o.id,base:b.layers[0].id};});
await pg.evaluate(()=>document.getElementById('lpMoveSel')?0:0);
await pg.evaluate((base)=>{const b=WB.app.board;const row=document.querySelector('.lprow[data-layer="'+base+'"]');row.querySelectorAll('.lpb')[0].click();},baseSel.base);
await sleep(250);
const selAfter=await pg.evaluate(()=>WB.app.sel.map(o=>o.id));
ok(selAfter.indexOf('NL')<0,'hiding the bottom layer drops an object with no layer of its own from the selection ('+JSON.stringify(selAfter)+')');
await pg.evaluate((base)=>{const b=WB.app.board;const row=document.querySelector('.lprow[data-layer="'+base+'"]');row.querySelectorAll('.lpb')[0].click();b.objs=b.objs.filter(o=>o.id!=='NL');WB.app.render();},baseSel.base);
// drawing on a hidden layer is refused with a message instead of silently landing where nobody can see it
const drawInk=async()=>{const r=await pg.evaluate(()=>{const b=document.getElementById('board').getBoundingClientRect();return {x:b.x,y:b.y}});
  await pg.mouse.move(400+r.x,300+r.y);await pg.mouse.down();
  for(let i=1;i<=8;i++){await pg.mouse.move(400+r.x+i*15,300+r.y+i*6);await sleep(16)}
  await pg.mouse.up();await sleep(250)};
const nBefore=await pg.evaluate(()=>WB.app.board.objs.length);
await pg.evaluate(()=>{const S=WB.app,b=S.board;b.layers.forEach(l=>{l.visible=l.id!==b.activeLayer});S.tool='ink0';S.renderChrome();S.render();});
await drawInk();
const hiddenRes=await pg.evaluate(()=>({n:WB.app.board.objs.length,toast:((Array.from(document.querySelectorAll('.toast')).pop())||{}).textContent||''}));
ok(hiddenRes.n===nBefore,'a stroke drawn on a hidden layer is not created ('+hiddenRes.n+' against '+nBefore+')');
ok(/hidden/i.test(hiddenRes.toast),'and the tool says why ('+JSON.stringify(hiddenRes.toast.slice(0,60))+')');
await pg.evaluate(()=>{const S=WB.app,b=S.board;b.layers.forEach(l=>{l.visible=true});S.renderChrome();S.render();});
await drawInk();
const shownRes=await pg.evaluate(()=>WB.app.board.objs.length);
ok(shownRes===nBefore+1,'with the layer shown again the stroke lands ('+shownRes+' against '+(nBefore+1)+')');
await pg.evaluate(()=>{const S=WB.app;S.tool='select';S.board.objs=S.board.objs.filter(o=>o.t!=='stroke');S.renderChrome();S.render();});
// the same rule holds for what the panels create: a sticker, a stage or a template is not dropped on a hidden layer
const panelRes=await pg.evaluate(()=>{const S=WB.app,b=S.board;
  b.layers.forEach(l=>{l.visible=l.id!==b.activeLayer});
  const n0=b.objs.length;
  S.addSticker('smile'); const n1=b.objs.length;
  S.addSwimlane('h'); const n2=b.objs.length;
  S.addObjs([{t:'shape',kind:'rect',x:0,y:0,w:80,h:60,fill:'#cfe6fb',stroke:'#1f1f1f'}]); const n3=b.objs.length;
  const t=((Array.from(document.querySelectorAll('.toast')).pop())||{}).textContent||'';
  b.layers.forEach(l=>{l.visible=true});S.renderChrome();S.render();
  return {n0,n1,n2,n3,toast:t};});
ok(panelRes.n1===panelRes.n0&&panelRes.n2===panelRes.n0&&panelRes.n3===panelRes.n0,'a sticker, a stage and a template are refused on a hidden layer ('+JSON.stringify([panelRes.n0,panelRes.n1,panelRes.n2,panelRes.n3])+')');
ok(/hidden/i.test(panelRes.toast),'and each one says why ('+JSON.stringify(panelRes.toast.slice(0,40))+')');
// and a locked layer is refused the same way, with its own message
const lockRes=await pg.evaluate(()=>{const S=WB.app,b=S.board;
  b.layers.forEach(l=>{l.visible=true;l.locked=l.id===b.activeLayer});
  const n0=b.objs.length; S.addSticker('smile'); const n1=b.objs.length;
  const t=((Array.from(document.querySelectorAll('.toast')).pop())||{}).textContent||'';
  b.layers.forEach(l=>{l.locked=false});S.renderChrome();S.render();
  return {n0,n1,toast:t};});
ok(lockRes.n1===lockRes.n0,'a sticker is refused on a locked layer ('+lockRes.n1+' against '+lockRes.n0+')');
ok(/locked/i.test(lockRes.toast),'and says the layer is locked ('+JSON.stringify(lockRes.toast.slice(0,40))+')');
// Move selection takes a stage's boxes with it, so a stage and its contents never end up on different layers
const mv=await pg.evaluate(()=>{const S=WB.app,b=S.board;
  const base=b.layers[0].id, top=b.layers[b.layers.length-1].id;
  const L={id:'ML',t:'swimlane',kind:'h',x:1200,y:900,w:420,h:200,band:30,text:'Stage',layer:base};
  const K={id:'MK',t:'shape',kind:'rect',x:1260,y:960,w:100,h:60,fill:'#cfe6fb',stroke:'#1f1f1f',text:'in',layer:base};
  b.objs.push(L,K);b.activeLayer=top;S.sel=[L];S.renderChrome();S.render();
  return {base,top};});
await pg.click('#tMore');await sleep(300);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Layers');if(b)b.click();});await sleep(300);
await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs.find(o=>o.id==='ML')];S.renderChrome();S.render();});
await pg.evaluate(()=>document.getElementById('lpMoveSel').click());await sleep(250);
const moved=await pg.evaluate(()=>({lane:WB.app.board.objs.find(o=>o.id==='ML').layer,kid:WB.app.board.objs.find(o=>o.id==='MK').layer}));
ok(moved.lane===mv.top&&moved.kid===mv.top,'Move selection takes the stage and its box to the active layer ('+JSON.stringify(moved)+')');
await pg.evaluate(()=>{const b=WB.app.board;b.objs=b.objs.filter(o=>o.id!=='ML'&&o.id!=='MK');WB.app.commit();WB.app.render();}); /* leave the board as the saved-board check below expects it */
await sleep(900);
await pg.reload();await pg.waitForSelector('body[data-ready]');await sleep(500);
const saved=await pg.evaluate(()=>{const d=WB.app.data,b=d.boards[d.order[0]];return{layers:b.layers.length,grouped:b.objs.filter(o=>o.g).length,onLayer:b.objs.filter(o=>o.layer).length};});
ok(saved.layers===2&&saved.onLayer===2,'layers and object layers are saved with the board');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
