// F-03: one save request fails before it reaches the Server; the author types 3 characters and stops. node once.mjs <user> <label>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label] = process.argv.slice(2); const DIR = '/home/user/storyos-recheck/results/F-03'; const out = { label, tries: [] };
const { browser, context } = await user(+u); const a = await context();
try {
  await a.newProject(`M-F03-${label}-${stamp()}`); await a.caret(-1); await a.type('陈禾把湿透的草帽挂在门后的铁钉上。', 200); await sleep(2000);
  for (const kind of ['status', 'abort', 'status', 'abort']) {
    const w = a.watch(100); const n = a.net.length; const f = await a.fault(/author-edits$/, kind, { times: 1 }); const base = Date.now(); await a.type('水声响', 250);
    let took = null; const want = JSON.stringify((await a.read()).paras); while (Date.now() - base < 30000) { if (JSON.stringify(await a.server()) === want) { took = Date.now() - f.hits[0]; break; } await sleep(50); }
    await sleep(7000); const s = await a.read(); await f.clear(); out.tries.push({ kind, fault_hits: f.hits.length, full_text_on_server_ms_after_the_failure: took, statuses_seen: [...new Set((await w.stop()).map((e) => e.status))], editable: s.editable, saves: a.net.slice(n).filter((e) => /author-edits$/.test(e.p)).map((e) => e.s) });
  }
  // The last save before the author leaves does not reach the Server.
  const f = await a.fault(/author-edits$/, 'status'); await a.type('他走了', 250); await sleep(1500); const typed = (await a.read()).paras; let dialog = false; a.page.on('dialog', (d) => { dialog = true; d.accept(); }); await a.page.close({ runBeforeUnload: true }); await sleep(500); await f.clear();
  const b = await context(); await b.open(a.url); const other = (await b.read()).paras; await b.c.close();
  const p = await a.c.newPage(); await p.goto(a.url); await sleep(5000); const back = await p.evaluate(() => [...document.querySelectorAll('[data-manuscript-editor] > p')].map((x) => x.textContent));
  const b2 = await context(); await b2.open(a.url); const other2 = (await b2.read()).paras;
  out.leave = { dialog_at_leave: dialog, typed, new_context_before_the_return: other, same_browser_after_the_return: back, new_context_after_the_return: other2 };
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out, null, 1));
