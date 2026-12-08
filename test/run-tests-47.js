// More menu layout: labels stay inside their cell, cells never overlap, the grid scrolls inside the window, and the
// layers/group/ungroup entries carry their own icons.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const measure=`(()=>{const items=[...document.querySelectorAll('.menu.moregrid .mi')];
  const rects=items.map(b=>{const r=b.getBoundingClientRect();const l=b.querySelector('.lab').getBoundingClientRect();return{box:{x:r.x,y:r.y,w:r.width,h:r.height},lab:{x:l.x,y:l.y,w:l.width,h:l.height},text:b.querySelector('.lab').textContent,ico:(b.querySelector('.ico')||{}).innerHTML||''};});
  let overlap=0,escape=0;
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i].box,b=rects[j].box;
    const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
    if(ox>1&&oy>1)overlap++;}
  for(const r of rects){if(r.lab.y<r.box.y-1||r.lab.y+r.lab.h>r.box.y+r.box.h+1||r.lab.x<r.box.x-1||r.lab.x+r.lab.w>r.box.x+r.box.w+1)escape++;}
  const m=document.querySelector('.menu.moregrid').getBoundingClientRect();
  const xs=new Set(rects.map(r=>Math.round(r.box.x)));
  const ico={};for(const r of rects)ico[r.text]=r.ico;
  return{count:rects.length,overlap,escape,cols:xs.size,top:m.top,bottom:m.bottom,vh:innerHeight,maxLab:Math.max(...rects.map(r=>r.lab.h)),ico};})()`;
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.click('#tMore');await sleep(350);
let d=await pg.evaluate(measure);
ok(d.count>=18,'More menu lists its entries ('+d.count+')');
ok(d.overlap===0,'no two More cells overlap ('+d.overlap+' overlapping pairs)');
ok(d.escape===0,'every More label stays inside its cell ('+d.escape+' outside)');
ok(d.maxLab<=36.5,'long labels are clamped to three lines (tallest '+d.maxLab.toFixed(1)+'px)');
ok(d.top>=0&&d.bottom<=d.vh,'the More menu fits the window and scrolls inside it ('+Math.round(d.top)+'-'+Math.round(d.bottom)+' of '+d.vh+')');
ok(d.cols===3,'the grid stays three columns wide ('+d.cols+')');
ok(d.ico['Layers']&&d.ico['Group selection (Ctrl+G)']&&d.ico['Ungroup selection (Ctrl+Shift+G)'],'the three new entries have icons');
ok(d.ico['Layers']!==d.ico['Group selection (Ctrl+G)']&&d.ico['Group selection (Ctrl+G)']!==d.ico['Ungroup selection (Ctrl+Shift+G)']&&d.ico['Layers']!==d.ico['Ungroup selection (Ctrl+Shift+G)'],'their icons are three different drawings');
const tall=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>/Teaching calculators/.test(x.textContent));return b?b.getBoundingClientRect().height:0;});
ok(tall>0&&tall<=81,'the tallest label entry still sits in one 80px row ('+tall.toFixed(1)+'px)');
await pg.keyboard.press('Escape');await sleep(200);
const ph=await br.newPage();ph.on('pageerror',e=>errs.push(e.message));
await ph.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await ph.goto('http://127.0.0.1:'+srv.address().port+'/');await ph.waitForSelector('body[data-ready]');await ph.tap('#newBoard');await ph.waitForSelector('#board');await sleep(400);
await ph.tap('#tMore');await sleep(350);
d=await ph.evaluate(measure);
ok(d.overlap===0&&d.escape===0,'phone: cells still do not overlap and labels stay inside ('+d.overlap+'/'+d.escape+')');
ok(d.bottom<=d.vh+1,'phone: the More menu fits the screen height ('+Math.round(d.bottom)+' of '+d.vh+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
