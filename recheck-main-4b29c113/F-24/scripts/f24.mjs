// F-24 and the wait of F-18: one heavy request, 停止 at a given time, reload, look at the panel.
import { session, sleep } from './lib.mjs';
const [name, title, stopAt] = process.argv.slice(2);
const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}.jsonl`);
const SEED = ['林晚照在腊月二十三那天回到青石镇，带着一只磨破了角的皮箱和一封没有拆开的信。镇口的老槐树还在，树下修表的周伯却不在了，摊位上压着一块写着“暂停营业”的木牌。','她记得周伯左手只有四根手指，修表时却比谁都稳。十二年前她离开的那个早晨，周伯把一只走得很准的怀表塞进她手里，说：“表不会骗人，人会。”','如今那只怀表停在三点十七分，无论怎么上弦都不肯再走。林晚照站在摊位前，听见身后有人喊她的小名。她回过头，看见陈守义撑着一把黑伞站在雪里，右腿微微有些跛。','“你不该回来的。”陈守义说，“周伯上个月就走了，走之前把铺子留给了你。”','林晚照没有说话。她低头看了一眼手里的信，信封上的字迹是周伯的，邮戳却是三天前的。'];
await s.project(title);
await s.cmd('paste', { value: SEED.join('\n') }); await sleep(1500); s.log('seed', { saved: await s.saved(), count: (await s.state()).count });
await sleep(1500);
await s.ask('H1', '把第一章整章重写并扩写到两千字左右，加强雪天的氛围和两人之间的张力，直接改到正文里。', { timeout: Number(stopAt) + 25000, stopAt: Number(stopAt) });
const x = await s.state(); s.log('after 停止', { conversation: x.panel.conversation, buttons: x.panel.buttons, count: x.count, shot: await s.shot('f24-after-stop') });
await s.cmd('reload'); await sleep(5000); const y = await s.state(); s.log('after the reload', { conversation: y.panel.conversation, buttons: y.panel.buttons, count: y.count, shot: await s.shot('f24-after-reload') });
