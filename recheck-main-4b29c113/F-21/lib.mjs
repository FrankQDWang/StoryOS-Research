// Common parts of the recheck scripts of the group with users 21 to 28. No handle is printed or written.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/home/user/storyos-recheck/harness/a.mjs')('playwright');
export const launch = (options = {}) => process.env.BROWSER_WS ? chromium.connect(process.env.BROWSER_WS) : chromium.launch(options);
export const ORIGIN = 'http://127.0.0.1:38100';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const iso = (t = Date.now()) => new Date(t).toISOString().slice(11, 23);
const PUNCT = /[，。！？；：、“”‘’（）《》—…·\s]/;

export async function openSession(userIndex, { headed = false, log = () => {}, browser: shared } = {}) {
  const handles = Object.keys(JSON.parse(fs.readFileSync('/home/user/storyos-recheck/run/sessions.json', 'utf8')));
  const handle = handles[userIndex - 1];
  const browser = shared ?? await launch({ headless: !headed });
  const s = { browser, net: [], userIndex };
  s.newContext = async () => {
    if (s.context) await s.context.close();
    s.context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', acceptDownloads: true });
    await s.context.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
    s.page = await s.context.newPage();
    s.cdp = await s.context.newCDPSession(s.page);
    s.page.on('response', (r) => {
      const p = new URL(r.url()).pathname;
      if (!p.startsWith('/api')) return;
      const body = r.request().method() !== 'GET' ? (r.request().postData() ?? '') : '';
      const kind = /"(command_kind|operation|command|kind|operation_id)":\s*"([^"]+)"/.exec(body)?.[2];
      s.net.push({ t: Date.now(), at: iso(), m: r.request().method(), p: p.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ':id'), st: r.status(), ra: r.headers()['retry-after'], kind });
    });
    s.page.on('pageerror', (e) => log('pageerror', String(e).slice(0, 200)));
    await s.page.goto(ORIGIN + '/', { waitUntil: 'load' });
  };
  await s.newContext();
  return s;
}

export async function newProject(s, title) {
  const { page } = s;
  if (new URL(page.url()).pathname !== '/') await page.goto(ORIGIN + '/', { waitUntil: 'load' });
  await page.getByLabel('项目标题').fill(title, { timeout: 15000 });
  await page.getByRole('button', { name: '创建项目' }).click();
  await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 15000 });
  await ready(s);
}

export const STATE = () => {
  const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror');
  const st = document.querySelector('[data-save-state]');
  const a = document.activeElement;
  const vis = (sel) => [...document.querySelectorAll(sel)].map((e) => (e.innerText ?? '').trim()).filter(Boolean);
  return {
    heading: document.querySelector('.editor-panel h2')?.textContent ?? null,
    paras: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent) : null,
    editable: ed ? ed.getAttribute('contenteditable') : null,
    chapters: [...document.querySelectorAll('button[data-chapter-title]')].map((b) => b.textContent),
    current: document.querySelector('button[data-chapter-title][aria-current=true]')?.textContent ?? null,
    save: st ? (st.innerText ?? '').trim().replace(/\s+/g, ' ') : null, saveState: st?.dataset.saveState ?? null,
    notice: vis('.manuscript-notice').join(' | '),
    treeErrors: vis('[data-create-chapter-error],[data-rename-chapter-error],[data-rename-volume-error],[data-create-volume-error]'),
    alerts: vis('[role=alert]'), statuses: vis('[role=status]'),
    recovery: [...document.querySelectorAll('section,aside,div[data-local-recovery]')].map((e) => (e.innerText ?? '').trim()).filter((t) => t.startsWith('本地恢复内容')).map((t) => t.slice(0, 700))[0] ?? null,
    focus: !a ? 'none' : ed && (a === ed || ed.contains(a)) ? 'editor' : a.tagName + (a.getAttribute('aria-label') ? `[${a.getAttribute('aria-label')}]` : '') + (a.dataset?.chapterTitle !== undefined ? '[章名]' : ''),
    input: a && a.tagName === 'INPUT' ? { value: a.value, start: a.selectionStart, end: a.selectionEnd } : null,
  };
};
export const read = (s) => s.page.evaluate(STATE);

export async function ready(s, title = null, timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const x = await read(s).catch(() => null);
    if (x && x.heading && x.paras && !(x.save ?? '').includes('正在打开') && x.current === x.heading && (title === null || x.heading === title)) return true;
    await sleep(80);
  }
  return false;
}
export async function saved(s, timeout = 15000) {
  await sleep(500);
  const end = Date.now() + timeout; let good = 0;
  while (Date.now() < end) { const x = await read(s).catch(() => null); if (x?.saveState === 'saved') { if (++good >= 4) return true; } else good = 0; await sleep(120); }
  return false;
}
export async function until(s, test, timeout, step = 100) {
  const end = Date.now() + timeout;
  for (;;) { const x = await read(s).catch(() => null); if (x && test(x)) return x; if (Date.now() > end) return null; await sleep(step); }
}

