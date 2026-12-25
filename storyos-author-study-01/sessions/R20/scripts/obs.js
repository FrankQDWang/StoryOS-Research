(() => { if (window.__log) return 'already'; window.__log = []; window.__ev = [];
new MutationObserver(ms => { for (const m of ms) { for (const n of m.addedNodes) { const el = n.nodeType === 1 ? n : n.parentElement; if (!el || (el.closest && el.closest('.manuscript-editor'))) continue; const t = (n.textContent || '').trim(); if (t) window.__log.push([new Date().toISOString().slice(11,23), t.slice(0, 160)]); } } }).observe(document.body, { childList: true, subtree: true });
for (const e of ['focus','blur']) window.addEventListener(e, () => window.__ev.push([new Date().toISOString().slice(11,23), 'window.'+e]));
document.addEventListener('visibilitychange', () => window.__ev.push([new Date().toISOString().slice(11,23), 'visibility.'+document.visibilityState]));
return 'installed'; })()
