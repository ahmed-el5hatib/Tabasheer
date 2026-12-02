// Re-entering text that was written before (Arabic and Latin), at 100% and 192% zoom: type, leave, double-click, edit, leave, repeat.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1430,height:803}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});
for(const z of [1,1.92]){
 await pg.evaluate((z)=>{const S=WB.app;S.setTool('select');S.board.objs=[];S.board.view={x:60,y:40,z};S.sel=[];S.render()},z);await sleep(200);
 // create a text box the way a user does: Text tool, click, type
 await pg.click('#tText');await sleep(150);await pg.mouse.click(org[0]+300,org[1]+250);await sleep(300);
 await pg.keyboard.type('Hello ');await pg.evaluate(()=>{const t=document.getElementById('inlineEdit');t.value='\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064a\u0643\u0645';t.dispatchEvent(new Event('input',{bubbles:true}))});await sleep(100);
 await pg.mouse.click(org[0]+900,org[1]+650);await sleep(300);
 const o1=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return o&&{text:o.text,w:o.w,wFit:o.wFit,size:o.size}});ok(o1&&o1.text.includes('السلام'),`zoom ${z}: Arabic text committed (${JSON.stringify(o1)})`);
 const c=await pg.evaluate(()=>{const o=WB.app.board.objs[0],b=WB.bbox(o),v=WB.app.board.view;return [(b.x+b.w/2)*v.z+v.x,(b.y+b.h/2)*v.z+v.y]});
 for(let round=1;round<=3;round++){
  await pg.mouse.click(org[0]+c[0],org[1]+c[1],{count: 2});await sleep(350);
  const ed=await pg.evaluate(()=>{const t=document.getElementById('inlineEdit');if(!t)return null;const r=t.getBoundingClientRect(),cs=getComputedStyle(t);return {w:r.width,h:r.height,sw:t.scrollWidth,sh:t.scrollHeight,ws:cs.whiteSpace,ov:cs.overflow,fs:cs.fontSize,val:t.value}});
  ok(ed&&ed.sw<=ed.w+1&&ed.sh<=ed.h+1,`zoom ${z} edit ${round}: editor shows the whole text without clipping or wrapping (${ed&&JSON.stringify(ed)})`);
  if(round===1)await pg.screenshot({path:`${OUT}/reedit-z${z}.png`});
  await pg.keyboard.press('End');await pg.keyboard.type(' ا'+round);await sleep(150);
  await pg.mouse.click(org[0]+900,org[1]+650);await sleep(300);
  const o2=await pg.evaluate(()=>WB.app.board.objs[0].text);ok(o2.endsWith('ا'+round),`zoom ${z} edit ${round}: edit committed (${o2})`);
 }
 await pg.screenshot({path:`${OUT}/reedit-after-z${z}.png`});
}
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
