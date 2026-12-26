// F-11 item 5: accept, type a sentence in the paragraph, Control+Z two times, look at 重做 after each step.
import { sleep } from './lib.mjs'; import { f11 } from './f11lib.mjs';
const [name, rejectNeedle, acceptNeedle, sentence] = process.argv.slice(2); const t = f11(name);
await t.decide('c0-reject-first', '拒绝', rejectNeedle);
await t.decide('c1-accept', '接受', acceptNeedle);
const para = (await t.s.state()).paras.find((p) => p.includes(acceptNeedle));
await t.s.cmd('click', { text: para, exact: true }); await t.s.cmd('press', { key: 'End' }); await t.s.cmd('type', { value: sentence, delay: 180 }); await sleep(1500); t.s.log('c2-typed', await t.brief());
await t.press('c3-undo-1', 'Control+z'); t.s.log('c4-menu', await t.menu());
await t.press('c5-undo-2', 'Control+z'); t.s.log('c6-menu', await t.menu());
await t.press('c7-ctrl-y', 'Control+y', 900);
await t.decide('c8-accept-again', '接受', acceptNeedle); t.s.log('c9-menu', await t.menu()); await t.press('c10-ctrl-y', 'Control+y', 900);
