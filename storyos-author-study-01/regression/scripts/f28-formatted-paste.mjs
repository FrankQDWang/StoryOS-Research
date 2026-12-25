#!/usr/bin/env node
// Regression script for finding F-28: a formatted paste (Control+V) of two or more paragraphs changes nothing in
// the manuscript, and the page shows no message.
//
// What it does, in one new Project (its title starts with "回归-"):
//   1. Positive control. The clipboard holds text/plain only (two paragraphs). Control+V in the empty Chapter 1
//      must give two paragraphs. This proves that the sign-in, the caret, the clipboard and the key work.
//   2. Case A. It types three short paragraphs in Chapter 2, selects the first two with Control+Home,
//      Shift+ArrowDown and Shift+End, and presses Control+C (the copy of the product). It makes Chapter 3 and
//      presses Control+V in its empty body. The two paragraphs must be in the manuscript.
//   3. Case B. It writes text/html (three <p>) and text/plain to the clipboard with navigator.clipboard.write,
//      makes Chapter 4 and presses Control+V in its empty body. The three paragraphs must be in the manuscript.
//   4. Case C. It types three short paragraphs in Chapter 5, puts the caret at the end of the second paragraph
//      with Control+Home, ArrowDown and End, and presses Control+V with the clipboard of Case B. The three
//      pasted paragraphs must be after the text of the second paragraph, and the typed text must stay.
//   5. When Control+V left a chapter unchanged, it presses Control+Shift+V in the same place. This second
//      control proves that the caret and the clipboard were correct at the time of the failed paste.
//   6. Check no_page_error records each page error that names TrustedTypePolicy. It does not change the result.
//      When the result is "problem absent" and this check is not ok, the output has a note.
//
// Run:   node regression/scripts/f28-formatted-paste.mjs [userIndex] [--verbose]
//        The default synthetic user is 47. The isolated stack must run at http://127.0.0.1:38100
//        (STUDY_ORIGIN overrides the address).
//        Self-test of the "problem absent" path only: F28_PASTE_KEYS=Control+Shift+v replaces the paste key of
//        Case A, Case B and Case C. The output then has a note, and it is not a result for the finding.
// Output: one line of JSON on stdout: {script, finding, result, checks, project_title, ms}.
// Exit codes: 1 = problem present (Case A, Case B or Case C did not put the paragraphs in the manuscript, or
//             the Server did not keep them); 0 = problem absent; 2 = blocked (the stack is down, a step of the
//             page failed, the body did not have the caret before a paste key, or a positive control did not
//             pass).
//
// Limits: automated headless Chromium on Linux, and no other browser. The tool sends the key events, a person
// does not press them. There is no real IME: the tool inserts each Chinese character directly, and only Enter,
// the selection keys, Control+C and Control+V are key events. Case B uses a clipboard that a page script wrote,
// and not a real web page or a real Word document. Case C uses the same clipboard. The script does not paste
// on a selection, and it does not load the page again: it reads the saved chapter from the Server. An empty
// paragraph between pasted paragraphs is not a failure. The texts are short. The script makes no model request.
// The script reads the session handle from run/sessions.json at run time and writes it to no output.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');

const SCRIPT = 'f28-formatted-paste';
const FINDING = 'F-28';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDY = path.resolve(HERE, '..', '..');
const ORIGIN = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
const args = process.argv.slice(2);
const VERBOSE = args.includes('--verbose');
const userIndex = Number(args.find((a) => /^\d+$/.test(a)) ?? 47);
const LIMIT_MS = 105000;
const PASTE_KEYS = process.env.F28_PASTE_KEYS || 'Control+v';
const SELF_TEST = PASTE_KEYS !== 'Control+v';

