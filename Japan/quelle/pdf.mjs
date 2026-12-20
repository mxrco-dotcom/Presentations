import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [src,dst,png]=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:794,height:1123}});
await p.goto('file://'+process.cwd()+'/'+src);await p.waitForTimeout(800);
const of=await p.evaluate(()=>[...document.querySelectorAll('.c,.chk')].map((c,i)=>c.scrollHeight>c.clientHeight+1?i+1:0).filter(Boolean));
console.log('overflow:',JSON.stringify(of));
await p.pdf({path:dst,format:'A4',printBackground:true,preferCSSPageSize:true});
if(png){await p.screenshot({path:png,fullPage:true});}
await b.close();
