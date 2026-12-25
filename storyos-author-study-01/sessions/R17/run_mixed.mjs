#!/usr/bin/env node
// An extra attempt: input-method typing at the normal speed, then a held Backspace key, then one more sentence.
// Usage: node run_backspace.mjs --id A12 --title 标题 --wait 2000 --close reopen --deletes 78 [--align 2]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const opt = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) opt[argv[i].slice(2)] = argv[i + 1];
const { port } = JSON.parse(fs.readFileSync(path.join(here, 'daemon.json'), 'utf8'));
const send = async (cmd, args = {}) => (await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify({ cmd, ...args }) })).json();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
const load = () => Number(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]);
const iso = (t) => new Date(t).toISOString();
const PROBE = `(() => { const st = document.querySelector('.editor-status'); const s = st && st.querySelector('small'); const n = document.querySelector('.manuscript-notice');
  const ed = document.querySelector('[data-manuscript-editor]');
  return { state: s.getAttribute('data-save-state'), unsettled: s.getAttribute('data-unsettled-intent-count'), small: s.innerText, notice: n ? n.innerText : null,
    text: [...ed.querySelectorAll('p')].map((p) => p.textContent).join('\\n') }; })()`;
const id = opt.id, title = opt.title, deletes = Number(opt.deletes ?? 78), waitMs = Number(opt.wait ?? 2000), closeKind = opt.close ?? 'reopen';
const first = '老城的钟楼已经停了十一年。停的那天是个星期四，下午三点零七分，据说当时有一只鸽子正好落在分针上。';
const english = 'The keeper wrote one line in the log: no ships today, wind from the southeast, and the fish are fat.';
const second = opt.nosecond ? '' : '他合上本子，吹灭了灯。';
const expected = first + '\n' + english + second;
const result = { id, title, mode: 'ime+ascii-keys', english_chars: english.length, key_delay: 150, delay: 500, letter: 100, deletes, wait_ms: waitMs, close: closeKind, first_chars: first.length, expected_final: expected };
while (load() > 5) await sleep(15000);
result.load_before = load();
await send('home', { note: `${id} 打开首页` });
await send('fill', { label: '项目标题', value: title, note: `${id} 填项目标题` });
await send('click', { role: 'button', name: '创建项目', note: `${id} 创建项目` });
await sleep(2500);
result.project_path = (await send('url')).url;
const snap = await send('snap', {});
await send('click', { ref: (snap.snapshot.match(/- paragraph \[ref=(e\d+)\]/) ?? [])[1], note: `${id} 点正文第一段` });
if (opt.align !== undefined) await sleep(((Number(opt.align) * 1000) - (Date.now() % 60000) + 60000) % 60000);
const tStart = Date.now();
result.t_input_start = iso(tStart);
const a = await send('ime', { value: first, delay: 500, letter: 100, quiet: true, note: `${id} 普通速度输入第一段` });
result.t_first_done = iso(Date.now()); result.first_commits = a.commits;
result.after_first = (await send('eval', { script: PROBE })).value;
await send('press', { key: 'Enter', quiet: true, note: `${id} 回车分段` }); await send('type', { value: english, delay: 150, quiet: true, note: `${id} 关掉输入法直接打一句英文（每键 150 毫秒）` });
result.t_english_done = iso(Date.now());
result.after_english = (await send('eval', { script: PROBE, note: `${id} 英文打完后读状态` })).value;
result.shot_english = (await send('shot', { name: `${id}-after-english` })).screenshot;
const b = opt.nosecond ? { commits: 0 } : await send('ime', { value: second, delay: 500, letter: 100, quiet: true, note: `${id} 普通速度再写一句` });
const tEnd = opt.nosecond ? Date.parse(result.t_english_done) : Date.now() - 250;
result.t_input_end = iso(tEnd); result.second_commits = b.commits;
result.screen_at_end = (await send('eval', { script: PROBE, note: `${id} 输入结束时读状态` })).value;
result.screen_equals_expected = result.screen_at_end.text === expected;
result.shot_end = (await send('shot', { name: `${id}-input-end` })).screenshot;
await sleep(tEnd + waitMs - Date.now() - 30);
result.pre_close = (await send('eval', { script: PROBE, note: `${id} 关闭前读状态` })).value;
const tClose = Date.now();
result.t_close = iso(tClose);
if (closeKind === 'reopen') {
  await send('reopen', { quiet: true, note: `${id} 关掉浏览器，开全新浏览器环境` });
  await sleep(800);
  await send('click', { role: 'button', name: title, exact: true, note: `${id} 在首页点开作品` });
} else if (closeKind === 'reload') await send('reload', { quiet: true, note: `${id} 刷新页面` });
await sleep(3000);
result.after = (await send('eval', { script: PROBE, note: `${id} 重开后读正文` })).value;
result.shot_after = (await send('shot', { name: `${id}-after-${closeKind}` })).screenshot;
await sleep(8000);
result.after_10s = (await send('eval', { script: PROBE, note: `${id} 重开后 10 秒再读` })).value;
result.after_equals_expected = result.after_10s.text === expected;
const net = fs.readFileSync(path.join(here, 'net.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  .filter((n) => Date.parse(n.ts) >= tStart - 500 && Date.parse(n.ts) <= tClose + 1500 && n.path);
const saves = net.filter((n) => n.path.includes('author-edits'));
const ok = saves.filter((n) => n.status === 200);
result.net = { save_requests: saves.length, ok_saves: ok.length, challenges: net.filter((n) => n.path.endsWith('anti-forgery-challenges')).length,
  non_200: net.filter((n) => n.status !== 200).map((n) => `+${((Date.parse(n.ts) - tStart) / 1000).toFixed(1)}s ${n.status} ${n.method} ${n.path.replace(/[0-9a-f-]{36}/g, ':id')}`),
  last_ok_save: ok.at(-1)?.ts, last_ok_save_before_input_end_ms: ok.length ? tEnd - Date.parse(ok.at(-1).ts) : null };
result.load_at_end = load();
fs.writeFileSync(path.join(here, 'attempts', `${id}.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 1));
