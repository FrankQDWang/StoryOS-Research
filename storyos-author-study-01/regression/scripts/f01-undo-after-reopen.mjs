// Regression script for finding F-01: after a reopen, the undo key removes saved text and a chapter of the author.
//
// What it checks:
//   The script makes a new project, writes saved text in a second chapter, and opens the project again in a new
//   browser context. Then it presses Control+Z in the manuscript and records what the author loses.
//   This behaviour is a RECORDED DESIGN that waits for a decision of the author (see findings/F-01.md, "等作者决定").
//   Thus the script reports each fact as a separate check. It does not say that the design is wrong.
//     saved_text_survives_undo_after_reopen  The saved text stays when the author presses Control+Z after a reopen.
//     chapter_survives_undo_after_reopen     The chapter stays in the directory.
//     redo_restores                          Control+Shift+Z, Control+Y, or the row 重做 of the 更多 menu brings the text back.
//     recovery_after_second_reopen           The text is back after one more reopen.
//   The result is "problem_present" only when saved work goes away with no way back:
//   (the saved text check fails OR the chapter check fails) AND the redo check fails AND the second reopen check fails.
//
// Positive controls (when one does not pass, the result is "blocked"):
//   control_local_undo, control_local_redo_ctrl_shift_z, control_local_redo_ctrl_y
//                                          In one page load, Control+Z removes typed text and each redo key puts it back.
//                                          This control runs in the first chapter, before the second chapter is made.
//                                          Thus it adds no step to the undo history of the second chapter.
//   control_text_saved_after_reload        The typed text is there after a reload of the page.
//   control_text_shown_after_reopen        The typed text is there in a new browser context, before the first Control+Z.
//   control_focus_and_chapter              The focus is in the manuscript, and the shown chapter is the chapter of the
//                                          latest change. Without this, the product refuses the undo.
//   control_undo_key_in_reopened_page      This control runs only when the presses of Control+Z changed nothing.
//                                          The script types a short sentence in the reopened page, and Control+Z must
//                                          remove it. This proves that the key gets to the manuscript in that page.
//   The result is also "blocked" when the presses changed nothing and one of these conditions is true:
//   the Server gave no usable answer to the undo requests, an undo was not complete, the page said
//   "这次没有撤销，请稍后再试。", or the page said that the latest change is in a different chapter.
//
// How to run (the isolated test stack must run at http://127.0.0.1:38100):
//   node regression/scripts/f01-undo-after-reopen.mjs [userIndex]
//   The default synthetic user index is 47. The option --verbose writes the progress to stderr.
//   The last line of stdout is one line of JSON.
//
// Exit codes: 1 = the problem is present, 0 = the problem is absent, 2 = blocked.
//
// Limits:
//   - The browser is an automated headless Chromium on Linux. The keys are Control+Z, Control+Shift+Z and Control+Y.
//     The macOS keys are not in the test.
//   - The tool sends the key events. For Chinese characters the tool inserts the text; there is no real IME.
//     Thus the number of key presses that empties the chapter is a fact of this tool, and not a fact of an author.
//   - "Reopen" is a new browser context some seconds later. It is not a new day.
//   - The script looks at the page only. It does not examine what the Server keeps.
//   - The ways back that the script knows are the two redo keys, the row 重做 of the 更多 menu, and one more reopen.
//     If a repair adds a different way back (a recycle bin, a version history, a button in a notice), the script
//     does not use it, and it reports "problem_present". Then add that way back to step 9.
//   - The script does not examine these acceptance criteria of F-01: a notice that gives the chapter name, an undo
//     in one page load that goes across 创建章, the export before and after, and the protections in other text fields.
//     It only records the notices that stay on the page (notices_seen, notice_at_removal).
//   - The script makes no model request. Each run makes a new project with a title that starts with "回归-".
//   - The session handle is read at run time from run/sessions.json. The script does not print it or write it.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = 'f01-undo-after-reopen';
const FINDING = 'F-01';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDY = path.resolve(HERE, '..', '..');
const ORIGIN = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
const VERBOSE = process.argv.includes('--verbose');
const USER_INDEX = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 47);

