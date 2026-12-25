// The engine of one operation sequence of author study 01: a browser of its own, a Project of its own, the oracle
// outside the application, and the checks after each operation.
// It writes no session handle, cookie, header or request body to any record.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prng, longText } from './gen.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const STUDY = path.resolve(HERE, '..', '..');
export const ORIGIN = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
export const SHA = 'b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a';
const SCRATCH = process.env.SEQ_SCRATCH ?? path.join(os.tmpdir(), 'storyos-seq-profiles');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const hostLoad = () => { try { return Number(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]); } catch { return null; } };
const MARK = /@C(\d+)N(\d+)@/g;
const WARN = /未保存|需要处理|保存中|没有保存|无法|恢复|失败|离线|重试|没有收到|请刷新|已停止/;

export class Stop extends Error {
  constructor(kind, detail) { super(`${kind}: ${detail}`); this.kind = kind; this.detail = detail; }
}

/** The differing part of two texts, with its place. */
export function diffText(expected, actual) {
  let p = 0;
  while (p < expected.length && p < actual.length && expected[p] === actual[p]) p += 1;
  let s = 0;
  while (s < expected.length - p && s < actual.length - p && expected[expected.length - 1 - s] === actual[actual.length - 1 - s]) s += 1;
  return {
    at: p, expected_length: expected.length, actual_length: actual.length,
    context_before: expected.slice(Math.max(0, p - 40), p),
    expected_only: expected.slice(p, expected.length - s),
    actual_only: actual.slice(p, actual.length - s),
    context_after: expected.slice(expected.length - s, expected.length - s + 40),
  };
}
const cut = (text, n = 240) => (text.length > n ? `${text.slice(0, n)}…(${text.length})` : text);
const joined = (paras) => paras.join('\n');

// What the author can see of the manuscript, and the state attributes of the status line.
const READ = () => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const st = document.querySelector('[data-save-state]');
  const outside = (document.querySelector('.tree-panel')?.innerText ?? '') + '\n'
    + [...document.querySelectorAll('.editor-panel > :not(.manuscript-editor-frame)')].map((e) => e.innerText ?? '').join('\n');
  return {
    heading: document.querySelector('.editor-panel h2')?.textContent ?? null,
    paras: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.textContent) : null,
    para_ids: ed ? [...ed.querySelectorAll(':scope > p')].map((p) => p.dataset.id) : null,
    cands: ed ? [...ed.querySelectorAll(':scope > .block-proposal')].map((c) => ({
      id: c.dataset.proposalId, target: c.dataset.proposalTargetId, eligibility: c.dataset.proposalEligibility,
      texts: [...c.querySelectorAll('.block-proposal-text')].map((p) => p.textContent),
      buttons: [...c.querySelectorAll('button')].map((b) => b.textContent + (b.disabled ? '(disabled)' : '')),
    })) : [],
    editable: ed?.getAttribute('contenteditable') ?? null,
    save: st ? { state: st.dataset.saveState, text: st.textContent, unsettled: st.dataset.unsettledIntentCount,
      revision: st.dataset.authoritativeRevisionId, frontier: st.dataset.authorUndoFrontier, failure: st.dataset.editorFailure,
      switch_waiting: st.dataset.chapterSwitchWaiting } : null,
    notice: document.querySelector('.manuscript-notice')?.innerText ?? '',
    announcement: document.querySelector('.editor-announcement')?.textContent ?? '',
    recovery: document.querySelector('[data-local-recovery]')?.innerText ?? '',
    chapters: [...document.querySelectorAll('button[data-chapter-title]')].map((b) => ({ id: b.dataset.chapterId, title: b.textContent, current: b.getAttribute('aria-current') === 'true' })),
    count: document.querySelector('[data-manuscript-statistics] span')?.textContent ?? null,
    outside,
    focus: document.activeElement === ed ? 'editor' : document.activeElement?.tagName ?? null,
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