// Original synthetic sentences.
const CONTROL = ['灯塔的管理员在日志上记下了今天的潮位。', '他把铅笔削尖，又放回那只生锈的铁盒。'];
const TYPED = ['渡口的木牌刷了新漆，上面的字还是旧的。', '摆渡人数了数缆绳，不多不少正好七圈。', '对岸的炊烟比昨天晚了一刻钟才升起来。'];
const COPIED = TYPED.slice(0, 2);
const WEB = ['仓库的钥匙一共三把，有一把从来没人用过。', '账本翻到最后一页，墨迹还没有干透。', '窗外的驳船鸣了一声笛，慢慢离开了码头。'];
const WEB_HTML = WEB.map((p) => `<p>${p}</p>`).join('');
const WEB_PLAIN = WEB.join('\n\n');
const BASE = ['晒场上的渔网补了一半，梭子还插在网眼里。', '老秤的秤砣缺了一个角，称出来的分量照旧算数。', '码头的石阶一共二十一级，涨潮时只露出九级。'];
// Case C: the first pasted paragraph can join the second typed paragraph, or it can be a new paragraph.
const C_SHAPES = [
  [BASE[0], BASE[1] + WEB[0], WEB[1], WEB[2], BASE[2]],
  [BASE[0], BASE[1], WEB[0], WEB[1], WEB[2], BASE[2]],
];

const started = Date.now();
const stamp = new Date(started + 8 * 3600 * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14);
const projectTitle = `回归-F28带格式粘贴-${stamp}`;
const checks = [];
const pageErrors = [];
let phase = 'start';
let browser = null;
let handle = null;
let finished = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...parts) => { if (VERBOSE) console.error(`[${SCRIPT} +${Date.now() - started}ms]`, ...parts); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const chars = (paras) => paras.reduce((n, p) => n + [...p].length, 0);
const filled = (paras) => paras.filter((p) => p.length > 0);
const safe = (value) => {
  let text = String(value?.message ?? value).split('\n')[0].slice(0, 240);
  if (handle) text = text.split(handle).join('[session]');
  return text;
};

class Blocked extends Error {}

function check(name, expected, actual, ok) {
  checks.push({ name, expected, actual, ok: !!ok });
  log(ok ? 'ok ' : 'NOT', name, JSON.stringify(actual).slice(0, 300));
  return !!ok;
}

async function finish(result, note) {
  if (finished) return;
  finished = true;
  const line = { script: SCRIPT, finding: FINDING, result, checks, project_title: projectTitle, ms: Date.now() - started };
  if (note) line.note = note;
  if (SELF_TEST) line.note = `SELF-TEST with paste keys ${PASTE_KEYS}, not a result for the finding${note ? `; ${note}` : ''}`;
  if (browser) await Promise.race([browser.close().catch(() => {}), sleep(5000)]);
  process.stdout.write(`${JSON.stringify(line)}\n`);
  process.exit(result === 'problem_present' ? 1 : result === 'problem_absent' ? 0 : 2);
}

setTimeout(() => { finish('blocked', `time limit of ${LIMIT_MS} ms, phase ${phase}`); }, LIMIT_MS).unref();

// ---------- page helpers ----------
const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const sel = window.getSelection();
  const current = document.querySelector('button[data-chapter-title][aria-current=true]');
  return {
    heading: document.querySelector('.editor-panel h2')?.textContent ?? null,
    paras: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent) : null,
    blocks: ed ? ed.children.length : null,
    count: document.querySelector('[data-manuscript-statistics] span')?.textContent ?? null,
    save: st ? { state: st.dataset.saveState, unsettled: st.dataset.unsettledIntentCount, text: st.textContent } : null,
    focus: !!ed && document.activeElement === ed,
    caret_in_body: !!ed && sel.rangeCount > 0 && ed.contains(sel.anchorNode),
    collapsed: sel.isCollapsed,
    selection: sel.toString(),
    chapter_id: current?.dataset.chapterId ?? null,
    notice: (document.querySelector('.manuscript-notice')?.innerText ?? '').trim().slice(0, 120),
    announcement: (document.querySelector('.editor-announcement')?.textContent ?? '').trim().slice(0, 120),
  };
};

