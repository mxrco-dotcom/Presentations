import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:+(process.env.VW||1280),height:+(process.env.VH||720)}});
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('C:',m.text())});
p.on('pageerror',e=>console.log('ERR',e.message,e.stack));
await p.goto('file://'+process.cwd()+'/out/index.html');
await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
fs.mkdirSync('shots',{recursive:true});
const only=process.argv[2]?process.argv[2].split(',').map(Number):[...Array(13).keys()];
for(const i of only){
  await p.evaluate(i=>window.__go(i),i);
  await p.waitForTimeout(+(process.env.W||5000));
  await p.screenshot({path:`shots/${process.env.P||'s'}${i+1}.jpg`,type:'jpeg',quality:70});
}
await b.close();
