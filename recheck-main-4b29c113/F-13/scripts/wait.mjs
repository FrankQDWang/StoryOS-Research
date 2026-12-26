import fs from 'node:fs';
import { session } from './lib.mjs';
const [name, label] = process.argv.slice(2);
const f = `/tmp/claude-0/s/251886641984/scratchpad/out/${name}.jsonl`;
const s = session(name, f); const t0 = Number(fs.readFileSync(`${f}.${label}.t0`, 'utf8'));
await s.wait(label, t0, { timeout: Number(process.env.T ?? 88000) });
s.log(`after ${label}`, { state: await s.state(), shot: await s.shot(`after-${label}`) });