/** Types as an input method does: a composition of pinyin letters, then a commit of one phrase. Stops at `stopAt`. */
export async function ime(s, text, { letter = 100, gap = 350, stopAt = Infinity } = {}) {
  const { cdp } = s; const out = [];
  const key = (type) => cdp.send('Input.dispatchKeyEvent', { type, key: 'Process', code: 'KeyA', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
  const sizes = [2, 3, 2, 2, 1, 2, 3]; let i = 0; let n = 0;
  while (i < text.length && Date.now() < stopAt) {
    if (text[i] === '\n') { await s.page.keyboard.press('Enter'); i += 1; await sleep(gap); continue; }
    if (PUNCT.test(text[i])) { await key('rawKeyDown'); await cdp.send('Input.insertText', { text: text[i] }); await key('keyUp'); out.push({ t: Date.now(), x: text[i] }); i += 1; await sleep(gap / 2); continue; }
    const size = sizes[n++ % sizes.length]; let phrase = '';
    while (phrase.length < size && i < text.length && text[i] !== '\n' && !PUNCT.test(text[i])) phrase += text[i++];
    const letters = 'zhongwenshuru'.slice(0, Math.max(2, phrase.length * 2));
    for (let k = 1; k <= letters.length; k += 1) {
      await key('rawKeyDown'); await cdp.send('Input.imeSetComposition', { text: letters.slice(0, k), selectionStart: k, selectionEnd: k }); await key('keyUp'); await sleep(letter);
    }
    await key('rawKeyDown'); await cdp.send('Input.insertText', { text: phrase }); await key('keyUp');
    out.push({ t: Date.now(), x: phrase }); await sleep(gap);
  }
  return out;
}

export async function createChapter(s, title, { pause = 350, typing } = {}) {
  const { page } = s;
  await page.locator('[data-add-chapter]').click({ timeout: 8000 }); await sleep(pause);
  await page.getByRole('menuitem', { name: /^创建章/ }).click({ timeout: 5000 });
  await page.locator('input[name="chapter-title"]').waitFor({ state: 'visible', timeout: 5000 }); await sleep(pause);
  await ime(s, title, typing); await page.keyboard.press('Enter');
  return Date.now();
}
export const chapterRow = (s, title) => s.page.locator('li[data-chapter-id]').filter({ has: s.page.locator(`button[data-chapter-title][title="${title}"]`) }).first();
export async function openMenu(s, title) {
  const row = chapterRow(s, title); await row.hover(); await sleep(150);
  await row.locator('button[data-chapter-menu]').click({ timeout: 5000 }); await sleep(250);
}
export const menuRows = (s) => s.page.evaluate(() => [...document.querySelectorAll('[role=menu] [role=menuitem], [role=menu] [role=menuitemradio], [role=menu] button')].map((e) => (e.innerText ?? '').trim().replace(/\s+/g, ' ') + (e.disabled || e.getAttribute('aria-disabled') === 'true' ? '（灰）' : '')));
export async function menuPick(s, title, name) { await openMenu(s, title); await s.page.getByRole('menuitem', { name, exact: true }).click({ timeout: 5000 }); }
export async function clickBody(s) { const ed = s.page.locator('[data-manuscript-editor], .ProseMirror').first(); await ed.locator(':scope > p').last().click({ timeout: 5000 }); await s.page.keyboard.press('Control+End'); }
export async function goChapter(s, title) { await s.page.locator(`button[data-chapter-title][title="${title}"]`).first().click({ timeout: 6000 }); }

export async function nextMinute(offsetMs = 1000) { const now = Date.now(); const next = Math.floor(now / 60000) * 60000 + 60000 + offsetMs; await sleep(next - now); return next; }
export const secOfMinute = () => (Date.now() % 60000) / 1000;
export function challenges(s, from) { return s.net.filter((n) => n.t >= from && n.m !== 'GET').map((n) => `${n.at} ${n.m} ${n.p.split('/').slice(-2).join('/')} ${n.st}${n.ra ? ' retry-after=' + n.ra : ''}${n.kind ? ' ' + n.kind : ''}`); }
/** Records the visible state each 200 ms, and keeps only the changes. */
export function watch(s) {
  const lines = []; let last = ''; let on = true;
  const loop = (async () => { while (on) { const x = await read(s).catch(() => null); if (x) { const k = { heading: x.heading, chars: (x.paras ?? []).join('').length, editable: x.editable, save: x.save, notice: x.notice, tree: x.treeErrors, focus: x.focus, chapters: x.chapters.length, recovery: x.recovery ? 1 : 0, alerts: x.alerts }; const { chars, save, ...sig } = k; const j = JSON.stringify(sig); if (j !== last) { last = j; lines.push({ at: iso(), ...k }); } } await sleep(200); } })();
  return async () => { on = false; await loop; return lines; };
}
export const TEXT = '海雾从堤外漫进来，阿禾提着马灯往北走。石阶上的水还没有干，她数到第七级才停下。远处有人敲梆子，一下，两下，像是在问谁还醒着。她没有回答，只把灯芯拨短了一点。木门后面传来父亲的咳嗽，她忽然想起那封没有寄出去的信。信纸压在盐罐底下，边角已经发黄。她推开窗，看见码头上停着一条陌生的船，船身漆成灰色，没有名字。有人站在船头朝这边看，手里拿着一只铜哨。风转了方向，哨声断断续续地传过来，像小时候听过的调子。她关上窗，吹灭了灯，在黑暗里等第二声。第二声没有来。她摸到桌上的剪刀，又放下，慢慢把鞋穿好。楼梯响了一下，她屏住呼吸，听见老猫从谷仓跳到院子里。月亮出来了，照着晾在竹竿上的渔网，网眼里挂着几片银色的鱼鳞。';
