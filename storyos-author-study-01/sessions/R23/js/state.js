(() => {
  const pm = document.querySelector('.ProseMirror');
  const s = getSelection();
  const d = (n) => n ? (n.nodeType === 3 ? '#text"' + n.textContent.slice(0, 16) + '"' : n.nodeName + (n.className ? '.' + String(n.className).split(' ')[1] : '')) : null;
  return {
    paras: pm ? [...pm.children].map((c) => c.tagName + (c.getAttribute('data-paragraph-first-line') ? '[' + c.getAttribute('data-paragraph-first-line') + ']' : '') + ':' + c.innerText.replace(/\n$/, '')) : null,
    innerHTML: pm ? pm.innerHTML.replace(/ data-id="[^"]+"/g, '').slice(0, 900) : null,
    count: (document.body.innerText.match(/本章 [\d,]+ 字/) || [null])[0],
    sel: { anchor: d(s.anchorNode), aOff: s.anchorOffset, focus: d(s.focusNode), fOff: s.focusOffset, collapsed: s.isCollapsed, text: s.toString().slice(0, 60) },
    active: document.activeElement ? document.activeElement.tagName + '.' + String(document.activeElement.className).slice(0, 40) : null,
    announce: [...document.querySelectorAll('.editor-announcement,[role=alert]')].map((e) => e.innerText).filter(Boolean),
    log: window.__r23 ? window.__r23.splice(0) : 'no-logger',
  };
})()
