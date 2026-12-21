import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1600,height:900}});
await p.goto('file://'+process.cwd()+'/out/index.html');await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
await p.waitForTimeout(4000);
const shot=async(keep,cam)=>{
  const url=await p.evaluate(([keep,cam])=>{const w=__scene.getObjectByName('world');
    w.children.forEach(c=>c.visible=keep.includes(c.name));
    __scene.fog=null; __gsap.killTweensOf(__C); Object.assign(__C,cam,{vis:1,spin:0});
    return new Promise(r=>setTimeout(()=>r(__snap()),2500));},[keep,cam]);
  return Buffer.from(url.split(',')[1],'base64');};
fs.writeFileSync('handout/hero.png',await shot(['ledRoot'],{tx:0,ty:1.75,tz:-.78,d:3.2,az:66,el:10,dx:0,dy:0,power:1,dome:1,explode:0,team:0}));
fs.writeFileSync('handout/chip.png',await shot(['chipRoot'],{tx:11,ty:3.4,tz:-7,d:20,az:70,el:18,dx:0,dy:0,split:.6,flow:1,photons:1,zone:1}));
await b.close();
