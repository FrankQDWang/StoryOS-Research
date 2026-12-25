(()=>{ if(window.__rl) return 'already'; window.__rl=[]; const of=window.fetch;
 window.fetch=async function(input,init){ const url=(typeof input==='string'?input:input.url); const m=(init&&init.method)||(input&&input.method)||'GET';
   const r=await of.apply(this,arguments);
   if(m!=='GET'||r.status>=400){ const h={}; for(const k of ['retry-after','x-ratelimit-limit','x-ratelimit-remaining','x-ratelimit-reset','ratelimit-limit','ratelimit-remaining','ratelimit-reset','ratelimit-policy']){const v=r.headers.get(k); if(v!==null) h[k]=v;}
     let body=null; if(r.status>=400){ try{ body=(await r.clone().text()).slice(0,300);}catch(e){} }
     window.__rl.push({t:new Date().toISOString().slice(11,23),m,p:url.split('/').slice(5).join('/').slice(0,50),s:r.status,h,body}); }
   return r; };
 return 'installed';})()
