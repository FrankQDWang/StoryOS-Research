// F-11 part 2: accept the second candidate, Control+Z, the redo keys, the menu, Control+Z again; then the hand-typed sentence.
import { sleep } from './lib.mjs'; import { f11 } from './f11lib.mjs';
const [name, rejectNeedle, acceptNeedle, tail] = process.argv.slice(2); const t = f11(name);
if (rejectNeedle !== '-') await t.decide('b0-reject-first', '拒绝', rejectNeedle);
await t.decide('b1-accept', '接受', acceptNeedle);
await t.press('b2-undo-1', 'Control+z'); await t.press('b3-ctrl-y', 'Control+y', 900); await t.press('b4-ctrl-shift-z', 'Control+Shift+z', 900); t.s.log('b5-menu', await t.menu());
await t.press('b6-undo-2', 'Control+z'); t.s.log('b7-menu', await t.menu());
