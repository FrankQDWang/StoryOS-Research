(async () => {
  const j = async (u) => (await fetch(u)).json();
  const pid = location.pathname.split('/')[2];
  const panel = document.querySelector('[aria-label="写作助手对话"]');
  const t0 = performance.now();
  const log = []; let last = ''; let domDone = null; let domReply = null;
  const cs = await j(`/api/v1/projects/${pid}/conversations`);
  const conv = cs.conversations.sort((a, b) => (a.newest_run_created_at < b.newest_run_created_at ? 1 : -1))[0];
  const d = await j(`/api/v1/projects/${pid}/conversations/${conv.conversation_id}`);
  const run = d.runs[d.runs.length - 1];
  let doneAt = null;
  while (performance.now() - t0 < 120000) {
    const r = await j(`/api/v1/projects/${pid}/agent-runs/${run.run_id}`);
    const rr = r.run || r;
    const key = JSON.stringify([rr.status, rr.decision && rr.decision.kind, rr.decision && rr.decision.continuation && rr.decision.continuation.kind, rr.ended_at || null, (rr.results || []).length]);
    const now = Math.round(performance.now() - t0);
    if (key !== last) { last = key; log.push({ t: now, key, top: Object.keys(r).slice(0, 12) }); }
    if (domReply === null && !panel.innerText.includes('正在处理')) domReply = now;
    if (domDone === null && [...panel.querySelectorAll('button')].some((b) => (b.getAttribute('aria-label') || b.innerText).trim() === '重新生成')) domDone = now;
    if (rr.status !== 'running' && rr.status !== 'queued' && rr.status !== 'pending' && rr.ended_at && doneAt === null) doneAt = now;
    if (doneAt !== null && now - doneAt > 1500) break;
    await new Promise((res) => setTimeout(res, 15));
  }
  return JSON.stringify({ run: run.run_id.slice(-4), status0: run.status, log, domReply, domDone });
})()
