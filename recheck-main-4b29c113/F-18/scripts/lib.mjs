// Helpers for the recheck of the assistant findings. It drives the browser daemon of harness/a.mjs over its loopback port.
import fs from 'node:fs';
const ROOT = '/home/user/storyos-recheck';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0];
export function session(name, outFile) {
  const log = (label, data) => { const line = { t: new Date().toISOString(), session: name, label, ...data };
    fs.appendFileSync(outFile, JSON.stringify(line) + '\n'); console.log(`[${name}] ${label}`, JSON.stringify(data).slice(0, 1800)); return data; };
  const cmd = async (c, args = {}) => {
    const { port } = JSON.parse(fs.readFileSync(`${ROOT}/sessions/${name}/daemon.json`, 'utf8'));
    const r = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify({ quiet: true, ...args, cmd: c }) });
    const j = await r.json(); if (!j.ok && !args.soft) { log('COMMAND FAILED', { c, args, error: j.error }); throw new Error(`${c}: ${j.error}`); }
    return j; };
  const ev = async (script) => (await cmd('eval', { script })).value;
  const STATE = `(() => {
    const ed = document.querySelector('[data-manuscript-editor]') || document.querySelector('[contenteditable="true"]');
    const p = document.querySelector('#writing-assistant-panel'); const c = p && p.querySelector('.assistant-conversation');
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const st = document.querySelector('[data-save-state]');
    return { paras: ed ? [...ed.children].map((e) => (e.tagName === 'P' ? '' : '[' + (e.getAttribute('aria-label') || e.querySelector('[aria-label]')?.getAttribute('aria-label') || e.tagName) + '] ') + e.innerText.replace(/\\n+/g, ' | ')) : null,
      candidates: [...document.querySelectorAll('[role="group"]')].filter((g) => (g.getAttribute('aria-label') || '').includes('候选')).map((g) => g.innerText.replace(/\\n+/g, ' | ')),
      count: (document.body.innerText.match(/本章 [\\d,]+ 字/) || [null])[0], save: st ? st.textContent : null,
      notice: (document.querySelector('.manuscript-notice')?.innerText || '').trim(),
      active: document.activeElement ? document.activeElement.tagName + '|' + (document.activeElement.getAttribute('aria-label') || '') + '|' + document.activeElement.isContentEditable : null,
      panel: p ? { dispatch: p.dataset.assistantDispatch, conversation: c ? c.innerText : null,
        text: p.innerText, buttons: [...p.querySelectorAll('button')].filter(vis).map((b) => (b.getAttribute('aria-label') || b.innerText).trim().replace(/\\n+/g, ' ') + (b.disabled ? '(disabled)' : '')) } : null };
  })()`;
  const state = () => ev(STATE);
  const RECORD = `(() => { const p = document.querySelector('#writing-assistant-panel'); window.__rec = []; let last = null;
    const rec = () => { const c = p.querySelector('.assistant-conversation'); const t = c ? c.innerText : ''; const buttons = [...p.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.innerText).trim() + (b.disabled ? '(disabled)' : '')).join(',');
      const key = t + '|' + buttons; if (key === last) return; last = key; window.__rec.push({ t: Date.now(), dispatch: p.dataset.assistantDispatch, len: t.length, tail: t.slice(-90), stop: buttons.includes('停止'), buttons }); };
    if (window.__obs) window.__obs.disconnect(); window.__obs = new MutationObserver(rec); window.__obs.observe(p, { subtree: true, childList: true, characterData: true, attributes: true }); rec(); return true; })()`;
  const record = () => ev(RECORD);
  const recorded = (t0) => ev(`window.__rec.map((e) => ({ s: Math.round((e.t - ${t0}) / 100) / 10, dispatch: e.dispatch, len: e.len, tail: e.tail, stop: e.stop, buttons: e.buttons }))`);
  const shot = async (label) => { const r = await cmd('shot', { name: label }); return `${ROOT}/${r.screenshot}`; };
  // Sends one message and waits for the end of the request. Gives the timed list of visible changes.
  const ask = async (label, msg, { timeout = 90000, stopAt, button, shotAt = [] } = {}) => {
    await record();
    if (msg) { await cmd('click', { role: 'textbox', name: '给写作助手的消息' }); await cmd('type', { value: msg, delay: 30 }); }
    const before = await state();
    const t0 = Date.now();
    if (button) await cmd('click', { role: 'button', name: button, exact: true }); else await cmd('click', { role: 'button', name: '发送', exact: true });
    log(`${label}: sent`, { msg, button, load: load(), buttonsBefore: before.panel.buttons });
    fs.writeFileSync(`${outFile}.${label}.t0`, String(t0));
    return wait(label, t0, { timeout, stopAt, shotAt });
  };
  const wait = async (label, t0, { timeout = 90000, stopAt, shotAt = [] } = {}) => {
    const begin = Date.now(); let quiet = 0, prev = '', stopped = false, s;
    while (Date.now() - begin < timeout) {
      await sleep(500);
      if (stopAt && !stopped && Date.now() - t0 >= stopAt) { stopped = true; const r = await cmd('click', { role: 'button', name: '停止', exact: true, soft: true }); log(`${label}: pressed 停止`, { s: (Date.now() - t0) / 1000, ok: r.ok }); }
      while (shotAt.length && Date.now() - t0 >= shotAt[0]) { const at = shotAt.shift(); log(`${label}: shot`, { at, file: await shot(`${label}-${at}`) }); }
      s = await ev(`(() => { const p = document.querySelector('#writing-assistant-panel'); return { d: p.dataset.assistantDispatch, t: p.querySelector('.assistant-conversation')?.innerText || '', stop: [...p.querySelectorAll('button')].some((b) => (b.getAttribute('aria-label') || b.innerText).trim() === '停止') }; })()`);
      const busy = s.stop || /正在处理|正在写/.test(s.t.slice(-60));
      quiet = busy || s.t !== prev ? 0 : quiet + 1; prev = s.t;
      if (quiet >= 5 && Date.now() - t0 > 3000) break;
    }
    const done = quiet >= 5; const entries = await recorded(t0);
    let gap = { len: 0 }; for (let i = 1; i < entries.length; i += 1) { const len = entries[i].s - entries[i - 1].s; if (len > gap.len) gap = { len: Math.round(len * 10) / 10, from: entries[i - 1].s, to: entries[i].s, shown: entries[i - 1].tail }; }
    log(`${label}: ${done ? 'settled' : 'STILL BUSY'}`, { end_s: entries.at(-1)?.s, changes: entries.length, longest_static: gap });
    log(`${label}: changes`, { entries: entries.length > 60 ? [...entries.slice(0, 30), ...entries.slice(-30)] : entries });
    return { done, entries, gap };
  };
  const project = async (title, paras) => {
    await cmd('home'); await cmd('click', { role: 'textbox', name: '项目标题' }); await cmd('type', { value: title, delay: 60 });
    await cmd('click', { role: 'button', name: '创建项目' });
    for (let i = 0; i < 60; i += 1) { if (await ev(`!!document.querySelector('[data-manuscript-editor]') && !!document.querySelector('#writing-assistant-panel')`)) break; await sleep(250); }
    await sleep(800); await ev(`document.querySelector('[data-manuscript-editor]').focus()`);
    return paras; };
  const typeParas = async (paras, delay = 110) => { for (let i = 0; i < paras.length; i += 1) { await cmd('type', { value: paras[i], delay }); if (i < paras.length - 1) await cmd('press', { key: 'Enter' }); await sleep(300); } };
  const saved = async () => { for (let i = 0; i < 60; i += 1) { const s = await ev(`document.querySelector('[data-save-state]')?.dataset.saveState + '|' + document.querySelector('[data-save-state]')?.dataset.unsettledIntentCount`); if (s === 'saved|0') return true; await sleep(250); } return false; };
  // Clicks in the paragraph (not a candidate) with the index, at its end.
  const caret = async (needle, inCandidate = false) => { const box = await ev(`(() => { const n = ${JSON.stringify(needle)}; const cand = ${inCandidate};
      const ed = document.querySelector('[data-manuscript-editor]'); const all = [...ed.querySelectorAll('p, [data-candidate-text], [contenteditable]')].filter((e) => e.innerText && e.innerText.includes(n)); const isC = (e) => !!e.closest('[role="group"]');
      const e = all.filter((x) => isC(x) === cand).at(-1); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { tag: e.tagName, cls: e.className, x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
    return box; };
  return { log, cmd, ev, state, record, recorded, shot, ask, wait, project, typeParas, saved, caret, name };
}
