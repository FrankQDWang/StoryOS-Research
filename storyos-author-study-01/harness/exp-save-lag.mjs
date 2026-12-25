#!/usr/bin/env node
// The save-lag control experiment. One synthetic author types a fixed original text into a new project at a set speed,
// and then leaves in one of several ways. The script records each save request, the time from the last key to the last
// accepted save, each 503 answer, the input-stop message, and the difference between the typed text and the text
// that is there after the author comes back.
//
//   node harness/exp-save-lag.mjs [--user 48] [--only 1,2,3] [--out evidence/controls/save-lag]
//
// It reads the session handle of the user from run/sessions.json and writes it nowhere.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const study = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const option = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : fallback; };
const userIndex = Number(option('user', '48'));
const only = option('only', '') ? option('only', '').split(',').map(Number) : null;
const outDir = path.join(study, option('out', 'evidence/controls/save-lag'));
const origin = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
const handle = Object.keys(JSON.parse(fs.readFileSync(path.join(study, 'run', 'sessions.json'), 'utf8')))[userIndex - 1];
fs.mkdirSync(outDir, { recursive: true });

// Original text of this study. Each line is one paragraph.
const SOURCE = [
  '渡口的钟是在退潮以后才响的，响得很慢，像有人一边数一边忘。',
  '祁望舒把船缆在桩上绕了三圈，又解开一圈，她总觉得今天的水比账本上写的要浅。',
  '岸上卖姜糖的老人没有出摊，木架子倒扣在墙根，上面压着半块青砖。',
  '她问过三个人，三个人都说没看见，其中一个说这话的时候一直在看自己的鞋。',
  '账本第十七页的墨迹比别处新，写的是一担盐、两匹粗布，收货的人只画了一个圈。',
  '“画圈的不识字，”管栈的说，“也可能是识字，不想让人认出笔迹。”',
  '她把那一页对着光看了很久，纸背上透出另一行字的影子，是被刮掉以后又写上去的。',
  '钟又响了一下。这一回她数清楚了，一共七下，可现在明明是申时。',
  '祁望舒合上账本，决定先不去找那个画圈的人，她要先弄明白这口钟归谁敲。',
  '栈房后面有一条只容一人的夹道，尽头是一扇从外面闩上的门，门闩是新换的柳木。',
  '她伸手摸了摸，木头还带着潮气，闩口却磨得发亮，像是每天都有人来回抽动。',
  '“别碰那个。”身后有人说。声音不高，也不急，倒像是提醒她锅里的水开了。',
  '她没有回头，只把手收回袖子里，问：“这门后面，以前是放什么的？”',
  '“放钟绳。”那人说，“后来钟绳断了，就放了些别的。”他没有说别的是什么。',
  '夹道里的风忽然转了向，带来一股晒过的盐味，还有一点点灯油烧尽以后的焦气。',
  '祁望舒这才转过身。说话的是个瘦高的中年人，左手提着一盏没点的灯，右手空着。',
  '他的右手虎口上有一道很旧的勒痕，颜色已经淡了，形状却和她船缆上的麻股一模一样。',
  '“你是来对账的，”他说，“账对完了就走吧，今晚涨潮早，过了酉时渡口不开船。”',
  '她点了点头，心里却记下了三件事：钟响七下，门闩是新的，这个人知道她的船缆有几股。',
  '回到船上，她把账本压在舱板底下，又在上面放了一包受潮的茶叶，这才去解那最后两圈缆绳。',
];
function textOf(chars) {
  const paragraphs = [];
  let total = 0;
  for (let i = 0; total < chars; i += 1) {
    const line = SOURCE[i % SOURCE.length];
    const room = chars - total;
    paragraphs.push(line.slice(0, room));
    total += Math.min(line.length, room);
  }
  return paragraphs;
}

