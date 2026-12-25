// The operations of a sequence. Each one acts in the page as an author does, and it updates the oracle.
// The expected results follow the frozen documents: ADR 0105, 0107, 0125, 0150 to 0153, and the glossary.
import { Run, Stop, ORIGIN, sleep, joined, cut, longText, prng, hostLoad } from './engine.mjs';

const SIMPLE = /^[\u0020-\u007e\u3000-\u303f\u4e00-\u9fff\uff00-\uffef\u2010-\u2027]$/;

async function typeInto(run, op, body, { where = op.where ?? 'end', label = 'type', mark = true } = {}) {
  const k = run.resolvePara(op.sel ?? 0);
  const at = run.resolveOffset(k, where, op.sel ?? 0);
  await run.gap();
  const method = await run.caret(k, at);
  const before = [...run.current.paras];
  const text = body + (mark ? run.mark() : '');
  const typed = await run.type(text);
  run.insertAt(k, at, text);
  run.step(before, label, typed.max_gap_ms <= 450);
  return { variant: typeof at === 'number' ? 'mid' : at, resolved: { para: k, at, text: cut(text, 80), caret: method, typed } };
}

async function openMenuItem(run, chapter, item) {
  const menu = run.page.locator(`[data-chapter-menu="${chapter.id}"]`);
  if (await menu.count() === 0) throw new Stop('blocked', `界面上没有《${chapter.title}》的章菜单`);
  await menu.click({ timeout: 6000 });
  const entry = run.page.getByRole('menuitem', { name: item });
  try { await entry.click({ timeout: 4000 }); } catch { throw new Stop('blocked', `章菜单里没有可用的“${item}”`); }
}

// The steps of a replacement of a selection with two typed lines. Their grouping is recorded, and it is not asserted.
function x_steps(run, before, mid) {
  const after = [...run.current.paras];
  run.current.paras = mid; run.step(before, 'select_type', false);
  const splitBefore = [...mid];
  run.current.paras = after; run.step(splitBefore, 'enter_and_type', false);
}

async function waitFor(run, predicate, timeout = 6000, step = 40) {
  const started = Date.now();
  while (Date.now() - started < timeout) { if (await predicate()) return true; await sleep(step); }
  return false;
}

// ---------- undo and redo ----------
function undoPlan(run) {
  const x = run.current;
  const open = run.timeline.filter((e) => !e.undone);
  const inEpoch = open.filter((e) => e.epoch === run.epoch);
  const step = [...inEpoch].reverse().find((e) => e.kind === 'step' && e.ch === x.n);
  const act = [...inEpoch].reverse().find((e) => e.kind === 'act');
  if (step && (!act || run.timeline.indexOf(step) > run.timeline.indexOf(act))) return { how: 'page_step', entry: step, exact: step.exact && !x.undoUnknown };
  const latest = open[open.length - 1];
  if (!latest) return { how: 'nothing', exact: false };
  if (latest.kind === 'step') {
    if (latest.ch !== x.n) return { how: 'blocked_other_chapter', entry: latest, exact: true };
    return { how: 'server_step', entry: latest, exact: false };
  }
  if (latest.ch !== undefined && latest.ch !== x.n) return { how: 'blocked_other_chapter', entry: latest, exact: true };
  return { how: `act_${latest.type}`, entry: latest, exact: true };
}

function applyUndoPrediction(run, plan) {
  const x = run.current;
  const entry = plan.entry;
  const titles = (change) => run.chapters.filter((c) => (change.add === c ? true : change.remove === c ? false : !c.deleted)).map((c) => (change.rename === c ? change.to : c.title)).sort();
  const predicted = { paras: [...x.paras], current: x, apply: () => {}, titles: null };
  if (plan.how === 'page_step' || plan.how === 'server_step') {
    predicted.paras = [...entry.before];
    predicted.apply = () => { entry.undone = true; x.paras = [...entry.before]; if (plan.how === 'page_step') run.redo.get(x.n)?.push(entry) ?? run.redo.set(x.n, [entry]); };
  } else if (plan.how === 'act_create') {
    const from = run.chapters.find((c) => c.n === entry.from);
    const made = run.chapters.find((c) => c.n === entry.chapter);
    if (x === made) { predicted.current = from; predicted.paras = [...from.paras]; }
    predicted.titles = titles({ remove: made });
    predicted.apply = () => { entry.undone = true; made.deleted = true; run.current = predicted.current; run.redoInexact = true; };
  } else if (plan.how === 'act_rename') {
    const chapter = run.chapters.find((c) => c.n === entry.chapter);
    predicted.titles = titles({ rename: chapter, to: entry.from });
    predicted.heading = chapter === x ? entry.from : x.title;
    predicted.apply = () => { entry.undone = true; chapter.title = entry.from; run.redoInexact = true; };
  } else if (plan.how === 'act_delete') {
    const gone = run.chapters.find((c) => c.n === entry.chapter);
    if (entry.opened !== null && x.n === entry.opened) { predicted.current = gone; predicted.paras = [...gone.paras]; }
    predicted.titles = titles({ add: gone });
    predicted.apply = () => { entry.undone = true; gone.deleted = false; run.current = predicted.current; run.redoInexact = true; };
  } else if (plan.how === 'act_accept') {
    predicted.paras = [...entry.before];
    predicted.cards = 1;
    predicted.apply = () => { entry.undone = true; x.paras = [...entry.before]; run.redoInexact = true; };
  } else if (plan.how === 'act_reject') {
    predicted.cards = 1;
    predicted.apply = () => { entry.undone = true; run.redoInexact = true; };
  }
  return predicted;
}

async function focusForKey(run) {
  const focus = await run.page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + (a.closest('[data-manuscript-editor]') ? ':editor' : '') : 'none'; });
  if (/^(INPUT|TEXTAREA)$/.test(focus)) await run.caret(run.current.paras.length - 1, 'end');
  return focus;
}

async function pressHistory(run, key, kind) {
  const got = await run.echo(() => run.page.keyboard.press(key), run.page, '[data-writing-workspace]');
  run.lastInputAt = Date.now();
  return got;
}

async function visibleNow(run) {
  const state = await run.read();
  return { state, text: joined(state.paras ?? []), heading: state.heading, cards: state.cands.length };
}

async function undoOnce(run, gapMs) {
  const plan = undoPlan(run);
  if (plan.how !== 'page_step') await run.pace(1);
  const predicted = applyUndoPrediction(run, plan);
  const x = run.current;
  const beforeText = joined(x.paras);
  const wantText = joined(predicted.paras);
  const wantHeading = () => predicted.heading ?? predicted.current.title;
  const sameTitles = (state) => predicted.titles === null || JSON.stringify(state.chapters.map((c) => c.title).sort()) === JSON.stringify(predicted.titles);
  const got = await pressHistory(run, 'Control+z');
  let arrived = await waitFor(run, async () => {
    const now = await visibleNow(run);
    return now.text === wantText && now.heading === wantHeading() && (predicted.cards === undefined || now.cards >= predicted.cards) && sameTitles(now.state);
  }, plan.how.startsWith('act_') || plan.how === 'server_step' ? 6000 : 1500);
  // "No change" is true at once. An Author Undo of the Server can come some seconds later, so look again.
  if (plan.how === 'nothing' || plan.how === 'blocked_other_chapter') await sleep(2500);
  await run.settle({ timeout: 8000 });
  let now = await visibleNow(run);
  if ((plan.how === 'nothing' || plan.how === 'blocked_other_chapter') && (now.text !== wantText || now.heading !== wantHeading())) arrived = false;
  const outcome = { how: plan.how, exact: plan.exact, target: plan.entry?.label ?? plan.entry?.type ?? null, announcement: now.state.announcement || null, status: now.state.save?.text || null };
  // An Author Undo needs the latest read of the page (ADR 0151, rules 2 and 7). A press before that read changes
  // nothing, so one more press after a wait is part of the plan. The record keeps that the first press did nothing.
  let arrivedLate = false;
  if (!arrived && (plan.how.startsWith('act_') || plan.how === 'server_step') && now.text === beforeText && now.heading === x.title && !now.state.announcement) {
    await sleep(1500);
    await pressHistory(run, 'Control+z');
    arrivedLate = await waitFor(run, async () => { const v = await visibleNow(run); return v.text === wantText && v.heading === wantHeading() && (predicted.cards === undefined || v.cards >= predicted.cards) && sameTitles(v.state); }, 6000);
    await run.settle({ timeout: 8000 });
    now = await visibleNow(run);
    if (arrivedLate) { outcome.first_press_ignored = true; run.observe('undo_first_press_ignored', { how: plan.how, announcement_after_first_press: outcome.announcement }); }
  }
  if (got && now.text !== beforeText) run.sample('undo', got.frame, { via: plan.how === 'page_step' ? 'page' : 'server' });
  if (arrived || arrivedLate) {
    predicted.apply();
    if (plan.how === 'blocked_other_chapter' || plan.how === 'nothing') outcome.message = now.state.announcement || now.state.save?.text || now.state.notice || null;
    run.observe('undo', outcome);
    return outcome;
  }
  // The page did not do what the plan said.
  const shown = run.liveChapters().find((c) => c.title === now.heading) ?? x;
  const inHistory = shown.history.has(now.text) || shown.serverStates.has(now.text);
  outcome.actual = now.text === beforeText && now.heading === x.title ? 'no_change' : (inHistory ? 'other_history_state' : 'unknown_state');
  if (plan.how === 'act_reject' && now.cards === 0) run.fail('reject_undo_no_card', x, '候选卡片回到正文中', '没有候选卡片', { announcement: now.state.announcement });
  if (plan.how.startsWith('act_') && plan.how !== 'act_accept' && plan.how !== 'act_reject') {
    run.fail('undo_semantics', x, `${wantHeading()}\n${wantText}`, `${now.heading}\n${now.text}`, { plan: plan.how, announcement: now.state.announcement, chapters: now.state.chapters.map((c) => c.title) });
  }
  if (plan.exact || !inHistory) {
    run.fail(inHistory ? 'undo_semantics' : 'undo_invariant', x, wantText, now.text, { plan: plan.how, step: plan.entry?.label, announcement: now.state.announcement, note: inHistory ? '撤销后的文字是本章历史上的另一个状态，不是冻结语义推出的那个状态' : '撤销后的文字不是本章历史上出现过的任何状态' });
  }
  // The grouping of this step is not fixed by the documents. Follow the page and keep only the invariant from here.
  run.observe('undo_grouping', { ...outcome, expected_length: wantText.length, actual_length: now.text.length, restored_text: now.text.length > beforeText.length });
  x.paras = now.state.paras.length ? [...now.state.paras] : [''];
  x.undoUnknown = true;
  for (const e of run.timeline) if (e.kind === 'step' && e.ch === x.n) e.undone = true;
  run.redo.set(x.n, []);
  return outcome;
}