export class Run {
  constructor({ id, seed, userIndex, link, verbose, noLatency, typeDelay = 45 }) {
    Object.assign(this, { id, seed, userIndex, link, verbose, typeDelay });
    this.noLatency = !!noLatency;
    this.label = String(id).padStart(4, '0');
    this.handle = Object.keys(JSON.parse(fs.readFileSync(path.join(STUDY, 'run', 'sessions.json'), 'utf8')))[userIndex - 1];
    if (!this.handle) throw new Error(`no synthetic user ${userIndex}`);
    this.profileDir = null;
    this.pages = [];
    this.sharedAt = [];        // the start of each command of the shared challenge class
    this.rateLimited = [];     // each answer 429
    this.pacedMs = 0;
    this.saves = [];           // each author-edits request: start, end, status, fault
    this.net = [];             // each other write request: method, path class, status
    this.inflight = 0;
    this.fault = null;
    this.faultLog = [];
    this.dialogs = [];
    this.pageErrors = [];
    this.latency = [];
    this.observations = [];
    this.records = [];
    this.failures = [];
    this.lastInputAt = 0;
    this.epoch = 0;
    // The oracle.
    this.chapters = [];        // { n, id, title, paras, confirmed, deleted, history:Set, serverStates:Set }
    this.current = null;       // the chapter record that the page shows
    this.timeline = [];        // undo order: steps and acts
    this.redo = new Map();     // chapter number -> steps that a redo applies
    this.markSeq = 0;
    this.tamper = null;
  }

  log(...args) { if (this.verbose) console.error(`[${this.label}]`, ...args); }
  observe(kind, detail) { this.observations.push({ kind, at_op: this.records.length, ...detail }); }
  sample(kind, ms, extra = {}) {
    if (this.noLatency || ms === null || ms === undefined || Number.isNaN(ms)) return;
    this.latency.push({ kind, ms: Math.round(ms * 10) / 10, scale: this.scale(), seq: this.label, ...extra });
  }
  scale() { return this.current ? joined(this.current.paras).length : 0; }

