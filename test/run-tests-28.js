// Real-mouse checks (Linux Chrome, synthetic mouse, not a Windows run): inter-object alignment snapping at three zoom levels,
// guide lines while dragging, resize snapping, selection popups closing on outside click, pen thickness 1-10, multi-image insert.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(300);
const IMG=await pg.evaluate(()=>{const c=document.createElement('canvas');c.width=60;c.height=40;const x=c.getContext('2d');x.fillStyle='#f4b183';x.fillRect(0,0,60,40);x.fillStyle='#833c0b';x.fillRect(10,10,20,20);return c.toDataURL()});
const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});
// world (300,200) sits at screen (120,120) whatever the zoom
const VX=z=>120-300*(z>1?.5:1)*z, VY=z=>120-200*(z>1?.5:1)*z, SX=(z,w)=>org[0]+w*z+VX(z), SY=(z,w)=>org[1]+w*z+VY(z);
async function setup(z,kind,K){K=K||1;await pg.evaluate((src,z,vx,vy,kind,K)=>{const S=WB.app;S.setTool('select');
  S.board.objs=kind==='shape'?[{id:'A',t:'shape',kind:'rect',x:300,y:200,w:300,h:200,fill:'#99c9ef'},{id:'B',t:'shape',kind:'rect',x:700,y:200,w:150,h:100,fill:'#99c9ef'}]
  :[{id:'A',t:'image',x:300*K,y:200*K,w:300*K,h:200*K,src},{id:'B',t:'image',x:700*K,y:420*K,w:200*K,h:120*K,src}];
  S.board.view={x:vx,y:vy,z};S.sel=[];S.render()},IMG,z,VX(z)*1,VY(z)*1,kind||'image',K);await sleep(250)}
const B=()=>pg.evaluate(()=>{const o=WB.app.board.objs.find(o=>o.id==='B');return {x:o.x,y:o.y,w:o.w,h:o.h}});
const guides=()=>pg.evaluate(()=>WB.app.guides?WB.app.guides.map(l=>({x0:l.x0,y0:l.y0,x1:l.x1,y1:l.y1})):null);
async function drag(z,from,dx,dy,hold){const fx=SX(z,from[0]),fy=SY(z,from[1]);await pg.mouse.move(fx,fy);await pg.mouse.down();await pg.mouse.move(fx+dx*z,fy+dy*z,{steps:14});if(!hold){await pg.mouse.up();await sleep(150)}}
for(const z of [0.5,1,2]){
 const K=z>1?0.5:1; // at 200% the layout is halved so both objects stay inside the viewport
 const sc=n=>n*K;
 const startC=[sc(800),sc(480)]; // grab point inside B (B = 200x120 at 700,420 scaled)
 // A spans x300-600,y200-400 (centre 450,300). B centre-y on A centre-y => B.y=240; B.cx=A.cx => B.x=350; B.left=A.right => 600; B.top=A.bottom => 400
 for(const off of [3,8,-9]){
   await setup(z,'image',K);await drag(z,startC,-sc(150),sc(240-420)+off/z);let p=await B();
   ok(Math.abs(p.y-sc(240))<0.5,`zoom ${z}: B ${off>0?'+':''}${off} screen px from the centre-to-centre Y line snaps onto it (y=${p.y.toFixed(2)} want ${sc(240)})`);}
 await setup(z,'image',K);await drag(z,startC,-sc(100),sc(370-420));let p=await B();ok(Math.abs(p.y-sc(370))<0.5,`zoom ${z}: a spot more than 14 screen px from every Y target does not snap (y=${p.y.toFixed(2)})`);
 await setup(z,'image',K);await drag(z,startC,sc(350-700)+7/z,sc(260-420));p=await B();ok(Math.abs(p.x-sc(350))<0.5,`zoom ${z}: X centre-to-centre snap from 7 screen px (x=${p.x.toFixed(2)} want ${sc(350)})`);
 await setup(z,'image',K);await drag(z,startC,sc(600-700)-6/z,sc(500-420));p=await B();ok(Math.abs(p.x-sc(600))<0.5,`zoom ${z}: B left edge snaps to A right edge (x=${p.x.toFixed(2)} want ${sc(600)})`);
 await setup(z,'image',K);await drag(z,startC,sc(600-700)+5/z,sc(400-420)-5/z);p=await B();ok(Math.abs(p.x-sc(600))<0.5&&Math.abs(p.y-sc(400))<0.5,`zoom ${z}: X and Y snap together (${p.x.toFixed(1)},${p.y.toFixed(1)} want ${sc(600)},${sc(400)})`);
 await setup(z,'image',K);await pg.keyboard.down('Alt');await drag(z,startC,sc(600-700)+3/z,sc(400-420));await pg.keyboard.up('Alt');p=await B();ok(Math.abs(p.x-(sc(600)+3/z))<0.5,`zoom ${z}: Alt held = no snapping (x=${p.x.toFixed(2)})`);
 await setup(z,'image',K);await drag(z,startC,-sc(40),sc(240-420)+2/z,true);const g=await guides();
 ok(g&&g.length>=1&&g.some(l=>l.y0===l.y1),`zoom ${z}: horizontal guide line shown while dragging (${g?g.length:0} lines)`);
 await pg.screenshot({path:`${OUT}/guide-z${z}.png`});await pg.mouse.up();await sleep(150);ok((await guides())===null,`zoom ${z}: guides disappear after release`);
}
// several guides at once: B aligned to A on x (centre) and y (centre) with a third object C sharing B's resulting centre-x
await setup(1);await pg.evaluate(()=>{const S=WB.app;S.board.objs.push({id:'C',t:'image',x:380,y:560,w:140,h:90,src:S.board.objs[0].src});S.render()});await sleep(200);
await drag(1,[800,480],(350-700)+2,(240-420)+2,true);const g2=await guides();ok(g2&&g2.length>=2,`multi: several guide lines at once (${g2?g2.length:0}) when B matches A on X and Y`);await pg.screenshot({path:`${OUT}/guide-multi.png`});await pg.mouse.up();await sleep(100);
// resize snapping on shapes
await setup(1,'shape');await pg.evaluate(()=>{const S=WB.app;S.sel=[S.board.objs[1]];S.render()});await sleep(300);
await pg.mouse.move(SX(1,850),SY(1,300));await pg.mouse.down();await pg.mouse.move(SX(1,850)+10,SY(1,300)+93,{steps:12});const gr=await guides();await pg.screenshot({path:`${OUT}/resize-guide.png`});await pg.mouse.up();await sleep(150);
const rb=await pg.evaluate(()=>{const o=WB.app.board.objs[1];return {y2:o.y+o.h}});ok(Math.abs(rb.y2-400)<0.5&&gr&&gr.length>=1,`resize: dragged bottom edge snaps to A's bottom edge with a guide (y2=${rb.y2})`);
// popups close on outside click
await setup(1,'shape');
const wc=(i)=>pg.evaluate((i)=>{const o=WB.app.board.objs[i],v=WB.app.board.view;return [o.x+o.w/2,o.y+o.h/2].map((c,k)=>c*v.z+(k?v.y:v.x))},i);
async function selectObjs(sel){await pg.mouse.click(org[0]+1000,org[1]+640);await sleep(150);let first=true;for(const i of sel){const [x,y]=await wc(i);if(!first)await pg.keyboard.down('Shift');await pg.mouse.click(org[0]+x,org[1]+y);if(!first)await pg.keyboard.up('Shift');first=false;await sleep(200)}await sleep(200)}
async function popTest(name,sel,openers){await selectObjs(sel);
  for(const id of openers){const b=await pg.$('#'+id);if(!b){ok(false,name+': button #'+id+' exists');continue}await b.click();await sleep(200);const open=await pg.evaluate(()=>document.querySelectorAll('.selpop').length);
   await pg.mouse.click(org[0]+900,org[1]+600);await sleep(250);const after=await pg.evaluate(()=>document.querySelectorAll('.selpop').length);ok(open>=1&&after===0,`${name}: #${id} list opens (${open}) and closes after a click on the empty canvas (${after} left)`);
   await selectObjs(sel);}}
