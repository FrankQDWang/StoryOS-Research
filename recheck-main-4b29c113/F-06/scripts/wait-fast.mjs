// F-06: fast input while a save waits. node wait-fast.mjs <user> <label> <chars> <delay ms> <fault: once|hold|none> <holdSeconds>
import fs from 'node:fs';
import { user, sleep, stamp, longText } from '../../lib-f01-f07.mjs';
const [u, label, chars, delay, fault, hold] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-06';
const out = { label, chars: +chars, delay_ms: +delay, fault, hold_seconds: +hold };
const { browser, context } = await user(+u);
const a = await context();
try {
  await a.newProject(`M-F06-${label}-${stamp()}`);
  await a.caret(-1); await a.type('陈禾把湿透的草帽挂在门后的铁钉上。', 150); await sleep(1500);
  const text = longText(+chars);
  const w = a.watch(200);
  const base = Date.now();
  const f = fault === 'none' ? null : await a.fault(/author-edits$/, 'status', { times: fault === 'once' ? 1 : Infinity });
  const parts = text.split('\n'); let stoppedAt = null;
  for (let i = 0; i < parts.length; i += 1) { if (i) await a.page.keyboard.press('Enter'); if (+delay < 60) await a.page.keyboard.type(parts[i], { delay: +delay }); else await a.type(parts[i], +delay); }
  out.typing_seconds = (Date.now() - base) / 1000;
  await sleep(500);
  const s = await a.read(); const want = '陈禾把湿透的草帽挂在门后的铁钉上。' + text;
  out.at_end_of_input = { equal_to_typed: s.paras.join('\n') === want, shown_chars: s.paras.join('\n').length, typed_chars: want.length, editable: s.editable, status: s.status, stop_sentence: s.stop, notices: s.notices, unsettled: s.unsettled };
  await a.page.screenshot({ path: `${DIR}/${label}-1-end-of-input.png` });
  { const sv = await a.server(); out.server_chars_at_end_of_input = sv.join('\n').length; }
  if (f && fault === 'hold') { while (Date.now() - base < +hold * 1000) await sleep(300); const s2 = await a.read(); out.before_fault_end = { editable: s2.editable, status: s2.status, stop: s2.stop, notices: s2.notices, chars: s2.paras.join('\n').length }; await a.page.screenshot({ path: `${DIR}/${label}-2-before-fault-end.png` }); }
  const cleared = Date.now(); if (f) { out.fault_hits = f.hits.length; await f.clear(); }
  let took = null; const shown = JSON.stringify((await a.read()).paras);
  while (Date.now() - cleared < 90000) { if (JSON.stringify(await a.server()) === shown) { took = Date.now() - cleared; break; } await sleep(300); }
  out.shown_text_on_server_ms = took; await sleep(1500);
  const e = await a.read(); out.at_end = { editable: e.editable, status: e.status, stop: e.stop, recovery: e.recovery, chars: e.paras.join('\n').length };
  if (e.editable === 'true') { await a.caret(-1); await a.type('又一句。', 150); await sleep(2000); }
  const b = await context(); await b.open(a.url); out.new_context_equal_to_page = JSON.stringify((await b.read()).paras) === JSON.stringify((await a.read()).paras);
  await b.page.screenshot({ path: `${DIR}/${label}-3-new-context.png` });
  out.new_context_equal_to_typed = (await b.read()).paras.join('\n') === want + (e.editable === 'true' ? '又一句。' : '');
  await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(1000); out.reload_equal_to_typed = (await a.read()).paras.join('\n') === want + (e.editable === 'true' ? '又一句。' : '');
  out.timeline = await w.stop(base); out.requests = a.kinds(base);
} catch (e) { out.error = String(e.message).split('\n')[0]; await a.page.screenshot({ path: `${DIR}/${label}-error.png` }).catch(() => {}); }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close();
const { timeline, ...rest } = out; console.log(JSON.stringify(rest)); console.log(JSON.stringify(timeline));
