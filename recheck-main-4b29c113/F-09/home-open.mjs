import { open, sleep } from '../_lib-group2.mjs';
const s = await open('F-09', 15);
const title = `复查F09-首页二-${Date.now() % 100000}`; await s.project(title); await sleep(1200); console.log('after create', JSON.stringify(await s.read()).slice(0, 500));
await s.keys('abc', 150); await s.settle(); console.log('typed after create', (await s.read()).paras);
await s.page.goto('http://127.0.0.1:38100/', { waitUntil: 'load' }); await sleep(800);
console.log(await s.page.evaluate((t) => { const e = [...document.querySelectorAll('a,button')].find((x) => x.textContent.includes(t)); return e?.outerHTML; }, title));
await s.page.getByText(title).first().click(); await s.ready(); await sleep(1500); const a = await s.read(); console.log('after open', a.active, a.anchor, a.focus);
await s.keys('abc', 150); await sleep(500); console.log((await s.read()).paras); await s.close();
