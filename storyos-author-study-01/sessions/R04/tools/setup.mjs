// Makes a new project with a new chapter and sends one message. usage: node setup.mjs <label> [msg1]
import { send, cmd, sleep } from './lib.mjs';
const [label, msg1] = process.argv.slice(2);
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', quiet: true });
await sleep(300);
await cmd('type', { value: '渡口', quiet: true });
await cmd('press', { key: 'Enter', quiet: true, note: `${label}：新建空章“渡口”` });
await sleep(1200);
if (msg1) { const m = await send(`${label}-msg1`, msg1); console.log(JSON.stringify({ rejected: m.rejected, first_reply_ms: m.first_reply_ms, done_ms: m.done_ms })); }
