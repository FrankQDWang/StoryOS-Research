(() => {
  if (window.__r04) return 'already';
  window.__r04 = [];
  const orig = window.fetch;
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init && init.method) || (typeof input !== 'string' && input.method) || 'GET';
    const rec = { t: Date.now(), method, url: url.replace(/^https?:\/\/[^/]+/, ''), };
    const interesting = /agent-runs$|conversations|current-chapter|editor-sessions/.test(rec.url);
    if (interesting && init && typeof init.body === 'string') rec.body = init.body.slice(0, 3000);
    try {
      const res = await orig.apply(this, arguments);
      rec.status = res.status; rec.ms = Date.now() - rec.t;
      if (interesting && !/watch$/.test(rec.url)) { try { rec.response = (await res.clone().text()).slice(0, 1500); } catch (e) {} }
      if (interesting) window.__r04.push(rec);
      return res;
    } catch (e) { rec.error = String(e); window.__r04.push(rec); throw e; }
  };
  return 'installed';
})()
