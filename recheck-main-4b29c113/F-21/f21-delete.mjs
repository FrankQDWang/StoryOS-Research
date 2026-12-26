// F-21, the delayed delete on main 4b29c113: letters that the author types while a delete waits for the next minute.
// D1 repeats attempt 15 of session R12: five chapters made fast, an undo, the delete of 第一章, and letters that the tool
// inserts one by one each 150 ms. D2 is the same with a simulated composition at a human speed. D3 deletes a chapter
// that stands after the open one. All write requests and all moves of the focus are in the record.
import * as L from './lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-21'; const browser = await L.launch(); const T = Number(process.argv[2] ?? 2); const ONLY = process.argv[3]?.split(','); const FIRST = Number(process.argv[4] ?? 1);
const user = { D1: 22, D2: 23, D3: 24 };
await Promise.all((ONLY ?? Object.keys(user)).map(async (sc, i) => {
  await L.sleep(i * 1200); const s = await L.openSession(user[sc], { browser });
  for (let n = FIRST; n < FIRST + T; n += 1) {
    try {
      const { page } = s; await L.newProject(s, `M-F21-${sc}-${n}-${Date.now()}`); await L.nextMinute(1500); const from = Date.now();
      for (const c of ['一', '二', '三', '四', '五']) { await L.createChapter(s, c, { pause: 60, typing: { letter: 5, gap: 20 } }); await L.ready(s, c, 6000); await L.sleep(300); }
      const x = await L.read(s); await L.clickBody(s); await page.keyboard.type('开头一句。', { delay: 100 }); await L.sleep(600); await page.keyboard.press('Control+z'); await L.sleep(2500); const undone = (await L.read(s)).paras.join('');
      await L.clickBody(s); if (undone) { await page.keyboard.press('Control+a'); } await page.keyboard.type('重写开头。', { delay: 100 });
      await page.evaluate(() => { window.__focus = []; for (const k of ['focusin', 'focusout']) document.addEventListener(k, (e) => window.__focus.push([new Date().toISOString().slice(11, 23), k, e.target.className?.toString().slice(0, 40) || e.target.tagName]), true); });
      const gone = sc === 'D3' ? (await L.read(s)).chapters.at(-2) : '第一章';
      if (sc === 'D3') { await L.sleep(100); }
      await L.menuPick(s, gone, '删除章节'); await L.sleep(300); await page.getByRole('button', { name: '确认删除此章节？' }).click(); const deletedAt = L.iso(); await L.sleep(700); const after = await L.read(s); await page.screenshot({ path: `${OUT}/shots/${sc}-${n}-delete-clicked.png` });
      await L.clickBody(s); const start = (await L.read(s)).paras.join(''); const stop = L.watch(s); const end = Math.floor(Date.now() / 60000) * 60000 + 72000; let typed = '';
      if (sc === 'D1') { let k = 1; while (Date.now() < end) { const w = `${String(k++).padStart(3, '0')}句。`; await page.keyboard.type(w, { delay: 150 }); typed += w; } }
      else typed = (await L.ime(s, L.TEXT, { letter: 100, gap: 350, stopAt: end })).map((p) => p.x).join('');
      await L.sleep(1000); const y = await L.read(s); const lines = await stop(); await page.screenshot({ path: `${OUT}/shots/${sc}-${n}-after-typing.png` }); await L.saved(s);
      const kept = y.paras.join('').slice(start.length); const focus = await page.evaluate(() => window.__focus); await page.reload({ waitUntil: 'load' }); await L.ready(s, null, 65000); const z = await L.read(s); const saved = z.paras.join(''); await page.screenshot({ path: `${OUT}/shots/${sc}-${n}-after-reload.png`, fullPage: true }); const panel = await page.evaluate(() => document.querySelector('.editor-panel')?.innerText.replace(/\s+/g, ' ').slice(-500));
      const rec = { sc, n, chapters_ready: x.chapters, undone_text: undone, deleted: gone, delete_clicked: deletedAt, after_click: { chapters: after.chapters, notice: after.notice, alerts: after.alerts, tree: after.treeErrors, statuses: after.statuses, focus: after.focus }, typed: typed.length, kept: kept.length, same: kept === typed, tail: kept.slice(-12), end_focus: y.focus, end_notice: y.notice, chapters_end: y.chapters, saved_same: saved === y.paras.join(''), before_reload_save: y.save, before_reload_alerts: y.alerts, before_reload_editable: y.editable, saved_chars: saved.length, page_chars: y.paras.join('').length, saved_tail: saved.slice(-10), after_reload: { save: z.save, notice: z.notice, alerts: z.alerts, recovery: z.recovery, panel }, timeline: lines, focus_events: focus, net: L.challenges(s, from).filter((l) => !/author-edits/.test(l)).filter((l) => /DELETE|429|current-chapter|undo/.test(l) || l.slice(0, 5) !== deletedAt.slice(0, 5)).slice(0, 40) };
      fs.appendFileSync(`${OUT}/tries-delete.jsonl`, JSON.stringify(rec) + '\n'); console.log(L.iso(), sc, n, 'typed', rec.typed, 'kept', rec.kept, 'end focus', rec.end_focus, JSON.stringify(rec.net.filter((l) => /DELETE|429/.test(l))), JSON.stringify(rec.timeline.map((q) => [q.at, q.chars, q.focus, q.chapters])).slice(0, 500));
    } catch (e) { console.log(sc, n, 'TOOL ERROR', String(e).slice(0, 300)); fs.appendFileSync(`${OUT}/tries-delete.jsonl`, JSON.stringify({ sc, n, tool_error: String(e).slice(0, 300) }) + '\n'); }
  }
  await s.context.close();
}));
await browser.close(); console.log('all done');
