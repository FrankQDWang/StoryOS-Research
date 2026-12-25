(() => {
  if (window.__rec) return 'already';
  const rec = window.__rec = { log: [], last: null };
  const sample = () => {
    const parts = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (!p || p.closest('.ProseMirror') || p.closest('nav') || p.closest('script,style')) continue;
      const t = n.textContent.trim();
      if (!t) continue;
      if (p.checkVisibility && !p.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      parts.push(t);
    }
    const ed = document.querySelector('.ProseMirror');
    const text = parts.join('|').replace(/本章\|?\s*\d+\s*\|?字/g, '本章N字').replace(/\d+\s*字/g, 'N字');
    const key = text + '#' + (ed ? ed.getAttribute('contenteditable') : 'none');
    if (key !== rec.last) {
      rec.last = key;
      rec.log.push({ ts: new Date().toISOString(), ce: ed ? ed.getAttribute('contenteditable') : null, edLen: ed ? ed.innerText.length : null, text });
    }
  };
  rec.timer = setInterval(sample, 100);
  sample();
  return 'installed';
})()