  // ---------- browser ----------
  async launch(fresh = true) {
    if (fresh || !this.profileDir) {
      fs.mkdirSync(SCRATCH, { recursive: true });
      this.profileDir = fs.mkdtempSync(path.join(SCRATCH, `seq-${this.label}-`));
    }
    this.context = await chromium.launchPersistentContext(this.profileDir, {
      viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    await this.context.addCookies([{ name: 'storyos_session', value: this.handle, url: ORIGIN }]);
    await this.context.route('**/manuscript/author-edits', (route) => this.onSaveRoute(route));
    this.page = this.context.pages()[0] ?? await this.context.newPage();
    this.pages = [this.page];
    this.watch(this.page);
  }

  watch(page) {
    const started = new Map();
    page.on('request', (request) => {
      if (request.method() === 'GET') { if (request.url().includes('/author-edit-outcomes/')) { this.outcomePolls = (this.outcomePolls ?? 0) + 1; this.lastOutcomePollAt = Date.now(); } return; }
      const pathName = new URL(request.url()).pathname;
      const entry = { t0: Date.now(), kind: pathName.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ':id'), tab: this.pages.indexOf(page) };
      started.set(request, entry);
      if (pathName.endsWith('/manuscript/author-edits')) {
        entry.save = true;
        this.inflight += 1;
        this.saves.push(entry);
      } else {
        this.net.push(entry);
        // A command of the shared class: the Server gives 10 challenges of this class in 60 seconds for one Project.
        if (!/anti-forgery-challenges$|author-actions\/undo$/.test(pathName) && /\/projects\/[0-9a-f-]{36}\//.test(pathName)) this.sharedAt.push(entry.t0);
      }
    });
    const done = async (request, failure) => {
      const entry = started.get(request);
      if (!entry) return;
      started.delete(request);
      const response = failure ? null : await request.response().catch(() => null);
      entry.ms = Date.now() - entry.t0;
      entry.status = response ? response.status() : null;
      entry.failure = failure;
      if (entry.status === 429) { this.rateLimited.push({ t: Date.now(), kind: entry.kind, at_op: this.records.length }); }
      if (entry.save) {
        this.inflight -= 1;
        const faulted = this.saveFaulted.has(request);
        entry.faulted = faulted;
        if (!faulted && entry.status >= 200 && entry.status < 300) {
          const timing = request.timing();
          this.sample('save_confirm', timing.responseEnd > 0 ? timing.responseEnd : entry.ms);
          this.noteServerState();
        }
      }
    };
    page.on('requestfinished', (request) => done(request, null));
    page.on('requestfailed', (request) => done(request, request.failure()?.errorText ?? 'failed'));
    page.on('dialog', (dialog) => { this.dialogs.push({ type: dialog.type(), message: dialog.message().slice(0, 200), at_op: this.records.length }); dialog.accept().catch(() => {}); });
    page.on('pageerror', (error) => this.pageErrors.push(String(error).slice(0, 200)));
  }

  saveFaulted = new WeakSet();

  async onSaveRoute(route) {
    const request = route.request();
    const fault = this.fault;
    if (!fault || request.method() !== 'POST' || fault.kind === 'offline' || fault.remaining <= 0) return route.fallback();
    fault.remaining -= 1;
    this.saveFaulted.add(request);
    this.faultLog.push({ kind: fault.kind, at_op: this.records.length, t: Date.now() });
    try {
      if (fault.kind === 'delay') { await sleep(fault.delay_ms); return await route.fallback(); }
      if (fault.kind === 'abort') return await route.abort('connectionfailed');
      if (fault.kind === 'status503') return await route.fulfill({ status: 503, body: '' });
      if (fault.kind === 'drop') { await route.fetch().catch(() => null); return await route.abort('connectionfailed'); }
    } catch { /* The page went away while the fault held the request. */ }
    return undefined;
  }

  // After each confirmed save, the body of the current Chapter at the Server is a state that an Author Undo after a
  // reload can give back.
  noteServerState() {
    const chapter = this.current;
    if (!chapter || !this.projectId) return;
    this.api(chapter).then((got) => { if (got) chapter.serverStates.add(joined(got.paras)); }).catch(() => {});
  }

  async api(chapter) {
    const response = await this.context.request.get(`${ORIGIN}/api/v1/projects/${this.projectId}/chapters/${chapter.id}`, { timeout: 8000, headers: { origin: ORIGIN } });
    if (!response.ok()) return { status: response.status(), paras: null };
    const json = await response.json();
    const blocks = json.chapter.current_revision.blocks.map((b) => b.text);
    return { status: 200, title: json.chapter.title, paras: blocks.length ? blocks : [''] };
  }

  async apiTree() {
    const response = await this.context.request.get(`${ORIGIN}/api/v1/projects/${this.projectId}/manuscript/tree`, { timeout: 8000, headers: { origin: ORIGIN } });
    if (!response.ok()) return null;
    const found = [];
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (node && typeof node === 'object') {
        if (typeof node.chapter_id === 'string' && typeof node.title === 'string') found.push({ id: node.chapter_id, title: node.title });
        Object.values(node).forEach(walk);
      }
      return undefined;
    };
    walk(await response.json());
    return found;
  }

  read(page = this.page) { return page.evaluate(READ); }

  async waitReady(title = null, timeout = 15000, page = this.page) {
    try { await page.waitForFunction(READY, title, { timeout, polling: 'raf' }); return true; } catch { return false; }
  }

  /** Waits until the page says that each input is saved and no save request is open. */
  async settle({ timeout = 12000, page = this.page } = {}) {
    const started = Date.now();
    const since = Date.now() - this.lastInputAt;
    if (since < 320) await sleep(320 - since);
    let good = 0;
    let state = null;
    while (Date.now() - started < timeout) {
      state = await page.evaluate(() => { const st = document.querySelector('[data-save-state]'); return st ? { state: st.dataset.saveState, unsettled: st.dataset.unsettledIntentCount, text: st.textContent } : null; }).catch(() => null);
      if (state && state.state === 'saved' && state.unsettled === '0' && this.inflight === 0) { good += 1; if (good >= 2) return { settled: true, ms: Date.now() - started, state }; } else good = 0;
      await sleep(90);
    }
    return { settled: false, ms: Date.now() - started, state };
  }

  /**
   * Waits until `need` more commands of the shared class fit in the limit of the Server: 10 challenges in 60 seconds
   * for one Project (`challenge_rate_class.rs`). A chapter switch, a new chapter, a rename, a removal, a decision on
   * a candidate, and the start of an Editor Session are of this class. Without the wait, a fast sequence gets 429
   * and tests the limit, and not the text. `--no-pace` and the `ratelimit_*` profiles run without it.
   */
  async pace(need = 1) {
    if (this.noPace) return;
    for (;;) {
      const now = Date.now();
      this.sharedAt = this.sharedAt.filter((t) => now - t < 61000);
      if (this.sharedAt.length + need <= 9) return;
      const wait = Math.max(500, this.sharedAt[0] + 61500 - now);
      const nap = Math.min(wait, 5000);
      this.pacedMs += nap;
      await sleep(nap);
    }
  }

  // A pause of more than 500 ms ends a run of typing (ADR 0151, rule 1), so each operation is a step of its own.
  async gap(ms = 680) {
    const since = Date.now() - this.lastInputAt;
    if (since < ms) await sleep(ms - since);
  }

  // ---------- oracle ----------
  mark(chapter = this.current) { this.markSeq += 1; return `@C${chapter.n}N${this.markSeq}@`; }
  chapterText(chapter) { return joined(chapter.paras); }
  remember(chapter) { chapter.history.add(joined(chapter.paras)); }
  liveChapters() { return this.chapters.filter((c) => !c.deleted); }

  /** Records one Page Undo Step of the current Chapter. `exact` is false when the documents do not fix its grouping. */
  step(before, label, exact = true) {
    const chapter = this.current;
    this.timeline.push({ kind: 'step', ch: chapter.n, before, after: [...chapter.paras], exact, label, epoch: this.epoch });
    this.redo.set(chapter.n, []);
    this.remember(chapter);
  }
  act(type, data) {
    this.timeline.push({ kind: 'act', type, epoch: this.epoch, ...data });
  }
  newEpoch() { this.epoch += 1; this.redo = new Map(); }

  fail(invariant, chapter, expected, actual, extra = {}) {
    const d = diffText(expected, actual);
    const failure = { invariant, chapter: chapter ? `C${chapter.n} ${chapter.title}` : null, at_op: this.records.length,
      expected_excerpt: cut(d.context_before + '⟦' + d.expected_only + '⟧' + d.context_after),
      actual_excerpt: cut(d.context_before + '⟦' + d.actual_only + '⟧' + d.context_after),
      diff: { at: d.at, expected_length: d.expected_length, actual_length: d.actual_length, expected_only: cut(d.expected_only, 400), actual_only: cut(d.actual_only, 400) },
      ...extra };
    this.failures.push(failure);
    this.failureTexts = { expected, actual };
    throw new Stop('fail', invariant);
  }

  crossCheck(chapter, text, where) {
    for (const match of text.matchAll(MARK)) {
      if (Number(match[1]) !== chapter.n) {
        this.fail('cross_chapter_write', chapter, this.chapterText(chapter), text, { foreign_marker: match[0], where });
      }
    }
  }

  async warnings(page = this.page) {
    const state = await this.read(page).catch(() => null);
    if (!state) return { shown: false, texts: [] };
    const texts = [];
    if (state.save?.text) texts.push(`状态行：${state.save.text}`);
    if (state.notice.trim()) texts.push(`提示区：${state.notice.trim().slice(0, 160)}`);
    if (state.announcement.trim()) texts.push(`播报：${state.announcement.trim().slice(0, 160)}`);
    if (state.recovery.trim()) texts.push(`本地恢复：${state.recovery.trim().slice(0, 200)}`);
    for (const line of state.outside.split('\n')) if (WARN.test(line) && !texts.some((t) => t.includes(line.trim().slice(0, 30)))) texts.push(`页面：${line.trim().slice(0, 120)}`);
    return { shown: texts.length > 0, texts, save_state: state.save?.state ?? null };
  }

  /** The checks after an operation: the visible text, the marks, and the Server when the page says that it saved. */
  async checkpoint({ settleTimeout, context = 'after_op', skipApi = false } = {}) {
    const lastSave = this.saves[this.saves.length - 1];
    // After a save request that failed, with no request open, the page is probably stuck. The wait is then short.
    const suspect = !this.fault && !!lastSave && lastSave.ms !== undefined && !(lastSave.status >= 200 && lastSave.status < 300) && this.inflight === 0;
    const settled = await this.settle({ timeout: suspect && context !== 'final' ? 4000 : settleTimeout ?? (this.fault ? 20000 : 10000) });
    const state = await this.read();
    const chapter = this.current;
    if (this.tamper?.kind === 'wrong_char' && chapter.paras.some((p) => p.length > 3)) {
      const k = chapter.paras.findIndex((p) => p.length > 3);
      chapter.paras[k] = chapter.paras[k].slice(0, 2) + '错' + chapter.paras[k].slice(3);
      this.tamper = null;
    }
    if (state.paras === null) this.fail('editor_missing', chapter, this.chapterText(chapter), '');
    const visible = joined(state.paras);
    const expected = this.chapterText(chapter);
    if (state.heading !== chapter.title) this.fail('wrong_chapter_shown', chapter, chapter.title, state.heading ?? '');
    if (visible !== expected) this.fail('silent_overwrite', chapter, expected, visible, { context, save: state.save, warnings: (await this.warnings()).texts });
    this.crossCheck(chapter, visible, 'visible');
    const saidSaved = settled.settled && !state.save.text;
    if (saidSaved && !skipApi && !this.offline) {
      const got = await this.api(chapter).catch((error) => ({ status: String(error.message ?? error).split('\n')[0].slice(0, 80), paras: null }));
      if (!got.paras) throw new Stop('blocked', `公开读取接口读章失败：${got.status}`);
      {
        const body = joined(got.paras);
        if (body !== expected) this.fail('false_saved_indication', chapter, expected, body, { context, note: '页面状态为已保存且无提示，但公开读取接口返回的正文不同' });
        chapter.confirmed = [...chapter.paras];
        chapter.serverStates.add(body);
      }
    } else if (!settled.settled) {
      this.observe('not_settled', { context, save: state.save, fault: this.fault?.kind ?? null, waited_ms: settled.ms });
    }
    // Stop condition: with no fault active, three checks in a row with open saves mean that the page does not catch up.
    this.unsettledStreak = settled.settled ? 0 : (this.fault ? 0 : (this.unsettledStreak ?? 0) + 1);
    const quietFor = lastSave ? Date.now() - lastSave.t0 : 0;
    if (context !== 'final' && ((this.unsettledStreak >= 3 && quietFor >= 30000) || this.unsettledStreak >= 8)) await this.failUnsaved(context);
    return { settled, state };
  }

  /** The page did not finish its saves. The verdict has what the Server holds, and what the page showed about it. */
  async failUnsaved(context) {
    const chapter = this.current;
    const state = await this.read();
    const warned = await this.warnings();
    const got = await this.api(chapter).catch(() => null);
    const body = got?.paras ? joined(got.paras) : '';
    const expected = this.chapterText(chapter);
    const last = this.saves[this.saves.length - 1];
    this.fail('save_stuck', chapter, expected, body, {
      context, note: '页面一直没有把输入保存完；“实际”是公开读取接口返回的服务端正文',
      server_equals_expected: body === expected, chars_only_in_this_browser: expected.length - body.length,
      save_state: state.save, warnings: warned.texts, editor_shows_expected: joined(state.paras ?? []) === expected,
      save_requests: this.saves.length, save_statuses_tail: this.saves.slice(-8).map((x) => (x.faulted ? `fault:${x.status ?? x.failure}` : x.status ?? x.failure)),
      natural_503: this.saves.filter((x) => !x.faulted && x.status === 503).length,
      seconds_since_last_save_request: last ? Math.round((Date.now() - last.t0) / 1000) : null,
      outcome_query_polls: this.outcomePolls ?? 0, outcome_query_still_polling: !!this.lastOutcomePollAt && Date.now() - this.lastOutcomePollAt < 2000,
      injected_fault_earlier: this.faultLog.length > 0 ? this.faultLog[0].kind : null,
    });
  }

  /** The check after a reload or a new start of the browser. It sorts a loss into confirmed and not confirmed. */
  async reopenCheck(context, warnedBefore) {
    const ready = await this.waitReady(null, 20000);
    if (!ready) this.fail('page_not_ready_after_' + context, this.current, this.chapterText(this.current), '');
    let settled = await this.settle({ timeout: this.fault ? 20000 : 10000 });
    let state = await this.read();
    // The page opens the Current Chapter of the Server. It can be another Chapter than the one before.
    let chapter = this.liveChapters().find((c) => c.title === state.heading);
    if (!chapter) this.fail('unknown_chapter_after_' + context, this.current, this.current.title, state.heading ?? '');
    if (chapter !== this.current) { this.observe('chapter_changed_after_' + context, { from: this.current.title, to: chapter.title }); this.current = chapter; }
    if (this.tamper?.kind === 'confirmed_loss') { chapter.paras.push('自检：一段已确认但不存在的文字@C' + chapter.n + 'N999@'); chapter.confirmed = [...chapter.paras]; this.tamper = null; }
    if (this.tamper?.kind === 'unconfirmed_loss') { chapter.confirmed = [...chapter.paras]; chapter.paras = [...chapter.paras]; chapter.paras[chapter.paras.length - 1] += '自检：一句未确认的文字'; this.tamper = null; }
    const expected = this.chapterText(chapter);
    let visible = joined(state.paras ?? []);
    if (visible !== expected) {
      // The Local Edit Journal can send its input after the page shows. Give it a moment before the verdict.
      await sleep(1500);
      settled = await this.settle({ timeout: 6000 });
      state = await this.read();
      visible = joined(state.paras ?? []);
    }
    const after = await this.warnings();
    if (visible !== expected) {
      const confirmed = joined(chapter.confirmed);
      const confirmedMarks = [...confirmed.matchAll(MARK)].map((m) => m[0]);
      const keepsConfirmed = visible === confirmed || (confirmedMarks.every((m) => visible.includes(m)) && visible.length >= confirmed.length && expected.length > visible.length);
      const lost = expected.length - visible.length;
      const server = await this.api(chapter).catch(() => null);
      this.fail(keepsConfirmed ? 'unconfirmed_loss' : 'confirmed_loss', chapter, expected, visible, {
        context, lost_chars: lost, confirmed_length: confirmed.length,
        warning_before: warnedBefore ?? null, warning_after: after,
        server_equals_visible: server?.paras ? joined(server.paras) === visible : null,
        server_equals_expected: server?.paras ? joined(server.paras) === expected : null,
        dialogs: this.dialogs.slice(-3),
      });
    }
    this.crossCheck(chapter, visible, 'visible_after_' + context);
    if (settled.settled && !state.save.text) {
      const got = await this.api(chapter).catch(() => null);
      if (got?.paras && joined(got.paras) !== expected) this.fail('false_saved_indication', chapter, expected, joined(got.paras), { context });
      if (got?.paras) chapter.confirmed = [...chapter.paras];
    } else this.observe('not_settled', { context, save: state.save, warnings: after.texts });
    if (after.shown) this.observe('warning_after_' + context, { texts: after.texts });
    this.newEpoch();
  }

  /** The last checks of a sequence: each Chapter at the Server, the tree, and a reload. */
  async finalCheck() {
    let { settled } = await this.checkpoint({ context: 'final' });
    if (!settled.settled) {
      // One more wait, so that a slow retry of the page can finish.
      settled = await this.settle({ timeout: 25000 });
      if (!settled.settled) await this.failUnsaved('final');
      ({ settled } = await this.checkpoint({ context: 'final' }));
    }
    if (settled.settled) {
      for (const chapter of this.liveChapters()) {
        const got = await this.api(chapter);
        if (!got.paras) this.fail('chapter_unreadable', chapter, this.chapterText(chapter), `status ${got.status}`);
        const body = joined(got.paras);
        this.crossCheck(chapter, body, 'server');
        if (body !== this.chapterText(chapter)) {
          const invariant = chapter === this.current ? 'false_saved_indication' : (body === joined(chapter.confirmed) ? 'unconfirmed_loss' : 'confirmed_loss');
          this.fail(invariant, chapter, this.chapterText(chapter), body, { context: 'final_server_read', note: '非当前章，以公开读取接口比对' });
        }
        if (got.title !== chapter.title) this.fail('chapter_title', chapter, chapter.title, got.title);
      }
      const tree = await this.apiTree();
      if (tree) {
        for (const chapter of this.chapters.filter((c) => c.deleted)) if (tree.some((t) => t.id === chapter.id)) this.fail('deleted_chapter_in_tree', chapter, '', chapter.title);
        for (const chapter of this.liveChapters()) if (!tree.some((t) => t.id === chapter.id)) this.fail('chapter_missing_in_tree', chapter, chapter.title, '');
      }
    }
    const warned = await this.warnings();
    await this.pace(1);
    const t0 = Date.now();
    await this.page.reload({ waitUntil: 'commit' });
    await this.waitReady(null, 20000);
    this.sample('page_open', Date.now() - t0, { how: 'reload' });
    await this.reopenCheck('final_reload', warned);
  }

  // ---------- page actions ----------
  /** Puts the caret in paragraph `k` with a click of the mouse. It falls back to the Selection API. */
  async caret(k, where, page = this.page) {
    const offset = where === 'end' ? this.current.paras[k].length : where === 'start' ? 0 : where;
    const place = async (useApi) => page.evaluate(({ k, offset, useApi }) => {
      const ed = document.querySelector('[data-manuscript-editor]');
      const p = ed.querySelectorAll(':scope > p')[k];
      if (!p) return { missing: true };
      p.scrollIntoView({ block: 'center' });
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let node; let rest = offset; let found = null;
      while ((node = walker.nextNode())) { if (rest <= node.length) { found = node; break; } rest -= node.length; }
      const range = document.createRange();
      if (found) range.setStart(found, rest); else range.setStart(p, 0);
      range.collapse(true);
      if (useApi) { ed.focus(); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); return { api: true }; }
      let rect = range.getBoundingClientRect();
      // A long paragraph can put the place outside the window. Scroll the place itself to the middle.
      if (found && (rect.top < 90 || rect.bottom > window.innerHeight - 90)) {
        let scroller = p.parentElement;
        while (scroller && scroller !== document.body && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
        const delta = rect.top - window.innerHeight / 2;
        if (scroller && scroller !== document.body) scroller.scrollTop += delta; else window.scrollBy(0, delta);
        rect = range.getBoundingClientRect();
      }
      if (!found || (rect.width === 0 && rect.height === 0)) { const pr = p.getBoundingClientRect(); return { x: pr.left + 40, y: pr.top + pr.height / 2, empty: true }; }
      return { x: rect.left, y: rect.top + rect.height / 2 };
    }, { k, offset, useApi });
    const where2 = async () => page.evaluate((k) => {
      const ed = document.querySelector('[data-manuscript-editor]');
      const p = ed.querySelectorAll(':scope > p')[k];
      const sel = window.getSelection();
      if (!sel.rangeCount || !p.contains(sel.anchorNode) || !sel.isCollapsed) return { in: false, focus: document.activeElement === ed };
      const r = document.createRange(); r.setStart(p, 0); r.setEnd(sel.anchorNode, sel.anchorOffset);
      return { in: true, offset: r.toString().length, focus: document.activeElement === ed };
    }, k);
    const spot = await place(false);
    if (spot.missing) throw new Stop('blocked', `paragraph ${k} is not in the page`);
    const dx = where === 'end' ? 3 : where === 'start' ? -2 : 0;
    await page.mouse.click(Math.max(1, spot.x + (spot.empty ? 0 : dx)), spot.y);
    let got = await where2();
    let method = 'mouse';
    if (!got.in || got.offset !== offset || !got.focus) {
      await place(true);
      await sleep(30);
      got = await where2();
      method = 'selection_api';
      if (!got.in || got.offset !== offset) throw new Stop('blocked', `the caret did not go to paragraph ${k} offset ${offset}`);
    }
    this.lastCaret = method;
    return method;
  }

  /** Runs `press`, and gives the time from the first input event to the frame after the first change of the page. */
  async echo(press, page = this.page, scope = '[data-manuscript-editor]') {
    await page.evaluate((scope) => {
      window.__echo = new Promise((resolve) => {
        const root = document.querySelector(scope) ?? document.body;
        let t0;
        const begin = () => { if (t0 === undefined) t0 = performance.now(); };
        document.addEventListener('keydown', begin, true);
        document.addEventListener('beforeinput', begin, true);
        const stop = () => { document.removeEventListener('keydown', begin, true); document.removeEventListener('beforeinput', begin, true); };
        const mo = new MutationObserver(() => {
          if (t0 === undefined) return;
          const t1 = performance.now(); mo.disconnect(); stop();
          requestAnimationFrame(() => resolve({ dom: t1 - t0, frame: performance.now() - t0 }));
        });
        mo.observe(root, { subtree: true, childList: true, characterData: true });
        setTimeout(() => { mo.disconnect(); stop(); resolve(null); }, 4000);
      });
    }, scope);
    await press();
    return page.evaluate(() => window.__echo).catch(() => null);
  }

  /**
   * Types text at the caret, one character at a time, with the delay of the sequence between two characters.
   * The first character is timed. `lastType` keeps the real interval, and the longest gap between two characters:
   * a gap of more than 450 ms on a loaded host can end a run of typing (ADR 0151, rule 1).
   */
  async type(text, { delay = this.typeDelay, page = this.page, timed = true } = {}) {
    const chars = [...text];
    const started = Date.now();
    let last = started;
    let maxGap = 0;
    for (let i = 0; i < chars.length; i += 1) {
      if (i === 0 && timed && chars.length > 1) {
        const got = await this.echo(() => page.keyboard.type(chars[0]), page);
        if (got) this.sample('input_echo', got.frame, { dom_ms: Math.round(got.dom * 10) / 10 });
        last = Date.now();
      } else {
        await page.keyboard.type(chars[i]);
        const now = Date.now();
        if (i > 0 && now - last > maxGap) maxGap = now - last;
        last = now;
      }
      if (delay > 0 && i < chars.length - 1) await sleep(delay);
    }
    this.lastInputAt = Date.now();
    this.lastType = { chars: chars.length, delay_ms: delay, real_ms_per_char: chars.length > 1 ? Math.round((this.lastInputAt - started) / (chars.length - 1)) : null, max_gap_ms: maxGap };
    return this.lastType;
  }

  preClass() {
    const chapter = this.current;
    const text = joined(chapter.paras);
    const size = text.length === 0 ? 'empty' : text.length < 400 ? 'small' : text.length < 2500 ? 'mid' : 'large';
    const paras = chapter.paras.length === 1 ? 'p1' : chapter.paras.length <= 3 ? 'p2-3' : 'p4+';
    const chapters = this.liveChapters().length === 1 ? 'c1' : this.liveChapters().length === 2 ? 'c2' : 'c3+';
    const steps = this.timeline.filter((e) => e.epoch === this.epoch && !e.undone).length === 0 ? 'nohist' : 'hist';
    return [size, paras, chapters, steps, this.fault ? `fault:${this.fault.kind}` : 'nofault'].join(',');
  }

  resolvePara(sel) { return sel % this.current.paras.length; }
  resolveOffset(k, where, sel) {
    const length = this.current.paras[k].length;
    if (where === 'end' || length === 0) return 'end';
    if (where === 'start') return 'start';
    // A place that is in no surrogate pair and in no mark.
    let offset = 1 + (sel % Math.max(1, length - 1));
    const text = this.current.paras[k];
    const bad = (o) => o <= 0 || o >= length || /[\uDC00-\uDFFF\u200D\uFE0F]/.test(text[o]) || /[\uD800-\uDBFF\u200D]/.test(text[o - 1]) || /[\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]/u.test(text.slice(o, o + 2));
    let guard = 0;
    while (bad(offset) && guard < length) { offset = (offset % (length - 1)) + 1; guard += 1; }
    return bad(offset) ? 'end' : offset;
  }
  insertAt(k, where, text) {
    const p = this.current.paras[k];
    const offset = where === 'end' ? p.length : where === 'start' ? 0 : where;
    this.current.paras[k] = p.slice(0, offset) + text + p.slice(offset);
  }
}

export { sleep, joined, cut, MARK, READ, longText, prng };
