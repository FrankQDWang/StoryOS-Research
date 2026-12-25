(()=>{window.__log=[];const t0=performance.now();const L=(k,d)=>window.__log.push([Math.round(performance.now()-t0),k,d]);
const inEd=()=>{const ed=document.querySelector('[data-manuscript-editor]');return !!(ed&&(ed===document.activeElement||ed.contains(document.activeElement)))};
document.addEventListener('keydown',e=>L('key',e.key+(inEd()?'':' (焦点不在正文:'+document.activeElement.tagName+')')),true);
document.addEventListener('focusout',e=>L('focusout',e.target.tagName+'.'+String(e.target.className).slice(0,20)),true);
document.addEventListener('focusin',e=>L('focusin',e.target.tagName+'.'+String(e.target.className).slice(0,20)),true);
let last=document.querySelector('[data-manuscript-editor]');
new MutationObserver(()=>{const ed=document.querySelector('[data-manuscript-editor]');if(ed!==last){L('editor-node-replaced',ed?'new':'gone');last=ed}}).observe(document.body,{childList:true,subtree:true});
return 'probe installed'})()
