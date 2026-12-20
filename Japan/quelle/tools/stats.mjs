import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const t0=Date.now();
await p.goto('file://'+process.cwd()+'/out/index.html');
await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
console.log('ready ms',Date.now()-t0);
console.log(await p.evaluate(()=>{const G=window.__groups;let tris=0,meshes=0;const mats=new Set();for(const k in G)for(const m of G[k].meshes){meshes++;const g=m.geometry;const n=(g.index?g.index.count:g.attributes.position.count)/3;tris+=n*(m.isInstancedMesh?m.count:1);[m.material].flat().forEach(x=>mats.add(x.name));}return {tris:Math.round(tris),meshes,mats:mats.size}}));
await b.close();
