(() => {
  if (window.__evOn) { window.__ev = []; return 'already'; }
  window.__evOn = true; window.__ev = [];
  const d = (e) => !e ? null : (e.tagName + (e.getAttribute && e.getAttribute('aria-label') ? '[' + e.getAttribute('aria-label') + ']' : '') + (e.hasAttribute && e.hasAttribute('data-manuscript-editor') ? '[editor]' : '') + (e.tagName === 'BUTTON' ? '«' + (e.innerText || '').trim().slice(0, 12) + '»' : ''));
  for (const t of ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend', 'focusin', 'focusout']) {
    window.addEventListener(t, (e) => { const r = { t, tgt: d(e.target), ts: Math.round(performance.now()) }; if (e.key !== undefined) { r.key = e.key; r.kc = e.keyCode; r.comp = e.isComposing; } if (e.data !== undefined) r.data = e.data; if (e.inputType) r.it = e.inputType; window.__ev.push(r); setTimeout(() => { if (e.defaultPrevented) r.prevented = true; }, 0); }, true);
  }
  return 'installed';
})()
