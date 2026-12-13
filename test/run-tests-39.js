// Eraser ring must disappear as soon as ANY other tool/item is chosen (toolbar buttons, ink-bar items, shortcuts, menus), and when the pointer leaves the board.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1430,height:803,deviceScaleFactor:1}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const ring=()=>pg.evaluate(()=>{const c=document.getElementById('board'),x=c.getContext('2d'),d=window.devicePixelRatio||1;const im=x.getImageData(Math.round(430*d),Math.round(330*d),Math.round(140*d),Math.round(140*d)).data;let n=0;for(let i=0;i<im.length;i+=4)if(im[i]<200&&im[i+3]>0)n++;return {px:n,st:!!WB.app.eraserAt,tool:WB.app.tool}});
const toErase=async()=>{await pg.evaluate(()=>{WB.app.tool='erase';WB.app.renderChrome()});await pg.mouse.move(500,400);await pg.mouse.move(502,401);await sleep(120)};
const items=[['#tSelect','select'],['#tPan','hand'],['#tInk','ink'],['#tNote','sticky note'],['#tReact','reactions'],['#tText','text'],['#tShape','shapes'],['#ink0','pen 1'],['#ink3','highlighter'],['#inkLaser','laser'],['#inkLasso','lasso'],['#inkRuler','ruler']];
let first=true;
for(const [sel,name] of items){
  await toErase();const a=await ring();
  if(first){ok(a.st&&a.px>20,'ring visible with the eraser ('+a.px+' px)');first=false}
  const exists=await pg.evaluate((s)=>!!document.querySelector(s),sel);if(!exists){console.log('SKIP '+name+' (no '+sel+')');continue}
  // real mouse click on the item: pointer leaves the board onto the toolbar, then the click selects it
  const b=await pg.evaluate((s)=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel);
  await pg.mouse.move(b[0],b[1],{steps:3});await sleep(60);
  const mid=await ring();
  await pg.mouse.click(b[0],b[1]);await sleep(200);
  const z=await ring();
  ok(mid.px===0&&!mid.st,name+': ring gone as soon as the pointer is on the toolbar');
  ok(z.px===0&&!z.st,name+': ring gone after choosing it (tool now '+z.tool+')');
  await pg.keyboard.press('Escape');await sleep(50);
}
// keyboard shortcuts away from the eraser
for(const [k,name] of [['KeyV','select'],['KeyW','pen']]){await toErase();await pg.keyboard.down('Alt');await pg.keyboard.press(k);await pg.keyboard.up('Alt');await sleep(150);const z=await ring();ok(z.px===0&&!z.st,'shortcut Alt+'+k+' ('+name+'): ring gone, tool '+z.tool)}
// programmatic tool changes
for(const t of ['select','pan','lasso','laser','ink0']){await toErase();await pg.evaluate((t)=>{WB.app.tool=t;WB.app.renderChrome()},t);await sleep(150);const z=await ring();ok(z.px===0&&!z.st,'tool '+t+' set from code: ring gone')}
// settings menu / pointer leaving the window
await toErase();await pg.mouse.move(1415,20,{steps:4});await sleep(100);let z=await ring();ok(z.px===0&&!z.st,'pointer on the top bar: ring gone');
await toErase();await pg.click('#bSettings');await sleep(150);z=await ring();ok(z.px===0&&!z.st,'opening a menu: ring gone');
// the help list names every tool key it has: lasso, laser and the ruler were missing from it
const helpRows=await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Help');if(b)b.click();return null;});
await sleep(300);
const rows=await pg.evaluate(()=>{const m=document.querySelector('.modal-bg');return m?Array.from(m.querySelectorAll('tr')).map(tr=>[tr.children[0].textContent.trim(),tr.children[1].textContent.trim()]):[]});
const rowOf=(t)=>rows.find(r=>r[0]===t);
ok(!!rowOf('Lasso')&&/Alt \+ Q/.test(rowOf('Lasso')[1]),'the help list names the lasso key ('+JSON.stringify(rowOf('Lasso'))+')');
ok(!!rowOf('Laser pointer')&&/Alt \+ L/.test(rowOf('Laser pointer')[1]),'the help list names the laser key ('+JSON.stringify(rowOf('Laser pointer'))+')');
ok(!!rowOf('Ruler on / off')&&/Alt \+ R/.test(rowOf('Ruler on / off')[1]),'the help list names the ruler key ('+JSON.stringify(rowOf('Ruler on / off'))+')');
await pg.evaluate(()=>{const m=document.querySelector('.modal-bg');if(m)m.remove()});
for(const [key,want] of [['KeyQ','lasso'],['KeyL','laser']]){await pg.evaluate(()=>{WB.app.tool='select';WB.app.renderChrome()});await pg.keyboard.down('Alt');await pg.keyboard.press(key);await pg.keyboard.up('Alt');await sleep(150);
  const t=await pg.evaluate(()=>WB.app.tool);ok(t===want,'Alt+'+key.slice(3)+' picks the '+want+' ('+t+')')}
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
