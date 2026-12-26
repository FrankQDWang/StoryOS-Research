// Shared page helpers for the recheck of F-08, F-09, F-22, F-23, F-27, F-28 on main 4b29c113.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ORIGIN = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const filled = (p) => p.filter((x) => x.length > 0);
export const chars = (p) => p.reduce((n, x) => n + [...x].length, 0);

const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const sel = window.getSelection();
  const a = document.activeElement;
  const where = (n) => { if (!n) return null; const e = n.nodeType === 1 ? n : n.parentElement; const p = e?.closest('[data-manuscript-editor] > *'); return p ? [...p.parentElement.children].indexOf(p) : (e === ed ? 'editor' : 'outside'); };
  return {
    heading: document.querySelector('.editor-panel h2')?.textContent ?? null,
    paras: ed ? [...ed.children].map((p) => p.textContent) : null,
    ids: ed ? [...ed.children].map((p) => (p.dataset.blockId ?? '').slice(-6)) : null,
    indents: ed ? [...ed.children].map((p) => getComputedStyle(p).textIndent) : null,
    count: document.querySelector('[data-manuscript-statistics] span')?.textContent ?? null,
    save: st ? { state: st.dataset.saveState, unsettled: st.dataset.unsettledIntentCount, text: st.textContent } : null,
    active: a ? `${a.tagName}${a.getAttribute('aria-label') ? `[${a.getAttribute('aria-label')}]` : ''}${a.textContent && a.tagName === 'BUTTON' ? `"${a.textContent.slice(0, 30)}"` : ''}` : null,
    focus: !!ed && a === ed,
    caret_in_body: !!ed && sel.rangeCount > 0 && ed.contains(sel.anchorNode),
    anchor: [where(sel.anchorNode), sel.anchorOffset], head: [where(sel.focusNode), sel.focusOffset],
    selection: sel.toString(),
    notice: (document.querySelector('.manuscript-notice')?.innerText ?? '').trim().slice(0, 200),
    announcement: (document.querySelector('.editor-announcement')?.textContent ?? '').trim().slice(0, 200),
    alerts: [...document.querySelectorAll('[role=alert],[role=status]')].map((e) => e.textContent.trim()).filter(Boolean),
    chapter_id: document.querySelector('button[data-chapter-title][aria-current=true]')?.dataset.chapterId ?? null,
  };
};
const READY = (title) => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const h = document.querySelector('.editor-panel h2');
  if (!ed || !st || !h) return false;
  if (st.textContent.includes('正在打开') || st.dataset.chapterSwitchWaiting) return false;
  if (title !== null && h.textContent !== title) return false;
  const c = document.querySelector('button[data-chapter-title][aria-current=true]');
  return !!c && c.textContent === h.textContent;
};

