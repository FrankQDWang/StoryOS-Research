(()=>{ if(window.__rec) return 'already';
  window.__rec=[];
  const desc=(n)=>{ const e=n.nodeType===1?n:n.parentElement; if(!e) return '?'; return (e.tagName+(e.getAttribute('role')?'[role='+e.getAttribute('role')+']':'')+(e.className?'.'+String(e.className).slice(0,50):'')); };
  new MutationObserver((ms)=>{ for(const m of ms){ const t=m.target.nodeType===1?m.target:m.target.parentElement; if(!t) continue; const inEd=!!t.closest('[data-manuscript-editor]');
      if(m.type==='childList'){ for(const n of m.addedNodes){ const txt=(n.innerText??n.textContent??'').trim().slice(0,160); window.__rec.push({t:Math.round(performance.now()),k:'add',ed:inEd,where:desc(m.target),node:desc(n),txt}); }
        for(const n of m.removedNodes){ const txt=(n.innerText??n.textContent??'').trim().slice(0,80); window.__rec.push({t:Math.round(performance.now()),k:'rm',ed:inEd,where:desc(m.target),node:desc(n),txt}); } }
      else if(m.type==='characterData'){ window.__rec.push({t:Math.round(performance.now()),k:'text',ed:inEd,where:desc(m.target),txt:(m.target.textContent||'').slice(0,160)}); }
      else if(m.type==='attributes'&&!inEd){ window.__rec.push({t:Math.round(performance.now()),k:'attr',where:desc(m.target),attr:m.attributeName,val:String(t.getAttribute(m.attributeName)).slice(0,80)}); }
  } }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-disabled','disabled','hidden','aria-label','title','data-state']});
  window.__keys=[]; window.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&['z','y','Z','Y'].includes(e.key)) window.__keys.push({t:Math.round(performance.now()),key:(e.shiftKey?'S+':'')+e.key,prevented_at_capture:e.defaultPrevented,target:e.target.tagName+(e.target.className?'.'+String(e.target.className).slice(0,30):'')}); },true);
  return 'rec';
})()
