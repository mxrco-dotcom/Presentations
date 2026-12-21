import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [src, dst] = process.argv.slice(2);
const b = await chromium.launch({executablePath: '/usr/bin/google-chrome'});
const p = await b.newPage(); await p.goto('file://' + process.cwd() + '/' + src); await p.waitForTimeout(500);
const ov = await p.evaluate(() => [...document.querySelectorAll('.c')].map((c, i) => [i + 1, c.scrollHeight - c.clientHeight, c.querySelector('.x')?.scrollHeight > c.querySelector('.x')?.clientHeight + 1]).filter(x => x[1] > 0 || x[2]));
console.log('overflow', JSON.stringify(ov));
await p.pdf({path: dst, format: 'A4', printBackground: true, preferCSSPageSize: true}); await b.close();
