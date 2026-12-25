(()=>{ if(window.__fl) return 'already';
 const d=(a)=>!a?null:(a.tagName+(a.getAttribute('aria-label')?'['+a.getAttribute('aria-label')+']':'')+(a.isContentEditable?'[CE]':'')+(a.className&&typeof a.className==='string'?'.'+a.className.split(' ')[0]:''));
 window.__fl=[]; window.__d=d;
 const t=()=>Math.round(performance.now());
 document.addEventListener('focusin',e=>__fl.push([t(),'focusin',d(e.target)]),true);
 document.addEventListener('focusout',e=>__fl.push([t(),'focusout',d(e.target),'->',d(e.relatedTarget)]),true);
 document.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key==='Escape'||e.key==='Tab') __fl.push([t(),'key',e.key,d(e.target)]);},true);
 let last=null;
 document.addEventListener('beforeinput',e=>{ const k=d(e.target); if(last&&last[2]===k&&last[1]==='input'){last[3]++;last[4]=t();} else {last=[t(),'input',k,1,t()]; __fl.push(last);} },true);
 return 'installed';})()
