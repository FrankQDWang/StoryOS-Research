(()=>{const ed=document.querySelector('[data-manuscript-editor]');const sel=window.getSelection();
const ps=ed?[...ed.querySelectorAll('p')].map(p=>p.innerText):null;
const count=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/^本章 \d+ 字/.test(e.textContent)).map(e=>e.textContent);
const alerts=[...document.querySelectorAll('[role=alert],[role=status],[aria-live],[role=dialog],[role=alertdialog]')].filter(e=>!(ed&&e.contains(ed))).map(e=>(e.getAttribute('role')||e.getAttribute('aria-live'))+'|'+e.innerText).filter(t=>/[\u4e00-\u9fff]/.test(t));
const toc=[...document.querySelectorAll('nav[aria-label="稿件目录"] button')].map(b=>b.innerText).filter(Boolean);
return {title:document.querySelector('h2')?.innerText, ps, count, alerts, toc, focusIn: ed?ed.contains(document.activeElement)||ed===document.activeElement:null, selAnchor: sel&&sel.anchorNode? (sel.anchorNode.textContent||'').slice(0,20)+'@'+sel.anchorOffset:null, active:(document.activeElement?document.activeElement.tagName+'.'+(document.activeElement.className||'').toString().slice(0,40):null), vis:document.visibilityState, hasFocus:document.hasFocus()}})()
