// Lane title colour follows the band: a dark band gets a light title, and an explicit colour always wins.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
await pg.evaluate(()=>{const S=WB.app;S.addSwimlane('h');S.addSwimlane('h');S.addSwimlane('h');
  const [c,b,a]=S.board.objs; a.text='Default band';b.text='Dark band';c.text='Explicit colour';
  a.x=100;a.y=100;a.w=300;a.h=150;
  b.x=100;b.y=300;b.w=300;b.h=150;b.headfill='#2b2b2b';
  c.x=100;c.y=500;c.w=300;c.h=150;c.headfill='#2b2b2b';c.color='#ffd166';
  S.sel=[];S.renderChrome();S.render();});
await sleep(300);
const colours=await pg.evaluate(()=>{const S=WB.app,proto=CanvasRenderingContext2D.prototype,orig=proto.fillText,seen=[];
  proto.fillText=function(t,x,y,mw){seen.push({t:String(t),c:String(this.fillStyle)});return orig.apply(this,arguments);};
  S.render();proto.fillText=orig;return seen;});
const of=(t)=>{const hits=colours.filter(c=>c.t===t);return hits.length?hits[hits.length-1].c:'none';};
ok(/^#(1f1f1f|201f1e|20,31,30)$/i.test(of('Default band'))||of('Default band')==='#201f1e','a lane on the default light band keeps a dark title ('+of('Default band')+')');
ok(of('Dark band')==='#ffffff','a lane on a dark band gets a light title ('+of('Dark band')+')');
ok(of('Explicit colour')==='#ffd166','an explicit title colour is never overridden ('+of('Explicit colour')+')');
// the band itself is still painted in its own colour
const px=await pg.evaluate(()=>{const S=WB.app,l=S.board.objs.find(o=>o.headfill==='#2b2b2b'&&!o.color),v=S.board.view,c=document.getElementById('board'),x=c.getContext('2d');
  return Array.from(x.getImageData(Math.round((l.x+l.w*0.8)*v.z+v.x),Math.round((l.y+8)*v.z+v.y),1,1).data).slice(0,3);});
ok(px[0]<80&&px[1]<80&&px[2]<80,'the dark band is painted dark ('+px.join(',')+')');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log('\n'+pass+' passed, '+fail+' failed');
await br.close();srv.close();process.exit(fail?1:0);})();
