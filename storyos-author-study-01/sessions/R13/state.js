(()=>{
  const ed=document.querySelector('[data-manuscript-editor]');
  const paras=ed?[...ed.querySelectorAll('p')].map(p=>p.innerText.replace(/\n$/,'')):null;
  const toc=[...document.querySelectorAll('nav[aria-label="稿件目录"] button')].map(b=>b.innerText||b.getAttribute('aria-label')).filter(t=>t&&!/菜单|折叠|展开/.test(t));
  const h=document.querySelector('main h2');
  const live=[...document.querySelectorAll('[role=alert],[role=status],[aria-live],[role=dialog],[role=alertdialog]')].map(e=>(e.getAttribute('role')||'live')+':'+e.innerText.trim()).filter(t=>!/:$/.test(t)&&t.length<200&&!/稿件|本章/.test(t));
  const count=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&/本章\s*\d+\s*字/.test(e.innerText||'')).map(e=>e.innerText)[0];
  const a=document.activeElement;
  return {heading:h&&h.innerText,paras,toc,count,live,active:a&&(a.tagName+(a.hasAttribute('data-manuscript-editor')?'[editor]':'')),url:location.pathname.slice(-12)};
})()