await popTest('single shape',[0],['selMore','selSize','selStyle']);
await popTest('two shapes',[0,1],['selMore']);
await pg.evaluate(src=>{const S=WB.app;S.board.objs.push({id:'I',t:'image',x:320,y:450,w:100,h:70,src});S.render()},IMG);
await popTest('image',[2],['selMore']);
// Escape closes too
await selectObjs([0]);await(await pg.$('#selMore')).click();await sleep(150);const o1=await pg.evaluate(()=>document.querySelectorAll('.selpop').length);await pg.keyboard.press('Escape');await sleep(200);const o2=await pg.evaluate(()=>document.querySelectorAll('.selpop').length);ok(o1>=1&&o2===0,`Escape closes the selection More list (${o1} -> ${o2})`);
// pen thickness 1-10
await pg.click('#tInk');await sleep(250);await pg.click('#ink0');await sleep(250);if(!(await pg.$('#inkpop'))){await pg.click('#ink0');await sleep(300);}
const sl=await pg.evaluate(()=>{const e=document.getElementById('inkW');return {t:e.getBoundingClientRect().toJSON()}});
await pg.mouse.click(sl.t.right-1,sl.t.y+sl.t.height/2);await sleep(200);const lv=await pg.evaluate(()=>({v:document.getElementById('inkWVal').textContent,tt:document.getElementById('ink0').title,w:WB.app.inks[0].w}));
ok(lv.v==='10'&&lv.w===8,`pen thickness slider reaches 10 at the far right (value ${lv.v}, width ${lv.w}, tooltip "${lv.tt}")`);
await pg.screenshot({path:`${OUT}/pen-10.png`});
// multi-image insert
await pg.keyboard.press('Escape');await pg.evaluate(()=>{const S=WB.app;S.board.objs=[];S.setTool('select');S.render()});
const multi=await pg.evaluate((src)=>document.getElementById('fileImage').multiple,IMG);ok(multi===true,'image picker allows selecting several files');
fs.writeFileSync('/tmp/mi-a.png',Buffer.from(IMG.split(',')[1],'base64'));fs.copyFileSync('/tmp/mi-a.png','/tmp/mi-b.png');fs.copyFileSync('/tmp/mi-a.png','/tmp/mi-c.png');
const inp=await pg.$('#fileImage');await inp.uploadFile('/tmp/mi-a.png','/tmp/mi-b.png','/tmp/mi-c.png');await sleep(900);
const mi=await pg.evaluate(()=>WB.app.board.objs.filter(o=>o.t==='image').map(o=>({x:o.x,y:o.y,w:o.w,h:o.h})));
ok(mi.length===3&&Math.abs(mi[1].x-(mi[0].x+mi[0].w+24))<0.5&&mi[0].y===mi[1].y&&mi[1].y===mi[2].y,`three images picked together land as one row, 24 px apart (${mi.length} images)`);
await pg.screenshot({path:`${OUT}/multi-image.png`});
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
