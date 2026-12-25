(()=>{
  const toc=[...document.querySelectorAll('nav[aria-label="稿件目录"] li')].filter(li=>!li.querySelector('li')).map(li=>li.innerText.trim().split('\n')[0]);
  const vols=[...document.querySelectorAll('nav[aria-label="稿件目录"] > ul > li')].map(li=>li.innerText.trim().split('\n')[0]);
  const eds=[...document.querySelectorAll('[data-manuscript-editor]')].map(e=>[...e.querySelectorAll('p')].map(p=>p.innerText.replace(/\n$/,'')));
  const h=document.querySelector('main h2')?.innerText;
  const count=[...document.querySelectorAll('main *')].filter(e=>e.children.length===0&&/本章\s*\d+\s*字/.test(e.innerText||'')).map(e=>e.innerText)[0];
  const live=[...document.querySelectorAll('[role=status],[role=alert],[aria-live],[class*=toast],[class*=Toast],[class*=snack],[class*=notice],[class*=banner],[role=dialog],[role=alertdialog]')].filter(e=>!e.querySelector('nav')&&(e.innerText||'').trim()).map(e=>(e.getAttribute('role')||e.getAttribute('aria-live')||e.className)+':'+(e.innerText||'').slice(0,120));
  const a=document.activeElement;
  return {vols,toc,h,eds,count,live,focus:a?(a.tagName+(a.getAttribute('aria-label')?'['+a.getAttribute('aria-label')+']':'')+(a.className?'.'+String(a.className).slice(0,40):'')):null,url:location.pathname.slice(-20)};
})()
