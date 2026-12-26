// F-21 on main 4b29c113: more than ten structure commands in one clock minute. Each try makes a new project.
// A: chapters made at a human speed. B: the sentence of each refused command, then a refused switch with typing, then a
// delayed delete with typing. C1: the new chapter is made but not open, typing without a click. C3: the same with a click.
import * as L from './lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-21';
const which = process.argv[2] ?? 'A,B,C1,C3'; const TRIES = Number(process.argv[3] ?? 3); const FIRST = Number(process.argv[4] ?? 1);
const browser = await L.launch();
const users = { A: 21, B: 21, C1: 23, C3: 24 };
const save = (rec) => fs.appendFileSync(`${OUT}/tries.jsonl`, JSON.stringify(rec) + '\n');
const short = (x) => ({ at: L.iso(), heading: x.heading, chars: (x.paras ?? []).join('').length, editable: x.editable, notice: x.notice, tree: x.treeErrors, alerts: x.alerts, save: x.save, focus: x.focus, input: x.input, chapters: x.chapters });
const shot = (s, name) => s.page.screenshot({ path: `${OUT}/shots/${name}.png` }).catch(() => {});
const human = { letter: 100, gap: 350 };

/** The text of each chapter, after a new minute. */
async function texts(s) {
  const out = {}; const chapters = (await L.read(s)).chapters;
  for (const c of chapters) { await L.goChapter(s, c); await L.ready(s, c, 70000); out[c] = (await L.read(s)).paras.join('\n'); await L.sleep(300); }
  return out;
}
function fate(typed, chapterTexts) {
  const all = Object.values(chapterTexts).join(''); const lost = []; const kept = [];
  const T = typed.map((p) => p.x).join('');
  // Each phrase with its place in the text: a phrase is kept when it stands with its neighbour in a chapter.
  let at = 0;
  typed.forEach((p) => { const ctx = T.slice(Math.max(0, at - 1), at + p.x.length); const ctx2 = T.slice(at, at + p.x.length + 1); (all.includes(ctx) && ctx.length > 1 || all.includes(ctx2) && ctx2.length > 1 ? kept : lost).push(p); at += p.x.length; });
  return { typed_chars: T.length, in_chapters: Object.fromEntries(Object.entries(chapterTexts).map(([k, v]) => [k, v.length])), lost_chars: lost.reduce((n, p) => n + p.x.length, 0),
    first_lost: lost[0] && L.iso(lost[0].t), last_lost: lost.at(-1) && L.iso(lost.at(-1).t), first_kept: kept[0] && L.iso(kept[0].t), last_kept: kept.at(-1) && L.iso(kept.at(-1).t), seconds_of_typing: ((typed.at(-1).t - typed[0].t) / 1000).toFixed(1) };
}

