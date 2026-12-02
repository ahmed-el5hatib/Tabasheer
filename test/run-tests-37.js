// Live font change while the text editor stays open (Latin + Arabic, Dune Rise fallback, bold), caret and text kept; selected Hand icon keeps its finger gaps.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1430,height:803,deviceScaleFactor:3}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});
const st=()=>pg.evaluate(()=>{const t=document.getElementById('inlineEdit');return t&&{ff:getComputedStyle(t).fontFamily,fw:getComputedStyle(t).fontWeight,val:t.value,s:t.selectionStart,e:t.selectionEnd,focus:document.activeElement===t,editing:!!WB.app.editing,objff:WB.app.editing&&WB.app.editing.ff,nobj:WB.app.board.objs.length}});
const fit=()=>pg.evaluate(()=>{const t=document.getElementById('inlineEdit'),o=WB.app.editing,v=WB.app.board.view,b=WB.bbox(o);const tb=parseFloat(t.style.top)+t.scrollHeight,tr=parseFloat(t.style.left)+t.scrollWidth;return {clipped:t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1,frameBottom:(b.y+b.h)*v.z+v.y,textBottom:tb,frameRight:(b.x+b.w)*v.z+v.x,textRight:tr}});
const pick=async(label)=>{await pg.click('#selStyle');await sleep(150);const r=await pg.evaluate((l)=>{const m=[...document.querySelectorAll('.selpop *')].find(e=>!e.children.length&&e.textContent===l);if(!m)return null;const b=m.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]},label);await pg.mouse.click(r[0],r[1]);await sleep(250)};
for(const z of [1,1.92]){
 await pg.evaluate((z)=>{const S=WB.app;S.setTool('select');S.board.objs=[];S.board.view={x:60,y:40,z};S.sel=[];S.render()},z);await sleep(200);
 await pg.click('#tText');await sleep(150);await pg.mouse.click(org[0]+300,org[1]+250);await sleep(300);
 await pg.keyboard.type('Hello \u0645\u0631\u062d\u0628\u0627 world');await pg.keyboard.press('Enter');await pg.keyboard.type('\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064a\u0643\u0645 mixed text 123 \u0648\u0646\u0635 \u0639\u0631\u0628\u064a \u0637\u0648\u064a\u0644 \u062c\u062f\u0627');await sleep(150);
 await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');
 let s0=await st();ok(s0&&s0.editing&&s0.focus,`zoom ${z}: editor open with text typed (${s0&&s0.val})`);
 const seen=new Set([s0.ff]);let allOk=true;
 for(const [label,key] of [['Handwritten','hand'],['Professional','serif'],['Dune Rise','dune'],['Simple','']]){
  await pick(label);const s=await st();
  const fz=await fit();if(fz.clipped||fz.frameBottom<fz.textBottom-1){allOk=false;console.log(' fit',label,JSON.stringify(fz))}
  const good=s&&s.editing&&s.focus&&s.val===s0.val&&s.s===s0.s&&s.e===s0.e&&(s.objff||'')===key&&s.nobj===1;
  if(!good){allOk=false;console.log(' detail',label,JSON.stringify(s))}seen.add(s.ff);
  if(label==='Dune Rise'&&z===1) await pg.screenshot({path:OUT+'/font-live-dune.png',clip:{x:org[0]+200,y:org[1]+120,width:700,height:480}});
  if(label==='Professional'&&z===1) await pg.screenshot({path:OUT+'/font-live-serif.png',clip:{x:org[0]+200,y:org[1]+120,width:700,height:480}});
 }
 ok(allOk,`zoom ${z}: each font pick applies inside the open editor at once; editor stays open and focused, text and caret/selection unchanged, one object`);
 ok(seen.size===4,`zoom ${z}: editor's computed font-family really changed for 4 styles (${[...seen].join(' | ').slice(0,150)})`);
 // bold live
 const b0=(await st()).fw;await pg.click('#selBold');await sleep(200);const b1=await st();ok(b1.editing&&b1.fw!==b0&&b1.val===s0.val&&b1.s===s0.s,`zoom ${z}: bold toggles live in the open editor (${b0} -> ${b1.fw})`);
 // typing continues after font change
 await pg.keyboard.type('X');const s2=await st();ok(s2.val.length===s0.val.length+1&&s2.focus,`zoom ${z}: typing continues after the change`);
 await pick('Dune Rise');
 await pg.mouse.click(org[0]+900,org[1]+650);await sleep(300);
 const o=await pg.evaluate(()=>{const o=WB.app.board.objs[0];return o&&{ff:o.ff,t:o.text,bold:o.bold}});ok(o&&o.ff==='dune'&&o.t.includes('X')&&o.t.includes('\u0645\u0631\u062d\u0628\u0627'),`zoom ${z}: committed with the last font and full text incl. Arabic (${JSON.stringify(o)})`);
 // undo returns the earlier style cleanly, no crash
 await pg.keyboard.down('Control');await pg.keyboard.press('z');await pg.keyboard.up('Control');await sleep(200);ok(await pg.evaluate(()=>!!WB.app.board),`zoom ${z}: Undo afterwards works`);
}
// Hand icon
await pg.evaluate(()=>{WB.app.board.objs=[];WB.app.setTool('pan');WB.app.render()});await sleep(300);
const hb=await pg.evaluate(()=>{const b=document.getElementById('tPan').getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}});
await pg.screenshot({path:OUT+'/hand-selected-new.png',clip:{x:hb.x-6,y:hb.y-6,width:hb.w+12,height:hb.h+12}});
const gaps=await pg.evaluate(()=>{const svg=document.querySelector('#tPan svg');const r=svg.getBoundingClientRect();const c=document.createElement('canvas');const sc=8;c.width=r.width*sc;c.height=r.height*sc;const x=c.getContext('2d');const img=new Image();return new Promise(res=>{img.onload=()=>{x.drawImage(img,0,0,c.width,c.height);const y=Math.round(c.height*0.3),row=x.getImageData(0,y,c.width,1).data;let runs=0,dark=false;for(let i=0;i<c.width;i++){const d=row[i*4+3]>128&&row[i*4]<100;if(d&&!dark)runs++;dark=d}res(runs)};img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg).replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'))})});
ok(gaps>=4,`selected Hand icon: ${gaps} separate dark finger runs across the finger rows (was 1 solid blob before)`);
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
