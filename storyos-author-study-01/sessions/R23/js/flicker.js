(() => {
  // Records the text length of the editor at each DOM mutation and at each animation frame, to see a flash.
  const pm = document.querySelector('.ProseMirror');
  const F = window.__r23f = { mut: [], frames: [] };
  new MutationObserver(() => F.mut.push([Math.round(performance.now() * 10) / 10, pm.textContent.length, pm.children.length])).observe(pm, { childList: true, subtree: true, characterData: true });
  const tick = () => { const last = F.frames[F.frames.length - 1]; const now = [Math.round(performance.now()), pm.textContent.length, pm.children.length]; if (!last || last[1] !== now[1] || last[2] !== now[2]) F.frames.push(now); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  return 'flicker probe on';
})()
