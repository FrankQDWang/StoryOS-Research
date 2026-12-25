(() => {
  const d = (el) => el ? { tag: el.tagName, role: el.getAttribute('role'), aria: el.getAttribute('aria-label'), ce: el.isContentEditable, cls: (el.className||'').toString().slice(0,80), text: (el.innerText||'').slice(0,40), tabindex: el.getAttribute('tabindex') } : null;
  const sel = window.getSelection();
  const anc = sel && sel.anchorNode;
  const ancEl = anc ? (anc.nodeType === 1 ? anc : anc.parentElement) : null;
  const eds = [...document.querySelectorAll('[contenteditable="true"]')];
  const paras = eds.flatMap(e => [...e.querySelectorAll('p')]).map(p => p.innerText);
  let paraIndex = null;
  if (ancEl) { const p = ancEl.closest('p'); if (p) { const all = eds.flatMap(e => [...e.querySelectorAll('p')]); paraIndex = all.indexOf(p); } }
  return { active: d(document.activeElement), sel: sel ? { type: sel.type, collapsed: sel.isCollapsed, anchorOffset: sel.anchorOffset, anchorText: anc ? (anc.textContent||'').slice(0,30) : null, inEditor: !!(ancEl && ancEl.closest('[contenteditable="true"]')), paraIndex, rangeCount: sel.rangeCount } : null,
    editors: eds.map(d), paras, hasFocus: document.hasFocus() };
})()
