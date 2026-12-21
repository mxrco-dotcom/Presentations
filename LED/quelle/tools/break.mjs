import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:640,height:360}});
await p.goto('file://'+process.cwd()+'/out/index.html');await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
console.log(await p.evaluate(()=>{const G=window.__groups;const r={};const per={};for(const k in G){let s=0;for(const m of G[k].meshes){if(!m.geometry)continue;const g=m.geometry;const n=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);s+=n;const key=m.name.replace(/\d+$/,'');per[key]=(per[key]||0)+n;}r[k]=Math.round(s);}
return JSON.stringify(r)+'\n'+Object.entries(per).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([k,v])=>k+':'+Math.round(v)).join('  ')}));
await b.close();
