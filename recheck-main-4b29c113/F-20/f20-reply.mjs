// F-20 item 5 (what stands under a reply of the assistant) and step 6 of F-19 (the assistant lists the later places).
// ONE model request for each try. The text of the message is the message of the record of F-19, step 6.
import * as L from '../F-21/lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-20'; const s = await L.openSession(28); const n = process.argv[2] ?? '1';
await L.newProject(s, `M-F20-reply-${n}-${Date.now()}`); const fast = { letter: 30, gap: 80 }; const kb = s.page.keyboard;
await L.ime(s, '县里的告示说，限三十天内自行拆除旧码头。\n老周算了算，三十天，倒排下来一天也不能歇。', fast); await L.saved(s); await L.createChapter(s, '第二章', { typing: fast }); await L.ready(s, '第二章');
await L.ime(s, '阿禾把十五天排成了一张表：前三天写信，中间七天找人，最后五天收尾。\n老周说，期限从送达那天算，十五天，今天已经过去一天，你还剩十四天。\n她拿起铅笔，把“十五天”后面的数字改成了十四。', fast); await L.saved(s); const before = (await L.read(s)).paras.join('\n');
await s.page.getByLabel('给写作助手的消息').click(); await L.ime(s, '我刚把第一章里的拆除期限从十五天改成了三十天。帮我查查后面的章节哪些地方还没跟着改，只列出来，不要动我的稿子。', fast); const t0 = Date.now(); await kb.press('Enter'); await L.sleep(1500);
const panel = () => s.page.evaluate(() => document.querySelector('[aria-label="写作助手对话"]')?.innerText ?? ''); let last = ''; let still = 0; while (Date.now() - t0 < 240000 && still < 8) { await L.sleep(1000); const now = await panel(); const busy = await s.page.getByRole('button', { name: /停止/ }).count(); if (now === last && !busy && Date.now() - t0 > 8000) still += 1; else still = 0; last = now; }
const r = await s.page.evaluate(() => { const p = document.querySelector('[aria-label="写作助手对话"]'); return [...p.querySelectorAll('button,a')].map((e) => (e.getAttribute('aria-label') ?? e.innerText ?? '').trim()).filter(Boolean); });
await s.page.screenshot({ path: `${OUT}/shots/reply-${n}.png` });
// A selection of the letters of the reply: does a menu come?
const words0 = await s.page.evaluate(() => [...document.querySelectorAll('button,[role=menuitem]')].map((e) => (e.getAttribute('aria-label') ?? e.innerText ?? '').trim())); const li = s.page.locator('[aria-label="写作助手对话"]').getByText(/阿禾把十五天/).last(); await li.click({ clickCount: 3, timeout: 4000 }).catch((e) => console.log('click', String(e).slice(0, 100))); await L.sleep(1200); const words1 = await s.page.evaluate(() => [...document.querySelectorAll('button,[role=menuitem]')].map((e) => (e.getAttribute('aria-label') ?? e.innerText ?? '').trim())); const x = await L.read(s); await s.page.screenshot({ path: `${OUT}/shots/reply-${n}-selected.png` });
const rec = { n, seconds: Math.round((Date.now() - t0) / 1000) - 8, panel_text: last, panel_buttons: r, selected_in_reply: await s.page.evaluate(() => getSelection().toString().slice(0, 60)), new_buttons_after_selection: words1.filter((w) => !words0.includes(w)), manuscript_same: x.paras.join('\n') === before };
fs.appendFileSync(`${OUT}/tries-reply.jsonl`, JSON.stringify(rec) + '\n'); console.log(JSON.stringify(rec)); await s.context.close(); await s.browser.close();
