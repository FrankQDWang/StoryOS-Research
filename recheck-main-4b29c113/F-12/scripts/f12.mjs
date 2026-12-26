// F-12: input in a paragraph with an open candidate, input in the candidate, input in another paragraph.
import fs from 'node:fs';
import { session, sleep } from './lib.mjs';
const [name] = process.argv.slice(2);
const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}-f12.jsonl`);
const net = () => fs.readFileSync(`/home/user/storyos-recheck/sessions/${name}/net.jsonl`, 'utf8').split('\n').filter((l) => l.includes('author-edits') || l.includes('"POST"') && !l.includes('anti-forgery')).length;
const brief = async () => { const x = await s.state(); return { paras: x.paras, count: x.count, notice: x.notice, active: x.active, posts: net() }; };
const start = await s.state(); const cand = start.paras.findIndex((p) => p.startsWith('[')); const target = start.paras[cand - 1]; const candText = start.candidates[0].split(' | ')[0]; const other = start.paras[1];
s.log('start', await brief());
await s.cmd('click', { text: target, exact: true }); await s.cmd('press', { key: 'End' });
await s.cmd('type', { value: '，手有点抖', delay: 200 }); await sleep(1200); s.log('typed 5 characters in the paragraph with the candidate', { ...(await brief()), shot: await s.shot('f12-type-in-held-paragraph') });
await s.cmd('press', { key: 'Backspace' }); await sleep(500); s.log('Backspace', await brief());
await s.cmd('press', { key: 'Enter' }); await sleep(500); s.log('Enter', await brief());
await s.cmd('paste', { value: '粘贴的一句。' }); await sleep(800); s.log('paste', await brief());
await s.cmd('ime', { value: '忽然停下', delay: 300, letter: 80 }); await sleep(1200); s.log('ime composition', await brief());
await s.cmd('click', { text: other, exact: true }); await s.cmd('press', { key: 'End' });
await s.cmd('type', { value: '外面起风了。', delay: 200 }); await sleep(1500); await s.saved(); s.log('control: typed in a paragraph with no candidate', await brief());
await s.cmd('click', { text: candText, exact: true }); await s.cmd('press', { key: 'End' });
await s.cmd('type', { value: '加两字', delay: 200 }); await sleep(2000); s.log('typed in the candidate text', { ...(await brief()), shot: await s.shot('f12-type-in-candidate') });
