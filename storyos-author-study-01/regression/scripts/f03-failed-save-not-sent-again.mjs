// Regression script for finding F-03: after one failed save request, the page does not send the save again.
//
// What it checks
//   1. Positive control (no fault): the script types one sentence, waits until the Server has it and no save
//      request is open, reloads the page, and reads the sentence. It also reads the sentence in a new browser
//      context. This proves that typing, saving, and the read in a new browser context work.
//   2. Case: the script types sentence 1 and confirms that the Server has it. Then it makes exactly ONE save request
//      (POST .../manuscript/author-edits) fail while it types sentence 2. Then it removes the fault, types
//      sentence 3, and waits 40 seconds at most. The wait stops when the Server has the full text.
//   3. Checks. The result comes from what a new browser context shows (acceptance criterion 1 of the finding):
//      (a) failed_save_is_sent_again: a new browser context shows sentence 2. Sentence 2 is the text of the failed
//          save request, thus it is there only if the page sent that save again.
//      (b) later_text_reaches_server: a new browser context shows sentence 3.
//      (c) new_context_text_is_equal_to_page_text: the text in a new browser context is equal to the text in the
//          page of the author, character for character. A save that the page sends two times fails this check.
//      (d) status_text: the text of the status area at the lower left of the page (for example "保存中").
//          This check is a record only. It does not change the result.
//      The number of save requests after the fault is a record only (details.save_requests_...).
//
// INJECTED FAULT: the failure is not a Server failure. The script injects it in the browser with page.route (the
// same method as the fixed-seed sequences 0099, 0100 and 0105): the one save request gets the answer 503 with an
// empty body, and it does not get to the Server. Set F03_FAULT=abort to break the connection instead.
// The JSON line has the field "injected": true.
//
// Self-checks of the script (the expected result of each self-check is problem_absent, exit code 0):
//   F03_FAULT=delay        The one save request is held for 3 seconds and goes to the Server after that.
//   F03_FAULT=answer_lost  The one save request goes to the Server, and the Server saves it. The page gets the
//                          answer 503 with an empty body in place of the answer of the Server. Thus the page gets
//                          the same answer as in the default case, but the save is on the Server.
// The page recovers from the two faults. These are also the two controls of acceptance criterion 5 of the finding.
//
// Finding ID: F-03 (findings/F-03.md, sessions/R10/repro.json).
//
// How to run (the test stack must run at http://127.0.0.1:38100):
//   node regression/scripts/f03-failed-save-not-sent-again.mjs [userIndex]
//   The default synthetic user index is 47. Each run makes a new project. Its title starts with "回归-".
//
// Exit codes
//   0  problem_absent: checks (a), (b) and (c) pass.
//   1  problem_present: check (a), (b) or (c) fails.
//   2  blocked: the stack is down, or a positive control did not pass, or the fault did not hit one save request.
//
// Limits
//   - The browser is an automated headless Chromium. The page is always visible and has the focus.
//   - The text goes in through tool key events, one character each 250 ms. This is not a real IME.
//   - The fault is injected in the browser. A real 503 answer of the Server can have a different effect.
//   - The script does not wait 5 minutes. The lock of the chapter after 5 minutes ("需要处理") is in the
//     reproduction record sessions/R10/repro.json, and not in this script.
//   - The time limit of 40 seconds is a decision of this script. The finding gives no time limit ("far less than
//     5 minutes"). A repair that saves the text later than 40 seconds gets the result problem_present.
//   - The script does not examine the other acceptance criteria of the finding: the message on the screen, the
//     Assistant message, the state "需要处理", and the return to the page in the same browser.
//   - The script makes no model request.
//   - The script reads the session handle only at run time, and it writes the handle to no output.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDY = path.resolve(HERE, '..', '..');
const ORIGIN = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
const SCRIPT = 'f03-failed-save-not-sent-again';
const FINDING = 'F-03';
const SAVE_ROUTE = '**/manuscript/author-edits';
const FAULT_KIND = ['abort', 'delay', 'answer_lost'].includes(process.env.F03_FAULT) ? process.env.F03_FAULT : 'status503';
const DELAY_MS = 3000;
const TYPE_DELAY_MS = 250;
const WAIT_AFTER_FAULT_MS = 40000;
const WAIT_S = WAIT_AFTER_FAULT_MS / 1000;
const WATCHDOG_MS = 110000;

// Original synthetic sentences. They are test data.
const CONTROL = '灰雀落在旧磨坊的木栏上，一动不动。';
const SENTENCE_1 = '陈禾把湿透的草帽挂在门后的铁钉上。';
const SENTENCE_2 = '井边的石板被晒得发白，没有人来打水。';
const SENTENCE_3 = '傍晚起了风，晾着的蓝布拍打着竹竿。';

