(() => {
  if (window.__r23) return 'already';
  const L = window.__r23 = [];
  const t = () => Math.round(performance.now());
  window.addEventListener('error', (e) => L.push({ t: t(), k: 'error', msg: e.message, src: (e.filename || '').split('/').pop(), line: e.lineno, col: e.colno, stack: e.error && e.error.stack ? String(e.error.stack).slice(0, 700) : null }), true);
  window.addEventListener('unhandledrejection', (e) => L.push({ t: t(), k: 'unhandledrejection', msg: String((e.reason && e.reason.message) || e.reason) }));
  window.addEventListener('securitypolicyviolation', (e) => L.push({ t: t(), k: 'securitypolicyviolation', violatedDirective: e.violatedDirective, effectiveDirective: e.effectiveDirective, blockedURI: e.blockedURI, sample: e.sample, disposition: e.disposition, src: (e.sourceFile || '').split('/').pop(), line: e.lineNumber }), true);
  for (const k of ['paste', 'copy', 'cut', 'beforeinput', 'input']) {
    window.addEventListener(k, (e) => L.push({ t: t(), k, phase: 'capture', types: e.clipboardData ? [...e.clipboardData.types] : undefined, html: e.clipboardData && k === 'paste' ? e.clipboardData.getData('text/html').slice(0, 1200) : undefined, plain: e.clipboardData && k === 'paste' ? e.clipboardData.getData('text/plain').slice(0, 300) : undefined, inputType: e.inputType }), true);
    window.addEventListener(k, (e) => L.push({ t: t(), k, phase: 'bubble', defaultPrevented: e.defaultPrevented }), false);
  }
  return 'installed';
})()
