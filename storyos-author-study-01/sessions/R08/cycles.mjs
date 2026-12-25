// Save cycle intervals of one attempt, from the network record of this session.
import fs from 'node:fs';
const nn = process.argv[2];
const r = JSON.parse(fs.readFileSync(`attempts/${nn}.json`, 'utf8'));
const s = r.save_posts.filter((x) => x.status === 200);
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const gaps = (list) => list.slice(1).map((x, i) => Number((x.t_from_first_key_s - list[i].t_from_first_key_s).toFixed(2))).filter((g) => g < 5);
const typing = s.filter((x) => x.t_from_last_key_s <= 0);
const after = s.filter((x) => x.t_from_last_key_s > 0);
const q = (list, a, b) => list.slice(Math.floor(list.length * a), Math.floor(list.length * b));
console.log(nn, 'load', r.load_start, r.load_leave, 'median save interval: first third', med(gaps(q(typing, 0, 0.33))), 'middle', med(gaps(q(typing, 0.33, 0.66))), 'last third', med(gaps(q(typing, 0.66, 1))), 'after typing', med(gaps(after)), `(n=${after.length})`);