// ---------- AI helpers ----------
const AI_WATCH = () => {
  const root = document.querySelector('.assistant-conversation') ?? document.body;
  const w = { t0: null, first_any: null, first_work: null, first_candidate: null, done: null };
  window.__ai = w;
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && w.t0 === null) w.t0 = performance.now(); }, true);
  const look = () => {
    if (w.t0 === null) return;
    const now = performance.now() - w.t0;
    if (w.first_any === null) w.first_any = now;
    const run = document.querySelector('[data-assistant-current-run]');
    if (w.first_work === null && run && run.querySelector('[data-work-note], [data-tool-use-state], [data-assistant-result]')) w.first_work = now;
    if (w.first_candidate === null && document.querySelector('.block-proposal, [data-proposal-location]')) w.first_candidate = now;
    if (w.done === null && run && run.querySelector('[data-answer-actions]')) w.done = now;
  };
  const mo = new MutationObserver(look);
  mo.observe(document.body, { subtree: true, childList: true, characterData: true });
};

async function cards(run, timeout = 8000) {
  let state;
  await waitFor(run, async () => { state = await run.read(); return state.cands.some((c) => c.buttons.includes('接受')); }, timeout, 150);
  return state;
}

function acceptedParas(paras, ids, card) {
  const k = ids.indexOf(card.target);
  if (k < 0) return null;
  const lines = card.texts.flatMap((t) => t.split('\n'));
  const next = [...paras];
  if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) next.splice(k, 1); else next.splice(k, 1, ...lines);
  return next.length ? next : [''];
}

