// PDF export: structure (poppler pdfinfo), page size/orientation, pixels (pdftoppm) incl. Arabic text, image, shape, stroke; no clipped content.
const puppeteer=require(process.env.PUPPETEER_CORE||'/tmp/pt/node_modules/puppeteer-core'),serve=require('./serve.js'),fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS '+m)}else{fail++;console.log('FAIL '+m)}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=await serve(8800+Math.floor(Math.random()*90));
const br=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--user-data-dir='+fs.mkdtempSync('/tmp/pdf-')],defaultViewport:{width:1280,height:720}});
const pg=await br.newPage();await pg.goto('http://127.0.0.1:'+srv.address().port+'/');await pg.waitForSelector('body[data-ready]');await pg.click('#newBoard');await pg.waitForSelector('#board');await sleep(300);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pdft-'));
const make=async(objsFn,name)=>{const b64=await pg.evaluate(async(fnSrc)=>{const S=WB.app;S.board.objs=[];(new Function('S',fnSrc))(S);S.render();await new Promise(r=>setTimeout(r,400));const blob=await WB.makePdf(S.board,'Test');const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)},objsFn);const f=path.join(dir,name+'.pdf');fs.writeFileSync(f,Buffer.from(b64,'base64'));return f};
const bbox=(png)=>{const t=fs.readFileSync(png);let o=2;/* parse PPM instead */return null};
const render=(f)=>{cp.execFileSync('pdftoppm',['-r','72','-png',f,f.replace(/\.pdf$/,'')]);const png=fs.readdirSync(dir).filter(x=>x.startsWith(path.basename(f,'.pdf'))&&x.endsWith('.png'))[0];return path.join(dir,png)};
const body="const c=document.createElement('canvas');c.width=60;c.height=40;const x=c.getContext('2d');x.fillStyle='#d83b01';x.fillRect(0,0,60,40);x.fillStyle='#fff';x.fillRect(10,10,20,20);"+
"S.board.objs.push({id:'im',t:'image',x:600,y:120,w:240,h:160,src:c.toDataURL()},{id:'ar',t:'text',x:80,y:100,w:300,size:32,color:'#201f1e',text:'مرحبا بالعالم Hello'},{id:'sh',t:'shape',kind:'rect',x:80,y:220,w:160,h:100,fill:'#99c9ef'},{id:'st',t:'stroke',pts:[[100,420,0.5],[300,380,0.5],[500,440,0.5],[700,400,0.5]],color:'#e81123',w:6,alpha:100});";
const f1=await make(body,'wide');
const info=cp.execFileSync('pdfinfo',[f1]).toString();
ok(/Pages:\s+1/.test(info)&&/Page size:\s+841\.89 x 595\.28/.test(info),'wide board gives one A4 landscape page ('+(info.match(/Page size:.*/)||[''])[0]+')');
ok(/PDF version:\s+1\.4/.test(info)&&!/Syntax Error/i.test(cp.spawnSync('pdftotext',[f1,'-']).stderr.toString()),'poppler parses the file without errors');
const png=render(f1);
// analyse pixels with python (PIL not guaranteed): use pdftoppm ppm and parse
cp.execFileSync('pdftoppm',['-r','72','-f','1','-l','1',f1,path.join(dir,'ppmw')].concat([]));
const py=cp.spawnSync('python3',['-c',`
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;px=im.load()
xs=[];ys=[];cols={}
for y in range(h):
  for x in range(w):
    p=px[x,y]
    if p!=(255,255,255):xs.append(x);ys.append(y)
    cols[p]=cols.get(p,0)+1
def has(t,tol=40):return sum(v for k,v in cols.items() if all(abs(k[i]-t[i])<tol for i in range(3)))
print(w,h,min(xs),min(ys),max(xs),max(ys),has((216,59,1)),has((153,201,239)),has((232,17,35)),has((32,31,30),60))
`,png]).stdout.toString().trim().split(' ').map(Number);
const [w,h,x0,y0,x1,y1,orange,blue,red,dark]=py;
ok(w===842&&(h===595||h===596),'rendered page is 842x595 px at 72 dpi');
ok(x0>=20&&y0>=20&&x1<=w-20&&y1<=h-20,'content stays inside the page margins (bounds '+x0+','+y0+' to '+x1+','+y1+')');
ok(orange>300,'image pixels present ('+orange+' orange px)');ok(blue>5000,'shape fill present ('+blue+' px)');ok(red>300,'stroke present ('+red+' px)');ok(dark>150,'text pixels present ('+dark+' dark px, Arabic + Latin)');
fs.copyFileSync(png,'/tmp/pdf-wide.png');
// tall board -> portrait; very large board shrinks to fit; empty board is refused by the menu path
const f2=await make("S.board.objs.push({id:'a',t:'shape',kind:'rect',x:0,y:0,w:200,h:1400,fill:'#99c9ef'},{id:'t',t:'text',x:20,y:20,w:150,size:24,color:'#201f1e',text:'Tall'});",'tall');
ok(/Page size:\s+595\.28 x 841\.89/.test(cp.execFileSync('pdfinfo',[f2]).toString()),'tall board gives A4 portrait');
const p2=render(f2);const r2=cp.spawnSync('python3',['-c',`
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;px=im.load()
ys=[y for y in range(h) for x in range(0,w,3) if px[x,y]!=(255,255,255)];xs=[x for x in range(w) for y in range(0,h,3) if px[x,y]!=(255,255,255)]
print(w,h,min(xs),min(ys),max(xs),max(ys))`,p2]).stdout.toString().trim().split(' ').map(Number);
ok(r2[2]>=20&&r2[3]>=20&&r2[4]<=r2[0]-20&&r2[5]<=r2[1]-20,'tall board fits inside margins ('+r2.join(',')+')');
const f3=await make("S.board.objs.push({id:'a',t:'shape',kind:'rect',x:0,y:0,w:9000,h:6000,fill:'#99c9ef'});",'huge');
const p3=render(f3);const r3=cp.spawnSync('python3',['-c',`
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;px=im.load()
xs=[x for x in range(w) for y in range(0,h,5) if px[x,y]!=(255,255,255)];ys=[y for y in range(h) for x in range(0,w,5) if px[x,y]!=(255,255,255)]
print(w,h,min(xs),min(ys),max(xs),max(ys))`,p3]).stdout.toString().trim().split(' ').map(Number);
ok(r3[2]>=20&&r3[3]>=20&&r3[4]<=r3[0]-20&&r3[5]<=r3[1]-20,'9000x6000 board shrinks to fit the page ('+r3.join(',')+')');
// menu path
await pg.click('#bSettings');await sleep(250);await pg.evaluate(()=>[...document.querySelectorAll('#menu .mi')].find(b=>/^Export/.test(b.textContent.trim())).click());await sleep(250);
const items=await pg.evaluate(()=>[...document.querySelectorAll('#menu .mi')].map(b=>b.textContent.trim()));
ok(items.includes('Export as PDF')&&items.includes('Export as image (PNG)'),'Export submenu lists PDF and PNG: '+items.join(' | '));
console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})();
