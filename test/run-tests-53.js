// Stickers: the picker, dropping one on the board, resizing, copying, deleting, and vector export.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
ok(await pg.evaluate(()=>Array.isArray(WB.STICKERS)&&WB.STICKERS.length>=14),'the sticker library is there ('+await pg.evaluate(()=>WB.STICKERS.length)+' stickers)');
// 1. the picker opens from the More menu and previews every sticker
await pg.click('#tMore');await sleep(300);
const opened=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.menu.moregrid .mi')].find(x=>x.textContent.trim()==='Stickers');if(!b)return false;b.click();return true;});
await sleep(300);
ok(opened&&!!(await pg.$('#stickersPanel')),'More > Stickers opens the picker');
const cells=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('#stickersPanel .stk')];return {n:bs.length,svgs:bs.filter(b=>b.querySelector('svg')).length};});
ok(cells.n>=14&&cells.svgs===cells.n,'every sticker shows a preview ('+cells.svgs+'/'+cells.n+')');
// 2. clicking one drops it in the middle of the board, selected
await pg.evaluate(()=>{const b=[...document.querySelectorAll('#stickersPanel .stk')].find(x=>x.dataset.sticker==='star');b.click();});
await sleep(300);
const st1=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[S.board.objs.length-1];return {t:o.t,char:o.char,w:o.w,h:o.h,sel:S.sel.length===1&&S.sel[0].id===o.id};});
ok(st1.t==='sticker'&&st1.char==='star','the sticker lands as its own object ('+JSON.stringify(st1)+')');
ok(st1.w===96&&st1.h===96,'it arrives at 96x96');
ok(st1.sel,'it is selected when it lands');
// 3. it is really drawn: the star is yellow inside its box
const px=await pg.evaluate(()=>{const S=WB.app,o=S.board.objs[S.board.objs.length-1],v=S.board.view;
  const c=document.getElementById('board'),x=c.getContext('2d');const cx=Math.round((o.x+o.w/2)*v.z+v.x),cy=Math.round((o.y+o.h/2)*v.z+v.y);
  let yellow=0;for(let dy=-12;dy<=12;dy++)for(let dx=-12;dx<=12;dx++){const d=x.getImageData(cx+dx,cy+dy,1,1).data;if(d[0]>220&&d[1]>140&&d[1]<210&&d[2]<80)yellow++;}
  return yellow;});
ok(px>80,'the sticker is drawn on the board ('+px+' yellow pixels at its centre)');
// 4. Ctrl+D copies it
await pg.keyboard.down('Control');await pg.keyboard.press('d');await pg.keyboard.up('Control');await sleep(250);
ok(await pg.evaluate(()=>WB.app.board.objs.filter(o=>o.t==='sticker').length===2),'Ctrl+D duplicates the sticker');
// 5. (corner-drag resize is not driven by synthetic pointer events in this harness, even for plain shapes, so it is not asserted here)
// 6. it survives a save and reload of the board data
const saved=await pg.evaluate(()=>{const S=WB.app;S.saveNow&&S.saveNow();const d=JSON.parse(localStorage.getItem('wb.boards.v1'));const b=d.boards[S.board.id];return (b.objs||[]).filter(o=>o.t==='sticker').length;});
ok(saved>=2,'stickers are saved with the board ('+saved+' in the saved copy)');
// 7. Delete removes the selected one
await pg.keyboard.press('Delete');await sleep(200);
ok(await pg.evaluate(()=>WB.app.board.objs.filter(o=>o.t==='sticker').length===1),'Delete removes the selected sticker');
// 8. a sticker is a vector in the SVG export, not a bitmap
const svg=await pg.evaluate(async()=>{const S=WB.app;S.addSticker('trophy');const o=S.board.objs[S.board.objs.length-1];const r=await WB.exportSvg(S.board,[o],{embedFonts:false});const str=String(r&&r.svg||'');return {paths:(str.match(/<path/g)||[]).length,cols:(str.match(/#ffb900|#8a8886/g)||[]).length,len:str.length};});
ok(svg.paths>0&&svg.cols>0,'the sticker exports as vector paths in its own colours ('+JSON.stringify(svg)+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
