(()=>{const a=document.activeElement; const d=window.__d||((x)=>x&&x.tagName);
 const sel=getSelection(); const an=sel&&sel.anchorNode; const anEl=an&&(an.nodeType===1?an:an.parentElement);
 const ce=document.querySelector('[contenteditable="true"]');
 return {active:d(a), activeValue:a&&a.value!==undefined?a.value:undefined, selIn: anEl? (anEl.closest('[contenteditable="true"]')?'editor':d(anEl)) : null,
  editorText: ce?ce.innerText.slice(0,80):null, editorLen: ce?ce.innerText.replace(/\s/g,'').length:null,
  count:(document.body.innerText.match(/本章 [\d,]+ 字/)||[])[0], h2:(document.querySelector('h2')||{}).innerText,
  log:(window.__fl||[]).slice(-40)};})()
