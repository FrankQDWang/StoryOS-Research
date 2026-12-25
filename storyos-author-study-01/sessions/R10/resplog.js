(() => {
  if (window.__rlog) return 'already';
  window.__rlog = [];
  for (const m of ['json', 'text']) {
    const orig = Response.prototype[m];
    Response.prototype[m] = async function () {
      const out = await orig.apply(this, arguments);
      try {
        const url = this.url.replace(location.origin, '');
        if (/author-edit|anti-forgery|assist|conversation|turn|message/.test(url)) {
          window.__rlog.push({ ts: new Date().toISOString(), url: url.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, m => m.slice(-6)), status: this.status, body: (typeof out === 'string' ? out : JSON.stringify(out)).slice(0, 900) });
          if (window.__rlog.length > 300) window.__rlog.splice(0, 150);
        }
      } catch {}
      return out;
    };
  }
  return 'installed';
})()
