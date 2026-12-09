// Ctrl+] and Ctrl+[ reorder the selection without leaving the keyboard.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
(async()=>{const srv=await serve(8200+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')]});
const pg=await br.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.setViewport({width:1280,height:800});
await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(400);
const order=()=>pg.evaluate(()=>WB.app.board.objs.map(o=>o.id).join(','));
await pg.evaluate(()=>{const S=WB.app,L=S.board.layers[0].id;
  S.board.objs=[{id:'a',t:'shape',kind:'rect',x:0,y:0,w:80,h:80,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:L},
    {id:'b',t:'shape',kind:'rect',x:120,y:0,w:80,h:80,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:L},
    {id:'c',t:'shape',kind:'rect',x:240,y:0,w:80,h:80,fill:'#99c9ef',stroke:'#0078d7',text:'',layer:L}];
  S.sel=[S.board.objs[0]];S.renderChrome();S.render();});
await sleep(200);
ok(await order()==='a,b,c','the board starts with a, b, c back to front');
await pg.keyboard.down('Control');await pg.keyboard.press(']');await pg.keyboard.up('Control');await sleep(250);
ok(await order()==='b,c,a','Ctrl+] brings the selection to the front ('+(await order())+')');
await pg.keyboard.down('Control');await pg.keyboard.press('[');await pg.keyboard.up('Control');await sleep(250);
ok(await order()==='a,b,c','Ctrl+[ sends it back again ('+(await order())+')');
await pg.evaluate(()=>{WB.app.sel=[];WB.app.renderChrome();});
await pg.keyboard.down('Control');await pg.keyboard.press(']');await pg.keyboard.up('Control');await sleep(200);
ok(await order()==='a,b,c','with nothing selected the shortcut changes nothing');
// the help table lists them
await pg.click('#bSettings');await sleep(250);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('#menu .mi')].find(x=>x.textContent.trim()==='Help');if(b)b.click();});
await sleep(300);
const help=await pg.evaluate(()=>{const t=document.querySelector('.modal-bg table');return t?t.textContent:'';});
ok(/Ctrl \+ \]/.test(help)&&/Ctrl \+ \[/.test(help),'Help > keyboard shortcuts lists both keys');
ok(/Ctrl \+ G/.test(help)&&/Ctrl \+ Shift \+ G/.test(help),'Help lists Group and Ungroup');
ok(/Alt \+ Shift \+ B/.test(help),'Help lists ink into a shape');
ok(/Arrow keys/.test(help),'Help lists nudging with the arrow keys');
ok(errs.length===0,'no page errors '+errs.join(';'));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
