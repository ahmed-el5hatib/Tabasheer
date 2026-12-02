// Timer driven with slow real mouse clicks (button held 700 ms, the way a person clicks) so a panel that is rebuilt every tick would lose the click.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const OUT=process.env.SHOTS||'/tmp/al';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const srv=await serve(8900+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pq-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(300);
const running=()=>pg.evaluate(()=>!!WB.app.timer);
async function slowClick(sel,hold=700){const b=await pg.$(sel);const r=await b.boundingBox();await pg.mouse.move(r.x+r.width/2,r.y+r.height/2);await pg.mouse.down();await sleep(hold);await pg.mouse.up();await sleep(200)}
await pg.click('#bTimer');await sleep(300);ok(!!(await pg.$('#timerPanel')),'timer panel opens');
await slowClick('#timerStart',300);ok(await running(),'start (slow click) starts the countdown');
await sleep(1200);
await slowClick('#timerPlus1',700);const t1=await pg.evaluate(()=>WB.app.timer&&WB.app.timer.total);ok(t1>=355,'+1 min (slow click) adds a minute while running (total '+t1+')');
await pg.screenshot({path:`${OUT}/timer-running.png`});
await slowClick('#timerStart',700);ok(!(await running()),'pause (slow click) pauses it');
const left=await pg.evaluate(()=>WB.app.timerSet);ok(left>0&&left<=360,'paused time kept ('+left+' s)');
await slowClick('#timerStart',700);ok(await running(),'start again after pause (slow click) resumes');
await sleep(1100);await slowClick('#timerStop',700);ok(!(await running()),'stop/cancel (slow click) stops a running timer');
ok(!!(await pg.$('#timerMin')),'after stop the panel shows the editable minutes field again');
await slowClick('#timerStart',200);ok(await running(),'restart after stop works');
await slowClick('#timerStop',900);ok(!(await running()),'stop again after restart');
// quick clicks and keyboard
await pg.click('#timerStart');await sleep(500);await pg.click('#timerStop');await sleep(200);ok(!(await running()),'fast click start then stop');
await pg.click('#timerStart');await sleep(300);await pg.focus('#timerStop');await pg.keyboard.press('Enter');await sleep(200);ok(!(await running()),'Enter on the focused Stop button stops it');
// timer end
await pg.evaluate(()=>WB.app.startTimer(2));await sleep(2600);const d=await pg.evaluate(()=>({done:WB.app.timerDone,up:!!document.getElementById('timerUp')}));ok(d.done&&d.up,"timer ends and shows Time's up");
await pg.screenshot({path:`${OUT}/timer-up.png`});await sleep(3200);ok(!(await running()),"timer clears itself after Time's up");
// close panel while running: timer keeps running; reopen shows it
await pg.evaluate(()=>WB.app.startTimer(60));await sleep(300);await pg.click('#bTimer');await sleep(200);ok(!(await pg.$('#timerPanel'))&&await running(),'closing the panel leaves the timer running');
await pg.click('#bTimer');await sleep(300);await slowClick('#timerStop',600);ok(!(await running()),'reopen panel and stop (slow click)');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
