(() => {
  const d = (e) => !e ? null : (e.tagName + (e.className && typeof e.className === 'string' ? '.' + e.className.split(/\s+/).slice(0,3).join('.') : '') + (e.getAttribute && e.getAttribute('aria-label') ? '[aria=' + e.getAttribute('aria-label') + ']' : '') + (e.tagName === 'BUTTON' || e.tagName === 'A' ? '«' + (e.innerText || '').trim().slice(0, 20) + '»' : ''));
  const ed = document.querySelector('[data-manuscript-editor]');
  const paras = ed ? [...ed.querySelectorAll(':scope > *')].map((p) => p.innerText.replace(/\n$/, '')) : null;
  const s = getSelection();
  let sel = null;
  if (s && s.rangeCount) {
    const n = s.anchorNode; const el = n && (n.nodeType === 1 ? n : n.parentElement);
    const inEd = !!(ed && n && ed.contains(n));
    let pi = null;
    if (inEd) { let p = el; while (p && p.parentElement !== ed) p = p.parentElement; pi = p ? [...ed.children].indexOf(p) + 1 : (el === ed ? 'editor-root' : null); }
    sel = { inEditor: inEd, para: pi, offset: s.anchorOffset, focusOffset: s.focusOffset, collapsed: s.isCollapsed, node: d(el), text: s.toString().slice(0, 30) };
  }
  const ta = document.querySelector('textarea[aria-label="给写作助手的消息"]');
  const alerts = [...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].filter((e) => !e.querySelector('[data-manuscript-editor]')).map((e) => (e.innerText || '').trim()).filter((t) => t && t.length < 150);
  const inputs = [...document.querySelectorAll('input:not([type=hidden])')].map((e) => ({ aria: e.getAttribute('aria-label'), value: e.value }));
  const ev = (window.__ev || []).splice(0);
  return { active: d(document.activeElement), hasFocus: document.hasFocus(), sel, paras, assistant: ta ? ta.value : null, inputs, alerts, title: (document.querySelector('h1') || {}).innerText, heading: (document.querySelector('h2') || {}).innerText, events: ev.length ? ev : undefined, evInstalled: !!window.__evOn };
})()
