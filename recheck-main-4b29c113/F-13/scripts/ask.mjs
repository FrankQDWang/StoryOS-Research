// node ask.mjs <session> <label> <message or @button:NAME> [stopAtMs]
import { session } from './lib.mjs';
const [name, label, msg, stopAt] = process.argv.slice(2);
const S = '/tmp/claude-0/s/251886641984/scratchpad/out';
const s = session(name, `${S}/${name}.jsonl`);
const o = { timeout: Number(process.env.T ?? 92000), stopAt: stopAt ? Number(stopAt) : undefined };
if (msg.startsWith('@button:')) await s.ask(label, undefined, { ...o, button: msg.slice(8) }); else await s.ask(label, msg, o);
s.log(`after ${label}`, { state: await s.state(), shot: await s.shot(`after-${label}`) });
