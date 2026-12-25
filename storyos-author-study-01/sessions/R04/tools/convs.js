(async () => {
  const j = async (u) => (await fetch(u)).json();
  const list = await j('/api/v1/projects');
  const projects = (list.projects || []).filter((p) => (p.title || p.name || '').startsWith('复现R04-'));
  const out = [];
  for (const p of projects) {
    const pid = p.project_scope.project_id;
    const cs = await j(`/api/v1/projects/${pid}/conversations`);
    for (const c of cs.conversations || []) {
      const d = await j(`/api/v1/projects/${pid}/conversations/${c.conversation_id}`);
      for (const r of d.runs || []) {
        const { run_id, author_message, chapter_id, status, created_at, ended_at, decision, results, timeline, unknown_create_successor, conversation_id, ...rest } = r;
        out.push({ project: p.title || p.name, conv: c.conversation_id.slice(-4), run: run_id.slice(-4), msg: (author_message || '').slice(0, 14), chapter: (chapter_id || '').slice(-4), status, created_at, ended_at,
          decision_kind: decision && decision.kind, continuation: decision && decision.continuation, successor: unknown_create_successor, results: (results || []).map((x) => x.kind), timeline: (timeline || []).map((x) => x.kind), other_keys: Object.keys(rest), decision_keys: decision ? Object.keys(decision) : null });
      }
    }
  }
  return JSON.stringify({ list_keys: Object.keys(list), first: projects[0] ? Object.keys(projects[0]) : null, out });
})()