export const OPS = {
  // ---------- input ----------
  async type_fast(run, op) { return typeInto(run, op, op.body); },
  async punct(run, op) { return typeInto(run, op, op.body, { where: 'end', label: 'punct' }); },
  async emoji(run, op) { return typeInto(run, op, op.body, { where: 'end', label: 'emoji' }); },

  async type_paused(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.caret(k, 'end');
    for (let i = 0; i < op.chunks.length; i += 1) {
      const before = [...run.current.paras];
      const text = op.chunks[i] + (i === op.chunks.length - 1 ? run.mark() : '');
      const typed = await run.type(text, { timed: i === 0 });
      run.insertAt(k, 'end', text);
      run.step(before, 'type_chunk', typed.max_gap_ms <= 450);
      if (i < op.chunks.length - 1) await sleep(op.pause_ms);
    }
    return { variant: `chunks${op.chunks.length}`, timing: 'paused', resolved: { para: k } };
  },

  async paste(run, op) {
    const k = run.resolvePara(op.sel);
    const body = longText(prng(op.text_seed), op.size - 24);
    let text = run.mark() + body + run.mark();
    if (op.multi) { const a = Math.floor(text.length / 3); text = `${text.slice(0, a)}\n${text.slice(a, 2 * a)}\n${text.slice(2 * a)}`; }
    await run.gap();
    await run.caret(k, 'end');
    const before = [...run.current.paras];
    await run.page.evaluate((value) => navigator.clipboard.writeText(value), text);
    const got = await run.echo(() => run.page.keyboard.press('Control+v'));
    run.lastInputAt = Date.now();
    const lines = text.split('\n');
    run.current.paras[k] += lines[0];
    if (lines.length > 1) run.current.paras.splice(k + 1, 0, ...lines.slice(1));
    run.step(before, 'paste');
    if (got) run.sample('paste_echo', got.frame, { pasted: text.length });
    return { variant: `${op.size}${op.multi ? '_multi' : ''}`, resolved: { para: k, chars: text.length }, settleTimeout: 20000 };
  },

  // The composition events come from the browser input path through CDP (Input.imeSetComposition). It is a Linux
  // synthetic composition, and not a real input method.
  async compose(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.caret(k, 'end');
    const before = [...run.current.paras];
    const cdp = await run.context.newCDPSession(run.page);
    const parts = op.ime.slice(0, -1);
    const commit = op.ime[op.ime.length - 1];
    let shown = '';
    for (const part of parts) {
      shown += part;
      await cdp.send('Input.imeSetComposition', { text: shown, selectionStart: shown.length, selectionEnd: shown.length });
      await sleep(op.step_ms);
    }
    await cdp.send('Input.insertText', { text: commit });
    await cdp.detach().catch(() => {});
    run.lastInputAt = Date.now();
    run.insertAt(k, 'end', commit);
    run.step(before, 'compose');
    return { variant: 'linux_synthetic_composition', timing: op.step_ms >= 500 ? 'slow_choice' : 'fast', resolved: { para: k, commit, note: 'Linux 合成，非真实输入法' } };
  },

  async compose_cancel(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.caret(k, 'end');
    const cdp = await run.context.newCDPSession(run.page);
    await cdp.send('Input.imeSetComposition', { text: op.ime[0], selectionStart: op.ime[0].length, selectionEnd: op.ime[0].length });
    await sleep(120);
    await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
    await cdp.detach().catch(() => {});
    run.lastInputAt = Date.now();
    return { variant: 'linux_synthetic_composition', resolved: { para: k, note: 'Linux 合成，非真实输入法；取消组合，预期正文不变' } };
  },

  async enter(run, op) {
    const k = run.resolvePara(op.sel);
    const at = run.resolveOffset(k, op.where, op.sel);
    await run.gap();
    await run.caret(k, at);
    const before = [...run.current.paras];
    await run.page.keyboard.press('Enter');
    run.lastInputAt = Date.now();
    const p = run.current.paras[k];
    const offset = at === 'end' ? p.length : at === 'start' ? 0 : at;
    run.current.paras.splice(k, 1, p.slice(0, offset), p.slice(offset));
    run.step(before, 'enter');
    const place = k === 0 ? 'first' : k === before.length - 1 ? 'last' : 'middle';
    return { variant: `${typeof at === 'number' ? 'mid' : at}:${before.length === 1 ? 'only' : place}_para`, resolved: { para: k, at } };
  },

  async backspace(run, op) {
    const k = run.resolvePara(op.sel);
    const chars = [...run.current.paras[k]];
    let n = 0;
    while (n < op.n && n < chars.length && SIMPLE.test(chars[chars.length - 1 - n])) n += 1;
    if (n === 0) return { variant: 'skipped_no_simple_tail', noCheckpoint: false };
    await run.gap();
    await run.caret(k, 'end');
    const before = [...run.current.paras];
    for (let i = 0; i < n; i += 1) await run.page.keyboard.press('Backspace', { delay: 15 });
    run.lastInputAt = Date.now();
    run.current.paras[k] = run.current.paras[k].slice(0, -n);
    run.step(before, 'backspace');
    return { variant: n === 1 ? 'one' : 'many', resolved: { para: k, n } };
  },

  // Backspace at the start of a paragraph. An indented paragraph first becomes flush (ADR 0126), so the join can
  // need a second press. The operation presses until the text changes, at most three times.
  async backspace_join(run, op) {
    const paras = run.current.paras;
    if (paras.length < 2) return OPS.backspace_first(run, op);
    const k = 1 + (op.sel % (paras.length - 1));
    await run.gap();
    await run.caret(k, 'start');
    const want = [...paras.slice(0, k - 1), paras[k - 1] + paras[k], ...paras.slice(k + 1)];
    let presses = 0;
    for (; presses < 3;) {
      const before = [...run.current.paras];
      await run.page.keyboard.press('Backspace');
      presses += 1;
      run.lastInputAt = Date.now();
      await sleep(120);
      const now = joined((await run.read()).paras);
      if (now === joined(want)) { run.current.paras = want; run.step(before, 'backspace_join', false); break; }
      run.step(before, 'first_line_flush', false);
      await sleep(560);
    }
    run.observe('backspace_join_presses', { presses, empty_paragraph: paras[k] === '' });
    return { variant: paras[k] === '' ? 'empty_para' : 'text_para', resolved: { para: k, presses } };
  },

  async backspace_empty(run, op) {
    let k = run.current.paras.findIndex((p, i) => p === '' && i > 0);
    if (k < 0 && run.current.paras.length === 1 && run.current.paras[0] === '') return OPS.backspace_first(run, op);
    if (k < 0) {
      await OPS.enter(run, { sel: run.current.paras.length - 1 + 10000 * 0, where: 'end' });
      // The selector of the Enter above is the last paragraph.
      k = run.current.paras.findIndex((p, i) => p === '' && i > 0);
      if (k < 0) return { variant: 'skipped' };
    }
    return OPS.backspace_join(run, { sel: k - 1 });
  },

  async backspace_first(run, op) {
    await run.gap();
    await run.caret(0, 'start');
    const before = [...run.current.paras];
    for (let i = 0; i < 2; i += 1) { await run.page.keyboard.press('Backspace'); await sleep(150); }
    run.lastInputAt = Date.now();
    run.step(before, 'first_line_flush', false);
    return { variant: run.current.paras[0] === '' ? 'empty_first_line' : 'text_first_line', resolved: { note: '章节首行行首退格，预期正文不变' } };
  },

  async select_replace(run, op) {
    const k = run.resolvePara(op.sel);
    const p = run.current.paras[k];
    if ([...p].some((c) => c.length > 1) || p.length < 4 || /[\u200d\ufe0f]/.test(p)) return typeInto(run, op, op.body, { where: 'end', label: 'type' });
    const from = op.sel % (p.length - 2);
    const to = Math.min(p.length, from + op.len);
    await run.gap();
    await run.caret(k, from === 0 ? 'start' : from);
    // A selection with Shift and a click, as an author makes it.
    const spot = await run.page.evaluate(({ k, to }) => {
      const para = document.querySelectorAll('[data-manuscript-editor] > p')[k];
      const walker = document.createTreeWalker(para, NodeFilter.SHOW_TEXT);
      let node; let rest = to;
      while ((node = walker.nextNode())) { if (rest <= node.length) break; rest -= node.length; }
      const range = document.createRange(); range.setStart(node, rest); range.collapse(true);
      const rect = range.getBoundingClientRect();
      return { x: rect.left, y: rect.top + rect.height / 2 };
    }, { k, to });
    await run.page.keyboard.down('Shift');
    await run.page.mouse.click(spot.x, spot.y);
    await run.page.keyboard.up('Shift');
    let selected = await run.page.evaluate(() => window.getSelection().toString());
    let method = 'shift_click';
    if (selected !== p.slice(from, to)) {
      await run.page.evaluate(({ k, from, to }) => {
        const para = document.querySelectorAll('[data-manuscript-editor] > p')[k];
        const find = (offset) => { const walker = document.createTreeWalker(para, NodeFilter.SHOW_TEXT); let node; let rest = offset; while ((node = walker.nextNode())) { if (rest <= node.length) return [node, rest]; rest -= node.length; } return [para, 0]; };
        const range = document.createRange(); range.setStart(...find(from)); range.setEnd(...find(to));
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
      }, { k, from, to });
      await sleep(40);
      selected = await run.page.evaluate(() => window.getSelection().toString());
      method = 'selection_api';
      if (selected !== p.slice(from, to)) throw new Stop('blocked', 'the selection could not be made');
    }
    const before = [...run.current.paras];
    const text = op.body + run.mark();
    const typed = await run.type(text);
    run.current.paras[k] = p.slice(0, from) + text + p.slice(to);
    run.step(before, 'select_replace', typed.max_gap_ms <= 450);
    return { variant: `len${to - from > 5 ? '6+' : '2-5'}`, resolved: { para: k, from, to, selection: method } };
  },

  // Types, waits until the idle timer of the save (250 ms) fires, and types again while the save request is open.
  async type_during_save(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.caret(k, 'end');
    const before = [...run.current.paras];
    const first = op.body + run.mark();
    await run.type(first);
    const savesBefore = run.saves.length;
    await sleep(op.gap_ms);
    const second = op.body2 + run.mark();
    const openAtStart = run.inflight;
    await run.type(second, { timed: false });
    run.insertAt(k, 'end', first + second);
    run.step(before, 'type_during_save', false);
    return { variant: openAtStart > 0 ? 'save_open' : 'save_between', timing: `gap${op.gap_ms}`, resolved: { para: k, saves_started: run.saves.length - savesBefore, save_open_at_second_input: openAtStart > 0 } };
  },

  // ---------- structure ----------
  async new_chapter(run, op) {
    await run.gap();
    await run.pace(2);
    const from = run.current;
    if (op.via === 'top') {
      await run.page.locator('[data-add-chapter]').click({ timeout: 6000 });
      try { await run.page.getByRole('menuitem', { name: /^创建章/ }).click({ timeout: 4000 }); } catch { throw new Stop('blocked', '“新建”菜单里没有“创建章”'); }
    } else await openMenuItem(run, from, '在下方创建章');
    const input = run.page.locator('input[name="chapter-title"]');
    try { await input.waitFor({ state: 'visible', timeout: 5000 }); } catch { throw new Stop('blocked', '没有出现章标题输入框'); }
    const n = run.chapters.length + 1;
    const title = `${op.title}${n}`;
    await input.fill('');
    await run.page.keyboard.type(title, { delay: 5 });
    await run.page.keyboard.press('Enter');
    if (!await run.waitReady(title, 10000)) run.fail('new_chapter', from, title, (await run.read()).heading ?? '', { note: '新章没有打开' });
    const state = await run.read();
    const id = state.chapters.find((c) => c.title === title)?.id;
    const chapter = { n, id, title, paras: [''], confirmed: [''], deleted: false, history: new Set(['']), serverStates: new Set(['']) };
    run.chapters.push(chapter);
    run.act('create', { chapter: n, from: from.n });
    run.current = chapter;
    return { variant: op.via, resolved: { title } };
  },

  async switch_chapter(run, op) {
    const others = run.liveChapters().filter((c) => c !== run.current);
    await run.gap();
    await run.pace(1);
    if (others.length === 0) {
      await run.page.locator(`button[data-chapter-title][data-chapter-id="${run.current.id}"]`).click({ timeout: 6000 });
      await sleep(300);
      return { variant: 'same_chapter' };
    }
    const target = op.to === 'first' && run.liveChapters()[0] !== run.current ? run.liveChapters()[0] : others[op.sel % others.length];
    const t0 = Date.now();
    await run.page.locator(`button[data-chapter-title][data-chapter-id="${target.id}"]`).click({ timeout: 6000 });
    if (!await run.waitReady(target.title, 10000)) run.fail('chapter_switch', target, target.title, (await run.read()).heading ?? '');
    run.current = target;
    run.sample('switch_chapter', Date.now() - t0);
    return { variant: 'other_chapter', resolved: { to: target.title } };
  },

  // Input, and at once a click on another Chapter. The text belongs to the Chapter where the author typed it.
  async type_then_switch(run, op) {
    const others = run.liveChapters().filter((c) => c !== run.current);
    if (others.length === 0) return typeInto(run, op, op.body, { where: 'end' });
    const origin = run.current;
    const target = others[op.sel % others.length];
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.pace(1);
    await run.caret(k, 'end');
    const before = [...origin.paras];
    const text = op.body + run.mark();
    const typed = await run.type(text, { timed: false });
    if (op.gap_ms) await sleep(op.gap_ms);
    const warned = await run.warnings();
    const t0 = Date.now();
    await run.page.locator(`button[data-chapter-title][data-chapter-id="${target.id}"]`).click({ timeout: 6000 });
    run.insertAt(k, 'end', text);
    run.step(before, 'type', typed.max_gap_ms <= 450);
    if (!await run.waitReady(target.title, 12000)) run.fail('chapter_switch', target, target.title, (await run.read()).heading ?? '', { warnings: (await run.warnings()).texts });
    run.sample('switch_chapter', Date.now() - t0, { after_input: true });
    run.current = target;
    const settled = await run.settle({ timeout: run.fault ? 15000 : 8000 });
    const after = await run.warnings();
    if (settled.settled && !run.offline) {
      const got = await run.api(origin);
      const body = joined(got.paras ?? []);
      if (body !== joined(origin.paras)) {
        run.current = origin;
        const invariant = body === joined(origin.confirmed) || body === joined(before) ? 'unconfirmed_loss' : 'confirmed_loss';
        run.fail(invariant, origin, joined(origin.paras), body, { context: 'type_then_switch', lost_chars: joined(origin.paras).length - body.length, warning_before: warned, warning_after: after, note: '输入后立即切章；切章完成且页面显示已保存后，用公开读取接口读原章' });
      }
      origin.confirmed = [...origin.paras];
    }
    return { variant: 'other_chapter', timing: `gap${op.gap_ms}`, resolved: { from: origin.title, to: target.title, para: k } };
  },

  // A click on another Chapter, and input in the editor before the page says that the Chapter is open (ADR 0105).
  async switch_then_type(run, op) {
    const others = run.liveChapters().filter((c) => c !== run.current);
    if (others.length === 0) return typeInto(run, op, op.body, { where: 'end' });
    const origin = run.current;
    const target = others[op.sel % others.length];
    await run.gap();
    await run.pace(1);
    const text = op.body + `@C${target.n}N${run.markSeq += 1}@`;
    await run.page.locator(`button[data-chapter-title][data-chapter-id="${target.id}"]`).click({ timeout: 6000 });
    const spot = await run.page.evaluate(() => { const ps = document.querySelectorAll('[data-manuscript-editor] > p'); const p = ps[ps.length - 1]; if (!p) return null; const r = p.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2, heading: document.querySelector('.editor-panel h2')?.textContent }; });
    if (spot) await run.page.mouse.click(spot.x, spot.y);
    await run.page.keyboard.press('Control+End');
    await run.page.keyboard.type(text, { delay: 3 });
    run.lastInputAt = Date.now();
    await run.waitReady(target.title, 12000);
    await run.settle({ timeout: 8000 });
    const state = await run.read();
    const visible = joined(state.paras ?? []);
    const expected = joined(target.paras);
    run.current = target;
    const warnings = await run.warnings();
    let variant;
    if (visible.includes(text) && visible.replace(text, '') === expected) {
      const before = [...target.paras];
      target.paras = [...state.paras];
      run.step(before, 'arrival_input', false);
      variant = 'input_in_new_chapter';
    } else if (visible === expected) {
      const originBody = joined((await run.api(origin)).paras ?? []);
      if (originBody.includes(text)) run.fail('cross_chapter_write', origin, joined(origin.paras), originBody, { context: 'switch_then_type', note: '点了另一章后输入的文字被写进了原来的章' });
      run.observe('input_not_kept_during_switch', { heading_at_click: spot?.heading ?? null, warnings: warnings.texts, sign_shown: warnings.shown });
      variant = warnings.shown ? 'input_dropped_with_notice' : 'input_dropped_no_notice';
    } else run.fail('silent_overwrite', target, expected, visible, { context: 'switch_then_type', warnings: warnings.texts });
    return { variant, resolved: { from: origin.title, to: target.title, heading_at_click: spot?.heading ?? null } };
  },

  async rename_chapter(run, op) {
    const chapter = run.current;
    await run.gap();
    await run.pace(1);
    await openMenuItem(run, chapter, '重命名');
    const input = run.page.locator('input[name="chapter-title"]');
    try { await input.waitFor({ state: 'visible', timeout: 5000 }); } catch { throw new Stop('blocked', '重命名没有出现章标题输入框'); }
    const title = `${op.title}改${run.records.length}`;
    await run.page.keyboard.press('Control+a');
    await run.page.keyboard.type(title, { delay: 5 });
    await run.page.keyboard.press('Enter');
    const from = chapter.title;
    if (!await run.waitReady(title, 8000)) run.fail('rename', chapter, title, (await run.read()).heading ?? '');
    chapter.title = title;
    run.act('rename', { chapter: chapter.n, from, to: title });
    return { variant: 'current', resolved: { from, to: title } };
  },

  async delete_chapter(run, op) {
    const live = run.liveChapters();
    if (live.length < 2) return { variant: 'skipped_single_chapter' };
    const target = live[op.sel % live.length];
    const wasCurrent = target === run.current;
    await run.gap();
    await run.pace(2);
    await openMenuItem(run, target, '删除章节');
    try { await run.page.getByRole('button', { name: /确认删除/ }).click({ timeout: 4000 }); } catch { throw new Stop('blocked', '没有出现删除确认按钮'); }
    const gone = await waitFor(run, async () => !(await run.read()).chapters.some((c) => c.id === target.id), 8000);
    if (!gone) run.fail('delete_chapter', target, '章从目录消失', '章仍在目录中');
    target.deleted = true;
    await run.waitReady(null, 8000);
    const state = await run.read();
    const shown = run.liveChapters().find((c) => c.title === state.heading);
    if (!shown) run.fail('wrong_chapter_shown', run.current, run.liveChapters().map((c) => c.title).join('|'), state.heading ?? '');
    run.act('delete', { chapter: target.n, opened: wasCurrent ? shown.n : null });
    if (!wasCurrent && shown !== run.current) run.fail('wrong_chapter_shown', run.current, run.current.title, state.heading ?? '', { note: '删除非当前章后页面换了章' });
    run.current = shown;
    return { variant: wasCurrent ? 'current' : 'other', resolved: { deleted: target.title, opened: shown.title } };
  },

  // ---------- undo and redo ----------
  async undo(run, op) {
    await run.gap();
    await focusForKey(run);
    const outcomes = [];
    for (let i = 0; i < op.times; i += 1) {
      outcomes.push(await undoOnce(run, op.gap_ms));
      if (i < op.times - 1) await sleep(op.gap_ms);
    }
    return { variant: `x${op.times}:${outcomes.map((o) => o.how).join('+')}`, timing: `gap${op.gap_ms}`, resolved: { outcomes } };
  },

  async redo(run, op) {
    await run.gap();
    await focusForKey(run);
    const outcomes = [];
    for (let i = 0; i < op.times; i += 1) {
      const x = run.current;
      const stack = run.redo.get(x.n) ?? [];
      const entry = stack[stack.length - 1];
      const beforeText = joined(x.paras);
      const wantText = entry ? joined(entry.after) : beforeText;
      await pressHistory(run, op.key);
      await waitFor(run, async () => (await visibleNow(run)).text === wantText, 1500);
      if (!entry) await sleep(400);
      const settled = await run.settle({ timeout: 8000 });
      if (!entry && settled.ms > 2000) run.observe('save_state_busy_after_noop_key', { key: op.key, ms: settled.ms, settled: settled.settled, status_text: settled.state?.text ?? null });
      const now = await visibleNow(run);
      const exact = (entry ? entry.exact : true) && !run.redoInexact && !x.undoUnknown;
      const outcome = { how: entry ? 'page_step' : 'nothing_to_redo', exact, announcement: now.state.announcement || null };
      if (now.text === wantText && now.heading === x.title) {
        if (entry) { stack.pop(); entry.undone = false; x.paras = [...entry.after]; }
      } else {
        const inHistory = x.history.has(now.text) || x.serverStates.has(now.text);
        if (exact || !inHistory) run.fail(inHistory ? 'redo_semantics' : 'redo_invariant', x, wantText, now.text, { key: op.key, plan: outcome.how, announcement: now.state.announcement });
        run.observe('redo_grouping', { ...outcome, actual: now.text === beforeText ? 'no_change' : 'other_history_state' });
        x.paras = [...now.state.paras]; x.undoUnknown = true; run.redo.set(x.n, []);
      }
      outcomes.push(outcome);
      if (i < op.times - 1) await sleep(op.gap_ms);
    }
    return { variant: `${op.key === 'Control+y' ? 'ctrl_y' : 'ctrl_shift_z'}x${op.times}:${outcomes.map((o) => o.how).join('+')}`, timing: `gap${op.gap_ms}`, resolved: { outcomes } };
  },

  // ---------- life cycle ----------
  async reload(run) {
    await run.gap(300);
    await run.pace(1);
    const warned = await run.warnings();
    const t0 = Date.now();
    await run.page.reload({ waitUntil: 'commit' });
    await run.waitReady(null, 20000);
    run.sample('page_open', Date.now() - t0, { how: 'reload' });
    await run.reopenCheck('reload', warned);
    return { variant: 'settled', noCheckpoint: true };
  },

  async type_then_reload(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.pace(1);
    await run.caret(k, 'end');
    const text = op.body + run.mark();
    const savesBefore = run.saves.length;
    await run.type(text, { timed: false });
    run.insertAt(k, 'end', text);
    run.remember(run.current);
    if (op.gap_ms) await sleep(op.gap_ms);
    const before = await run.read();
    const warned = await run.warnings();
    const sent = run.saves.length - savesBefore;
    if (before.save?.state === 'saved' && before.save.unsettled === '0' && run.inflight === 0) run.current.confirmed = [...run.current.paras];
    const t0 = Date.now();
    await run.page.reload({ waitUntil: 'commit' });
    await run.waitReady(null, 20000);
    run.sample('page_open', Date.now() - t0, { how: 'reload_after_input' });
    run.pendingLossContext = { save_requests_started: sent, save_state_before: before.save };
    await run.reopenCheck('reload_after_input', { ...warned, save_requests_started: sent, save_state: before.save?.state });
    return { variant: sent > 0 ? 'save_started' : 'no_save_started', timing: `gap${op.gap_ms}`, noCheckpoint: true, resolved: { para: k, save_requests_started: sent, save_state_before: before.save?.state } };
  },

  async reopen(run, op) {
    await run.gap(300);
    await run.pace(1);
    const warned = await run.warnings();
    await closeAndOpen(run, op.profile);
    await run.reopenCheck(`reopen_${op.profile}`, warned);
    return { variant: op.profile, noCheckpoint: true };
  },

  async type_then_reopen(run, op) {
    const k = run.resolvePara(op.sel);
    await run.gap();
    await run.pace(1);
    await run.caret(k, 'end');
    const text = op.body + run.mark();
    const savesBefore = run.saves.length;
    await run.type(text, { timed: false });
    run.insertAt(k, 'end', text);
    run.remember(run.current);
    if (op.gap_ms) await sleep(op.gap_ms);
    const before = await run.read();
    const warned = await run.warnings();
    const sent = run.saves.length - savesBefore;
    if (before.save?.state === 'saved' && before.save.unsettled === '0' && run.inflight === 0) run.current.confirmed = [...run.current.paras];
    const dialogsBefore = run.dialogs.length;
    await closeAndOpen(run, op.profile);
    await run.reopenCheck(`reopen_${op.profile}_after_input`, { ...warned, save_requests_started: sent, save_state: before.save?.state, close_dialogs: run.dialogs.length - dialogsBefore, profile: op.profile });
    return { variant: `${op.profile}:${sent > 0 ? 'save_started' : 'no_save_started'}`, timing: `gap${op.gap_ms}`, noCheckpoint: true, resolved: { para: k, save_requests_started: sent } };
  },

  // Two tabs of one browser on one Chapter (ADR 0107).
  async two_tab(run, op) {
    const chapter = run.current;
    await run.gap();
    await run.pace(2);
    if (!op.same && chapter.paras.length < 2) {
      await OPS.enter(run, { sel: chapter.paras.length - 1, where: 'end' });
      await typeInto(run, { sel: chapter.paras.length - 1 }, op.body.slice(0, 8), { where: 'end' });
      await run.checkpoint();
    }
    const a = run.page;
    const b = await run.context.newPage();
    run.pages.push(b);
    run.watch(b);
    const t0 = Date.now();
    await b.goto(a.url(), { waitUntil: 'commit' });
    if (!await run.waitReady(chapter.title, 20000, b)) throw new Stop('blocked', '第二个标签页没有打开同一章');
    run.sample('page_open', Date.now() - t0, { how: 'second_tab' });
    const n = chapter.paras.length;
    const i = op.sel % n;
    const j = op.same ? i : (i + 1) % n;
    const base = [...chapter.paras];
    const textA = op.body + run.mark();
    const textB = op.body2 + run.mark();
    await a.bringToFront();
    await run.caret(i, 'end', a);
    await run.type(textA, { page: a, timed: false });
    if (!op.concurrent) await run.settle({ page: a, timeout: 8000 });
    await b.bringToFront();
    const shownB = await run.read(b);
    const staleB = shownB.paras[i] === base[i];
    // The second tab can show the text from before the input of the first tab. The caret goes to the end of what it shows.
    const keep = chapter.paras;
    chapter.paras = [...shownB.paras];
    await run.caret(j, 'end', b);
    chapter.paras = keep;
    await run.type(textB, { page: b, timed: false });
    await run.settle({ page: b, timeout: 10000 });
    await run.settle({ page: a, timeout: 10000 });
    await sleep(1200);
    const server = (await run.api(chapter)).paras;
    const signA = await run.warnings(a);
    const signB = await run.warnings(b);
    const seenA = await run.read(a);
    const seenB = await run.read(b);
    let outcome;
    const want = [...base];
    if (!op.same) {
      want[i] += textA; want[j] += textB;
      if (joined(server) !== joined(want)) run.fail('two_tab_loss', chapter, joined(want), joined(server), { same_paragraph: false, concurrent: op.concurrent, warning_tab_a: signA, warning_tab_b: signB, second_tab_was_stale: staleB });
      outcome = 'both_kept';
    } else {
      const s = server[i] ?? '';
      const others = server.length === base.length && server.every((p, x) => x === i || p === base[x]);
      if (!others) run.fail('two_tab_loss', chapter, joined(base), joined(server), { same_paragraph: true, note: '别的段落变了' });
      if (s === base[i] + textA + textB || s === base[i] + textB + textA) outcome = 'both_kept';
      else if (s === base[i] + textB || s === base[i] + textA) {
        const lostIn = s === base[i] + textB ? 'a' : 'b';
        const sign = lostIn === 'a' ? signA : signB;
        const seen = lostIn === 'a' ? seenA : seenB;
        const stillShows = (seen.paras[i] ?? '').includes(lostIn === 'a' ? textA : textB);
        outcome = lostIn === 'a' ? 'later_tab_wins' : 'earlier_tab_wins';
        want[i] = s;
        if (!sign.shown) {
          want[i] = base[i] + textA + textB;
          run.fail('two_tab_silent_loss', chapter, joined(want), joined(server), { lost_input_of_tab: lostIn, losing_tab_still_shows_its_text: stillShows, losing_tab_save_state: seen.save, warning_tab_a: signA, warning_tab_b: signB, second_tab_was_stale: staleB, concurrent: op.concurrent, note: 'ADR 0107：同一段后写的胜出，但不得无提示丢字' });
        }
      } else run.fail('two_tab_loss', chapter, base[i] + textA + textB, s, { same_paragraph: true, warning_tab_a: signA, warning_tab_b: signB });
      if (outcome === 'both_kept') want[i] = s;
    }
    run.observe('two_tab', { outcome, same_paragraph: op.same, concurrent: op.concurrent, second_tab_was_stale: staleB, tab_a_shows_server_text: joined(seenA.paras) === joined(server), tab_b_shows_server_text: joined(seenB.paras) === joined(server), warning_tab_a: signA.texts, warning_tab_b: signB.texts });
    chapter.paras = [...server];
    run.remember(chapter);
    await b.close();
    run.pages = [a];
    await a.bringToFront();
    await a.reload({ waitUntil: 'commit' });
    await run.reopenCheck('reload_after_two_tabs', signA);
    return { variant: `${op.same ? 'same_para' : 'diff_para'}:${outcome}`, timing: op.concurrent ? 'concurrent' : 'sequential', noCheckpoint: true, resolved: { para_a: i, para_b: j, second_tab_was_stale: staleB } };
  },


  // ---------- a selection with the keyboard or a triple click, and then input, a paste, or Backspace ----------
  async select_keys(run, op) {
    const paras = run.current.paras;
    if (paras.length < 3 || paras.some((p) => p.length < 150)) throw new Stop('blocked', '这条序列需要三段各 150 字以上的正文');
    const a = op.method === 'triple_click' ? 1 : 0;
    await run.gap();
    const page = run.page;
    const pointOf = (k, offset) => page.evaluate(({ k, offset }) => {
      const p = document.querySelectorAll('[data-manuscript-editor] > p')[k];
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let node; let rest = offset;
      while ((node = walker.nextNode())) { if (rest <= node.length) break; rest -= node.length; }
      const range = document.createRange(); range.setStart(node, rest); range.collapse(true);
      const rect = range.getBoundingClientRect(); return { x: rect.left, y: rect.top + rect.height / 2 };
    }, { k, offset });
    if (op.method === 'ctrl_a') {
      await run.caret(1, 30);
      await page.keyboard.press('Control+a');
    } else if (op.method === 'shift_up_backward') {
      await run.caret(2, 60);
      for (let i = 0; i < 12; i += 1) await page.keyboard.press('Shift+ArrowUp');
    } else if (op.method === 'mouse_drag') {
      await page.evaluate(() => document.querySelector('[data-manuscript-editor] > p').scrollIntoView({ block: 'start' }));
      const from = await pointOf(0, 40); const to = await pointOf(2, 80);
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 8 }); await page.mouse.move(to.x, to.y, { steps: 8 });
      await page.mouse.up();
    } else if (op.method === 'shift_click') {
      await run.caret(0, 40);
      const to = await pointOf(2, 80);
      await page.keyboard.down('Shift'); await page.mouse.click(to.x, to.y); await page.keyboard.up('Shift');
    } else if (op.method === 'shift_arrows') {
      await run.caret(a, 20);
      const downs = op.span === 'within' ? 3 : 12;
      for (let i = 0; i < downs; i += 1) await page.keyboard.press('Shift+ArrowDown');
      for (let i = 0; i < 5; i += 1) await page.keyboard.press('Shift+ArrowRight');
    } else if (op.method === 'home_shift_end') {
      await run.caret(a, 100);
      await page.keyboard.press('Home');
      if (op.span === 'cross') for (let i = 0; i < 10; i += 1) await page.keyboard.press('Shift+ArrowDown');
      await page.keyboard.press('Shift+End');
    } else {
      const spot = await page.evaluate((k) => { const p = document.querySelectorAll('[data-manuscript-editor] > p')[k]; p.scrollIntoView({ block: 'center' }); const r = p.getBoundingClientRect(); return { x: r.left + 120, y: r.top + 12 }; }, a);
      await page.mouse.click(spot.x, spot.y, { clickCount: 3 });
      if (op.span === 'cross') for (let i = 0; i < 10; i += 1) await page.keyboard.press('Shift+ArrowDown');
    }
    await sleep(op.dwell_ms ?? 350);
    const sel = await page.evaluate(() => {
      const ed = document.querySelector('[data-manuscript-editor]');
      const ps = [...ed.querySelectorAll(':scope > p')];
      const s = window.getSelection();
      const place = (node, offset) => {
        if (node === ed) return { k: Math.min(offset, ps.length - 1), o: offset >= ps.length ? ps[ps.length - 1].textContent.length : 0 };
        const k = ps.findIndex((p) => p.contains(node));
        if (k < 0) return null;
        const r = document.createRange(); r.setStart(ps[k], 0); r.setEnd(node, offset);
        return { k, o: r.toString().length };
      };
      const card = document.querySelector('[data-selection-card]');
      const active = document.activeElement;
      return { collapsed: s.isCollapsed, anchor: place(s.anchorNode, s.anchorOffset), focus: place(s.focusNode, s.focusOffset), text_length: s.toString().length,
        card: card ? { shown: true, text: (card.innerText ?? '').slice(0, 80), has_input: !!card.querySelector('input, textarea') } : { shown: false },
        focus_in: active === ed ? 'editor' : `${active?.tagName ?? 'none'}${active?.closest('[data-selection-card]') ? ':selection_card' : ''}` };
    });
    if (sel.collapsed || !sel.anchor || !sel.focus) throw new Stop('blocked', `没有形成选区（${op.method}/${op.span}）`);
    const [from, to] = (sel.anchor.k < sel.focus.k || (sel.anchor.k === sel.focus.k && sel.anchor.o <= sel.focus.o)) ? [sel.anchor, sel.focus] : [sel.focus, sel.anchor];
    const before = [...paras];
    let inserted = '';
    let tail = null;
    if (op.action === 'type') { inserted = op.body + run.mark(); await run.type(inserted, { timed: false }); }
    else if (op.action === 'type_two_lines') {
      inserted = op.body; tail = op.body.slice(0, 9) + run.mark();
      await run.type(inserted, { timed: false }); await sleep(run.typeDelay); await page.keyboard.press('Enter'); await sleep(run.typeDelay); await run.type(tail, { timed: false });
    } else if (op.action === 'paste') { inserted = op.body + run.mark(); await page.evaluate((v) => navigator.clipboard.writeText(v), inserted); await page.keyboard.press('Control+v'); run.lastInputAt = Date.now(); }
    else { await page.keyboard.press('Backspace'); run.lastInputAt = Date.now(); }
    run.current.paras = tail === null
      ? [...before.slice(0, from.k), before[from.k].slice(0, from.o) + inserted + before[to.k].slice(to.o), ...before.slice(to.k + 1)]
      : [...before.slice(0, from.k), before[from.k].slice(0, from.o) + inserted, tail + before[to.k].slice(to.o), ...before.slice(to.k + 1)];
    if (tail !== null) { const mid = [...before.slice(0, from.k), before[from.k].slice(0, from.o) + inserted + before[to.k].slice(to.o), ...before.slice(to.k + 1)]; run.remember({ paras: mid, history: run.current.history }); x_steps(run, before, mid); }
    else run.step(before, `select_${op.action}`, op.action !== 'type' || run.lastType.max_gap_ms <= 450);
    const after = await page.evaluate(() => ({ card: !!document.querySelector('[data-selection-card]'), focus_in: document.activeElement === document.querySelector('[data-manuscript-editor]') ? 'editor' : document.activeElement?.tagName }));
    run.observe('selection', { method: op.method, span: op.span, action: op.action, selected_chars: sel.text_length, paragraphs_spanned: to.k - from.k + 1, card_before_action: sel.card, focus_before_action: sel.focus_in, focus_after_action: after.focus_in });
    return { variant: `${op.method}:${op.span}:${op.action}:dwell${op.dwell_ms ?? 350}`, resolved: { from, to, selected_chars: sel.text_length, selection_card: sel.card, focus_before_action: sel.focus_in, typed: op.action === 'type' ? run.lastType : undefined } };
  },

  // ---------- saves behind the input: one burst of typing, a still page, and then the author leaves ----------
  async lag_run(run, op) {
    const page = run.page;
    const chapter = run.current;
    const r = prng(op.text_seed);
    const companion = op.concurrent ? await startCompanion(run) : null;
    const parts = [];
    for (let made = 0; made < op.length; made += 100) {
      const m = run.mark();
      parts.push(longText(r, Math.min(100, op.length - made) - m.length) + m);
    }
    await run.caret(chapter.paras.length - 1, 'end');
    const savesBefore = run.saves.length;
    const started = Date.now();
    let stopSeenAt = null;
    let maxGap = 0;
    let last = started;
    const base = chapter.paras.length - 1;
    for (let i = 0; i < parts.length; i += 1) {
      if (i > 0) { await page.keyboard.press('Enter'); await sleep(op.delay_ms); }
      for (const ch of parts[i]) {
        await page.keyboard.type(ch);
        const now = Date.now();
        if (now - last > maxGap) maxGap = now - last;
        last = now;
        await sleep(op.delay_ms);
      }
      if (stopSeenAt === null && await page.evaluate(() => document.body.innerText.includes('编辑器已停止输入'))) stopSeenAt = Date.now() - started;
    }
    const lastKey = Date.now();
    run.lastInputAt = lastKey;
    chapter.paras[base] += parts[0];
    chapter.paras.push(...parts.slice(1));
    run.remember(chapter);
    const typedChars = parts.join('').length + parts.length - 1;
    // The page is still for the static time, as the authors of the report left it.
    let settledAfter = null;
    while (Date.now() - lastKey < op.static_ms) {
      const st = await page.evaluate(() => { const e = document.querySelector('[data-save-state]'); return e ? { state: e.dataset.saveState, unsettled: e.dataset.unsettledIntentCount } : null; }).catch(() => null);
      if (settledAfter === null && st && st.state === 'saved' && st.unsettled === '0' && run.inflight === 0 && Date.now() - lastKey > 300) settledAfter = Date.now() - lastKey;
      await sleep(100);
    }
    if (companion) await companion.stop();
    const mine = run.saves.slice(savesBefore);
    const ok = mine.filter((s) => s.status >= 200 && s.status < 300);
    const lastOk = ok.length ? Math.max(...ok.map((s) => s.t0 + (s.ms ?? 0))) : null;
    const atLeave = await run.read();
    const warned = await run.warnings();
    const stopNotice = await page.evaluate(() => document.body.innerText.includes('编辑器已停止输入'));
    const expected = joined(chapter.paras);
    const shown = joined(atLeave.paras ?? []);
    const saidSaved = atLeave.save?.state === 'saved' && atLeave.save.unsettled === '0' && !atLeave.save.text && run.inflight === 0;
    const dialogsBefore = run.dialogs.length;
    if (op.leave === 'reload') { await page.reload({ waitUntil: 'commit' }); await run.waitReady(null, 20000); } else await closeAndOpen(run, op.leave);
    await run.waitReady(null, 20000);
    await run.settle({ timeout: 10000 });
    await sleep(1200);
    await run.settle({ timeout: 6000 });
    const reopened = await run.read();
    const back = joined(reopened.paras ?? []);
    const server = joined((await run.api(chapter)).paras ?? []);
    const afterWarn = await run.warnings();
    const lag = {
      type_delay_ms: op.delay_ms, length: op.length, typed_chars: typedChars, concurrent_other_author: op.concurrent, leave: op.leave, static_ms: op.static_ms,
      real_ms_per_char: Math.round((lastKey - started) / typedChars), max_key_gap_ms: maxGap,
      save_requests: mine.length, saves_ok: ok.length, status_503: mine.filter((s) => s.status === 503).length, other_failed: mine.filter((s) => !(s.status >= 200 && s.status < 300) && s.status !== 503).length,
      last_key_to_last_save_ok_ms: lastOk === null ? null : lastOk - lastKey, settled_after_last_key_ms: settledAfter,
      stop_input_notice: stopNotice, stop_input_notice_first_seen_ms: stopSeenAt, save_state_at_leave: atLeave.save, page_said_saved_at_leave: saidSaved, warnings_at_leave: warned.texts,
      chars_not_in_editor_at_leave: expected.length - shown.length, editor_equals_expected_at_leave: shown === expected,
      leave_dialogs: run.dialogs.slice(dialogsBefore), beforeunload_dialog: run.dialogs.slice(dialogsBefore).some((d) => d.type === 'beforeunload'),
      reopened_equals_expected: back === expected, reopened_equals_editor_at_leave: back === shown, server_equals_expected: server === expected,
      lost_chars_after_reopen: expected.length - back.length, warnings_after_reopen: afterWarn.texts,
      companion: companion ? companion.stats() : null, host_load: hostLoad(), outcome_query_polls: run.outcomePolls ?? 0,
    };
    run.observe('lag', lag);
    run.newEpoch();
    const out = { variant: `d${op.delay_ms}:n${op.length}:${op.concurrent ? 'busy' : 'solo'}:${op.leave}`, timing: `delay${op.delay_ms}`, noCheckpoint: true, resolved: { lag } };
    if (back !== expected) {
      const invariant = shown !== expected && back === shown ? 'input_stopped' : (saidSaved ? 'confirmed_loss' : 'unconfirmed_loss');
      run.fail(invariant, chapter, expected, back, { context: `lag_${op.leave}`, lost_chars: lag.lost_chars_after_reopen, warning_before: warned, warning_after: afterWarn, lag });
    }
    if (server !== expected) {
      // The text is in the page, and the Server does not have it. Give the page one more chance to send it.
      await run.settle({ timeout: 20000 });
      const again = joined((await run.api(chapter)).paras ?? []);
      lag.server_equals_expected_after_wait = again === expected;
      if (again !== expected) {
        const state = await run.read();
        run.fail('save_stuck', chapter, expected, again, { context: `lag_${op.leave}`, note: '重开后页面显示全文，但服务端没有；“实际”是公开读取接口返回的服务端正文', chars_only_in_this_browser: expected.length - again.length, save_state: state.save, warnings: (await run.warnings()).texts, natural_503: lag.status_503, outcome_query_polls: run.outcomePolls ?? 0, lag });
      }
    }
    chapter.confirmed = [...chapter.paras];
    return out;
  },


  // ---------- the limit of the Server on commands: more than 10 chapter switches in one minute ----------
  async rapid_switches(run, op) {
    const page = run.page;
    const live = run.liveChapters();
    if (live.length < 2) throw new Stop('blocked', '需要两章');
    const results = [];
    const before429 = run.rateLimited.length;
    let firstRefusedAt = null;
    for (let i = 0; i < op.count; i += 1) {
      const target = run.liveChapters().find((c) => c !== run.current);
      await page.locator(`button[data-chapter-title][data-chapter-id="${target.id}"]`).click({ timeout: 6000 });
      const opened = await run.waitReady(target.title, 2500);
      const state = await run.read();
      const warned = await run.warnings();
      const limited = run.rateLimited.length - before429;
      results.push({ i: i + 1, opened, heading: state.heading === target.title ? 'target' : 'previous', answers_429_so_far: limited, warnings: warned.texts.slice(0, 2) });
      if (opened) run.current = target; else if (firstRefusedAt === null) firstRefusedAt = i + 1;
      if (!opened) {
        // What the page shows is the truth for the oracle. The author sees a chapter, and types in it.
        const shown = run.liveChapters().find((c) => c.title === state.heading);
        if (shown) run.current = shown;
      }
      await sleep(op.interval_ms);
    }
    const summary = { switches: op.count, interval_ms: op.interval_ms, opened: results.filter((r) => r.opened).length, first_refused_at: firstRefusedAt, answers_429: run.rateLimited.length - before429,
      sign_on_refusal: results.filter((r) => !r.opened).map((r) => r.warnings.join('｜')).filter(Boolean).slice(0, 3), editable_after: (await run.read()).editable };
    run.observe('rapid_switches', summary);
    // After the burst, the author types in the chapter that shows. The text must stay there and reach the Server.
    await run.waitReady(null, 8000);
    const state = await run.read();
    const shown = run.liveChapters().find((c) => c.title === state.heading);
    if (!shown) run.fail('wrong_chapter_shown', run.current, run.current.title, state.heading ?? '');
    run.current = shown;
    run.sharedAt = [];
    return { variant: `n${op.count}:every${op.interval_ms}ms:${firstRefusedAt === null ? 'none_refused' : 'some_refused'}`, timing: `every${op.interval_ms}ms`, resolved: { summary, results }, settleTimeout: 15000 };
  },

  // ---------- faults: only in the context of this sequence ----------
  async fault_on(run, op) {
    if (op.kind === 'none') return { variant: 'control', noCheckpoint: true };
    if (op.kind === 'offline') { await run.context.setOffline(true); run.offline = true; run.fault = { kind: 'offline', remaining: 0 }; } else run.fault = { kind: op.kind, delay_ms: op.delay_ms, remaining: op.times };
    return { variant: op.kind, timing: op.kind === 'delay' ? `delay${Math.round(op.delay_ms / 1000)}s` : `times${op.times}`, noCheckpoint: true, resolved: { kind: op.kind, delay_ms: op.kind === 'delay' ? op.delay_ms : undefined, times: op.kind === 'offline' ? undefined : op.times } };
  },

  async fault_off(run, op) {
    if (op.kind === 'none') return { variant: 'control', noCheckpoint: true };
    const used = run.fault ? (run.fault.kind === 'offline' ? null : run.faultLog.length) : 0;
    if (run.offline) { await run.context.setOffline(false); run.offline = false; }
    run.fault = null;
    const during = await run.warnings();
    run.observe('fault_window_end', { fault_kind: op.kind, requests_hit: used, warnings: during.texts, save_state: during.save_state });
    return { variant: op.kind, settleTimeout: 25000, resolved: { requests_hit: used, warning_at_end: during.texts } };
  },

  // ---------- AI candidates: the real model ----------
  async ai_request(run, op) {
    await run.pace(1);
    const chapter = run.current;
    await run.checkpoint();
    const target = Math.min(op.target, chapter.paras.length - 1);
    const ids = (await run.read()).para_ids;
    run.ai = { chapter, target, targetId: ids[target], requested: Date.now() };
    await run.page.evaluate(AI_WATCH);
    const box = run.page.getByLabel('给写作助手的消息');
    await box.click({ timeout: 6000 });
    await run.page.keyboard.type(`请把正文第${target + 1}段改写得更简洁，只改这一段，其他段落不要动。直接给出修改建议，不要提问。`, { delay: 2 });
    await run.page.keyboard.press('Enter');
    run.newRunAt = Date.now();
    if (op.wait) return { ...(await OPS.ai_wait(run, {})), variant: `target${target}` };
    await waitFor(run, async () => run.page.evaluate(() => window.__ai?.first_any !== null), 5000);
    return { variant: `target${target}:no_wait`, noCheckpoint: true };
  },

  async ai_wait(run, op) {
    const done = await waitFor(run, async () => run.page.evaluate(() => {
      const section = document.querySelector('[data-assistant-current-run]') ?? [...document.querySelectorAll('.assistant-exchange')].pop();
      return !!section && !!section.querySelector('[data-answer-actions]') && ![...document.querySelectorAll('.composer-dock button, [data-writing-assistant-composer] button')].some((b) => b.textContent.trim() === '停止' || b.getAttribute('aria-label') === '停止' || b.hasAttribute('data-cancel-agent-run'));
    }).catch(() => false), 230000, 400);
    const watch = await run.page.evaluate(() => window.__ai ?? null).catch(() => null);
    if (watch) {
      run.sample('ai_first_feedback', watch.first_any);
      run.sample('ai_first_work', watch.first_work);
      run.sample('ai_first_candidate', watch.first_candidate);
      run.sample('ai_done', watch.done);
    }
    const answer = await run.page.evaluate(() => [...document.querySelectorAll('[data-assistant-result]')].map((e) => e.textContent).join(' / ').slice(0, 200)).catch(() => '');
    if (!done) throw new Stop('blocked', `真实模型 230 秒内没有结束。面板：${answer}`);
    await sleep(600);
    const state = await run.read();
    if (op.elsewhere) {
      if (state.cands.length > 0) run.fail('candidate_in_wrong_chapter', run.current, '当前章没有候选卡片', `${state.cands.length} 张候选卡片`, { note: '请求是在另一章发出的' });
      return { variant: 'in_other_chapter', resolved: { answer: cut(answer, 120), ai_ms: watch } };
    }
    const withCards = await cards(run, 6000);
    if (!withCards.cands.some((c) => c.buttons.includes('接受'))) throw new Stop('blocked', `真实模型没有给出可接受的候选。面板：${cut(answer, 160)}`);
    run.observe('ai_candidates', { count: withCards.cands.length, on_requested_paragraph: withCards.cands[0].target === run.ai.targetId, eligibility: withCards.cands.map((c) => c.eligibility) });
    return { variant: `cards${withCards.cands.length > 1 ? '2+' : '1'}`, resolved: { answer: cut(answer, 120), ai_ms: watch } };
  },

  async ai_type_while_running(run, op) {
    await sleep(op.delay_ms);
    const running = await run.page.evaluate(() => [...document.querySelectorAll('.composer-dock button, [data-writing-assistant-composer] button')].some((b) => b.textContent.trim() === '停止' || b.getAttribute('aria-label') === '停止' || b.hasAttribute('data-cancel-agent-run')));
    const n = run.current.paras.length;
    const k = op.para === 'target' ? run.ai.target : (run.ai.target + 1) % n;
    const out = await typeInto(run, { sel: k }, op.body, { where: 'end' });
    return { ...out, variant: `${op.para}:${running ? 'while_running' : 'after_finish'}`, timing: `delay${op.delay_ms}` };
  },

  async ai_edit_other(run, op) {
    const n = run.current.paras.length;
    if (op.how === 'type') { const out = await typeInto(run, { sel: (run.ai.target + 1) % n }, op.body, { where: 'end' }); return { ...out, variant: 'type_other_para' }; }
    const k = run.ai.target === 0 ? n - 1 : 0;
    await OPS.enter(run, { sel: k, where: 'end' });
    await run.checkpoint();
    const out = await typeInto(run, { sel: k + 1 }, op.body, { where: 'end' });
    return { ...out, variant: run.ai.target === 0 ? 'new_para_after' : 'new_para_before_target' };
  },

  // Input in the paragraph of an open candidate. The editor refuses it (ADR 0125, rule A).
  async ai_type_in_target(run, op) {
    const state = await run.read();
    const k = state.para_ids.indexOf(state.cands[0]?.target);
    if (k < 0) throw new Stop('blocked', '候选的目标段落不在页面里');
    await run.gap();
    await run.caret(k, 'end');
    await run.page.keyboard.type(op.body, { delay: 4 });
    run.lastInputAt = Date.now();
    await sleep(500);
    const after = await run.read();
    const refused = joined(after.paras) === joined(run.current.paras);
    const sign = await run.page.evaluate(() => ({ attr: !!document.querySelector('[data-proposal-input-refused]'), text: document.querySelector('[data-proposal-input-refused]')?.textContent ?? '', announcement: document.querySelector('.editor-announcement')?.textContent ?? '' }));
    run.observe('input_in_candidate_paragraph', { refused, sign });
    if (!refused) run.fail('candidate_input_rule', run.current, joined(run.current.paras), joined(after.paras), { note: 'ADR 0125：有未决候选的段落应拒绝输入' });
    return { variant: `refused:${sign.attr || sign.announcement ? 'with_sign' : 'no_sign'}`, resolved: { sign } };
  },

  async ai_switch_while_running(run, op) {
    await sleep(op.delay_ms);
    const running = await run.page.evaluate(() => [...document.querySelectorAll('.composer-dock button, [data-writing-assistant-composer] button')].some((b) => b.textContent.trim() === '停止' || b.getAttribute('aria-label') === '停止' || b.hasAttribute('data-cancel-agent-run')));
    await OPS.switch_chapter(run, { sel: 0 });
    const out = await typeInto(run, { sel: 0 }, op.body, { where: 'end' });
    return { ...out, variant: running ? 'switched_while_running' : 'switched_after_finish', timing: `delay${op.delay_ms}` };
  },

  async ai_accept(run, op) {
    await run.pace(1);
    const state = await cards(run, 10000);
    const card = state.cands.find((c) => c.buttons.includes('接受'));
    if (!card) throw new Stop('blocked', `没有可接受的候选卡片（卡片 ${state.cands.length} 张，按钮 ${JSON.stringify(state.cands.map((c) => c.buttons))}）`);
    const chapter = run.current;
    const before = [...chapter.paras];
    if (joined(state.paras) !== joined(before)) run.fail('silent_overwrite', chapter, joined(before), joined(state.paras), { context: 'before_accept', note: '未采纳的候选不应改变正文' });
    const want = acceptedParas(state.paras, state.para_ids, card);
    if (!want) throw new Stop('blocked', '候选的目标段落不在页面里');
    const button = run.page.locator(`[data-proposal-accept="${card.id}"]`).first();
    const box = await button.boundingBox();
    const x = box.x + box.width / 2; const y = box.y + box.height / 2;
    const savesBefore = run.net.length;
    if (op.click === 'single') await button.click({ timeout: 6000 });
    else if (op.click === 'double') await run.page.mouse.dblclick(x, y);
    else if (op.click === 'triple_fast') { await run.page.mouse.move(x, y); for (let i = 0; i < 3; i += 1) { await run.page.mouse.down(); await run.page.mouse.up(); } }
    else { await run.page.mouse.click(x, y); await sleep(150); await run.page.mouse.click(x, y); }
    run.lastInputAt = Date.now();
    const gone = await waitFor(run, async () => !(await run.read()).cands.some((c) => c.id === card.id && c.buttons.includes('接受')), 10000, 100);
    await run.settle({ timeout: 10000 });
    await sleep(500);
    const after = await run.read();
    const others = after.cands.filter((c) => c.id !== card.id).length;
    let expected = want;
    // Cards of the same answer can go with one decision. Each card that left replaced its own paragraph.
    for (const other of state.cands.filter((c) => c !== card && !after.cands.some((a) => a.id === c.id && a.target === c.target))) {
      const ids = [...state.para_ids];
      const next = acceptedParas(expected.length === state.paras.length ? expected : state.paras, ids, other);
      if (next && expected.length === state.paras.length) expected = next;
    }
    const decisionRequests = run.net.slice(savesBefore).filter((e) => /accept|decision|proposal/.test(e.kind)).length;
    chapter.paras = [...expected];
    run.remember(chapter);
    run.act('accept', { ch: chapter.n, before, after: [...expected] });
    run.observe('ai_accept', { click: op.click, card_gone: gone, other_cards_left: others, decision_requests: decisionRequests, replaced_author_text: before.join('\n') !== state.paras.join('\n') });
    return { variant: op.click, resolved: { card_gone: gone, decision_requests: decisionRequests, candidate_chars: card.texts.join('\n').length } };
  },

  async ai_reject(run, op) {
    await run.pace(2);
    const state = await cards(run, 10000);
    const card = state.cands.find((c) => c.buttons.includes('拒绝'));
    if (!card) throw new Stop('blocked', '没有可拒绝的候选卡片');
    const netBefore = run.net.length;
    let injected = null;
    if (op.inject) {
      // One fault on the rejection request of this session: a 503 answer, or a lost answer after the Server took it.
      let left = 1;
      const handler = async (route) => {
        if (left <= 0 || route.request().method() !== 'POST') return route.fallback();
        left -= 1;
        if (op.inject === 'status503') return route.fulfill({ status: 503, body: '' });
        await route.fetch().catch(() => null);
        return route.abort('connectionfailed');
      };
      await run.context.route('**/proposals/*/rejections', handler);
      await run.page.locator(`[data-proposal-reject="${card.id}"]`).first().click({ timeout: 6000 });
      await sleep(2500);
      const mid = await run.read();
      const midCard = mid.cands.find((c) => c.id === card.id);
      const sentence = await run.page.evaluate(() => [...document.querySelectorAll('.block-proposal, .manuscript-notice, .editor-announcement')].map((e) => e.innerText).join(' ').match(/[^。\n]*尚未确认[^。\n]*。?[^。\n]*。?/)?.[0] ?? '');
      injected = { kind: op.inject, card_still_shown: !!midCard, buttons: midCard?.buttons ?? null, sentence, body_unchanged: joined(mid.paras) === joined(run.current.paras) };
      run.observe('reject_with_fault', injected);
      await run.context.unroute('**/proposals/*/rejections', handler);
      if (!injected.body_unchanged) run.fail('silent_overwrite', run.current, joined(run.current.paras), joined(mid.paras), { context: 'reject_with_fault' });
      if (midCard) {
        const retry = run.page.locator(`[data-proposal-reject="${card.id}"]`).first();
        await retry.click({ timeout: 6000 });
      }
    } else await run.page.locator(`[data-proposal-reject="${card.id}"]`).first().click({ timeout: 6000 });
    run.lastInputAt = Date.now();
    const gone = await waitFor(run, async () => !(await run.read()).cands.some((c) => c.id === card.id), 10000, 100);
    const statuses = run.net.slice(netBefore).filter((e) => /rejections/.test(e.kind)).map((e) => e.status ?? e.failure);
    const natural = await run.page.evaluate(() => document.body.innerText.includes('尚未确认'));
    run.observe('ai_reject', { rejection_request_statuses: statuses, unconfirmed_sentence_shown: natural, injected });
    if (!gone) run.fail('reject_no_effect', run.current, '候选卡片消失', '候选卡片仍在');
    run.act('reject', { ch: run.current.n });
    return { variant: op.inject ? `inject_${op.inject}` : 'single', resolved: { card_gone: gone, rejection_request_statuses: statuses, injected } };
  },

  // ---------- self check: a wrong oracle on purpose ----------
  async __tamper(run, op) {
    if (op.kind === 'foreign_marker') {
      await run.gap();
      await run.caret(run.current.paras.length - 1, 'end');
      const before = [...run.current.paras];
      const text = `自检串写@C${run.current.n + 7}N1@`;
      await run.type(text, { timed: false });
      run.insertAt(run.current.paras.length - 1, 'end', text);
      run.step(before, 'type');
    } else if (op.kind === 'undo_wrong') {
      const last = [...run.timeline].reverse().find((e) => e.kind === 'step' && !e.undone);
      last.before = ['自检：一个从未出现过的状态'];
    } else run.tamper = { kind: op.kind };
    return { variant: op.kind };
  },
};