const RUNS = [
  { n: 1, delay: 150, chars: 300, leave: 'none' },
  { n: 2, delay: 150, chars: 300, leave: 'fresh', after: 2000 },
  { n: 3, delay: 150, chars: 300, leave: 'same', after: 2000 },
  { n: 4, delay: 45, chars: 300, leave: 'none' },
  { n: 5, delay: 45, chars: 300, leave: 'fresh', after: 2000 },
  { n: 6, delay: 45, chars: 300, leave: 'fresh', after: 8000 },
  { n: 7, delay: 45, chars: 300, leave: 'same', after: 2000 },
  { n: 8, delay: 8, chars: 300, leave: 'none' },
  { n: 9, delay: 8, chars: 300, leave: 'fresh', after: 8000 },
  { n: 10, delay: 8, chars: 600, leave: 'none' },
  { n: 11, delay: 150, chars: 600, leave: 'none' },
  { n: 12, delay: 250, chars: 200, leave: 'fresh', after: 2000 },
  { n: 13, delay: 150, chars: 300, leave: 'reload', after: 2000 },
  { n: 14, delay: 45, chars: 600, leave: 'fresh', after: 8000 },
  // The speed of a person: 2 and 1 characters each second, and the commit of a phrase by an input method.
  { n: 15, delay: 500, chars: 120, leave: 'fresh', after: 2000 },
  { n: 16, delay: 500, chars: 120, leave: 'fresh', after: 10000 },
  { n: 17, delay: 500, chars: 120, leave: 'same', after: 2000 },
  { n: 18, delay: 1000, chars: 60, leave: 'fresh', after: 1000 },
  { n: 19, burst: 8, every: 3000, chars: 160, leave: 'fresh', after: 2000 },
  { n: 20, burst: 8, every: 3000, chars: 160, leave: 'fresh', after: 6000 },
  { n: 21, burst: 8, every: 3000, chars: 160, leave: 'none' },
  { n: 22, delay: 500, chars: 120, leave: 'none' },
  { n: 23, delay: 150, chars: 300, leave: 'fresh', after: 15000 },
  { n: 24, delay: 150, chars: 300, leave: 'fresh', after: 30000 },
  { n: 25, delay: 330, chars: 180, leave: 'fresh', after: 2000 },
  { n: 26, delay: 200, chars: 250, leave: 'fresh', after: 2000 },
  // A held Backspace key (the key repeats about 30 times each second), and then slow typing.
  { n: 27, hold: 150, delay: 500, chars: 30, leave: 'fresh', after: 2000 },
  { n: 28, hold: 150, delay: 500, chars: 30, leave: 'same', after: 2000 },
  { n: 29, delay: 330, chars: 180, leave: 'fresh', after: 10000 },
  // Fast phrase commits: 2 characters each 400 ms (150 commits in a minute), and 3 characters each 700 ms.
  { n: 30, burst: 2, every: 400, chars: 300, leave: 'fresh', after: 2000 },
  { n: 31, burst: 3, every: 700, chars: 260, leave: 'fresh', after: 2000 },
  { n: 32, delay: 250, chars: 200, leave: 'fresh', after: 2000 },
  { n: 33, delay: 250, chars: 200, leave: 'same', after: 2000 },
];

const browser = await chromium.launch();
const iso = () => new Date().toISOString();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function newContext() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await context.addCookies([{ name: 'storyos_session', value: handle, url: origin }]);
  return context;
}
function watch(page, saves, state) {
  const begun = new Map();
  page.on('request', (request) => { if (request.url().includes('/manuscript/author-edits')) begun.set(request, Date.now()); });
  const done = async (request, failed) => {
    if (!begun.has(request)) return;
    const response = failed ? null : await request.response().catch(() => null);
    saves.push({ sent: begun.get(request), done: Date.now(), status: response ? response.status() : null, failed: failed ?? null });
    begun.delete(request);
  };
  page.on('requestfinished', (request) => done(request, null));
  page.on('requestfailed', (request) => done(request, request.failure()?.errorText ?? 'failed'));
  page.on('dialog', async (dialog) => { state.dialogs.push({ type: dialog.type(), message: dialog.message().slice(0, 120) }); await dialog.accept().catch(() => {}); });
  state.pendingSaves = () => begun.size;
}
const editorText = async (page) => {
  const editor = page.locator('.ProseMirror').first();
  await editor.waitFor({ state: 'visible', timeout: 15000 });
  const paragraphs = await editor.locator('p').allInnerTexts();
  return paragraphs.map((p) => p.replace(/\u00a0/g, ' ').trim()).filter((p) => p.length > 0);
};
const openProject = async (page, title) => {
  await page.goto(origin + '/', { waitUntil: 'load' });
  await page.getByRole('button', { name: title }).first().click({ timeout: 15000 });
  await page.locator('.ProseMirror').first().waitFor({ state: 'visible', timeout: 15000 });
};

