import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage();
await p.goto('file://'+process.cwd()+'/handout/handout.html');await p.waitForTimeout(800);
console.log('overflow', await p.evaluate(()=>document.body.scrollHeight-document.body.clientHeight));
await p.pdf({path:'out/Handout.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});await b.close();
