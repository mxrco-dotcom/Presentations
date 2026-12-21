import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:640,height:360}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/out/index.html');await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
await p.evaluate(()=>{window.__noGL=1; __gsap.globalTimeline.timeScale(.2);});
const pairs=JSON.parse(process.argv[2]);
for (const [from,to] of pairs) {
  await p.evaluate(i=>__go(i),from); await p.waitForTimeout(9000);
  await p.evaluate(i=>__go(i),to); const t0=Date.now();
  for (const ms of [200,450,650,900]) { const w=ms*5-(Date.now()-t0); if(w>0) await p.waitForTimeout(w); await p.screenshot({path:`shots/t${from}_${to}_${ms}.jpg`,type:'jpeg',quality:60}); }
}
await b.close();
