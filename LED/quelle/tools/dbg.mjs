import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:640,height:360}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/out/index.html');await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
await p.evaluate(()=>__go(6)); await p.waitForTimeout(6000);
console.log(await p.evaluate(()=>{const ch=__scene.getObjectByName('world').userData.chip;return JSON.stringify({n:ch.photons.length,C:__C.photons,flow:__C.flow,lf:ch.carriers.slice(0,3).map(q=>q.lastF)})}));
await b.close();
