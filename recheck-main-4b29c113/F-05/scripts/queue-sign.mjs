// F-05: does 保存中 stay while input waits for its save? The IME gives more than 120 commits in one clock minute, stops
// at second 55, and the page is read each 300 ms until the Server has all text. node queue-sign.mjs <user> <label>
import fs from 'node:fs';
import { user, sleep, stamp, longText } from '../../lib-f01-f07.mjs';
const [u, label] = process.argv.slice(2); const DIR = '/home/user/storyos-recheck/results/F-05'; const out = { label };
const { browser, context } = await user(+u); const a = await context();
try {
  await a.newProject(`M-F05-${label}-${stamp()}`); while (new Date().getSeconds() !== 1) await sleep(50);
  const start = Date.now(); const samples = []; let on = true;
  const poll = (async () => { while (on) { const [s, sv] = await Promise.all([a.read(), a.server()]); samples.push({ ms: Date.now() - start, status: s.status, unsettled: +s.unsettled, shown: s.paras.join('\n').length, server: sv?.join('\n').length }); await sleep(300); } })();
  await a.caret(-1); const r = await a.ime(longText(600), { chunk: 2, gap: 180, letter: 45, until: start - (start % 60000) + 55000 }); const end = Date.now() - start; out.commits = r.commits; out.last_input_ms = end;
  while (Date.now() - start < end + 20000 && !(samples.at(-1)?.shown === samples.at(-1)?.server && samples.at(-1)?.ms > end)) await sleep(200);
  await sleep(1000); on = false; await poll;
  out.all_saved_ms_after_last_input = samples.find((s) => s.ms > end && s.shown === s.server)?.ms - end;
  out.samples_with_more_than_5_unsaved_chars_and_no_sign = samples.filter((s) => s.shown - s.server > 5 && s.status === '').length; out.samples = samples.length;
  let cur = null; out.gap_log = []; for (const s of samples) { const k = `${s.status}|${Math.min(3, Math.floor((s.shown - s.server) / 6))}`; if (k !== cur) { cur = k; out.gap_log.push([s.ms, s.status, s.shown - s.server, s.unsettled]); } } out.http_429 = a.net.filter((e) => e.s === 429).length;
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out));
