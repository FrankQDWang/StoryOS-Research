// F-02: one Chapter in two browser contexts of one user; page B is not refreshed.
// node two-pages.mjs <user> <label> <variant: letter|ime-same|ime-start|ime-other>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label, variant] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-02';
const out = { label, variant, steps: [] };
const { browser, context } = await user(+u);
const A = await context(); const B = await context();
const rec = async (name, t) => { const s = await t.read(); out.steps.push({ name, paras: s.paras, count: s.count, status: s.status, editable: s.editable, notices: s.notices, recovery: s.recovery, focus_in_editor: s.focus_in_editor, active: s.active }); return s; };
try {
  await A.newProject(`M-F02-${label}-${stamp()}`); B.pid = A.pid;
  await A.caret(-1); await A.ime('雨停在天亮之前。\n沈砚把伞靠在门边。\n桌上的信还没有拆。', { gap: 250 }); await sleep(3000);
  await B.open(A.url); await rec('B opened', B);
  await A.caret(2); await A.ime('信封右下角有一枚淡蓝色的指印。', { gap: 250 }); await sleep(8000);
  const a1 = await rec('A saved its sentence', A); out.server_after_A = await A.server();
  await sleep(4000); await rec('B 12 s later, not refreshed', B);
  await B.page.screenshot({ path: `${DIR}/${label}-1-B-old.png` });
  const wB = B.watch(100); const base = Date.now();
  const typed = variant === 'letter' ? 'A' : variant === 'ime-other' ? '他听见楼上有人慢慢地走过去又走回来。' : '她没有急着去拆那封信。';
  await B.caret(variant === 'ime-other' ? 0 : 2, variant === 'ime-start' ? 'Home' : 'End');
  await rec('B clicked, before input', B);
  if (variant === 'letter') await B.page.keyboard.press('a'); else await B.ime(typed, { gap: 300, letter: 80 });
  const b1 = await rec('B right after its input', B); await B.page.screenshot({ path: `${DIR}/${label}-2-B-after-input.png` });
  await sleep(5000); const b2 = await rec('B 5 s after its input', B); out.timeline_B = await wB.stop(base);
  await rec('A not refreshed', A); await A.page.screenshot({ path: `${DIR}/${label}-3-A-not-refreshed.png` });
  await B.page.reload({ waitUntil: 'commit' }); await B.ready(); await sleep(1000); const b3 = await rec('B after a reload', B); await B.page.screenshot({ path: `${DIR}/${label}-4-B-after-reload.png` });
  const text = b3.paras.join('\n');
  out.sentence_of_A_kept = text.includes('信封右下角有一枚淡蓝色的指印。');
  out.typed_in_B = typed; out.input_of_B_complete = text.toLowerCase().includes(typed.toLowerCase());
  out.caret_in_text_after_input = b1.focus_in_editor; out.caret_in_text_5s = b2.focus_in_editor;
  out.any_notice = out.steps.flatMap((s) => s.notices);
  if (!out.sentence_of_A_kept) { // the way back: 更多 -> 撤销 one time
    await B.page.getByRole('button', { name: '更多' }).first().click(); await B.page.getByRole('menuitem', { name: '撤销' }).click(); await sleep(2500); const b4 = await rec('B after 更多 -> 撤销 one time', B); out.undo_once_brings_A_back = b4.paras.join('\n').includes('信封右下角有一枚淡蓝色的指印。');
  }
  out.requests_B = B.kinds(base);
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close();
const { steps, requests_B, timeline_B, ...rest } = out; console.log(JSON.stringify(rest)); for (const s of steps) console.log('  ', s.name, '|', s.paras?.join('⏎'), '|', s.count, s.status, 'focus', s.focus_in_editor, s.active, s.notices.join('/')); console.log(JSON.stringify(timeline_B));
