import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:+(process.env.VW||1280),height:+(process.env.VH||720)}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/out/index.html');
await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
for(let i=0;i<14;i++){
  await p.evaluate(i=>window.__go(i),i); await p.waitForTimeout(+(process.env.W||6000));
  const r=await p.evaluate(()=>{
    const out=[];const s=document.querySelector('.slide.on')||document.querySelectorAll('.slide')[window.__C?.i??0];
    const vw=innerWidth,vh=innerHeight;
    const w=document.createTreeWalker(s,NodeFilter.SHOW_TEXT);let n;const boxes=[];
    while(n=w.nextNode()){ if(!n.textContent.trim())continue; const el=n.parentElement;
      const cs=getComputedStyle(el); if(cs.visibility==='hidden'||+cs.opacity===0)continue;
      const rg=document.createRange();rg.selectNodeContents(n);
      for(const rc of rg.getClientRects()){ if(rc.width<1)continue;
        boxes.push([rc,el]);
        if(rc.left<-1||rc.top<-1||rc.right>vw+1||rc.bottom>vh+1) out.push('offscreen: '+n.textContent.trim().slice(0,20));
        for(let a=el;a&&a!==document.body;a=a.parentElement){const c=getComputedStyle(a);
          const clips=(c.overflow!=='visible'&&c.overflow!=='')||(c.clipPath&&c.clipPath!=='none');
          if(!clips)continue; const ar=a.getBoundingClientRect();
          let L=ar.left,T=ar.top,R=ar.right,B=ar.bottom;
          const m=c.clipPath&&c.clipPath.match(/inset\(([^)]*)\)/);
          if(m){const v=m[1].split(/\s+/).map(x=>x.endsWith('%')?parseFloat(x)/100:parseFloat(x)/ar.height);const [t,rr=t,bb=t,l=rr]=v;T+=t*ar.height;B-=bb*ar.height;L+=l*ar.width;R-=rr*ar.width;}
          else if(!(c.overflow!=='visible'))continue;
          const d=Math.max(L-rc.left,T-rc.top,rc.right-R,rc.bottom-B);
          if(d>1.5) out.push(`clip ${d.toFixed(1)}px "${n.textContent.trim().slice(0,24)}" by <${a.tagName.toLowerCase()} class="${a.className}">`);
        }}}
    return [...new Set(out)];
  });
  console.log('S'+(i+1), r.length?r.join(' | '):'ok');
}
await b.close();
