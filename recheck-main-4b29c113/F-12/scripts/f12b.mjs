// F-12: accept a candidate that the author changed by hand. Then the cards of the conversation after a reload.
import { sleep } from './lib.mjs'; import { f11 } from './f11lib.mjs';
const [name, needle] = process.argv.slice(2); const t = f11(name);
const strip = (x) => t.s.log(x.l, { paras: x.paras, count: x.count });
for (let i = 0; i < 4; i += 1) { if ((await t.s.state()).candidates.some((c) => c.includes(needle))) break; await t.s.cmd('press', { key: 'Control+z' }); await sleep(1800); }
strip({ l: 'the changed candidate is back', ...(await t.brief()) });
await t.decide('accept-changed-candidate', '接受', needle); strip({ l: 'after 接受', ...(await t.brief()) });
await t.s.cmd('reload'); await sleep(5000); strip({ l: 'after a reload', ...(await t.brief()) });