const run = {
  async A(s, n) {
    const rec = { sc: 'A', n, steps: [] };
    await L.newProject(s, `M-F21-A${n}-${Date.now()}`); const start = await L.nextMinute(1000); const from = Date.now();
    const names = ['二', '三', '四', '五', '六', '七', '八', '九'];
    for (const c of names) {
      const title = `第${c}章 潮声`; const t0 = Date.now();
      await L.createChapter(s, title, { typing: { letter: 100, gap: 400 } });
      const enterAt = L.iso(); await L.sleep(900); const x = await L.read(s);
      rec.steps.push({ title, enterAt, sec: L.secOfMinute().toFixed(1), opened: x.heading === title, ...(x.heading === title ? {} : short(x)) });
      if (x.heading !== title) { await shot(s, `A${n}-refused`);
        for (const wait of [2000, 8000]) { await L.sleep(wait); if (Date.now() % 60000 < 2000 || Date.now() - from > 57000) break; await s.page.locator('input[name="chapter-title"]').focus(); await s.page.keyboard.press('Enter'); await L.sleep(1000); rec.steps.push({ retry: 'Enter in the same minute', ...short(await L.read(s)) }); }
        await L.nextMinute(6000); rec.steps.push({ note: '6 s after the new minute, no key', ...short(await L.read(s)) });
        await s.page.locator('input[name="chapter-title"]').focus().catch(() => {}); await s.page.keyboard.press('Enter'); await L.sleep(1500); rec.steps.push({ retry: 'Enter after the new minute', ...short(await L.read(s)) }); break; }
      await L.sleep(Math.max(0, 5000 - (Date.now() - t0)));
    }
    rec.net = L.challenges(s, from).filter((l) => !l.includes('author-edits')); rec.opened_in_minute = rec.steps.filter((x) => x.opened).length; return rec;
  },
  async exhaust(s) { // Ten switches of the chapter, about 1.5 s for each.
    const c = (await L.read(s)).chapters; let ok = 0; let current = (await L.read(s)).heading;
    for (let i = 0; i < 10; i += 1) { const to = c.find((t) => t !== current && t !== c.at(-1)) ?? c[0]; await L.goChapter(s, to); if (await L.ready(s, to, 6000)) ok += 1; current = to; await L.sleep(900); }
    return ok;
  },
  async B(s, n) {
    const rec = { sc: 'B', n }; await L.newProject(s, `M-F21-B${n}-${Date.now()}`);
    for (const t of ['第二章 甲', '第三章 乙', '第四章 丙']) { await L.createChapter(s, t, { pause: 150, typing: { letter: 30, gap: 60 } }); await L.ready(s, t); }
    await L.nextMinute(1000); let from = Date.now(); rec.switches_ok = await run.exhaust(s); rec.exhausted_at = L.iso();
    // Rename.
    await L.menuPick(s, '第三章 乙', '重命名'); await L.sleep(300); rec.rename_field = (await L.read(s)).input;
    await s.page.keyboard.press('Control+a'); await L.ime(s, '第三章 改名', human); await s.page.keyboard.press('Enter'); await L.sleep(900);
    rec.rename_refused = short(await L.read(s)); await shot(s, `B${n}-rename`);
    await s.page.locator('input[name="chapter-title"]').focus().catch(() => {}); await s.page.keyboard.press('Enter'); await L.sleep(900); rec.rename_again = short(await L.read(s));
    if (n !== 2) { await s.page.locator('input[name="chapter-title"]').focus().catch(() => {}); await s.page.keyboard.press('Escape'); await L.sleep(300);
      // Move.
      await L.menuPick(s, '第三章 乙', '上移'); await L.sleep(900); rec.move_refused = short(await L.read(s)); await shot(s, `B${n}-move`);
      await L.menuPick(s, '第三章 乙', '上移'); await L.sleep(900); rec.move_again = short(await L.read(s));
      // Switch, then a click in the text and letters.
      const x = await L.read(s); const to = x.chapters.find((t) => t !== x.heading); rec.switch_from = x.heading; rec.switch_to = to;
      const stop = L.watch(s); await L.goChapter(s, to); await L.sleep(1200); rec.switch_refused = short(await L.read(s)); await shot(s, `B${n}-switch`);
      await s.page.mouse.click(700, 260); await L.sleep(300); rec.switch_after_click_in_text = short(await L.read(s));
      const typed = await L.ime(s, L.TEXT, { ...human, stopAt: Math.floor(Date.now() / 60000) * 60000 + 66000 });
      await L.sleep(1500); rec.switch_timeline = await stop(); rec.switch_end = short(await L.read(s)); await L.saved(s);
      rec.switch_net = L.challenges(s, from).filter((l) => !l.includes('author-edits')).slice(-8);
      const all = await texts(s); rec.switch_texts = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v])); rec.switch_fate = fate(typed, all);
    } else { const stop = L.watch(s); await L.nextMinute(8000); rec.rename_left_open_8s_after_minute = short(await L.read(s)); rec.rename_timeline = await stop(); await s.page.locator('input[name="chapter-title"]').focus().catch(() => {}); await s.page.keyboard.press('Enter'); await L.sleep(1200); rec.rename_enter_after_minute = short(await L.read(s)); }
    // Delete, then letters in the open chapter over the new minute.
    await L.nextMinute(1000); from = Date.now(); rec.switches_ok_2 = await run.exhaust(s); const x = await L.read(s); const gone = x.chapters.at(-1);
    await L.menuPick(s, gone, '删除章节'); await L.sleep(400); await s.page.getByRole('button', { name: '确认删除此章节？' }).click(); rec.delete_clicked = L.iso(); const stop = L.watch(s); await L.sleep(1000);
    rec.delete_state = short(await L.read(s)); await shot(s, `B${n}-delete`);
    const before = x.paras.join(''); await L.clickBody(s); const typed = await L.ime(s, L.TEXT, { ...human, stopAt: Math.floor(Date.now() / 60000) * 60000 + 70000 });
    await L.sleep(800); rec.delete_timeline = await stop(); rec.delete_end = short(await L.read(s)); await shot(s, `B${n}-delete-after`); await L.saved(s); const all = await texts(s);
    rec.delete_net = L.challenges(s, from).filter((l) => !l.includes('author-edits')); rec.delete_fate = { chapter: x.heading, chars_before: before.length, ...fate(typed, all) }; return rec;
  },
  async C(s, n, click) {
    const sc = click ? 'C3' : 'C1'; const rec = { sc, n }; await L.newProject(s, `M-F21-${sc}-${n}-${Date.now()}`); await L.nextMinute(1000); const from = Date.now();
    await L.menuPick(s, '第一章', '重命名'); await s.page.keyboard.press('Control+a'); await L.ime(s, '开篇', human); await s.page.keyboard.press('Enter'); await L.sleep(1200);
    let last = ''; for (const c of ['二', '三', '四', '五', '六']) { last = `第${c}章 潮声`; await L.createChapter(s, last, { typing: { letter: 100, gap: 350 } }); rec.last_enter = L.iso(); if (c !== '六') { rec['opened_' + c] = await L.ready(s, last, 3000); await L.sleep(500); } }
    const stop = L.watch(s); await L.sleep(1000); rec.after_enter = short(await L.read(s));
    if (click) { await s.page.locator('[data-manuscript-editor], .ProseMirror').first().click({ timeout: 4000 }).catch((e) => { rec.click_error = String(e).slice(0, 120); }); await L.sleep(300); rec.after_click = short(await L.read(s)); }
    const typing = L.ime(s, L.TEXT, { ...human, stopAt: Math.floor(Date.now() / 60000) * 60000 + 72000 });
    await L.sleep(5000); await shot(s, `${sc}-${n}-wait`); const typed = await typing; await L.sleep(1200); rec.timeline = await stop(); const x = await L.read(s); rec.end = short(x); rec.recovery = x.recovery; await shot(s, `${sc}-${n}-end`);
    await L.saved(s); rec.net = L.challenges(s, from).filter((l) => !l.includes('author-edits') ); const all = await texts(s); rec.texts = all; rec.typed = typed.map((p) => p.x).join(''); rec.fate = fate(typed, all); return rec;
  },
  C1: (s, n) => run.C(s, n, false), C3: (s, n) => run.C(s, n, true),
};
await Promise.all(which.split(',').map(async (sc, i) => {
  await L.sleep(i * 1500); const s = await L.openSession(users[sc], { browser, log: (...a) => console.log(sc, ...a) });
  for (let n = FIRST; n < FIRST + TRIES; n += 1) { const t = Date.now(); try { const rec = await run[sc](s, n); save(rec); console.log(L.iso(), sc, n, 'done', ((Date.now() - t) / 1000).toFixed(0) + 's'); } catch (e) { save({ sc, n, tool_error: String(e).slice(0, 400) }); console.log(L.iso(), sc, n, 'TOOL ERROR', String(e).slice(0, 300)); await shot(s, `${sc}${n}-toolerror`); } }
}));
await browser.close(); console.log('all done');
