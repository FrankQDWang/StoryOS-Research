(() => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const ps = ed ? [...ed.children].map((p,i)=>({i, tag:p.tagName, id:(p.getAttribute('data-id')||'').slice(-6), len:p.innerText.replace(/\n$/,'').length, text:p.innerText.replace(/\n$/,'').slice(0,40)})) : null;
  const sel = window.getSelection();
  const idx = (n)=>{ if(!n||!ed) return null; let e=n.nodeType===1?n:n.parentElement; while(e&&e.parentElement!==ed) e=e.parentElement; return e?[...ed.children].indexOf(e):null; };
  const ae = document.activeElement;
  const float = [...document.querySelectorAll('[role=dialog],[role=toolbar],[aria-label]')].filter(e=>/选中文字/.test(e.getAttribute('aria-label')||'')).map(e=>({tag:e.tagName, role:e.getAttribute('role'), label:e.getAttribute('aria-label'), visible: !!(e.offsetWidth||e.offsetHeight)}));
  return {
    paras: ps,
    sel: sel && sel.rangeCount ? {collapsed: sel.isCollapsed, len: sel.toString().length, head: sel.toString().slice(0,20), tail: sel.toString().slice(-20), anchorP: idx(sel.anchorNode), anchorOff: sel.anchorOffset, focusP: idx(sel.focusNode), focusOff: sel.focusOffset} : null,
    active: ae ? {tag: ae.tagName, cls: (ae.className||'').toString().slice(0,60), ph: ae.getAttribute('placeholder'), label: ae.getAttribute('aria-label')} : null,
    float,
    wordcount: (document.body.innerText.match(/本章 [\d,]+ 字/)||[null])[0]
  };
})()
