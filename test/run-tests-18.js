// Single-app runtime check: launches the real Electron app from source, checks the window title and data folder, that a board survives a full quit and relaunch, and that an existing "Whiteboard Faithful" folder from the earlier test build is reused.
const puppeteer=require('puppeteer-core'),{spawn}=require('child_process'),path=require('path'),fs=require('fs');const electron=require('electron');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=path.join(__dirname,'..');
async function launch(cfg,port,fn){
  const p=spawn(electron,['--no-sandbox','--disable-gpu','--remote-debugging-port='+port,root],{env:Object.assign({},process.env,{XDG_CONFIG_HOME:cfg,HOME:cfg}),stdio:'ignore'});
  let br;for(let i=0;i<40;i++){try{br=await puppeteer.connect({browserURL:'http://127.0.0.1:'+port,defaultViewport:null});break}catch(e){await sleep(500)}}
  if(!br){p.kill();throw new Error('attach failed')}
  const pg=(await br.pages()).find(x=>x.url().startsWith('app://local/'))||(await br.pages())[0];await pg.waitForSelector('body[data-ready]');
  try{return await fn(pg)}finally{await br.disconnect();await new Promise(res=>{p.once('exit',res);p.kill('SIGINT');setTimeout(()=>{p.kill();res()},4000)})}
}
(async()=>{try{
  const cfg=fs.mkdtempSync('/tmp/wbapp-');
  const a=await launch(cfg,9421,async pg=>{const t=await pg.title();await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(500);await pg.evaluate(()=>{WB.app.saveNow&&WB.app.saveNow()});await sleep(500);return {t}});
  ok(/Whiteboard/.test(a.t),'window title is Whiteboard: '+JSON.stringify(a.t));
  const dirs=fs.readdirSync(cfg).filter(d=>/Whiteboard/.test(d));ok(dirs.length===1&&dirs[0]==='Whiteboard','fresh install uses the data folder "Whiteboard": '+JSON.stringify(dirs));
  ok(fs.existsSync(path.join(cfg,'Whiteboard','boards.json')),'boards.json written');
  const b=await launch(cfg,9422,async pg=>({cards:await pg.evaluate(()=>document.querySelectorAll('.card').length)}));
  ok(b.cards>=1,'the board is still there after a full quit and relaunch');
  const cfg2=fs.mkdtempSync('/tmp/wbapp-');fs.mkdirSync(path.join(cfg2,'Whiteboard Faithful'));fs.copyFileSync(path.join(cfg,'Whiteboard','boards.json'),path.join(cfg2,'Whiteboard Faithful','boards.json'));
  const c=await launch(cfg2,9423,async pg=>({cards:await pg.evaluate(()=>document.querySelectorAll('.card').length)}));
  ok(c.cards>=1&&!fs.existsSync(path.join(cfg2,'Whiteboard')),'an existing "Whiteboard Faithful" data folder from the earlier test build is reused and no second folder is created');
}catch(e){fail++;console.log('FAIL crash',e.message)}
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0)})();