const userIndex = Number(process.argv[2] ?? 47);
const startedAt = Date.now();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stamp = new Date(startedAt).toISOString().replace(/[-:TZ]/g, '').slice(0, 14);
const projectTitle = `回归-F03-${stamp}-${String(startedAt % 1000).padStart(3, '0')}`;

let handle = null;
let browser = null;
let finished = false;
const checks = [];
const details = { fault_kind: FAULT_KIND, type_delay_ms: TYPE_DELAY_MS };
if (FAULT_KIND === 'delay') details.selfcheck = 'the save request is held and not failed; the expected result is problem_absent';
if (FAULT_KIND === 'answer_lost') details.selfcheck = 'the Server saves the request and the page gets the answer 503; the expected result is problem_absent';

// No output has the session handle.
const clean = (value) => {
  const text = String(value ?? '');
  return (handle ? text.split(handle).join('[session]') : text).split('\n')[0].slice(0, 240);
};

async function finish(result, note) {
  if (finished) return;
  finished = true;
  const line = { script: SCRIPT, finding: FINDING, injected: true, result, checks, project_title: projectTitle, ms: Date.now() - startedAt };
  if (note) line.note = clean(note);
  line.details = details;
  if (browser) await Promise.race([browser.close().catch(() => {}), sleep(5000)]);
  process.stdout.write(JSON.stringify(line) + '\n', () => process.exit(result === 'problem_present' ? 1 : result === 'problem_absent' ? 0 : 2));
}

class Blocked extends Error {}
const block = (reason) => { throw new Blocked(reason); };

const READY = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const h = document.querySelector('.editor-panel h2');
  if (!ed || !st || !h) return false;
  if (st.textContent.includes('正在打开') || st.dataset.chapterSwitchWaiting) return false;
  const current = document.querySelector('button[data-chapter-title][aria-current=true]');
  return !!current && current.textContent === h.textContent;
};

const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  return {
    text: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent).join('\n') : null,
    editable: ed?.getAttribute('contenteditable') ?? null,
    status_text: st ? st.textContent.trim() : null,
    save_state: st?.dataset.saveState ?? null,
    unsettled: st?.dataset.unsettledIntentCount ?? null,
    chapter_id: document.querySelector('button[data-chapter-title][aria-current=true]')?.dataset.chapterId ?? null,
  };
};

async function newContext() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await context.addCookies([{ name: 'storyos_session', value: handle, url: ORIGIN }]);
  return context;
}

async function waitReady(page, timeout = 20000) {
  try { await page.waitForFunction(READY, null, { timeout, polling: 100 }); return true; } catch { return false; }
}

/** Opens the project in a new browser context (as another device does) and gives the manuscript text. */
async function readInNewContext(url) {
  const context = await newContext();
  try {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'commit', timeout: 15000 });
    if (!await waitReady(page)) return { text: null, status_text: null };
    // The text is stable when two reads with 400 ms between them are equal.
    let previous = await page.evaluate(READ);
    for (let i = 0; i < 8; i += 1) {
      await sleep(400);
      const next = await page.evaluate(READ);
      if (next.text === previous.text) return next;
      previous = next;
    }
    return previous;
  } finally {
    await context.close().catch(() => {});
  }
}

