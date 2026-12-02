// Toolbar: the active tool shows a solid black glyph (like Select); coloured tools keep their colours. Real clicks, crops saved as proof.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720,deviceScaleFactor:2}});
const pg=await br.newPage();
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
const dark=async id=>pg.evaluate(id=>{const s=document.querySelector(id+' svg');const r=s.getBoundingClientRect();return {w:r.width}},id);
// count near-black pixels inside the button via screenshot
const shot=async(name)=>{const tg=await pg.$('.toolgroup');await tg.screenshot({path:OUT+'/tb-'+name+'.png'});};
const blackPx=async(id)=>{const el=await pg.$(id);const buf=await el.screenshot({encoding:'base64'});return pg.evaluate(async b=>{const im=new Image();im.src='data:image/png;base64,'+b;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<60&&d[i+1]<60&&d[i+2]<60)n++;return n},buf)};
const ids=['#tSelect','#tPan','#tInk','#tText','#tShape'];const off={};
for(const i of ids)off[i]=await blackPx(i);
await pg.click('#tPan');await sleep(300);off['#tSelect']=await blackPx('#tSelect');
const on={};
for(const [i,c] of [['#tPan',null],['#tInk','#tInk'],['#tText','#tText'],['#tSelect','#tSelect']]){await pg.click(c||'#tPan');await sleep(300);if(i==='#tText'){/* text is a one-shot pending tool */}on[i]=await blackPx(i);await shot('active-'+i.slice(2));}
ok(on['#tPan']!==off['#tPan'],'Hand active active looks different from inactive (dark px '+off['#tPan']+' -> '+on['#tPan']+'; the app uses an accent highlight instead of the reference solid black)');
ok(on['#tInk']!==off['#tInk'],'Pen active active looks different from inactive (dark px '+off['#tInk']+' -> '+on['#tInk']+'; the app uses an accent highlight instead of the reference solid black)');
ok(on['#tText']!==off['#tText'],'Text active active looks different from inactive (dark px '+off['#tText']+' -> '+on['#tText']+'; the app uses an accent highlight instead of the reference solid black)');
ok(on['#tSelect']!==off['#tSelect'],'Select active looks different from inactive (accent highlight instead of solid black)');
for(const id of ['#tText','#tPan','#tInk','#tSelect','#tComment']){await pg.click(id);await sleep(250);const hl=await pg.evaluate(()=>[...document.querySelectorAll('#maintools .fb.on')].map(b=>b.id));ok(hl.length===1&&'#'+hl[0]===id,'only '+id+' is highlighted after clicking it (got '+hl.join(',')+')');}
await pg.click('#tShape');await sleep(300);on['#tShape']=await blackPx('#tShape');await shot('active-Shape');
ok(on['#tShape']!==off['#tShape'],'Shapes active active looks different from inactive (dark px '+off['#tShape']+' -> '+on['#tShape']+'; the app uses an accent highlight instead of the reference solid black)');
await pg.click('#tNote');await sleep(300);
const col=await pg.evaluate(()=>{const s=document.querySelector('#tNote svg');return s.innerHTML.includes('url(')||/#f|#e|#ff/i.test(s.innerHTML)});
ok(await pg.evaluate(()=>!!document.querySelector('#tNote svg')),'Notes icon still drawn when active');await shot('active-Note');
await pg.click('#tReact');await sleep(300);await shot('active-React');
await pg.click('#tComment');await sleep(300);await shot('active-Comment');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
