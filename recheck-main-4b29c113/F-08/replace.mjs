// F-08 on main: a selection over two paragraphs with its end at a paragraph end, then input that starts with the same character.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder(`results/F-08/replace-${process.argv[3] ?? 'run'}.jsonl`);
const Q = ['“你来了。”她说。', '“我来了。”他答。', '窗外下着雨。'];
const H = ['她推开了门。', '她没有回头。', '窗外下着雨。'];
const s = await open('F-08', Number(process.argv[2] ?? 14));
let n = 0;
const run = async (name, base, input, want, { select, shot, undo } = {}) => {
  n += 1; await s.project(`复查F08-${name}-${n}-${Date.now() % 100000}`); await s.clickBody();
  await s.ime(base.join('\n'), { gap: 150, letter: 50 }); await s.settle(); await sleep(600);
  const typed = await s.read();
  await s.key('Control+Home'); if (select) await select(); else { await s.key('Shift+ArrowDown'); await s.key('Shift+End'); }
  const sel = await s.read(); const e0 = s.errors.length;
  await input(); const settled = await s.settle(); const after = await s.read();
  const row = { base_ok: same(typed.paras, base), selection: sel.selection, after: after.paras, count: [sel.count, after.count], correct: same(after.paras, want), message: [after.notice, after.announcement, ...after.alerts].filter(Boolean), settled, server: await s.server(after.chapter_id), errors: s.errors.slice(e0).length };
  if (shot) await s.shot(shot);
  if (undo) { const steps = []; for (let i = 0; i < 6; i += 1) { await s.key('Control+z'); await sleep(500); const p = (await s.read()).paras; steps.push(p); if (same(p, base)) break; } row.undo_steps = steps; }
  out.add(name, row);
};
try {
  for (const t of [1, 2, 3]) await run(`ime-quote-${t}`, Q, () => s.ime('“走吧。”'), ['“走吧。”', '窗外下着雨。'], { shot: t === 1 ? '1-ime-quote-old-text-stays' : undefined, undo: t === 2 });
  await run('direct-insert-same-character', H, () => s.type('她走了。'), ['她走了。', '窗外下着雨。']);
  await run('ime-composed-same-character', H, () => s.ime('她走了。'), ['她走了。', '窗外下着雨。']);
  await run('ime-composed-quote', Q, () => s.ime('“走吧。”', { composePunct: true }), ['“走吧。”', '窗外下着雨。']);
  await run('control-other-first-character', Q, () => s.ime('他说走吧。'), ['他说走吧。', '窗外下着雨。']);
  await run('control-paste', Q, async () => { await s.clipPlain('“走吧。”'); await s.key('Control+v'); }, ['“走吧。”', '窗外下着雨。']);
  await run('control-backspace-first', Q, async () => { await s.key('Backspace'); await sleep(300); await s.ime('“走吧。”'); }, ['“走吧。”', '窗外下着雨。']);
  await run('ctrl-a-quote', Q, () => s.ime('“走吧。”'), ['“走吧。”'], { select: () => s.key('Control+a') });
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