const READY = (title) => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const h = document.querySelector('.editor-panel h2');
  if (!ed || !st || !h) return false;
  if (st.textContent.includes('正在打开') || st.dataset.chapterSwitchWaiting) return false;
  if (title !== null && h.textContent !== title) return false;
  const current = document.querySelector('button[data-chapter-title][aria-current=true]');
  return !!current && current.textContent === h.textContent;
};

const CLIP = async () => {
  const out = {};
  for (const item of await navigator.clipboard.read()) for (const type of item.types) out[type] = await (await item.getType(type)).text();
  return out;
};

async function main() {
  phase = 'sign_in';
  try {
    handle = Object.keys(JSON.parse(fs.readFileSync(path.join(STUDY, 'run', 'sessions.json'), 'utf8')))[userIndex - 1];
  } catch { throw new Blocked('run/sessions.json is not readable'); }
  if (!handle) throw new Blocked(`no synthetic user ${userIndex}`);

  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
  await context.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
  const page = await context.newPage();

  let openSaves = 0;
  let lastInputAt = 0;
  const isSave = (request) => request.method() !== 'GET' && new URL(request.url()).pathname.endsWith('/manuscript/author-edits');
  page.on('request', (request) => { if (isSave(request)) openSaves += 1; });
  page.on('requestfinished', (request) => { if (isSave(request)) openSaves -= 1; });
  page.on('requestfailed', (request) => { if (isSave(request)) openSaves -= 1; });
  page.on('pageerror', (error) => pageErrors.push({ phase, source: 'pageerror', text: safe(error) }));
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push({ phase, source: 'console', text: safe(message.text()) }); });
  page.on('dialog', (dialog) => { dialog.accept().catch(() => {}); });

  const read = () => page.evaluate(READ);
  const waitReady = async (title, timeout = 15000) => {
    try { await page.waitForFunction(READY, title, { timeout, polling: 'raf' }); return true; } catch { return false; }
  };
  // Waits until the page says that each input is saved and no save request is open.
  const settle = async (timeout = 10000) => {
    const t0 = Date.now();
    const since = Date.now() - lastInputAt;
    if (since < 350) await sleep(350 - since);
    let good = 0;
    while (Date.now() - t0 < timeout) {
      const s = (await read().catch(() => null))?.save;
      if (s && s.state === 'saved' && s.unsettled === '0' && openSaves === 0) { good += 1; if (good >= 2) return true; } else good = 0;
      await sleep(100);
    }
    return false;
  };
  // Waits until the visible manuscript does not change in three reads, then gives the state.
  const stable = async () => {
    await sleep(700);
    let previous = await read();
    let equal = 0;
    for (let i = 0; i < 24 && equal < 3; i += 1) {
      await sleep(200);
      const now = await read();
      equal = same(previous.paras, now.paras) ? equal + 1 : 0;
      previous = now;
    }
    return previous;
  };
  let projectId = null;
  const serverParas = async (projectId, chapterId) => {
    const response = await context.request.get(`${ORIGIN}/api/v1/projects/${projectId}/chapters/${chapterId}`, { timeout: 8000, headers: { origin: ORIGIN } });
    if (!response.ok()) throw new Blocked(`the public read of a chapter gave status ${response.status()}`);
    const json = await response.json();
    const blocks = json.chapter.current_revision.blocks.map((b) => b.text);
    return blocks.length ? blocks : [''];
  };
  // Reads the chapter from the Server. When the page shows the paste, it waits a short time for the save.
  const serverAfter = async (chapterId, shapes, wait) => {
    const t0 = Date.now();
    for (;;) {
      const paras = await serverParas(projectId, chapterId);
      if (!wait || shapes.some((s) => same(filled(paras), s)) || Date.now() - t0 > 6000) return paras;
      await sleep(400);
    }
  };
  // Puts the caret in the body with a click, and makes sure that the body has the focus.
  const clickBody = async () => {
    const first = page.locator('[data-manuscript-editor] > p').first();
    await first.click({ timeout: 6000, position: { x: 40, y: 8 } }).catch(async () => { await page.locator('[data-manuscript-editor]').click({ timeout: 6000 }); });
    await sleep(120);
    let state = await read();
    if (!state.focus || !state.caret_in_body) {
      await page.locator('[data-manuscript-editor]').click({ timeout: 6000 });
      await sleep(120);
      state = await read();
    }
    if (!state.focus || !state.caret_in_body) throw new Blocked('the caret did not go into the manuscript body');
    return state;
  };
  const newChapter = async (title) => {
    await sleep(500);
    await page.locator('[data-add-chapter]').click({ timeout: 6000 });
    await page.getByRole('menuitem', { name: /^创建章/ }).click({ timeout: 4000 });
    const input = page.locator('input[name="chapter-title"]');
    await input.waitFor({ state: 'visible', timeout: 5000 });
    await input.fill('');
    await page.keyboard.type(title, { delay: 5 });
    await page.keyboard.press('Enter');
    if (!await waitReady(title, 12000)) throw new Blocked(`the new chapter "${title}" did not open`);
    const state = await read();
    if (!same(state.paras, [''])) throw new Blocked(`the new chapter "${title}" is not empty`);
    return state.chapter_id;
  };
  const paste = async (keys) => {
    const before = await read();
    // A paste key that goes to a different element shows nothing about the manuscript.
    if (!before.focus || !before.caret_in_body) throw new Blocked('the manuscript body did not have the focus and the caret before the paste key');
    await page.keyboard.press(keys);
    lastInputAt = Date.now();
    const after = await stable();
    const settled = await settle();
    return { before, after: settled ? await read() : after, settled };
  };
  // "shapes" is a list of the paragraph lists that are a correct result (empty paragraphs are ignored).
  const fits = (paras, shapes) => shapes.some((s) => same(filled(paras), s));
  const outcome = (before, after, shapes) => (fits(after.paras, shapes) ? 'pasted' : same(before.paras, after.paras) ? 'unchanged' : 'changed_not_as_expected');
  const summary = (got, shapes) => ({
    outcome: outcome(got.before, got.after, shapes),
    paragraphs_before: got.before.paras.length, paragraphs_after: got.after.paras.length, text_paragraphs_after: filled(got.after.paras).length,
    chars_before: chars(got.before.paras), chars_after: chars(got.after.paras),
    count_before: got.before.count, count_after: got.after.count,
    body_had_focus: got.before.focus && got.before.caret_in_body, page_says_saved: got.settled,
    page_message: [got.after.notice, got.after.announcement].filter(Boolean).join(' | ') || null,
  });
  const want = (expected) => ({ outcome: 'pasted', text_paragraphs_after: expected.length, chars_after: chars(expected) });
  const typeText = async (text) => {
    for (const ch of text) { await page.keyboard.type(ch); await sleep(30); }
    lastInputAt = Date.now();
  };

  // ---------- the Project ----------
  phase = 'open_home';
  try { await page.goto(`${ORIGIN}/`, { waitUntil: 'load', timeout: 15000 }); } catch (error) { throw new Blocked(`the stack does not answer: ${safe(error)}`); }
  phase = 'create_project';
  try { await page.getByLabel('项目标题').fill(projectTitle, { timeout: 15000 }); } catch { throw new Blocked('the home page has no field "项目标题" (sign-in failed or the page changed)'); }
  await page.getByRole('button', { name: '创建项目' }).click();
  for (let attempt = 0; ; attempt += 1) {
    try { await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 6000 }); break; } catch {
      if (attempt >= 3) throw new Blocked('the Project was not created after four clicks');
      await page.getByRole('button', { name: '创建项目' }).click().catch(() => {});
    }
  }
  if (!await waitReady(null)) throw new Blocked('the first chapter of the new Project did not open');
  projectId = page.url().split('/').pop();
  const chapter1 = (await read()).chapter_id;
  log('project ready');

  // ---------- positive control: text/plain only ----------
  phase = 'control_plain';
  await clickBody();
  await page.evaluate((text) => navigator.clipboard.writeText(text), CONTROL.join('\n'));
  const controlClip = await page.evaluate(CLIP);
  const control = await paste('Control+v');
  const controlOk = check('control_plain_paste',
    { clipboard_types: ['text/plain'], ...want(CONTROL) },
    { clipboard_types: Object.keys(controlClip).sort(), ...summary(control, [CONTROL]) },
    same(Object.keys(controlClip), ['text/plain']) && same(control.after.paras, CONTROL));
  const controlServer = control.settled ? await serverParas(projectId, chapter1) : null;
  const controlSaved = check('control_plain_saved', { server_paragraphs: CONTROL.length, server_chars: chars(CONTROL) },
    controlServer ? { server_paragraphs: controlServer.length, server_chars: chars(controlServer), same_text: same(controlServer, CONTROL) } : { page_says_saved: false },
    !!controlServer && same(controlServer, CONTROL));
  if (!controlOk || !controlSaved) throw new Blocked('the positive control (plain text paste) did not pass');

  // ---------- Case A: the copy of the product ----------
  phase = 'case_a_type';
  const chapter2 = await newChapter('回归乙章');
  await clickBody();
  for (let i = 0; i < TYPED.length; i += 1) {
    if (i > 0) { await page.keyboard.press('Enter'); await sleep(60); }
    await typeText(TYPED[i]);
  }
  const typedSettled = await settle();
  const typed = await read();
  const typedOk = check('case_a_typed_three_paragraphs', { paragraphs: 3, chars: chars(TYPED) },
    { paragraphs: typed.paras.length, chars: chars(typed.paras), same_text: same(typed.paras, TYPED), page_says_saved: typedSettled },
    same(typed.paras, TYPED) && typedSettled);
  if (!typedOk) throw new Blocked('the three typed paragraphs are not in the manuscript');

  phase = 'case_a_copy';
  await sleep(600);
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+End');
  await sleep(150);
  const selected = await read();
  await page.keyboard.press('Control+c');
  await sleep(300);
  const copyClip = await page.evaluate(CLIP);
  const copyPlain = filled((copyClip['text/plain'] ?? '').split(/\r?\n/));
  const copyOk = check('case_a_copy_two_paragraphs',
    { selection_paragraphs: 2, clipboard_plain_paragraphs: 2, clipboard_types: 'text/plain (text/html also, at the time of the finding)' },
    { selection_paragraphs: filled(selected.selection.split(/\r?\n/)).length, selection_same_text: same(filled(selected.selection.split(/\r?\n/)), COPIED),
      clipboard_plain_paragraphs: copyPlain.length, clipboard_plain_same_text: same(copyPlain, COPIED),
      clipboard_types: Object.keys(copyClip).sort(), clipboard_html_paragraphs: ((copyClip['text/html'] ?? '').match(/<p[\s>]/g) ?? []).length },
    same(filled(selected.selection.split(/\r?\n/)), COPIED) && same(copyPlain, COPIED));
  if (!copyOk) throw new Blocked('Control+C did not put the two selected paragraphs in the clipboard');

  phase = 'case_a_paste';
  const chapter3 = await newChapter('回归丙章');
  await clickBody();
  const caseA = await paste(PASTE_KEYS);
  const aSummary = summary(caseA, [COPIED]);
  const aOk = check('case_a_product_copy_then_paste', want(COPIED), aSummary, aSummary.outcome === 'pasted');
  const aServer = await serverAfter(chapter3, [COPIED], aOk);
  const aSource = await serverParas(projectId, chapter2);
  const aSaved = check('case_a_saved', { server_text_paragraphs: COPIED.length, server_chars: chars(COPIED), source_chapter_unchanged: true },
    { server_text_paragraphs: filled(aServer).length, server_chars: chars(aServer), same_text: same(filled(aServer), COPIED), source_chapter_unchanged: same(aSource, TYPED) },
    same(filled(aServer), COPIED) && same(aSource, TYPED));
  // The second control: the same caret and the same clipboard, with the plain text shortcut.
  let aControlOk = true;
  if (aSummary.outcome === 'unchanged') {
    phase = 'case_a_control';
    const again = await paste('Control+Shift+v');
    aControlOk = check('case_a_control_same_place_plain_shortcut', want(COPIED), summary(again, [COPIED]), same(filled(again.after.paras), COPIED));
  } else check('case_a_control_same_place_plain_shortcut', 'not necessary: Control+V changed the manuscript', 'not run', true);

  // ---------- Case B: text/html and text/plain from a page script ----------
  phase = 'case_b_paste';
  const chapter4 = await newChapter('回归丁章');
  await clickBody();
  await page.evaluate(({ html, plain }) => navigator.clipboard.write([new ClipboardItem({
    'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }),
  })]), { html: WEB_HTML, plain: WEB_PLAIN });
  const webClip = await page.evaluate(CLIP);
  const webClipOk = check('case_b_clipboard_has_html_and_plain', { clipboard_types: ['text/html', 'text/plain'], html_paragraphs: 3, plain_paragraphs: 3 },
    { clipboard_types: Object.keys(webClip).sort(), html_paragraphs: ((webClip['text/html'] ?? '').match(/<p[\s>]/g) ?? []).length,
      plain_paragraphs: filled((webClip['text/plain'] ?? '').split(/\r?\n/)).length },
    same(Object.keys(webClip).sort(), ['text/html', 'text/plain']) && ((webClip['text/html'] ?? '').match(/<p[\s>]/g) ?? []).length === 3
      && same(filled((webClip['text/plain'] ?? '').split(/\r?\n/)), WEB));
  if (!webClipOk) throw new Blocked('the clipboard does not hold the text/html and text/plain of Case B');
  const caseB = await paste(PASTE_KEYS);
  const bSummary = summary(caseB, [WEB]);
  const bOk = check('case_b_html_three_paragraphs_paste', want(WEB), bSummary, bSummary.outcome === 'pasted');
  const bServer = await serverAfter(chapter4, [WEB], bOk);
  const bSaved = check('case_b_saved', { server_text_paragraphs: WEB.length, server_chars: chars(WEB) },
    { server_text_paragraphs: filled(bServer).length, server_chars: chars(bServer), same_text: same(filled(bServer), WEB) }, same(filled(bServer), WEB));
  let bControlOk = true;
  if (bSummary.outcome === 'unchanged') {
    phase = 'case_b_control';
    const again = await paste('Control+Shift+v');
    bControlOk = check('case_b_control_same_place_plain_shortcut', want(WEB), summary(again, [WEB]), same(filled(again.after.paras), WEB));
  } else check('case_b_control_same_place_plain_shortcut', 'not necessary: Control+V changed the manuscript', 'not run', true);

  // ---------- Case C: the same clipboard at the end of the second paragraph of a chapter with text ----------
  phase = 'case_c_type';
  const chapter5 = await newChapter('回归戊章');
  await clickBody();
  for (let i = 0; i < BASE.length; i += 1) {
    if (i > 0) { await page.keyboard.press('Enter'); await sleep(60); }
    await typeText(BASE[i]);
  }
  const baseSettled = await settle();
  const base = await read();
  const baseOk = check('case_c_typed_three_paragraphs', { paragraphs: 3, chars: chars(BASE) },
    { paragraphs: base.paras.length, chars: chars(base.paras), same_text: same(base.paras, BASE), page_says_saved: baseSettled },
    same(base.paras, BASE) && baseSettled);
  if (!baseOk) throw new Blocked('the three typed paragraphs of Case C are not in the manuscript');

  phase = 'case_c_caret';
  await sleep(600);
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await sleep(150);
  const caret = await page.evaluate(() => {
    const ed = document.querySelector('[data-manuscript-editor]');
    const sel = window.getSelection();
    const paras = ed ? [...ed.querySelectorAll(':scope > p')] : [];
    const index = sel.rangeCount ? paras.findIndex((p) => p.contains(sel.anchorNode)) : -1;
    if (index < 0) return { paragraph: null, collapsed: sel.isCollapsed, chars_after_caret: null };
    const rest = document.createRange();
    rest.selectNodeContents(paras[index]);
    rest.setStart(sel.anchorNode, sel.anchorOffset);
    return { paragraph: index + 1, collapsed: sel.isCollapsed, chars_after_caret: rest.toString().length };
  });
  const cClip = await page.evaluate(CLIP);
  const cClipOk = same(Object.keys(cClip).sort(), ['text/html', 'text/plain']) && ((cClip['text/html'] ?? '').match(/<p[\s>]/g) ?? []).length === 3
    && same(filled((cClip['text/plain'] ?? '').split(/\r?\n/)), WEB);
  const caretOk = check('case_c_caret_at_end_of_second_paragraph', { paragraph: 2, collapsed: true, chars_after_caret: 0, clipboard_is_that_of_case_b: true },
    { ...caret, clipboard_is_that_of_case_b: cClipOk }, caret.paragraph === 2 && caret.collapsed && caret.chars_after_caret === 0 && cClipOk);
  if (!caretOk) throw new Blocked('the caret is not at the end of the second paragraph, or the clipboard changed');

  phase = 'case_c_paste';
  const wantC = { outcome: 'pasted', text_paragraphs_after: '5 (the first pasted paragraph joins paragraph 2) or 6', chars_after: chars(BASE) + chars(WEB) };
  const caseC = await paste(PASTE_KEYS);
  const cSummary = summary(caseC, C_SHAPES);
  const cOk = check('case_c_html_paste_at_end_of_second_paragraph', wantC, cSummary, cSummary.outcome === 'pasted');
  const cServer = await serverAfter(chapter5, C_SHAPES, cOk);
  const cSaved = check('case_c_saved', { server_text_paragraphs: '5 or 6', server_chars: chars(BASE) + chars(WEB) },
    { server_text_paragraphs: filled(cServer).length, server_chars: chars(cServer), same_text: fits(cServer, C_SHAPES) }, fits(cServer, C_SHAPES));
  let cControlOk = true;
  if (cSummary.outcome === 'unchanged') {
    phase = 'case_c_control';
    const again = await paste('Control+Shift+v');
    cControlOk = check('case_c_control_same_place_plain_shortcut', wantC, summary(again, C_SHAPES), fits(again.after.paras, C_SHAPES));
  } else check('case_c_control_same_place_plain_shortcut', 'not necessary: Control+V changed the manuscript', 'not run', true);

  // ---------- the page error ----------
  phase = 'page_errors';
  const named = pageErrors.filter((e) => /TrustedTypePolic|ProseMirrorClipboard/.test(e.text));
  const thrown = named.filter((e) => e.source === 'pageerror');
  const byPhase = {};
  for (const e of thrown) byPhase[e.phase] = (byPhase[e.phase] ?? 0) + 1;
  const noError = check('no_page_error', { page_errors_that_name_TrustedTypePolicy: 0 },
    { page_errors_that_name_TrustedTypePolicy: thrown.length, by_phase: byPhase, console_errors_that_name_it: named.length - thrown.length,
      first_text: thrown[0]?.text ?? null, other_page_errors: pageErrors.filter((e) => e.source === 'pageerror' && !named.includes(e)).length },
    thrown.length === 0);

  if (!aControlOk || !bControlOk || !cControlOk) throw new Blocked('Control+V changed nothing, and the control with Control+Shift+V in the same place did not pass');
  const absent = aOk && bOk && cOk && aSaved && bSaved && cSaved;
  await finish(absent ? 'problem_absent' : 'problem_present',
    absent && !noError ? 'the paste works, but the page error that names TrustedTypePolicy is still thrown: see check no_page_error' : undefined);
}

main().catch((error) => finish('blocked', `${phase}: ${safe(error)}`));
