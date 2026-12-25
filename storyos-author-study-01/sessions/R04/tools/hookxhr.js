(() => {
  if (window.__r04x) return 'already';
  window.__r04x = [];
  const open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__r = { method: m, url: u, t: Date.now() }; return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) {
    const r = this.__r; if (r) { r.body = typeof b === 'string' ? b.slice(0, 3000) : null;
      this.addEventListener('loadend', () => { r.status = this.status; try { r.response = String(this.responseText).slice(0, 1500); } catch (e) {} window.__r04x.push(r); }); }
    return send.apply(this, arguments);
  };
  const sb = navigator.sendBeacon; 
  return 'installed; fetch native=' + /native code/.test(Function.prototype.toString.call(window.fetch));
})()
