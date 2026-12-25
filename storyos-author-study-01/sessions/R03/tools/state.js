(() => {
  const ed = document.querySelector('[contenteditable="true"]') || document.querySelector('.ProseMirror');
  const groups = [...document.querySelectorAll('[role="group"]')].filter(g => (g.getAttribute('aria-label')||'').includes('候选'));
  const sel = window.getSelection();
  const ae = document.activeElement;
  return {
    paragraphs: ed ? [...ed.children].map(c => (c.getAttribute('role')==='group' ? '[候选] ' : (c.tagName+': ')) + c.innerText.replace(/\n+/g,' | ')) : null,
    candidates: groups.map(g => g.innerText.replace(/\n+/g,' | ')),
    active: ae ? ae.tagName + (ae.getAttribute('aria-label') ? '[' + ae.getAttribute('aria-label') + ']' : '') + (ae.isContentEditable ? '[editable]' : '') : null,
    selection: sel && sel.rangeCount ? { text: sel.toString(), anchor: (sel.anchorNode && sel.anchorNode.textContent || '').slice(0, 30), offset: sel.anchorOffset } : null,
    alerts: [...document.querySelectorAll('[role="alert"],[role="status"],[aria-live]')].map(e => e.innerText).filter(t => t && t.length < 120),
    wordcount: (document.body.innerText.match(/本章 \d+ 字/) || [null])[0],
  };
})()
