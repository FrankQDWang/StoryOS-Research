// Shared parts of the recheck scripts of F-01 to F-07 on the current main. It reads the session handle at run time
// and it never prints it.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/home/user/storyos-recheck/harness/a.mjs')('playwright');
export const ORIGIN = 'http://127.0.0.1:38100';
const ROOT = '/home/user/storyos-recheck';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return {
    paras: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent) : null,
    editable: ed?.getAttribute('contenteditable') ?? null,
    status: st ? st.textContent.trim() : null, save_state: st?.dataset.saveState ?? null,
    unsettled: st?.dataset.unsettledIntentCount ?? null,
    title: document.querySelector('.editor-panel h2')?.textContent ?? null,
    chapters: [...document.querySelectorAll('button[data-chapter-title]')].map((b) => b.textContent),
    count: (document.body.innerText.match(/本章 [\d,]+ 字/) ?? [null])[0],
    notices: [...new Set([...document.querySelectorAll('[role=status],[role=alert],[role=dialog],[role=alertdialog]')].filter(vis).map((e) => e.innerText.trim()).filter(Boolean))],
    recovery: document.body.innerText.includes('本地恢复内容'),
    stop: document.body.innerText.includes('输入过多'),
    focus_in_editor: !!ed && (document.activeElement === ed || ed.contains(document.activeElement)),
    active: document.activeElement?.tagName ?? null,
  };
};
const READY = () => {
  const ed = document.querySelector('[data-manuscript-editor]'); const st = document.querySelector('[data-save-state]'); const h = document.querySelector('.editor-panel h2');
  if (!ed || !st || !h || st.textContent.includes('正在打开') || st.dataset.chapterSwitchWaiting) return false;
  const c = document.querySelector('button[data-chapter-title][aria-current=true]');
  return !!c && c.textContent === h.textContent;
};
export async function user(index, shared) {
  const handle = Object.keys(JSON.parse(fs.readFileSync(`${ROOT}/run/sessions.json`, 'utf8')))[index - 1];
  const ws = !shared && fs.existsSync(`${ROOT}/results/.g1-browser-ws`) ? fs.readFileSync(`${ROOT}/results/.g1-browser-ws`, 'utf8') : null;
  const browser = shared ?? (ws ? await chromium.connect(ws) : await chromium.launch());
  const context = async () => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await c.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
    const page = await c.newPage();
    return wrap(c, page);
  };
  return { browser, context };
}
export function wrap(c, page) {
  const net = []; // {t, kind, method, path, status}
  const faults = [];
  const t = { c, page, net, faults };
  const pathOf = (u) => new URL(u).pathname;
  page.on('requestfinished', async (r) => { if (!pathOf(r.url()).startsWith('/api')) return; const s = await r.response().catch(() => null); net.push({ t: Date.now(), m: r.method(), p: pathOf(r.url()), s: s?.status() ?? null }); });
  page.on('requestfailed', (r) => { if (pathOf(r.url()).startsWith('/api')) net.push({ t: Date.now(), m: r.method(), p: pathOf(r.url()), s: r.failure()?.errorText ?? 'failed' }); });
  t.read = () => page.evaluate(READ);
  t.ready = async (timeout = 20000) => { try { await page.waitForFunction(READY, null, { timeout, polling: 100 }); return true; } catch { return false; } };
  // kind: status | abort | delay. The handler answers in the browser: the request does not reach the Server.
  t.fault = async (match, kind, { status = 503, times = Infinity, ms = 3000 } = {}) => {
    const f = { hits: [], left: times };
    f.handler = async (route) => {
      const r = route.request();
      if (r.method() !== 'POST' || !match.test(pathOf(r.url())) || f.left <= 0) return route.fallback();
      f.left -= 1; f.hits.push(Date.now());
      if (kind === 'abort') return route.abort('connectionfailed');
      if (kind === 'delay') { await sleep(ms); return route.fallback(); }
      return route.fulfill({ status, body: '' });
    };
    await c.route('**/api/**', f.handler);
    f.clear = () => c.unroute('**/api/**', f.handler);
    return f;
  };
  t.newProject = async (title) => {
    await page.goto(ORIGIN + '/', { waitUntil: 'load' });
    await page.getByLabel('项目标题').fill(title);
    await page.getByRole('button', { name: '创建项目' }).click();
    await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 20000 });
    if (!await t.ready()) throw new Error('project not ready');
    t.url = page.url(); t.pid = t.url.split('/').pop();
    return t.url;
  };
  t.open = async (url) => { await page.goto(url, { waitUntil: 'commit' }); const ok = await t.ready(); await sleep(700); return ok; };
  t.server = async () => { // the text on the Server of the current chapter
    const id = await page.evaluate(() => document.querySelector('button[data-chapter-title][aria-current=true]')?.dataset.chapterId);
    const r = await c.request.get(`${ORIGIN}/api/v1/projects/${t.pid ?? page.url().split('/').pop()}/chapters/${id}`, { headers: { origin: ORIGIN } });
    return r.ok() ? (await r.json()).chapter.current_revision.blocks.map((b) => b.text) : null;
  };
  t.caret = async (paragraph, where = 'End') => {
    const spot = await page.evaluate((i) => { const ps = document.querySelectorAll('[data-manuscript-editor] > p'); const p = ps[i < 0 ? ps.length + i : i]; p.scrollIntoView({ block: 'center' }); const r = p.getBoundingClientRect(); return { x: r.left + 30, y: r.top + r.height / 2 }; }, paragraph);
    await page.mouse.click(spot.x, spot.y); await page.keyboard.press(where);
  };
  t.type = async (text, delay = 150) => { for (const ch of text) { if (ch === '\n') await page.keyboard.press('Enter'); else await page.keyboard.type(ch); await sleep(delay); } };
  // The simulated IME of the harness: a composition of pinyin letters, then a commit of one phrase.
  t.ime = async (text, { chunk = 2, gap = 300, letter = 80, until = Infinity } = {}) => {
    const cdp = await c.newCDPSession(page); const punct = /[，。！？；：、“”\s]/; let i = 0; let commits = 0;
    const key = (type) => cdp.send('Input.dispatchKeyEvent', { type, key: 'Process', code: 'KeyA', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
    while (i < text.length && Date.now() < until) {
      const ch = text[i];
      if (ch === '\n') { await page.keyboard.press('Enter'); i += 1; commits += 1; await sleep(gap); continue; }
      if (punct.test(ch)) { await key('rawKeyDown'); await cdp.send('Input.insertText', { text: ch }); await key('keyUp'); i += 1; commits += 1; await sleep(gap / 2); continue; }
      let phrase = ''; while (phrase.length < chunk && i < text.length && text[i] !== '\n' && !punct.test(text[i])) { phrase += text[i]; i += 1; }
      const letters = 'zhongwenshuru'.slice(0, Math.max(2, phrase.length * 2));
      for (let k = 1; k <= letters.length; k += 1) { await key('rawKeyDown'); await cdp.send('Input.imeSetComposition', { text: letters.slice(0, k), selectionStart: k, selectionEnd: k }); await key('keyUp'); await sleep(letter); }
      await key('rawKeyDown'); await cdp.send('Input.insertText', { text: phrase }); await key('keyUp'); commits += 1; await sleep(gap);
    }
    await cdp.detach(); return { commits, typed: i };
  };
  // Samples the page each `ms` and keeps each change of status, sentence, editable, and stop.
  t.watch = (ms = 250) => {
    const log = []; let on = true; const t0 = Date.now();
    const loop = (async () => { while (on) { const s = await t.read().catch(() => null); if (s) { const v = { status: s.status, save_state: s.save_state, editable: s.editable, stop: s.stop, recovery: s.recovery, notices: s.notices.join(' | ').slice(0, 300) }; const k = JSON.stringify(v); if (!log.length || log[log.length - 1].k !== k) log.push({ at: Date.now(), k, ...v }); } await sleep(ms); } })();
    return { log, stop: async (base = t0) => { on = false; await loop; return log.map(({ k, at, ...v }) => ({ ms: at - base, ...v })); } };
  };
  t.kinds = (since = 0) => { const n = {}; for (const e of net) if (e.t >= since) { const k = `${e.m} ${e.p.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace('/api/v1/projects/ID/', '')} ${e.s}`; n[k] = (n[k] ?? 0) + 1; } return n; };
  return t;
}
export const TEXT = [
  '渡口的钟是在退潮以后才响的，响得很慢，像有人一边数一边忘。', '祁望舒把船缆在桩上绕了三圈，又解开一圈，她总觉得今天的水比账本上写的要浅。', '岸上卖姜糖的老人没有出摊，木架子倒扣在墙根，上面压着半块青砖。', '她问过三个人，三个人都说没看见，其中一个说这话的时候一直在看自己的鞋。', '账本第十七页的墨迹比别处新，写的是一担盐、两匹粗布，收货的人只画了一个圈。', '她把那一页对着光看了很久，纸背上透出另一行字的影子，是被刮掉以后又写上去的。', '钟又响了一下。这一回她数清楚了，一共七下，可现在明明是申时。', '祁望舒合上账本，决定先不去找那个画圈的人，她要先弄明白这口钟归谁敲。', '栈房后面有一条只容一人的夹道，尽头是一扇从外面闩上的门，门闩是新换的柳木。', '她伸手摸了摸，木头还带着潮气，闩口却磨得发亮，像是每天都有人来回抽动。', '夹道里的风忽然转了向，带来一股晒过的盐味，还有一点点灯油烧尽以后的焦气。', '他的右手虎口上有一道很旧的勒痕，颜色已经淡了，形状却和她船缆上的麻股一模一样。', '回到船上，她把账本压在舱板底下，又在上面放了一包受潮的茶叶，这才去解那最后两圈缆绳。',
];
export const longText = (n) => { let s = ''; for (let i = 0; s.length < n; i += 1) s += (s ? '\n' : '') + TEXT[i % TEXT.length]; return s.slice(0, n); };
export const stamp = () => new Date().toISOString().slice(11, 19).replace(/:/g, '');