async function run(spec) {
  const title = `保存对照${String(spec.n).padStart(2, '0')}-${Date.now() % 100000}`;
  const expected = textOf(spec.chars);
  const saves = [];
  const state = { dialogs: [] };
  let context = await newContext();
  let page = await context.newPage();
  watch(page, saves, state);
  await page.goto(origin + '/', { waitUntil: 'load' });
  await page.getByRole('textbox', { name: '项目标题' }).fill(title);
  await page.getByRole('button', { name: '创建项目' }).click();
  await page.locator('.ProseMirror').first().waitFor({ state: 'visible', timeout: 20000 });
  await sleep(1500);
  await page.locator('.ProseMirror').first().click();
  let kept = '';
  if (spec.hold) {
    // One paragraph goes in as one step, then Backspace is held, then the author types slowly.
    const base = SOURCE.slice(0, 8).join('');
    await page.keyboard.insertText(base);
    await sleep(4000);
    for (let i = 0; i < spec.hold; i += 1) { await page.keyboard.press('Backspace'); await sleep(33); }
    kept = base.slice(0, base.length - spec.hold);
  }
  const started = Date.now();
  let stopSeenAt = null;
  for (let i = 0; i < expected.length; i += 1) {
    if (i > 0) await page.keyboard.press('Enter');
    if (spec.burst) {
      // An input method puts a phrase into the text in one step; then the author thinks.
      for (let at = 0; at < expected[i].length; at += spec.burst) {
        await page.keyboard.insertText(expected[i].slice(at, at + spec.burst));
        await sleep(spec.every);
      }
    } else {
      await page.keyboard.type(expected[i], { delay: spec.delay });
    }
    if (stopSeenAt === null && await page.getByText('编辑器已停止输入').count() > 0) stopSeenAt = Date.now() - started;
  }
  const lastKey = Date.now();
  if (stopSeenAt === null && await page.getByText('编辑器已停止输入').count() > 0) stopSeenAt = lastKey - started;
  const onScreen = await editorText(page);
  const record = { run: spec.n, started: new Date(started).toISOString(), delay_ms: spec.delay ?? null, held_backspaces: spec.hold ?? null, burst: spec.burst ?? null, burst_every_ms: spec.every ?? null, chars: spec.chars, paragraphs: expected.length,
    leave: spec.leave, leave_after_ms: spec.after ?? null, typing_ms: lastKey - started, load1: os.loadavg()[0],
    stop_message_after_ms: stopSeenAt, on_screen_chars_at_last_key: onScreen.join('').length };
  let after;
  if (spec.leave === 'none') {
    // Wait until no save request is open and none was sent for 6 seconds, to a limit of 120 seconds.
    const limit = Date.now() + 120000;
    while (Date.now() < limit) {
      const last = saves.length ? Math.max(...saves.map((s) => s.done)) : lastKey;
      if (state.pendingSaves() === 0 && Date.now() - Math.max(last, lastKey) > 6000) break;
      await sleep(250);
    }
    await page.reload({ waitUntil: 'load' });
    await sleep(4000);
    after = await editorText(page);
  } else {
    await sleep(spec.after);
    record.pending_saves_at_leave = state.pendingSaves();
    record.saves_done_before_leave = saves.length;
    if (spec.leave === 'fresh') {
      await context.close();
      context = await newContext();
      page = await context.newPage();
      watch(page, [], state);
      await openProject(page, title);
      await sleep(5000);
      after = await editorText(page);
    } else if (spec.leave === 'same') {
      await page.close({ runBeforeUnload: true });
      await sleep(1500);
      page = await context.newPage();
      const later = [];
      watch(page, later, state);
      await openProject(page, title);
      await sleep(5000);
      record.after_5s_chars = (await editorText(page)).join('').length;
      await sleep(15000);
      after = await editorText(page);
      record.saves_after_return = later.length;
    } else {
      const later = [];
      watch(page, later, state);
      await page.reload({ waitUntil: 'load' });
      await sleep(5000);
      record.after_5s_chars = (await editorText(page)).join('').length;
      await sleep(15000);
      after = await editorText(page);
      record.saves_after_return = later.length;
    }
  }
  const ok = saves.filter((s) => s.status === 200);
  if (kept) expected[0] = kept + expected[0];
  const want = expected.join('\n');
  const got = after.join('\n');
  let prefix = 0;
  while (prefix < want.length && prefix < got.length && want[prefix] === got[prefix]) prefix += 1;
  Object.assign(record, {
    save_requests: saves.length, save_200: ok.length, save_503: saves.filter((s) => s.status === 503).length,
    save_other: saves.filter((s) => s.status !== 200 && s.status !== 503).map((s) => s.status ?? s.failed),
    last_ok_save_after_last_key_ms: ok.length ? Math.max(...ok.map((s) => s.done)) - lastKey : null,
    saves_sent_after_last_key: saves.filter((s) => s.sent > lastKey).length,
    beforeunload_dialogs: state.dialogs,
    expected_chars: expected.join('').length, returned_chars: after.join('').length,
    exact_match: want === got, common_prefix_chars: prefix, lost_chars: expected.join('').length - after.join('').length,
    returned_tail: got.slice(-24),
  });
  await context.close();
  return record;
}

const out = path.join(outDir, 'runs.jsonl');
for (const spec of RUNS) {
  if (only && !only.includes(spec.n)) continue;
  let record;
  try { record = await run(spec); } catch (error) { record = { run: spec.n, error: String(error).slice(0, 300), ...spec }; }
  fs.appendFileSync(out, JSON.stringify(record) + '\n');
  console.log(JSON.stringify(record));
}
await browser.close();
