// New objects (reaction, elbow connector, styled note): board-file save/open, page reload persistence, PNG export render (regression, not parity)
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8400+Math.floor(Math.random()*100));const url='http://127.0.0.1:'+srv.address().port+'/';
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:672}});
const pg=await br.newPage();await pg.goto(url);await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
await ev(()=>{const a=WB.app;a.board.view={x:0,y:0,z:1};a.board.objs.push(
 {id:WB.uid(),t:'react',emoji:'🔥',x:100,y:100,size:80},
 {id:WB.uid(),t:'shape',kind:'elbow',x:300,y:100,w:200,h:80,color:'#e81123',width:4},
 {id:WB.uid(),t:'note',x:100,y:250,w:305,h:305,color:'#f18992',text:'Hello',fs:48,ff:'serif',bold:true,liked:true});a.render&&a.render();});
const snap=()=>ev(()=>JSON.stringify(WB.app.board.objs.map(o=>({t:o.t,k:o.kind,e:o.emoji,fs:o.fs,ff:o.ff,b:o.bold,l:o.liked,x:o.x,y:o.y,w:o.w,h:o.h,s:o.size}))));
const s0=await snap();
const png=async()=>ev(async()=>{await new Promise(r=>setTimeout(r,600));const c=WB.renderBoard(WB.app.board,1200,1200,20);const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&!(d[i]>250&&d[i+1]>250&&d[i+2]>250))n++;return {w:c.width,h:c.height,n}});
const p0=await png();ok(p0.n>5000,'PNG export renders non-blank content for the new objects '+JSON.stringify(p0));
// reaction pixels: crop around reaction in export (scale by bbox)
await ev(async()=>{await new Promise(r=>setTimeout(r,300))});const dataUrl=await ev(()=>WB.renderBoard(WB.app.board,1200,1200,20).toDataURL('image/png'));fs.writeFileSync('/tmp/t15-export.png',Buffer.from(dataUrl.split(',')[1],'base64'));
const rx=await ev(async()=>{const c=WB.renderBoard(WB.app.board,1200,1200,20);const x=c.getContext('2d');const d=x.getImageData(20,20,90,90).data;let col=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&(d[i]>200&&d[i+1]<200&&d[i+2]<120))col++;return col});
ok(rx>50,'exported reaction image has reaction colours (' + rx + ' px)');
// board-file save: capture the saved JSON via same serialisation
const file=await ev(()=>JSON.stringify({app:'whiteboard-offline',version:1,board:WB.app.board}));
fs.writeFileSync('/tmp/t15.whiteboard',file);
await ev(()=>{WB.app.board.objs.length=0;WB.app.render()});ok((await snap())==='[]','board cleared');
await (await pg.$('#fileBoard')).uploadFile('/tmp/t15.whiteboard');await sleep(1200);
const home=await ev(()=>!!document.querySelector('#newBoard'));
if(home){const cards=await pg.$$('.card');if(cards.length)await cards[0].click();await pg.waitForSelector('#board');await sleep(500);}
const s1=await snap();ok(s1===s0,'board file re-open restores note/reaction/elbow properties exactly');
const p1=await png();ok(Math.abs(p1.n-p0.n)<50,'PNG export after reopen matches before ('+p0.n+' vs '+p1.n+')');
await ev(()=>{WB.app.histReset&&0});await sleep(800);
await pg.reload();await pg.waitForSelector('body[data-ready]');await sleep(500);
const cards=await pg.$$('.card');ok(cards.length>=1,'board persisted across page reload ('+cards.length+' card)');
if(cards.length){await cards[0].click();await pg.waitForSelector('#board');await sleep(500);const s2=await snap();ok(s2===s0,'objects identical after reload');const p2=await png();ok(Math.abs(p2.n-p0.n)<50,'PNG export after reload matches');}
const lk=await ev(()=>{const c=WB.renderBoard(WB.app.board,1200,1200,20);const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return c.width});ok(lk>0,'export with liked note renders');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close&&srv.close();process.exit(fail?1:0)})().catch(e=>{console.error('CRASH',e.message);process.exit(1)});