async function main() {
  try {
    handle = Object.keys(JSON.parse(fs.readFileSync(path.join(STUDY, 'run', 'sessions.json'), 'utf8')))[userIndex - 1];
  } catch { block('run/sessions.json is not readable'); }
  if (!handle) block(`no synthetic user ${userIndex}`);
  details.user_index = userIndex;

  try {
    const answer = await fetch(ORIGIN + '/', { signal: AbortSignal.timeout(5000) });
    if (!answer.ok) block(`the stack answers ${answer.status}`);
  } catch (error) {
    if (error instanceof Blocked) throw error;
    block('the stack does not answer at ' + ORIGIN);
  }

  browser = await chromium.launch();
  const context = await newContext();
  const page = await context.newPage();

  // The record of each save request, and the one injected fault.
  const saves = [];
  const pending = new Map();
  const injectedRequests = new WeakSet();
  let fault = null;
  let outcomePolls = 0;
  await context.route(SAVE_ROUTE, async (route) => {
    const request = route.request();
    if (!fault || fault.remaining <= 0 || request.method() !== 'POST') return route.fallback();
    fault.remaining -= 1;
    fault.hits.push(Date.now());
    injectedRequests.add(request);
    try {
      if (fault.kind === 'delay') { await sleep(DELAY_MS); return await route.fallback(); }
      if (fault.kind === 'abort') return await route.abort('connectionfailed');
      if (fault.kind === 'answer_lost') { const real = await route.fetch(); fault.serverStatus = real.status(); return await route.fulfill({ status: 503, body: '' }); }
      return await route.fulfill({ status: 503, body: '' });
    } catch { return undefined; }
  });
  page.on('request', (request) => {
    const pathName = new URL(request.url()).pathname;
    if (request.method() === 'GET') { if (pathName.includes('/author-edit-outcomes/')) outcomePolls += 1; return; }
    if (request.method() !== 'POST' || !pathName.endsWith('/manuscript/author-edits')) return;
    const entry = { t0: Date.now(), status: undefined, injected: false };
    pending.set(request, entry);
    saves.push(entry);
  });
  const done = async (request, failure) => {
    const entry = pending.get(request);
    if (!entry) return;
    pending.delete(request);
    const response = failure ? null : await request.response().catch(() => null);
    entry.status = response ? response.status() : (failure ?? 'failed');
    entry.injected = injectedRequests.has(request);
  };
  page.on('requestfinished', (request) => done(request, null));
  page.on('requestfailed', (request) => done(request, request.failure()?.errorText ?? 'failed'));

  const read = () => page.evaluate(READ);
  const type = async (text) => {
    for (const ch of [...text]) { await page.keyboard.type(ch); await sleep(TYPE_DELAY_MS); }
  };
  const caretToEnd = async () => {
    const spot = await page.evaluate(() => {
      const p = document.querySelector('[data-manuscript-editor] > p');
      const r = p.getBoundingClientRect();
      return { x: r.left + 40, y: r.top + r.height / 2 };
    });
    await page.mouse.click(spot.x, spot.y);
    await page.keyboard.press('Control+End');
  };
  // Each input is saved: the Server has the text, no save request is open, and the page counts no open input.
  // The text of the status area and the name of the save state are a record only. Thus a change of the status
  // text of the saved state (for example a new text "已保存") does not block the script.
  let serverText = async () => null;
  const settle = async (expected, timeout = 15000) => {
    const begin = Date.now();
    let good = 0;
    let state = null;
    await sleep(350);
    while (Date.now() - begin < timeout) {
      state = await read().catch(() => null);
      const body = await serverText();
      if (state && body === expected && pending.size === 0 && (state.unsettled === null || state.unsettled === '0')) {
        good += 1;
        if (good >= 3) return { settled: true, state };
      } else good = 0;
      await sleep(100);
    }
    return { settled: false, state };
  };
  const shown = (state) => `status area: ${JSON.stringify(state?.status_text ?? null)}; save state: ${JSON.stringify(state?.save_state ?? null)}`;

  // ---------- a new project ----------
  await page.goto(ORIGIN + '/', { waitUntil: 'load', timeout: 15000 });
  await page.getByLabel('项目标题').fill(projectTitle, { timeout: 15000 });
  await page.getByRole('button', { name: '创建项目' }).click();
  for (let attempt = 0; ; attempt += 1) {
    try { await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 6000 }); break; } catch {
      if (attempt >= 2) block('the new project did not open');
      await page.getByRole('button', { name: '创建项目' }).click().catch(() => {});
    }
  }
  if (!await waitReady(page)) block('the first chapter of the new project did not open');
  const projectUrl = page.url();
  const projectId = projectUrl.split('/').pop();
  const chapterId = (await read()).chapter_id;
  if (!chapterId) block('the page does not give the chapter id');

  // A read of the Server with no page. The script uses it for the times only. The verdict uses the new context.
  const observer = await newContext();
  serverText = async () => {
    try {
      const response = await observer.request.get(`${ORIGIN}/api/v1/projects/${projectId}/chapters/${chapterId}`, { timeout: 8000, headers: { origin: ORIGIN } });
      if (!response.ok()) return null;
      const json = await response.json();
      return json.chapter.current_revision.blocks.map((b) => b.text).join('\n');
    } catch { return null; }
  };

  // ---------- positive control: no fault ----------
  await caretToEnd();
  await type(CONTROL);
  const controlSettle = await settle(CONTROL);
  await page.reload({ waitUntil: 'commit', timeout: 15000 });
  const controlReady = await waitReady(page);
  await sleep(600);
  const afterReload = controlReady ? await read() : { text: null };
  const controlReload = afterReload.text === CONTROL;
  checks.push({ name: 'control_saved_text_is_there_after_reload', expected: `no fault: the Server has the text and no save request is open, and after a reload the page shows "${CONTROL}"`,
    actual: `settled: ${controlSettle.settled}; ${shown(controlSettle.state)}; text after reload: ${JSON.stringify(afterReload.text)}`, ok: controlSettle.settled && controlReload, control: true });
  const controlFresh = await readInNewContext(projectUrl);
  checks.push({ name: 'control_new_browser_context_reads_saved_text', expected: `a new browser context shows "${CONTROL}"`,
    actual: `text in a new browser context: ${JSON.stringify(controlFresh.text)}`, ok: controlFresh.text === CONTROL, control: true });
  if (!checks.every((c) => c.ok)) block('a positive control did not pass');

  // ---------- sentence 1: saved ----------
  await caretToEnd();
  await type(SENTENCE_1);
  const s1Settle = await settle(CONTROL + SENTENCE_1);
  const s1Server = await serverText();
  const s1Ok = s1Settle.settled && s1Server === CONTROL + SENTENCE_1;
  checks.push({ name: 'control_sentence_1_is_saved_before_the_fault', expected: `the Server has "${CONTROL + SENTENCE_1}"`,
    actual: `settled: ${s1Settle.settled}; ${shown(s1Settle.state)}; Server text: ${JSON.stringify(s1Server)}`, ok: s1Ok, control: true });
  if (!s1Ok) block('sentence 1 was not saved before the fault');
  const savesBeforeFault = saves.length;

  // ---------- sentence 2: exactly one save request fails (injected) ----------
  fault = { kind: FAULT_KIND, remaining: 1, hits: [] };
  // The status area is read each 250 ms from here to the end of the wait.
  const statusSamples = [];
  let sampling = true;
  const sampler = (async () => {
    while (sampling) {
      const state = await read().catch(() => null);
      if (state) statusSamples.push({ t: Date.now(), text: state.status_text });
      await sleep(250);
    }
  })();
  await type(SENTENCE_2);
  for (let i = 0; i < 50 && fault.hits.length === 0; i += 1) await sleep(100);
  const hits = fault.hits;
  // The fault is removed here. From this time each save request goes to the Server with no change.
  const faultServerStatus = fault.serverStatus ?? null;
  fault = null;
  if (FAULT_KIND !== 'delay') await context.unroute(SAVE_ROUTE);
  const faultRemovedAt = Date.now();
  const faultOk = hits.length === 1;
  checks.push({ name: 'control_fault_hit_exactly_one_save_request', expected: 'the injected fault hits 1 save request while sentence 2 goes in',
    actual: `save requests that the fault hit: ${hits.length}`, ok: faultOk, control: true });
  if (!faultOk) { sampling = false; block('the injected fault did not hit exactly one save request'); }
  const faultAt = hits[0];

  // ---------- sentence 3: no fault ----------
  await type(SENTENCE_3);
  const typedAt = Date.now();
  const expectedText = CONTROL + SENTENCE_1 + SENTENCE_2 + SENTENCE_3;
  const inPage = await read();
  const typedOk = inPage.text === expectedText;
  checks.push({ name: 'control_typed_text_is_in_the_page', expected: 'the page where the author types shows the control sentence and sentences 1, 2 and 3',
    actual: typedOk ? 'the page shows all 4 sentences' : `page text: ${JSON.stringify(inPage.text)}`, ok: typedOk, control: true });
  if (!typedOk) { sampling = false; block('the typed text is not in the page, thus the script cannot make a verdict'); }

  // ---------- wait 40 seconds at most ----------
  let s2SeenMs = null;
  let s3SeenMs = null;
  let fullSeenMs = null;
  while (Date.now() - typedAt < WAIT_AFTER_FAULT_MS) {
    const body = await serverText();
    if (body !== null) {
      if (s2SeenMs === null && body.includes(SENTENCE_2)) s2SeenMs = Date.now() - faultRemovedAt;
      if (s3SeenMs === null && body.includes(SENTENCE_3)) s3SeenMs = Date.now() - faultRemovedAt;
    }
    if (body === expectedText) { fullSeenMs = Date.now() - faultAt; break; }
    await sleep(1000);
  }
  // When the Server has the full text, the status area gets 3 seconds at most to become empty. This is for the record.
  if (fullSeenMs !== null) {
    for (let i = 0; i < 30; i += 1) {
      const state = await read().catch(() => null);
      if (state && state.status_text === '' && pending.size === 0) break;
      await sleep(100);
    }
  }
  const endState = await read().catch(() => null);
  sampling = false;
  await sampler;
  // Each change of the status text after the fault, with its time.
  const statusLog = [];
  for (const sample of statusSamples) {
    if (sample.t < faultAt) continue;
    if (statusLog.length === 0 || statusLog[statusLog.length - 1].text !== sample.text) statusLog.push({ ms_after_fault: sample.t - faultAt, text: sample.text });
  }

  // ---------- the verdict: a new browser context ----------
  const fresh = await readInNewContext(projectUrl);
  if (fresh.text === null) block('the new browser context did not open the manuscript');
  const isOk = (entry) => typeof entry.status === 'number' && entry.status >= 200 && entry.status < 300;
  const afterHit = saves.filter((entry) => entry.t0 > faultAt && !entry.injected);
  const after = saves.filter((entry) => entry.t0 >= faultRemovedAt);
  const afterOk = after.filter(isOk).length;
  const naturalFailed = saves.filter((entry) => !entry.injected && entry.status !== undefined && !isOk(entry))
    .map((entry) => ({ status: entry.status, when: entry.t0 < faultAt ? 'before the injected fault' : 'after the injected fault' }));
  const hasS2 = fresh.text.includes(SENTENCE_2);
  const hasS3 = fresh.text.includes(SENTENCE_3);
  const pageText = endState?.text ?? null;
  const sameText = pageText === expectedText && fresh.text === pageText;
  const waitedS = Math.round((Date.now() - faultRemovedAt) / 1000);
  const requestRecord = `record: save requests after the fault was removed: ${after.length} (with a 2xx answer: ${afterOk}) in ${waitedS} s`;

  checks.push({ name: 'failed_save_is_sent_again',
    expected: `within ${WAIT_S} seconds after the last typed character a new browser context shows sentence 2 (the text of the failed save request)`,
    actual: `sentence 2 in a new browser context: ${hasS2 ? 'yes' : 'no'}; ${requestRecord}`
      + (s2SeenMs !== null ? `; the Server had it ${s2SeenMs} ms after the fault was removed` : ''),
    ok: hasS2 });
  checks.push({ name: 'later_text_reaches_server',
    expected: 'a new browser context shows sentence 3',
    actual: `sentence 3 in a new browser context: ${hasS3 ? 'yes' : 'no'}; the new browser context shows ${fresh.text.length} of ${expectedText.length} characters`
      + (s3SeenMs !== null ? `; the Server had it ${s3SeenMs} ms after the fault was removed` : ''),
    ok: hasS3 });
  checks.push({ name: 'new_context_text_is_equal_to_page_text',
    expected: 'the text in a new browser context is equal to the text in the page of the author, character for character',
    actual: sameText ? `equal: ${expectedText.length} characters`
      : `not equal: the page of the author shows ${pageText === null ? 'no text' : `${pageText.length} characters`}${pageText === expectedText ? '' : ' (not the typed text)'}, the new browser context shows ${fresh.text.length} characters`,
    ok: sameText });
  const endText = endState?.status_text ?? null;
  checks.push({ name: 'status_text',
    expected: 'record only: the status area at the lower left shows no text when each input is saved',
    actual: `status area ${waitedS} s after the fault was removed: ${JSON.stringify(endText)}; changes after the fault: ${JSON.stringify(statusLog)}`,
    ok: endText === '', informational: true });

  details.wait_limit_s = WAIT_S;
  if (FAULT_KIND === 'answer_lost') details.server_answer_that_the_page_did_not_get = faultServerStatus;
  details.full_text_on_server_ms_after_fault = fullSeenMs;
  details.save_requests_before_fault = savesBeforeFault;
  details.save_requests_after_fault_hit = afterHit.length;
  details.save_requests_after_fault_removed = after.length;
  details.outcome_queries = outcomePolls;
  details.failed_save_requests_not_injected = naturalFailed.length;
  if (naturalFailed.length) details.failed_save_statuses_not_injected = naturalFailed;
  details.text_in_new_context = fresh.text;
  details.editor_accepts_input_at_end = endState?.editable ?? null;
  details.save_state_at_end = endState?.save_state ?? null;

  await finish(hasS2 && hasS3 && sameText ? 'problem_absent' : 'problem_present');
}

const watchdog = setTimeout(() => { finish('blocked', `the script did not finish in ${WATCHDOG_MS / 1000} seconds`); }, WATCHDOG_MS);
watchdog.unref?.();
const onError = (error) => { finish('blocked', error instanceof Blocked ? error.message : `error: ${error?.message ?? error}`); };
// An error outside of main() also gives one JSON line, and no stack trace.
process.on('unhandledRejection', onError);
process.on('uncaughtException', onError);
main().catch(onError);