// Another synthetic author in a browser of its own, with a Project of its own. It types until `stop`.
async function startCompanion(run) {
  const other = new Run({ id: run.id, seed: run.seed, userIndex: 33 + ((run.userIndex - 33 + 4) % 8), link: 'none', noLatency: true, typeDelay: 45 });
  other.label = `${run.label}c`;
  await other.launch(true);
  await other.page.goto(ORIGIN + '/', { waitUntil: 'load' });
  await other.page.getByLabel('项目标题').fill(`序列${run.label}-并发作者`, { timeout: 15000 });
  await other.page.getByRole('button', { name: '创建项目' }).click();
  await other.waitReady(null, 15000);
  const p = await other.page.evaluate(() => { const e = document.querySelector('[data-manuscript-editor] > p'); const r = e.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; });
  await other.page.mouse.click(p.x, p.y);
  let stopped = false;
  let typed = 0;
  const loop = (async () => {
    const r = prng(run.seed + 5);
    while (!stopped) {
      const text = longText(r, 60);
      for (const ch of text) { if (stopped) break; await other.page.keyboard.type(ch).catch(() => { stopped = true; }); typed += 1; await sleep(45); }
      if (!stopped) await other.page.keyboard.press('Enter').catch(() => { stopped = true; });
    }
  })();
  return {
    stats: () => ({ typed_chars: typed, save_requests: other.saves.length, status_503: other.saves.filter((s) => s.status === 503).length }),
    async stop() { stopped = true; await loop.catch(() => {}); await sleep(600); const fs = await import('node:fs'); await other.context.close().catch(() => {}); if (other.profileDir) fs.rmSync(other.profileDir, { recursive: true, force: true }); },
  };
}

async function closeAndOpen(run, profile) {
  const url = run.page.url();
  for (const page of run.pages) await page.close({ runBeforeUnload: true }).catch(() => {});
  await sleep(300);
  await run.context.close().catch(() => {});
  run.inflight = 0;
  await run.launch(profile === 'fresh');
  const t0 = Date.now();
  await run.page.goto(url, { waitUntil: 'commit' });
  await run.waitReady(null, 20000);
  run.sample('page_open', Date.now() - t0, { how: `reopen_${profile}` });
}

export { ORIGIN };
