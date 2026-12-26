import { session } from './lib.mjs';
const [name] = process.argv.slice(2); const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}.jsonl`);
await s.ask('H4', undefined, { button: '重新生成', timeout: 300000, shotAt: [30000, 60000, 90000] });
const x = await s.state(); s.log('after H4', { conversation: x.panel.conversation, buttons: x.panel.buttons, count: x.count, candidates: x.candidates.length, shot: await s.shot('f18-heavy-done') });
