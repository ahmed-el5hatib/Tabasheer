// Two-finger pinch zooms and pans the board (real CDP touch events at 390x844).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.tap('#newBoard');await pg.waitForSelector('#board');await sleep(500);
const c=await pg.createCDPSession();const V=()=>pg.evaluate(()=>({...WB.app.board.view}));
const tp=(t,pts)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:pts.map((p,i)=>({x:p[0],y:p[1],id:i}))});
const v0=await V();
await tp('touchStart',[[150,400],[240,400]]);
for(let i=1;i<=10;i++){await tp('touchMove',[[150-i*6,400],[240+i*6,400]]);await sleep(20)}
await tp('touchEnd',[]);await sleep(200);const v1=await V();
ok(v1.z>v0.z*1.3,'pinch out zooms in: z '+v0.z.toFixed(2)+' -> '+v1.z.toFixed(2));
await tp('touchStart',[[150,400],[240,400]]);
for(let i=1;i<=10;i++){await tp('touchMove',[[150+i*8,400+i*10],[240+i*8,400+i*10]]);await sleep(20)}
await tp('touchEnd',[]);await sleep(200);const v2=await V();
ok(Math.hypot(v2.x-v1.x,v2.y-v1.y)>30,'two-finger drag pans: ('+v1.x.toFixed(0)+','+v1.y.toFixed(0)+') -> ('+v2.x.toFixed(0)+','+v2.y.toFixed(0)+')');
ok(Math.abs(v2.z-v1.z)<0.05*v1.z,'pure two-finger drag keeps zoom');
ok(await pg.evaluate(()=>WB.app.board.objs.length)===0,'gestures draw nothing');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
