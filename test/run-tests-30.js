// Laser trail continuity: drag the laser with real mouse events (slow, fast and a curve), freeze at the end of the drag and measure along the trail's centre line.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(300);
await pg.click('#tInk');await sleep(200);await pg.click('#inkLaser');await sleep(200);
ok(await pg.evaluate(()=>WB.app.tool==='laser'),'laser tool selected');
const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});
async function stroke(name,pts,dt){await pg.mouse.move(org[0]+pts[0][0],org[1]+pts[0][1]);await pg.mouse.down();for(const p of pts.slice(1)){await pg.mouse.move(org[0]+p[0],org[1]+p[1]);if(dt)await sleep(dt)}
  const gap=await pg.evaluate(()=>{const L=WB.app.laser,z=WB.app.board.view.z;let m=0;for(let i=1;i<L.length;i++)m=Math.max(m,Math.hypot(L[i].x-L[i-1].x,L[i].y-L[i-1].y)*z);return m});ok(gap<=12.5,name+': largest gap between trail samples is '+gap.toFixed(1)+' screen px (mouse moved up to 50 px per event)');
  // freeze time: stop the fade so the picture can be measured
  await pg.evaluate(()=>{const n=performance.now();WB.app.laser.forEach((p,i,a)=>{p.t=n-(a.length-i)*2});});await sleep(60);
  const clip={x:org[0],y:org[1],width:700,height:420};await pg.screenshot({path:`${OUT}/laser-${name}.png`,clip});await pg.mouse.up();await sleep(1200)}
const line=(n,step)=>Array.from({length:n},(_,i)=>[100+i*step,150+Math.sin(i/6)*60]);
await stroke('slow',line(80,6),8);
await stroke('fast',line(12,50),0);
await stroke('flick',[[100,300],[400,100],[640,350]],0);
// continuity metric from the saved PNGs, measured in page-independent python afterwards
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
