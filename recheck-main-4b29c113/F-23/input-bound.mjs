// F-23 item 8 on main: the study saw 需要处理 after very fast input (354 characters in 5.9 s). What shows now?
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder('results/F-23/input-bound.jsonl'); const s = await open('F-23', 16);
const text = '河水慢慢涨过石阶，船夫把灯挂在船头，岸上的人都在等雨停。';
const watch = async (name, delay, slow) => {
  await s.project(`复查F23-快速输入-${name}-${Date.now() % 100000}`); await s.clickBody();
  if (slow) await s.page.route('**/manuscript/author-edits', async (r) => { await sleep(slow); await r.fallback(); });
  const seen = new Set(); let stop = false; let shot = false;
  const poll = (async () => { while (!stop) { const st = await s.read().catch(() => null); if (st) { const line = `${st.save.text}|${st.notice}|${st.alerts.join('/')}`; if (!seen.has(line)) { seen.add(line); if (!shot && /停止输入|暂停输入|需要处理/.test(line)) { shot = true; await s.shot(`9-input-bound-${name}`); } } } await sleep(120); } })();
  const typed = text.repeat(13).slice(0, 360); const t0 = Date.now(); await s.page.keyboard.type(typed, { delay }); const ms = Date.now() - t0;
  await sleep(slow ? 9000 : 3000); const settled = await s.settle(20000); stop = true; await poll; const st = await s.read();
  out.add(name, { typed: typed.length, type_ms: ms, slow_save_ms: slow, states_and_sentences_seen: [...seen], in_body: st.paras.join('').length, same: same(st.paras.join(''), typed), settled });
  if (slow) await s.page.unroute('**/manuscript/author-edits');
};
try {
  await watch('8ms', 8, 0); await watch('8ms-slow-save', 8, 4000);
  for (const t of [1, 2]) { await s.project(`复查F23-新章焦点${t}-${Date.now() % 100000}`); await s.clickBody(); await s.ime('驿站的灯火。'); await s.settle(); await s.newChapter('第二章'); await sleep(500); const r = await s.read(); out.add(`new-chapter-focus-${t}`, { active: r.active, focus_in_body: r.focus }); }
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); } finally { await s.close(); }