export async function open(finding, userIndex, { outDir = `results/${finding}`, viewport = { width: 1440, height: 900 }, args } = {}) {
  const handle = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'run', 'sessions.json'), 'utf8')))[userIndex - 1];
  if (!handle) throw new Error(`no user ${userIndex}`);
  const dir = path.join(ROOT, outDir);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ args });
  const s = { browser, dir, errors: [], requests: [], userIndex, saves: 0, last: Date.now() };
  const newContext = async () => {
    if (s.context) await s.context.close();
    s.context = await browser.newContext({ viewport, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await s.context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    await s.context.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
    s.page = await s.context.newPage();
    const { page } = s;
    page.on('pageerror', (e) => s.errors.push({ at: Date.now(), kind: 'pageerror', text: String(e.message ?? e).slice(0, 260) }));
    page.on('console', (m) => { if (m.type() === 'error') s.errors.push({ at: Date.now(), kind: 'console', text: m.text().slice(0, 260) }); });
    const isSave = (r) => r.method() !== 'GET' && new URL(r.url()).pathname.endsWith('/manuscript/author-edits');
    page.on('request', (r) => { const p = new URL(r.url()).pathname; if (p.startsWith('/api')) s.requests.push({ at: Date.now(), method: r.method(), path: p }); if (isSave(r)) s.saves += 1; });
    page.on('response', (r) => { const p = new URL(r.url()).pathname; if (p.startsWith('/api') && r.status() >= 400) s.requests.push({ at: Date.now(), status: r.status(), method: r.request().method(), path: p }); });
    page.on('requestfinished', (r) => { if (isSave(r)) s.saves -= 1; });
    page.on('requestfailed', (r) => { if (isSave(r)) s.saves -= 1; });
    page.on('dialog', (d) => { d.accept().catch(() => {}); });
    return page;
  };
  await newContext();
  s.newContext = newContext;
  s.read = () => s.page.evaluate(READ);
  s.ready = (title = null, timeout = 15000) => s.page.waitForFunction(READY, title, { timeout, polling: 'raf' });
  s.settle = async (timeout = 12000) => {
    const t0 = Date.now(); await sleep(400); let good = 0;
    while (Date.now() - t0 < timeout) {
      const st = (await s.read().catch(() => null))?.save;
      if (st && st.state === 'saved' && st.unsettled === '0' && s.saves === 0) { good += 1; if (good >= 2) return true; } else good = 0;
      await sleep(120);
    }
    return false;
  };
  s.project = async (title) => {
    await s.page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
    await s.page.getByLabel('项目标题').fill(title, { timeout: 15000 });
    await s.page.getByRole('button', { name: '创建项目' }).click();
    for (let i = 0; ; i += 1) { try { await s.page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 7000 }); break; } catch (e) { if (i > 2) throw e; await s.page.getByRole('button', { name: '创建项目' }).click().catch(() => {}); } }
    await s.ready();
    s.projectId = s.page.url().split('/').pop();
    return s.projectId;
  };
  s.server = async (chapterId) => {
    const r = await s.context.request.get(`${ORIGIN}/api/v1/projects/${s.projectId}/chapters/${chapterId}`, { headers: { origin: ORIGIN } });
    if (!r.ok()) return `status ${r.status()}`;
    return (await r.json()).chapter.current_revision.blocks.map((b) => b.text);
  };
  s.clickBody = async (nth = 0) => {
    const b = s.page.locator('[data-manuscript-editor] > *').nth(nth);
    await b.click({ timeout: 6000, position: { x: 40, y: 8 } }).catch(() => s.page.locator('[data-manuscript-editor]').click());
    await sleep(150);
    const st = await s.read();
    if (!st.focus || !st.caret_in_body) throw new Error('no caret in the body');
    return st;
  };
  s.newChapter = async (title) => {
    await s.page.locator('[data-add-chapter]').click({ timeout: 6000 });
    await s.page.getByRole('menuitem', { name: /^创建章/ }).click({ timeout: 4000 });
    const input = s.page.locator('input[name="chapter-title"]');
    await input.waitFor({ state: 'visible' }); await input.fill('');
    await s.page.keyboard.type(title, { delay: 30 });
    await s.page.keyboard.press('Enter');
    await s.ready(title);
    return (await s.read()).chapter_id;
  };
  s.key = async (k, delay = 60) => { await s.page.keyboard.press(k, { delay }); await sleep(90); };
  s.keys = async (text, delay = 160) => { for (const c of text) { await s.page.keyboard.press(c === ' ' ? 'Space' : c, { delay: 50 }); await sleep(delay - 50); } };
  // Direct insertion of each character, with no key event for a Chinese character (the "type" of the study tool).
  s.type = async (text, delay = 110) => { for (const line of text.split('\n').entries()) { if (line[0] > 0) { await s.page.keyboard.press('Enter'); await sleep(delay); } await s.page.keyboard.type(line[1], { delay }); } };
  // The simulated input method of the study tool: pinyin composition for characters, direct commit for punctuation.
  s.ime = async (text, { gap = 200, letter = 60, composePunct = false } = {}) => {
    const cdp = await s.context.newCDPSession(s.page);
    const key = (type) => cdp.send('Input.dispatchKeyEvent', { type, key: 'Process', code: 'KeyA', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
    const punct = /[，。！？；：、“”‘’（）《》—…·\s]/;
    const sizes = [2, 3, 2, 4, 1, 2, 3]; let i = 0, n = 0;
    const compose = async (phrase, letters) => {
      for (let k = 1; k <= letters.length; k += 1) { await key('rawKeyDown'); await cdp.send('Input.imeSetComposition', { text: letters.slice(0, k), selectionStart: k, selectionEnd: k }); await key('keyUp'); await sleep(letter); }
      await key('rawKeyDown'); await cdp.send('Input.insertText', { text: phrase }); await key('keyUp'); await sleep(gap);
    };
    while (i < text.length) {
      const c = text[i];
      if (c === '\n') { await s.page.keyboard.press('Enter'); i += 1; await sleep(gap); continue; }
      if (punct.test(c)) {
        if (composePunct) await compose(c, c); else { await key('rawKeyDown'); await cdp.send('Input.insertText', { text: c }); await key('keyUp'); await sleep(gap / 2); }
        i += 1; continue;
      }
      const size = sizes[n++ % sizes.length]; let phrase = '';
      while (phrase.length < size && i < text.length && text[i] !== '\n' && !punct.test(text[i])) phrase += text[i++];
      await compose(phrase, 'zhongwenshuru'.slice(0, Math.max(2, phrase.length * 2)));
    }
    await cdp.detach();
  };
  s.clipPlain = (t) => s.page.evaluate((v) => navigator.clipboard.writeText(v), t);
  s.clipHtml = (html, plain) => s.page.evaluate(({ html, plain }) => navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]), { html, plain });
  s.clipRead = () => s.page.evaluate(async () => { const o = {}; for (const i of await navigator.clipboard.read()) for (const t of i.types) o[t] = await (await i.getType(t)).text(); return o; });
  s.shot = (name) => s.page.screenshot({ path: path.join(dir, `${name}.png`) });
  s.close = async () => { await browser.close().catch(() => {}); };
  return s;
}
export function recorder(file) {
  const rows = []; const t0 = Date.now();
  return { rows, add(name, data) { const row = { t: Date.now() - t0, name, ...data }; rows.push(row); console.log(JSON.stringify(row)); fs.writeFileSync(path.join(ROOT, file), rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); } };
}
export const brief = (st) => ({ paras: st.paras, count: st.count, active: st.active, notice: st.notice, announcement: st.announcement, alerts: st.alerts, save: st.save?.state });