const TYPE_DELAY_MS = 40;
const STEP_PAUSE_MS = 700;      // A pause of more than 500 ms ends one run of typing, so the undo steps are stable.
const MAX_UNDO_PRESSES = 80;
const MAX_UNCHANGED_IN_A_ROW = 5;
const UNDO_WAIT_MS = 2500;       // The longest wait for a change of the page after one press.
const UNDO_PAUSE_MS = 300;       // The pause between two presses.
const TIME_LIMIT_MS = 110000;

// Original synthetic sentences.
const CONTROL_SENTENCE = '灯塔下的灰猫在等晚归的船。';
const CHAPTER_TITLE = '回归章潮声';
const PARAGRAPHS = ['阿禾把旧风筝晾在窗台上，等海风转向。', '傍晚潮水退去，她在沙地上捡到一枚铜哨。'];
const SAVED_TEXT = PARAGRAPHS.join('\n');
const MARK_SENTENCE = '风停了。';
const REDO_EXPECTED = 'Control+Shift+Z, Control+Y, or the row 重做 of the 更多 menu brings the text back';

const started = Date.now();
const stamp = new Date(started).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '');
const PROJECT_TITLE = `回归-F01-重开后撤销-${stamp}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const checks = [];
let handle = '';
const clean = (value) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return handle ? text.split(handle).join('[redacted]') : text;
};
const log = (...args) => { if (VERBOSE) console.error(`[${SCRIPT} +${Date.now() - started}ms]`, clean(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '))); };
const check = (name, expected, actual, ok) => { checks.push({ name, expected, actual, ok: !!ok }); log('check', name, ok ? 'ok' : 'NOT ok', actual); return !!ok; };

class Blocked extends Error {}
const need = (ok, reason) => { if (!ok) throw new Blocked(reason); };

let browser = null;
let finished = false;
async function finish(result, reason) {
  if (finished) return;
  finished = true;
  if (reason) checks.push({ name: 'blocked_reason', expected: 'none', actual: String(reason).slice(0, 300), ok: false });
  if (browser) await Promise.race([browser.close().catch(() => {}), sleep(4000)]);
  const line = clean(JSON.stringify({ script: SCRIPT, finding: FINDING, result, checks, project_title: PROJECT_TITLE, ms: Date.now() - started }));
  process.stdout.write(`${line}\n`, () => process.exit(result === 'problem_present' ? 1 : result === 'problem_absent' ? 0 : 2));
}
const watchdog = setTimeout(() => { finish('blocked', `the time limit of ${TIME_LIMIT_MS} ms was reached`); }, TIME_LIMIT_MS);

// ---------- the page ----------

// What the author can see: the heading, the paragraphs of the manuscript, the directory, the notices, the focus.
const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror');
  const st = document.querySelector('[data-save-state]');
  const active = document.activeElement;
  return {
    heading: document.querySelector('.editor-panel h2')?.textContent ?? null,
    paras: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent) : null,
    chapters: [...document.querySelectorAll('button[data-chapter-title]')].map((b) => ({ title: b.textContent, current: b.getAttribute('aria-current') === 'true' })),
    save: st ? { state: st.dataset.saveState ?? null, unsettled: st.dataset.unsettledIntentCount ?? null, text: st.textContent ?? '', waiting: !!st.dataset.chapterSwitchWaiting } : null,
    notice: (document.querySelector('.manuscript-notice')?.innerText ?? '').trim(),
    alert: [...document.querySelectorAll('[role=alert]')].map((e) => (e.innerText ?? '').trim()).filter(Boolean).join(' | '),
    focus: !active ? 'none' : ed && (active === ed || ed.contains(active)) ? 'editor' : active.tagName,
  };
};

// The manuscript is open: the editor is there, no chapter opens at this time, and the directory marks the shown chapter.
const READY = (title) => {
  const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror');
  const st = document.querySelector('[data-save-state]');
  const h = document.querySelector('.editor-panel h2');
  if (!ed || !st || !h) return false;
  if (st.textContent.includes('正在打开') || st.dataset.chapterSwitchWaiting) return false;
  if (title !== null && h.textContent !== title) return false;
  const current = document.querySelector('button[data-chapter-title][aria-current=true]');
  return !!current && current.textContent === h.textContent;
};

let context = null;
let page = null;
let openSaves = 0;
let lastInputAt = 0;
const netNotes = { s429: 0, s503: 0, undo_requests: 0, undo_answers: [] };

const read = () => page.evaluate(READ);
const textOf = (state) => (state.paras ?? []).join('\n');
const charsOf = (state) => (state.paras ?? []).join('').length;
const titlesOf = (state) => state.chapters.map((c) => c.title);
const keyOf = (state) => JSON.stringify([state.heading, titlesOf(state), state.paras]);

async function waitReady(title = null, timeout = 20000) {
  try { await page.waitForFunction(READY, title, { timeout, polling: 100 }); return true; } catch { return false; }
}

async function waitFor(test, timeout, step = 60) {
  const end = Date.now() + timeout;
  for (;;) {
    const state = await read().catch(() => null);
    if (state && test(state)) return state;
    if (Date.now() >= end) return null;
    await sleep(step);
  }
}

/** Opens a new browser context with the session cookie. This is a reopen: the new context has no state of the page. */
async function openContext() {
  if (context) { await context.close().catch(() => {}); await sleep(300); }
  openSaves = 0;
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await context.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
  page = await context.newPage();
  const isSave = (request) => request.method() !== 'GET' && new URL(request.url()).pathname.endsWith('/manuscript/author-edits');
  page.on('request', (request) => {
    if (isSave(request)) openSaves += 1;
    if (request.method() !== 'GET' && new URL(request.url()).pathname.endsWith('/author-actions/undo')) netNotes.undo_requests += 1;
  });
  const isUndo = (request) => request.method() !== 'GET' && new URL(request.url()).pathname.endsWith('/author-actions/undo');
  const done = (request) => { if (isSave(request)) openSaves = Math.max(0, openSaves - 1); };
  page.on('requestfinished', done);
  page.on('requestfailed', (request) => { done(request); if (isUndo(request)) netNotes.undo_answers.push('failed'); });
  page.on('response', (response) => {
    if (response.status() === 429) netNotes.s429 += 1;
    if (response.status() === 503) netNotes.s503 += 1;
    if (isUndo(response.request())) netNotes.undo_answers.push(response.status());
  });
  page.on('dialog', (dialog) => { dialog.accept().catch(() => {}); });
}

/** Waits until the page says that each input is saved and no save request is open. */
async function waitSaved(timeout = 15000) {
  const begin = Date.now();
  const since = Date.now() - lastInputAt;
  if (since < 400) await sleep(400 - since);
  let good = 0;
  while (Date.now() - begin < timeout) {
    const state = await read().catch(() => null);
    if (state?.save && state.save.state === 'saved' && state.save.unsettled === '0' && openSaves === 0) { good += 1; if (good >= 3) return true; } else good = 0;
    await sleep(100);
  }
  return false;
}

/** Puts the caret in the manuscript with a mouse click on the last paragraph. */
async function clickIntoManuscript() {
  const editor = page.locator('[data-manuscript-editor], .ProseMirror').first();
  const last = editor.locator(':scope > p').last();
  try { await last.click({ timeout: 4000 }); } catch { await editor.click({ timeout: 4000 }); }
  const state = await waitFor((s) => s.focus === 'editor', 2000);
  return !!state;
}

async function typeText(text) {
  await page.keyboard.type(text, { delay: TYPE_DELAY_MS });
  lastInputAt = Date.now();
}

/** Presses one key until the chapter text is `want`, at most `max` times. It never presses when the text is `want`. */
async function pressUntilText(key, want, max = 6) {
  let presses = 0;
  let state = await read();
  while (textOf(state) !== want && presses < max) {
    const before = keyOf(state);
    await page.keyboard.press(key);
    lastInputAt = Date.now();
    presses += 1;
    state = await waitFor((s) => keyOf(s) !== before, 2000) ?? await read();
  }
  return { presses, text: textOf(state), ok: textOf(state) === want };
}

/** Makes sure that the page shows the chapter `title`. It clicks the chapter in the directory only when necessary. */
async function showChapter(title) {
  let state = await read();
  if (state.heading !== title) {
    if (!titlesOf(state).includes(title)) return false;
    await page.locator('button[data-chapter-title]').filter({ hasText: title }).first().click({ timeout: 6000 });
  }
  return waitReady(title, 12000);
}

// ---------- the steps ----------

async function main() {
  // The stack must answer.
  try {
    const response = await fetch(`${ORIGIN}/`, { signal: AbortSignal.timeout(6000) });
    need(response.status < 500, `the stack answered ${response.status}`);
  } catch (error) {
    if (error instanceof Blocked) throw error;
    throw new Blocked(`the stack at ${ORIGIN} does not answer`);
  }
  let handles;
  try { handles = Object.keys(JSON.parse(fs.readFileSync(path.join(STUDY, 'run', 'sessions.json'), 'utf8'))); } catch { throw new Blocked('run/sessions.json is not readable'); }
  handle = handles[USER_INDEX - 1] ?? '';
  need(handle, `there is no synthetic user ${USER_INDEX}`);

  const { chromium } = createRequire(import.meta.url)('playwright');
  browser = await chromium.launch();

  // Step 1: a new project.
  await openContext();
  await page.goto(`${ORIGIN}/`, { waitUntil: 'load', timeout: 20000 });
  await page.getByLabel('项目标题').fill(PROJECT_TITLE, { timeout: 15000 });
  await page.getByRole('button', { name: '创建项目' }).click();
  for (let attempt = 0; ; attempt += 1) {
    // The creation of a project can get a 503 answer. An author then clicks again.
    try { await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 6000 }); break; } catch {
      need(attempt < 3, 'the project was not made in four attempts');
      await page.getByRole('button', { name: '创建项目' }).click().catch(() => {});
    }
  }
  need(await waitReady(null), 'the first chapter of the new project did not open');
  const firstTitle = (await read()).heading;
  log('project made, first chapter', firstTitle);

  // Step 2: the local undo and redo control, in the first chapter. It proves that the three keys work in this browser.
  need(await clickIntoManuscript(), 'the focus did not go into the manuscript of the first chapter');
  await typeText(CONTROL_SENTENCE);
  need(await waitFor((s) => textOf(s) === CONTROL_SENTENCE, 4000), 'the control sentence is not in the first chapter');
  need(await waitSaved(), 'the control sentence was not saved in time');
  await sleep(STEP_PAUSE_MS);
  const undo1 = await pressUntilText('Control+z', '');
  check('control_local_undo', 'Control+Z removes the typed sentence in the same page load', { removed: undo1.ok, presses: undo1.presses, chars_left: undo1.text.length }, undo1.ok);
  const redo1 = await pressUntilText('Control+Shift+z', CONTROL_SENTENCE);
  check('control_local_redo_ctrl_shift_z', 'Control+Shift+Z puts the sentence back', { restored: redo1.ok, presses: redo1.presses }, redo1.ok);
  const undo2 = await pressUntilText('Control+z', '');
  const redo2 = undo2.ok ? await pressUntilText('Control+y', CONTROL_SENTENCE) : { ok: false, presses: 0 };
  check('control_local_redo_ctrl_y', 'Control+Y puts the sentence back', { removed_again: undo2.ok, restored: redo2.ok, presses: redo2.presses }, undo2.ok && redo2.ok);
  need(undo1.ok && redo1.ok && undo2.ok && redo2.ok, 'the local undo and redo control did not pass');
  need(await waitSaved(), 'the first chapter was not saved after the control');

  // Step 3: a second chapter with a name.
  await page.locator('[data-add-chapter]').click({ timeout: 6000 });
  await page.getByRole('menuitem', { name: /^创建章/ }).click({ timeout: 5000 });
  const input = page.locator('input[name="chapter-title"]');
  await input.waitFor({ state: 'visible', timeout: 6000 });
  await input.fill('');
  await page.keyboard.type(CHAPTER_TITLE, { delay: 10 });
  await page.keyboard.press('Enter');
  need(await waitReady(CHAPTER_TITLE, 12000), 'the new chapter did not open');
  need(titlesOf(await read()).filter((t) => t === CHAPTER_TITLE).length === 1, 'the new chapter is not one time in the directory');
  log('chapter made');

  // Step 4: two paragraphs with key events. A pause after each part makes the undo steps stable.
  need(await clickIntoManuscript(), 'the focus did not go into the manuscript of the new chapter');
  await typeText(PARAGRAPHS[0]);
  await sleep(STEP_PAUSE_MS);
  await page.keyboard.press('Enter');
  lastInputAt = Date.now();
  await sleep(STEP_PAUSE_MS);
  await typeText(PARAGRAPHS[1]);
  need(await waitFor((s) => textOf(s) === SAVED_TEXT, 5000), 'the typed text of the new chapter is not as expected');
  need(await waitSaved(), 'the page did not say that the new chapter was saved');
  await sleep(600);
  const projectUrl = page.url();

  // Step 5: the save control. After a reload, the text must be there.
  await page.reload({ waitUntil: 'load', timeout: 20000 });
  const reloadReady = await waitReady(null);
  const reloadShown = reloadReady ? await showChapter(CHAPTER_TITLE) : false;
  const afterReload = await read();
  const reloadOk = reloadShown && textOf(afterReload) === SAVED_TEXT;
  check('control_text_saved_after_reload', `the chapter has ${SAVED_TEXT.replace('\n', '').length} characters in 2 paragraphs after a reload`,
    { chapter_shown: afterReload.heading === CHAPTER_TITLE, chars: charsOf(afterReload), paragraphs: afterReload.paras?.length ?? 0, text_equal: textOf(afterReload) === SAVED_TEXT }, reloadOk);
  need(reloadOk, 'the typed text was not there after a reload');

  // Step 6: the reopen. A new browser context opens the same project.
  await openContext();
  await page.goto(projectUrl, { waitUntil: 'load', timeout: 20000 });
  need(await waitReady(null), 'the project did not open in the new browser context');
  const landed = (await read()).heading;
  const shown = await showChapter(CHAPTER_TITLE);
  const afterReopen = await read();
  const reopenOk = shown && textOf(afterReopen) === SAVED_TEXT;
  check('control_text_shown_after_reopen', 'the new browser context shows the saved text of the chapter before the first Control+Z',
    { chapter_shown_at_open: landed === CHAPTER_TITLE, chars: charsOf(afterReopen), text_equal: textOf(afterReopen) === SAVED_TEXT }, reopenOk);
  need(reopenOk, 'the saved text was not there after the reopen');

  // Step 7: the focus goes into the manuscript. The shown chapter is the chapter of the latest change.
  const focused = await clickIntoManuscript();
  const beforeUndo = await read();
  const focusOk = focused && beforeUndo.heading === CHAPTER_TITLE && textOf(beforeUndo) === SAVED_TEXT;
  check('control_focus_and_chapter', 'the focus is in the manuscript and the shown chapter is the chapter of the latest change',
    { focus: beforeUndo.focus, shown_chapter_is_changed_chapter: beforeUndo.heading === CHAPTER_TITLE }, focusOk);
  need(focusOk, 'the focus is not in the manuscript of the changed chapter');

  // Step 8: Control+Z, at most 80 times. After each press: the length of the chapter text and the directory.
  const lengths = [];
  const focusAtPress = [];
  let firstChangeAt = null;
  let emptyAt = null;
  let goneAt = null;
  let refusedNotice = null;
  const noticesSeen = [];
  let noticeAtRemoval = '';
  let unchanged = 0;
  let stop = `${MAX_UNDO_PRESSES} presses`;
  let state = beforeUndo;
  for (let press = 1; press <= MAX_UNDO_PRESSES; press += 1) {
    // The product refuses an undo when the focus is in another text field. Put the focus back when it is not in the manuscript.
    if (state.focus !== 'editor') { await clickIntoManuscript().catch(() => false); state = await read(); }
    focusAtPress.push(state.focus);
    const before = keyOf(state);
    await page.keyboard.press('Control+z');
    let next = await waitFor((s) => keyOf(s) !== before, UNDO_WAIT_MS);
    if (next) {
      // Wait until the page is stable again.
      await waitReady(null, 8000);
      let previous = '';
      for (let i = 0; i < 20; i += 1) { next = await read(); if (keyOf(next) === previous) break; previous = keyOf(next); await sleep(120); }
      unchanged = 0;
    } else { next = await read(); unchanged += 1; }
    state = next;
    const inDirectory = titlesOf(state).includes(CHAPTER_TITLE);
    const chars = inDirectory && state.heading === CHAPTER_TITLE ? charsOf(state) : null;
    lengths.push(chars);
    const changedText = !inDirectory || state.heading !== CHAPTER_TITLE || textOf(state) !== SAVED_TEXT;
    if (changedText && firstChangeAt === null) firstChangeAt = press;
    if (chars === 0 && (state.paras?.length ?? 0) <= 1 && emptyAt === null) emptyAt = press;
    const refusal = (state.notice || state.alert).match(/无法撤销[^|]*/);
    if (refusal && refusedNotice === null) refusedNotice = refusal[0].trim().slice(0, 80);
    for (const sentence of [state.notice, ...state.alert.split(' | ')]) {
      const short = sentence.trim().slice(0, 80);
      if (short && !noticesSeen.includes(short) && noticesSeen.length < 8) noticesSeen.push(short);
    }
    log('undo press', press, { chars, in_directory: inDirectory, heading: state.heading, focus: state.focus, notice: state.notice.slice(0, 60) });
    if (!inDirectory) { goneAt = press; noticeAtRemoval = `${state.notice} ${state.alert}`.trim().slice(0, 120); stop = 'the chapter went out of the directory'; break; }
    if (unchanged >= MAX_UNCHANGED_IN_A_ROW) { stop = `${MAX_UNCHANGED_IN_A_ROW} presses in a row changed nothing`; break; }
    await sleep(UNDO_PAUSE_MS);
  }
  const pressesDone = lengths.length;
  const afterUndo = await read();
  const chapterStays = titlesOf(afterUndo).includes(CHAPTER_TITLE);
  const textStays = chapterStays && afterUndo.heading === CHAPTER_TITLE && textOf(afterUndo) === SAVED_TEXT && firstChangeAt === null;
  if (firstChangeAt === null) {
    // The presses changed nothing. That is the result of a repair only when each undo came to a clean end.
    // A sentence that the latest change is in a different chapter means that the method did not meet the condition
    // of the record. Other sentences of a refusal (for example a new sentence of a repair) are not a block.
    const elsewhere = noticesSeen.find((n) => n.includes('最近的修改在') && !n.includes(`《${CHAPTER_TITLE}》`));
    need(!elsewhere, `the product refused the undo: ${elsewhere}`);
    const later = noticesSeen.find((n) => n.includes('请稍后再试'));
    need(!later, `the product did not do the undo at this time: ${later}`);
    const answers = netNotes.undo_answers;
    const bad = (answer) => answer === 'failed' || answer === 401 || answer === 403 || answer === 429 || answer >= 500;
    need(!(netNotes.undo_requests > 0 && (answers.length < netNotes.undo_requests || bad(answers[answers.length - 1]) || answers.every(bad))),
      `the Server gave no usable answer to the undo requests: ${JSON.stringify(answers.slice(-8))} for ${netNotes.undo_requests} requests`);
    need(!(afterUndo.save?.text ?? '').includes('正在撤销'), 'an undo was not complete at the end of the presses');
  }

  const a = check('saved_text_survives_undo_after_reopen', 'the saved text of the chapter stays when the author presses Control+Z after a reopen',
    { text_stays: textStays, presses: pressesDone, first_change_at_press: firstChangeAt, chapter_empty_at_press: emptyAt, chars_after_each_press: lengths,
      stopped_because: stop, undo_requests_to_server: netNotes.undo_requests, undo_answers_of_server: [...new Set(netNotes.undo_answers)],
      refusal_notice: refusedNotice, notices_seen: noticesSeen }, textStays);
  const b = check('chapter_survives_undo_after_reopen', 'the chapter stays in the directory',
    { chapter_in_directory: chapterStays, gone_at_press: goneAt, directory_after: titlesOf(afterUndo), shown_chapter_after: afterUndo.heading,
      notice_at_removal: noticeAtRemoval || null, focus_at_each_press: [...new Set(focusAtPress)] }, chapterStays);

  // Step 9: redo. First with the focus where the undo left it, then with the focus in the manuscript.
  const restoredNow = async () => {
    const s = await read();
    if (!titlesOf(s).includes(CHAPTER_TITLE)) return false;
    if (s.heading !== CHAPTER_TITLE) return false;
    return textOf(s) === SAVED_TEXT;
  };
  let c = true;
  if (a && b) {
    // The presses changed nothing. Prove that Control+Z gets to the manuscript in this reopened page:
    // type a short sentence at the end of the chapter, and remove it with the key.
    const inManuscript = await clickIntoManuscript().catch(() => false);
    await page.keyboard.press('Control+End');
    await typeText(MARK_SENTENCE);
    const typed = await waitFor((s) => textOf(s) === SAVED_TEXT + MARK_SENTENCE, 4000);
    await sleep(STEP_PAUSE_MS);
    const removed = typed ? await pressUntilText('Control+z', SAVED_TEXT) : { ok: false, presses: 0 };
    const keyOk = inManuscript && !!typed && removed.ok;
    check('control_undo_key_in_reopened_page', 'in the reopened page, Control+Z removes a sentence that the script typed there',
      { focus_in_manuscript: inManuscript, typed: !!typed, removed: removed.ok, presses: removed.presses }, keyOk);
    need(keyOk, 'Control+Z did not get to the manuscript in the reopened page, thus "nothing changed" proves nothing');
    need(await waitSaved(), 'the chapter was not saved after the control in the reopened page');
    check('redo_restores', REDO_EXPECTED, 'not necessary: the undo removed nothing', true);
  } else {
    const rounds = [];
    let restoredBy = null;
    const budget = Math.min(12, (firstChangeAt === null ? 0 : pressesDone - firstChangeAt + 1) + 2);
    const round = async (focusMode, key, times) => {
      let n = 0;
      for (; n < times && !restoredBy; n += 1) {
        const s = await read();
        const before = keyOf(s);
        await page.keyboard.press(key);
        await waitFor((x) => keyOf(x) !== before, 700);
        if (await restoredNow()) restoredBy = `${key} (${focusMode})`;
      }
      rounds.push({ focus: focusMode, key, presses: n });
    };
    const focusLeft = (await read()).focus;
    await round(`as the undo left it: ${focusLeft}`, 'Control+Shift+z', 1);
    await round(`as the undo left it: ${focusLeft}`, 'Control+y', 1);
    if (!restoredBy) {
      const inManuscript = await clickIntoManuscript().catch(() => false);
      await round(inManuscript ? 'in the manuscript' : 'click into the manuscript failed', 'Control+Shift+z', budget);
      await round(inManuscript ? 'in the manuscript' : 'click into the manuscript failed', 'Control+y', budget);
    }
    // The row 重做 of the 更多 menu. The record says that it is disabled. If a repair enables it, use it.
    let menuRedo = { row: 'not examined', clicks: 0 };
    if (!restoredBy) {
      menuRedo = await (async () => {
        const more = page.locator('[data-manuscript-more]').first();
        if (await more.count() === 0) return { row: 'the 更多 button is not there', clicks: 0 };
        let row = 'not found';
        let clicks = 0;
        for (let i = 0; i < budget && !restoredBy; i += 1) {
          await more.click({ timeout: 3000 });
          const item = page.locator('[data-manuscript-menu] [data-menu-row="redo"]').first();
          const there = await item.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false);
          if (!there) { row = 'not found'; await page.keyboard.press('Escape'); break; }
          if (await item.isDisabled()) { row = 'disabled'; await page.keyboard.press('Escape'); break; }
          row = 'enabled';
          const before = keyOf(await read());
          await item.click({ timeout: 3000 });
          clicks += 1;
          await waitFor((x) => keyOf(x) !== before, 1500);
          if (await restoredNow()) restoredBy = '更多 → 重做';
        }
        return { row, clicks };
      })().catch((error) => ({ row: `error: ${String(error?.message ?? error).split('\n')[0].slice(0, 80)}`, clicks: 0 }));
    }
    await sleep(800);
    // An answer of the Server can come after the wait of the last press.
    if (!restoredBy && await restoredNow()) restoredBy = 'a redo step (the answer came late)';
    const afterRedo = await read();
    // When the chapter is in the directory but another chapter is shown, look at its text.
    if (!restoredBy && titlesOf(afterRedo).includes(CHAPTER_TITLE) && afterRedo.heading !== CHAPTER_TITLE && await showChapter(CHAPTER_TITLE)) {
      if (await restoredNow()) restoredBy = 'a redo key (the chapter was not shown)';
    }
    const end = await read();
    c = check('redo_restores', REDO_EXPECTED,
      { restored: !!restoredBy, restored_by: restoredBy, rounds, redo_row_of_more_menu: menuRedo, chapter_in_directory: titlesOf(end).includes(CHAPTER_TITLE),
        chars: titlesOf(end).includes(CHAPTER_TITLE) && end.heading === CHAPTER_TITLE ? charsOf(end) : null }, !!restoredBy);
  }

  // Step 10: one more reopen. Is the text back?
  await sleep(600);
  await openContext();
  await page.goto(projectUrl, { waitUntil: 'load', timeout: 20000 });
  need(await waitReady(null), 'the project did not open at the second reopen');
  const second = await read();
  const inDirectoryAgain = titlesOf(second).includes(CHAPTER_TITLE);
  let secondChars = null;
  let secondEqual = false;
  if (inDirectoryAgain && await showChapter(CHAPTER_TITLE)) {
    const s = await read();
    secondChars = charsOf(s);
    secondEqual = textOf(s) === SAVED_TEXT;
  }
  const firstChapterChars = await (async () => { const s = await read(); return s.heading === firstTitle ? charsOf(s) : null; })();
  const d = check('recovery_after_second_reopen', 'after one more reopen the chapter is in the directory with its saved text',
    { chapter_in_directory: inDirectoryAgain, chars: secondChars, text_equal: secondEqual, directory: titlesOf(second),
      ...(firstChapterChars === null ? {} : { first_chapter_chars: firstChapterChars }) }, inDirectoryAgain && secondEqual);

  if (netNotes.s429 > 0 || netNotes.s503 > 0) log('server answers', netNotes);
  // Saved work went away with no way back.
  const present = (!a || !b) && !c && !d;
  return present ? 'problem_present' : 'problem_absent';
}

// An error outside of main() must not write a stack to the output. The result is "blocked".
for (const event of ['unhandledRejection', 'uncaughtException']) {
  process.on(event, (error) => { clearTimeout(watchdog); finish('blocked', `error: ${String(error?.message ?? error).split('\n')[0]}`); });
}

main().then(
  (result) => { clearTimeout(watchdog); return finish(result); },
  (error) => { clearTimeout(watchdog); return finish('blocked', error instanceof Blocked ? error.message : `error: ${String(error?.message ?? error).split('\n')[0]}`); },
);
