// Step badge sits clear of the object's content, the settings menu icons, and Group/Ungroup in the selection bar.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
/* ---- 1. badge placement: a note with a step number keeps its first line clear ---- */
await pg.evaluate(()=>{const S=WB.app;S.data.settings.steps=true;
  S.board.objs.push({id:'n1',t:'note',x:0,y:0,w:150,h:150,color:'#ffe6a1',text:'First click here',layer:S.board.layers[0].id,step:1});
  S.board.view={x:240,y:120,z:1};S.sel=[];S.render();});
await sleep(300);
const blue=(x0,y0,x1,y1)=>pg.evaluate((x0,y0,x1,y1)=>{const c=document.getElementById('board'),x=c.getContext('2d'),v=WB.app.board.view;let n=0;
  for(let py=Math.round(y0*v.z+v.y);py<Math.round(y1*v.z+v.y);py++)for(let px=Math.round(x0*v.z+v.x);px<Math.round(x1*v.z+v.x);px++){const d=x.getImageData(px,py,1,1).data;if(Math.abs(d[0]-15)<40&&Math.abs(d[1]-108)<20&&Math.abs(d[2]-189)<20)n++;}
  return n;},x0,y0,x1,y1);
const inside=await blue(2,2,40,40);
ok(inside===0,'no badge pixels inside the note corner, the text stays clear ('+inside+' inside)');
const outside=await blue(-20,-20,0,0);
ok(outside>100,'the badge is drawn just outside the note corner ('+outside+' pixels)');
const inkBand=await pg.evaluate(()=>{const c=document.getElementById('board'),x=c.getContext('2d'),v=WB.app.board.view;let n=0;
  for(let py=Math.round(10*v.z+v.y);py<Math.round(34*v.z+v.y);py++)for(let px=Math.round(10*v.z+v.x);px<Math.round(110*v.z+v.x);px++){const d=x.getImageData(px,py,1,1).data;if(d[0]<120&&d[1]<120&&d[2]<120)n++;}
  return n;});
ok(inkBand>20,'the first line of note text is drawn ('+inkBand+' dark pixels)');
/* ---- 2. settings menu: every row carries an icon, Send feedback included ---- */
await pg.click('#bSettings');await sleep(250);
const rows=await pg.evaluate(()=>[...document.querySelectorAll('#menu .mi')].map(el=>({t:el.textContent.trim(),icon:!!el.querySelector('svg')})));
const fbRow=rows.find(r=>/^Send feedback$/.test(r.t));
ok(!!fbRow,'the settings menu still lists Send feedback');
ok(!!fbRow&&fbRow.icon,'Send feedback has an icon like its neighbours');
ok(rows.every(r=>r.icon),'every settings row has an icon '+JSON.stringify(rows.filter(r=>!r.icon).map(r=>r.t)));
await pg.keyboard.press('Escape');await sleep(200);
/* ---- 3. selection bar More menu offers Group and Ungroup ---- */
await pg.evaluate(()=>{const S=WB.app;S.board.objs=[{id:'a',t:'shape',kind:'rect',x:0,y:0,w:80,h:80,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:S.board.layers[0].id},{id:'b',t:'shape',kind:'rect',x:120,y:0,w:80,h:80,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:S.board.layers[0].id}];S.sel=S.board.objs.slice();S.renderChrome();S.render();});
await sleep(300);
await pg.click('#selMore');await sleep(250);
const items=await pg.evaluate(()=>[...document.querySelectorAll('.selpop .pi')].map(b=>b.textContent.trim()));
ok(items.includes('Group')&&items.includes('Ungroup'),'the selection bar More menu offers Group and Ungroup '+JSON.stringify(items));
const grouped=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.selpop .pi')].find(x=>x.textContent.trim()==='Group');if(!b)return null;b.click();const S=WB.app;return S.board.objs.map(o=>o.g||'');});
await sleep(250);
ok(!!grouped&&grouped[0]&&grouped[0]===grouped[1],'Group from the selection bar groups the selection '+JSON.stringify(grouped));
ok(await pg.evaluate(()=>document.querySelectorAll('.selpop').length===0),'the popup closes after choosing an item');
/* ---- 4. the selection bar popup stays inside the stage when the selection sits near the top ---- */
await pg.evaluate(()=>{const S=WB.app;S.board.objs=[{id:'a',t:'shape',kind:'rect',x:40,y:60,w:120,h:100,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:S.board.layers[0].id},{id:'b',t:'shape',kind:'rect',x:190,y:60,w:120,h:100,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:S.board.layers[0].id}];S.board.view={x:60,y:60,z:1};S.sel=S.board.objs.slice();S.renderChrome();S.render();});
await sleep(300);
await pg.click('#selMore');await sleep(250);
const box=await pg.evaluate(()=>{const m=document.querySelector('.selpop'),st=document.getElementById('stage')||document.body;const a=m.getBoundingClientRect(),b=st.getBoundingClientRect();return {top:a.top,left:a.left,right:a.right,bottom:a.bottom,stop:b.top,sleft:b.left,sright:b.right,sbottom:b.bottom,h:a.height};});
ok(box.top>=box.stop-1,'the popup opens inside the top edge ('+Math.round(box.top)+' >= '+Math.round(box.stop)+')');
ok(box.bottom<=box.sbottom+1,'the popup fits above the bottom edge ('+Math.round(box.bottom)+' <= '+Math.round(box.sbottom)+')');
ok(box.left>=box.sleft-1&&box.right<=box.sright+1,'the popup stays inside the side edges');
ok(box.h>200,'all menu rows are on screen (popup height '+Math.round(box.h)+'px)');
/* ---- 5. the note bar's More menu offers Group and Ungroup too ---- */
await pg.evaluate(()=>{const S=WB.app;S.board.objs=[{id:'m1',t:'note',x:40,y:60,w:150,h:150,color:'#ffe6a1',text:'one',layer:S.board.layers[0].id},{id:'m2',t:'note',x:220,y:60,w:150,h:150,color:'#c6e7c6',text:'two',layer:S.board.layers[0].id}];S.board.view={x:60,y:60,z:1};S.sel=S.board.objs.slice();S.renderChrome();S.render();});
await sleep(300);
await pg.click('#selMore');await sleep(250);
const noteItems=await pg.evaluate(()=>[...document.querySelectorAll('.selpop .pi')].map(b=>b.textContent.trim()));
ok(noteItems.includes('Group')&&noteItems.includes('Ungroup'),'the note bar More menu offers Group and Ungroup '+JSON.stringify(noteItems));
const noteBox=await pg.evaluate(()=>{const m=document.querySelector('.selpop'),st=document.getElementById('stage');return {top:m.getBoundingClientRect().top,stop:st.getBoundingClientRect().top};});
ok(noteBox.top>=noteBox.stop-1,'the note bar popup also stays inside the top edge ('+Math.round(noteBox.top)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
