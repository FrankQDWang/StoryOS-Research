// F-12 items 2, 3 and 5: the rewrite of a scene of six paragraphs; the author scrolls away and opens another Chapter in the wait.
import { session, sleep } from './lib.mjs';
const [name, title] = process.argv.slice(2);
const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}.jsonl`);
const FILL = Array.from({ length: 24 }, (_, i) => `船队第${i + 1}天的日志只写了潮位和风向，舵手在旁边画了一道短线，谁也没有问他这道线是什么意思。`);
const SCENE = ['阿沅在仓库门口拦住了老秦。','“账本呢？”她问。','老秦气得满脸通红，像一头被激怒的公牛一样咆哮起来，震得屋顶的灰簌簌往下掉。','“没有账本。”','阿沅的心像被一万根针狠狠扎穿，眼泪像决了堤的洪水一样奔涌而出。','她把钥匙放在箱子上，转身走了。'];
await s.project(title);
await s.cmd('paste', { value: [...FILL, ...SCENE].join('\n') }); await sleep(2500); s.log('seed', { saved: await s.saved(), count: (await s.state()).count });
s.log('tree', { snap: (await s.cmd('snap')).snapshot.split('\n').filter((l) => /button|menuitem/.test(l)).slice(0, 16).map((l) => l.trim()) });
