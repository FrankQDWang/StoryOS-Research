import { session, sleep } from './lib.mjs';
export function f11(name) {
  const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}-f11.jsonl`);
  // Records each text of a status, an alert, a live region, the notice, and the save state from now on.
  const watch = () => s.ev(`(() => { window.__st = []; const seen = new Set(); const q = '[role=status],[role=alert],[aria-live],.manuscript-notice,.editor-announcement,[data-save-state]';
    const rec = () => { for (const e of document.querySelectorAll(q)) { const r = e.getBoundingClientRect(); const t = (e.innerText || e.textContent || '').trim(); const k = (e.className || e.tagName) + '|' + t; if (t && t.length < 200 && !seen.has(k)) { seen.add(k); window.__st.push({ ms: Math.round(performance.now() - window.__st0), where: e.className || e.getAttribute('role') || e.tagName, w: Math.round(r.width), h: Math.round(r.height), text: t }); } } };
    window.__st0 = performance.now(); if (window.__sto) window.__sto.disconnect(); window.__sto = new MutationObserver(rec); window.__sto.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); rec(); return true; })()`);
  const texts = () => s.ev('window.__st');
  const menu = async () => { await s.cmd('click', { role: 'button', name: '更多', exact: true }); await sleep(350);
    const items = await s.ev(`[...document.querySelectorAll('[role=menuitem]')].map((e) => e.innerText.replace(/\\n+/g, ' ') + ((e.disabled || e.getAttribute('aria-disabled') === 'true') ? ' (disabled)' : ' (enabled)'))`);
    const shot = await s.shot('menu'); await s.cmd('press', { key: 'Escape' }); await sleep(250); return { items, shot }; };
  const brief = async () => { const x = await s.state(); return { paras: x.paras, count: x.count, notice: x.notice, active: x.active }; };
  const press = async (label, key, wait = 1800) => { await watch(); await s.cmd('press', { key }); await sleep(wait); return s.log(label, { ...(await brief()), texts_shown: await texts(), shot: await s.shot(label) }); };
  // Presses 接受 or 拒绝 on the candidate that holds the text.
  const decide = async (label, control, needle) => { await watch(); const ok = await s.ev(`(() => { const g = [...document.querySelectorAll('[role="group"]')].filter((e) => (e.getAttribute('aria-label') || '').includes('候选') && e.innerText.includes(${JSON.stringify(needle)}))[0]; if (!g) return 'no candidate'; const b = [...g.querySelectorAll('button')].find((e) => (e.getAttribute('aria-label') || e.innerText).trim() === ${JSON.stringify(control)}); if (!b) return 'no button'; b.scrollIntoView({ block: 'center' }); const all = [...document.querySelectorAll('button')].filter((e) => (e.getAttribute('aria-label') || e.innerText).trim() === ${JSON.stringify(control)}); return all.indexOf(b); })()`);
    if (typeof ok !== 'number') return s.log(`${label}: FAILED`, { ok });
    await s.cmd('click', { role: 'button', name: control, exact: true, nth: ok }); await sleep(1500); return s.log(label, { ...(await brief()), texts_shown: await texts(), shot: await s.shot(label) }); };
  return { s, watch, texts, menu, brief, press, decide };
}
