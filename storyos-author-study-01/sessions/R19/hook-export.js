(()=>{ if(window.__exports) return 'already';
  window.__exports=[];
  const orig=URL.createObjectURL.bind(URL);
  URL.createObjectURL=(b)=>{ try{ if(b instanceof Blob) b.text().then(t=>window.__exports.push({kind:'blob',type:b.type,size:b.size,text:t,at:Date.now()})); }catch(e){} return orig(b); };
  const oc=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){ window.__exports.push({kind:'anchor',href:String(this.href).slice(0,200),download:this.download,at:Date.now()}); return oc.call(this); };
  return 'hooked';
})()
