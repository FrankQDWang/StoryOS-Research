// F-04: more than 120 commits in one clock minute with the simulated IME, then a new browser context at once.
// node fast-ime-leave.mjs <user> <label> <chunk> <gap> <letter> <leaveAfterMs> <minutesStop: second in the 2nd minute to stop>
import fs from 'node:fs';
import { user, sleep, stamp, longText } from '../../lib-f01-f07.mjs';
const [u, label, chunk, gap, letter, leave, stopSec] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-04';
const out = { label, chunk: +chunk, gap: +gap, letter: +letter, leave_after_ms: +leave };
const { browser, context } = await user(+u);
let a = await context(); const url = await a.newProject(`M-F04-${label}-${stamp()}`);
try {
  while (new Date().getSeconds() !== 3) await sleep(50);
  const start = Date.now(); const minute0 = start - (start % 60000);
  const until = minute0 + 60000 + (+stopSec) * 1000;
  await a.caret(-1);
  const w = a.watch(400);
  // commits per clock minute
  const text = longText(900); const r = await a.ime(text, { chunk: +chunk, gap: +gap, letter: +letter, until });
  const end = Date.now(); out.commits = r.commits; out.seconds = (end - start) / 1000; out.commits_per_minute = Math.round(r.commits / (end - start) * 60000);
  await sleep(+leave);
  const s = await a.read(); const sv = await a.server();
  out.before_leave = { chars: s.paras.join('\n').length, count: s.count, status: s.status, save_state: s.save_state, unsettled: s.unsettled, notices: s.notices, editable: s.editable, server_chars: sv.join('\n').length, second_of_minute: new Date().getSeconds() };
  await a.page.screenshot({ path: `${DIR}/${label}-1-before-leave.png` });
  out.status_changes = (await w.stop(start)).filter((e) => e.status !== '' || e.ms > 0).slice(-14).map((e) => [e.ms, e.status, e.editable]);
  out.http_429 = a.net.filter((e) => e.s === 429).map((e) => new Date(e.t).toISOString().slice(17, 21)); out.http_503 = a.net.filter((e) => e.s === 503).length;
  out.saves_per_clock_minute = [0, 1].map((k) => a.net.filter((e) => /author-edits$/.test(e.p) && e.s === 200 && e.t >= minute0 + k * 60000 && e.t < minute0 + (k + 1) * 60000).length);
  // how long the backlog after the first minute took
  let dialog = false; a.page.on('dialog', (d) => { dialog = true; d.accept(); });
  await a.page.close({ runBeforeUnload: true }).catch(() => {}); await sleep(600); out.leave_dialog = dialog;
  await a.c.close();
  const b = await context(); b.pid = url.split('/').pop(); await b.open(url); const s2 = await b.read();
  const before = s.paras.join('\n'); const after = s2.paras.join('\n');
  out.after = { chars: after.length, count: s2.count, status: s2.status, notices: s2.notices, recovery: s2.recovery }; out.missing_chars = before.length - after.length; out.is_prefix = before.startsWith(after); out.missing_text = before.slice(after.length);
  await b.page.screenshot({ path: `${DIR}/${label}-2-new-context.png` });
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out));
