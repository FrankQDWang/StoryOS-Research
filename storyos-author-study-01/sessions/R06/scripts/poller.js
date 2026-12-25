(() => {
  if (window.__r06 && window.__r06.timer) clearInterval(window.__r06.timer);
  const st = { log: [], last: '', keys: [], timer: null, t0: Date.now() };
  const RE = /保存|需要处理|已|失败|重试|同步|离线|稍后|未|错误|无法|等待|连接|恢复/g;
  const sample = () => {
    const ed = document.querySelector('[contenteditable="true"]');
    const small = document.querySelector('small[data-save-state]');
    const notice = document.querySelector('.manuscript-notice');
    const status = document.querySelector('.editor-status');
    const edText = ed ? ed.innerText : '';
    let outside = document.body.innerText;
    if (edText && outside.includes(edText)) outside = outside.replace(edText, '');
    const hits = [...new Set(outside.match(RE) || [])].join(',');
    const RT = new RegExp(RE.source);
    const lines = outside.split('\n').filter(l => RT.test(l)).map(l => l.slice(0, 80));
    return {
      saveState: small ? small.getAttribute('data-save-state') : null,
      unsettled: small ? small.getAttribute('data-unsettled-intent-count') : null,
      failure: small ? small.getAttribute('data-editor-failure') : null,
      smallText: small ? small.innerText : null,
      smallW: small ? Math.round(small.getBoundingClientRect().width) : null,
      statusText: status ? status.innerText : null,
      notice: notice ? notice.innerText : null,
      hits, lines: lines.join(' | '),
      pseudo: (() => { const out = []; const panel = document.querySelector('.editor-panel'); if (!panel) return ''; for (const e of panel.querySelectorAll('*')) { if (ed && ed.contains(e) && e !== ed) continue; for (const ps of ['::before', '::after']) { const c = getComputedStyle(e, ps).content; if (c && c !== 'none' && c !== 'normal' && c !== '""' && /[\u4e00-\u9fff]/.test(c)) out.push(e.tagName + '.' + (e.className || '') + ps + '=' + c); } } return out.join(' | '); })(),
      edLen: edText.replace(/\s/g, '').length,
      dialogs: [...document.querySelectorAll('[role=dialog],[role=alertdialog],[role=alert],[role=status],[role=menu],[role=tooltip],[aria-live]')].filter(e => !(ed && e.contains(ed))).map(e => (e.getAttribute('role') || 'live') + ':' + e.innerText.slice(0, 80)).join(' || '),
    };
  };
  const tick = () => {
    let s; try { s = sample(); } catch (e) { s = { err: String(e) }; }
    const { edLen, ...cmp } = s;
    const key = JSON.stringify(cmp);
    if (key !== st.last) { st.last = key; st.log.push({ t: Date.now(), ...s }); }
  };
  st.timer = setInterval(tick, 50);
  new MutationObserver(tick).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  document.addEventListener('keydown', (e) => { st.keys.push([Date.now(), e.key, e.defaultPrevented]); }, true);
  document.addEventListener('beforeinput', (e) => { st.keys.push([Date.now(), 'input:' + e.inputType]); }, true);
  tick();
  window.__r06 = st;
  return 'installed';
})()
