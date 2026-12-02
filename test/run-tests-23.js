// Text/image in group frame, group resize scales text size, text box shrink-to-content, guide style (web-measured colour/dash; see DIFFERENCES.md).
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/ps-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n').slice(1,4).join('|')));await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const ev=(f,...a)=>pg.evaluate(f,...a);
const r=await ev(()=>{const c=document.getElementById('board').getBoundingClientRect();return {x:c.x,y:c.y}});
// text box shrinks to text
await ev(()=>{const v=WB.app.board.view;v.x=0;v.y=0;v.z=1;WB.app.render()});
await pg.click('#tText');await sleep(150);await pg.mouse.click(r.x+300,r.y+200);await sleep(200);await pg.keyboard.type('Hello');await pg.keyboard.press('Escape');await sleep(200);
let t=await ev(()=>WB.app.board.objs.find(o=>o.t==='text'));
ok(t&&t.w<200&&t.w>=60,'a new text box shrinks to its text after typing (w='+(t&&Math.round(t.w))+')');
// group of text + shape: frame, scaling
await ev(()=>{const S=WB.app;S.addObjs([{id:'t2',t:'text',x:300,y:400,w:200,size:24,color:'#201f1e',text:'Two'},{id:'s2',t:'shape',kind:'rect',x:560,y:400,w:120,h:80,fill:'#99c9ef'}]);S.sel=S.board.objs.filter(o=>o.text==='Two'||(o.t==='shape'&&o.kind==='rect'));S.render()});
await sleep(150);
const gb=await ev(()=>{const b=WB.bbox(WB.app.sel[0]),c=WB.bbox(WB.app.sel[1]);return {x:Math.min(b.x,c.x),y:Math.min(b.y,c.y),x2:Math.max(b.x+b.w,c.x+c.w),y2:Math.max(b.y+b.h,c.y+c.h)}});
await pg.mouse.move(r.x+gb.x2,r.y+gb.y2);await pg.mouse.down();await pg.mouse.move(r.x+gb.x2+100,r.y+gb.y2+60,{steps:8});await pg.mouse.up();await sleep(200);
const after=await ev(()=>{const t=WB.app.board.objs.find(o=>o.text==='Two'),s=WB.app.board.objs.find(o=>o.t==='shape'&&o.kind==='rect');return {ts:t.size,sw:s.w}});
ok(after.ts>24&&after.sw>120,'dragging the group corner scales a text and a shape together (text size '+after.ts.toFixed(1)+', shape w '+after.sw.toFixed(0)+')');
// equal-spacing snap
await ev(()=>{const S=WB.app;S.setTool('select');S.board.objs=[];S.board.view={x:0,y:0,z:1};const mk=(x,y,w,h)=>({id:'q'+x,t:'shape',kind:'rect',x,y,w,h,fill:'#99c9ef'});S.board.objs.push(mk(100,200,120,100),mk(340,200,120,100),mk(560,150,160,200));S.sel=[];S.render()});
await ev(()=>{WB.app.sel=[];WB.app.render();WB.app.selBar()});await sleep(100);await pg.mouse.click(r.x+640,r.y+250);await sleep(150);await pg.mouse.move(r.x+640,r.y+250);await pg.mouse.down();await pg.mouse.move(r.x+657,r.y+250,{steps:6});await sleep(100);
console.log(await ev(()=>({tool:WB.app.tool,n:WB.app.board.objs.length,sel:WB.app.sel.length,x:WB.app.board.objs[2]&&WB.app.board.objs[2].x,ed:!!WB.app.editing})));const hasArrow=await ev(()=>!!(WB.app.guides&&WB.app.guides.some(l=>l.arrow)));await pg.mouse.up();await sleep(100);
const fx=await ev(()=>WB.app.board.objs[2].x);ok(fx===580&&hasArrow,'a third box dragged near an equal gap snaps to it and shows spacing arrows (x='+fx+')');
const src=fs.readFileSync(__dirname+'/../src/app.js','utf8');
ok(src.includes("strokeStyle = '#1d1dff'")&&src.includes('setLineDash([3 / v.z, 2 / v.z])'),'guide lines use the web-measured blue dotted style');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
