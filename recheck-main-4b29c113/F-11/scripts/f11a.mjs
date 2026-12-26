// F-11 part 1: 拒绝, then Control+Z at once; then 拒绝 again.
import { sleep } from './lib.mjs'; import { f11 } from './f11lib.mjs';
const [name] = process.argv.slice(2); const t = f11(name);
const c = (await t.s.state()).candidates[0].slice(0, 12);
t.s.log('start', await t.brief());
await t.decide('reject-1', '拒绝', c); await t.press('undo-after-reject', 'Control+z'); t.s.log('menu after the undo of 拒绝', await t.menu());
await t.press('redo-after-undo-of-reject', 'Control+y', 900);
await t.decide('reject-again', '拒绝', c);
