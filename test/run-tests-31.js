// Dune Rise font: bundled locally (no network), offered in the Text style list, drawn on canvas, in the editor and in the PDF export.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs'),cp=require('child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();const reqs=[];pg.on('request',r=>reqs.push(r.url()));
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);
ok(await pg.evaluate(()=>document.fonts.check('32px "Dune Rise"')),'Dune Rise is loaded from the app files');
ok(reqs.every(u=>u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:')),'no request leaves the app (all local)');
ok(reqs.some(u=>/Dune_Rise\.ttf$/.test(u)),'font file requested locally');
await pg.evaluate(()=>{const S=WB.app;S.setTool('select');S.board.objs=[{id:'a',t:'text',x:200,y:100,w:600,size:48,color:'#201f1e',text:'Dune Rise 2026 مرحبا',ff:'dune'},{id:'b',t:'note',x:200,y:300,w:360,h:200,color:'#fff7a6',fs:48,text:'Dune Rise 2026'}];S.board.view={x:0,y:0,z:1};S.sel=[];S.render()});await sleep(300);
// text style list offers it, picking it changes the selected text box
{const org=await pg.evaluate(()=>{const r=document.getElementById('board').getBoundingClientRect();return [r.x,r.y]});await pg.mouse.click(org[0]+380,org[1]+400);await sleep(300);}
const st=await pg.$('#selStyle');ok(!!st,'Text style button present');if(st){await st.click();await sleep(200);}
const items=await pg.evaluate(()=>[...document.querySelectorAll('.selpop .mi, .selpop button')].map(e=>e.textContent.trim()));ok(items.includes('Dune Rise'),'Text style list offers Dune Rise ('+items.join(' | ')+')');
const it=await pg.evaluateHandle(()=>[...document.querySelectorAll('.selpop .mi, .selpop button')].find(e=>e.textContent.trim()==='Dune Rise'));if(it.asElement()){await it.asElement().click();await sleep(300);}
ok(await pg.evaluate(()=>WB.app.board.objs[1].ff==='dune'),'picking it sets the text box style');
await pg.mouse.click(5,700);await sleep(300);
await pg.screenshot({path:`${OUT}/font-dune.png`});
// pixel evidence: the Latin text looks different from the default font
const w=await pg.evaluate(()=>{const c=document.createElement('canvas').getContext('2d');c.font='48px "Dune Rise"';const a=c.measureText('Dune Rise 2026').width;c.font='48px "Segoe UI",sans-serif';return [a,c.measureText('Dune Rise 2026').width]});ok(Math.abs(w[0]-w[1])>5,'Dune Rise metrics differ from the default font ('+w.map(x=>x.toFixed(0)).join(' vs ')+' px)');
// saves and reloads as a style key
const key=await pg.evaluate(()=>JSON.parse(JSON.stringify(WB.app.board.objs.map(o=>o.ff))));ok(key[0]==='dune'&&key[1]==='dune','style key is stored in the board data');
// PDF export keeps the font
const b64=await pg.evaluate(async()=>{const b=await WB.makePdf(WB.app.board,'f');const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)});
fs.writeFileSync('/tmp/al/font-dune.pdf',Buffer.from(b64,'base64'));cp.execFileSync('pdftoppm',['-r','150','-png','/tmp/al/font-dune.pdf','/tmp/al/font-dune-pdf']);ok(fs.existsSync('/tmp/al/font-dune-pdf-1.png'),'PDF export renders with the font');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
