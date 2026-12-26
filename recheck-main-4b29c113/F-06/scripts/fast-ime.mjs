// F-06: the simulated IME at about 240 to 270 commits a minute with no fault, for SECONDS seconds. node fast-ime.mjs <user> <label> <gap> <letter> <seconds>
import fs from 'node:fs';
import { user, sleep, stamp, longText } from '../../lib-f01-f07.mjs';
const [u, label, gap, letter, seconds] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-06'; const out = { label, gap: +gap, letter: +letter };
const { browser, context } = await user(+u); const a = await context();
try {
  await a.newProject(`M-F06-${label}-${stamp()}`); await a.caret(-1); const w = a.watch(500); const base = Date.now();
  let maxUnsettled = 0; let on = true; const poll = (async () => { while (on) { const s = await a.read().catch(() => null); maxUnsettled = Math.max(maxUnsettled, +(s?.unsettled ?? 0)); await sleep(1000); } })();
  const text = longText(3000); const r = await a.ime(text, { chunk: 2, gap: +gap, letter: +letter, until: base + +seconds * 1000 }); on = false; await poll;
  out.seconds = (Date.now() - base) / 1000; out.commits = r.commits; out.commits_per_minute = Math.round(r.commits / out.seconds * 60); out.max_unsettled = maxUnsettled;
  await sleep(500); const s = await a.read(); out.end = { equal_to_typed: s.paras.join('\n') === text.slice(0, r.typed), chars: s.paras.join('\n').length, editable: s.editable, status: s.status, stop: s.stop, unsettled: s.unsettled }; await a.page.screenshot({ path: `${DIR}/${label}-1-end.png` });
  const c = Date.now(); let took = null; while (Date.now() - c < 90000) { if (JSON.stringify(await a.server()) === JSON.stringify((await a.read()).paras)) { took = Date.now() - c; break; } await sleep(500); } out.shown_text_on_server_ms = took;
  out.http_429 = a.net.filter((e) => e.s === 429).length; out.http_503 = a.net.filter((e) => e.s === 503).length;
  await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(1000); out.reload_equal_to_typed = (await a.read()).paras.join('\n') === text.slice(0, r.typed); out.timeline = await w.stop(base);
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out));
