(() => {
  if (window.__flog) return 'already';
  window.__flog = [];
  const orig = window.fetch;
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init && init.method) || (typeof input !== 'string' && input.method) || 'GET';
    let reqBody = null;
    try { if (init && typeof init.body === 'string') reqBody = init.body.slice(0, 600); } catch {}
    const entry = { ts: new Date().toISOString(), method, url: url.replace(/^https?:\/\/[^/]+/, ''), reqBody };
    window.__flog.push(entry);
    if (window.__flog.length > 400) window.__flog.splice(0, 100);
    try {
      const res = await orig.apply(this, arguments);
      entry.status = res.status;
      try { entry.body = (await res.clone().text()).slice(0, 600); } catch (e) { entry.body = 'unreadable ' + e; }
      return res;
    } catch (e) { entry.error = String(e); throw e; }
  };
  return 'installed';
})()
