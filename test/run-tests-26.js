// Visual-geometry checks for the ink popups (DOM geometry, Linux Chrome, not a pixel diff against the original).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));await pg.click('#tInk');await sleep(300);
for(const id of ['ink0','ink1','ink2','ink3']){await pg.click('#'+id);await sleep(250);if(!(await pg.$('#inkpop'))){await pg.click('#'+id);await sleep(300);}
const r=await pg.evaluate(()=>{const c=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return b.y+b.height/2};const pv=document.querySelector('.strokeprev svg').getBoundingClientRect();const hl=!document.querySelector('#inkA');return {w:c('#inkW .thumb'),v:c('#inkWVal'),a:c('#inkA .thumb'),ap:c('.alphaprev'),n:c('.arow input'),line:pv.y+20,txt:document.querySelector('#inkpop').innerText,hl}});
if(!r.hl){ok(Math.abs(r.w-r.line)<=1&&Math.abs(r.v-r.line)<=1,id+': size thumb and value are centred on the stroke preview line');ok(Math.abs(r.a-r.ap)<=1&&Math.abs(r.n-r.ap)<=1.5,id+': opacity thumb and box are centred on the opacity bar');}
else ok(Math.abs(r.w-r.v)<=1,id+' (highlighter): size thumb and value share a centre');
ok(!/\b(null|undefined|NaN)\b/.test(r.txt),id+': popup text has no null/undefined/NaN');
await pg.keyboard.press('Escape');}
await pg.click('#bSettings');await sleep(300);
const c=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#menu .mi')].find(x=>/Collaborative/.test(x.textContent));const t=b.querySelector('.toggle');return {dis:b.classList.contains('dis'),off:t&&t.classList.contains('off'),title:b.title}});
ok(c.dis&&c.off&&/offline/i.test(c.title),'Collaborative cursors is shown off and disabled with an offline explanation');
await pg.click('#menu .mi.dis');await sleep(100);ok(!!(await pg.$('#menu .mi.dis .toggle.off')),'clicking the disabled item does not turn it on');
await pg.screenshot({path:'/tmp/qa/settings-collab.png',clip:{x:880,y:60,width:400,height:420}});
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
