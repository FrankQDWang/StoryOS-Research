import fs from 'node:fs';
// Prints the save timeline of one attempt in 5-second buckets, and each non-200 response.
const id = process.argv[2];
const r = JSON.parse(fs.readFileSync(new URL(`attempts/${id}.json`, import.meta.url), 'utf8'));
const t0 = Date.parse(r.t_input_start), t1 = Date.parse(r.t_close) + 1500;
const net = fs.readFileSync(new URL('net.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  .filter((n) => Date.parse(n.ts) >= t0 - 500 && Date.parse(n.ts) <= t1 && n.path);
const buckets = {};
let challenges = 0;
for (const n of net) {
  const s = Math.floor((Date.parse(n.ts) - t0) / 5000) * 5;
  buckets[s] ??= { ch: 0, ok: 0 };
  if (n.path.endsWith('anti-forgery-challenges')) { challenges += 1; if (n.status === 200) buckets[s].ch += 1; }
  if (n.path.includes('author-edits') && n.status === 200) buckets[s].ok += 1;
  if (n.status !== 200) console.log(`+${((Date.parse(n.ts) - t0) / 1000).toFixed(1)}s`, n.status ?? n.failure, n.method, n.path.replace(/[0-9a-f-]{36}/g, ':id'), `(challenge #${challenges})`);
}
console.log('5s buckets (start: challenges ok / saves ok):', Object.entries(buckets).map(([s, b]) => `${s}:${b.ch}/${b.ok}`).join(' '));
