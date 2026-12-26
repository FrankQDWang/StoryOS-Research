import { session, sleep } from './lib.mjs';
const [name, title, variant] = process.argv.slice(2);
const S = '/tmp/claude-0/s/251886641984/scratchpad/out';
const s = session(name, `${S}/${name}.jsonl`);
const TEXT = { a: ['林晚推开旧书店的木门，门上的铜铃响了一声。','店里没有人，只有一只灰猫趴在柜台上打盹。','她把湿透的雨伞靠在门边，走向最里面的书架。','书架第三层有一本没有书名的蓝皮册子。','她翻开第一页，上面只写着一行字。'],
  b: ['渡船靠岸的时候，天已经黑透了。','周策背着半袋盐，第一个跳上石阶。','守渡口的老人提着灯，一句话也没有说。','灯光照出石阶上一串新鲜的脚印。','周策把盐袋换到左肩，跟着脚印往村里走。'],
  c: ['档案室的钥匙挂在值班员的腰上。','许棠敲了三下门，里面没有人应。','她蹲下来，从门缝里看见一双没穿鞋的脚。','走廊尽头的灯忽然灭了一盏。','她把手里的登记簿慢慢合上。'] }[variant];
await s.project(title, TEXT);
s.log('empty composer (F-25 item 1)', { panel: (await s.state()).panel, shot: await s.shot('empty-composer') });
await s.typeParas(TEXT);
s.log('typed', { saved: await s.saved(), state: await s.state() });
await s.ask('R1', '请直接在正文里改第三段的一句话，写出这个动作更具体的细节，其他段落不要动。', { timeout: 95000 });
s.log('after R1', { state: await s.state(), shot: await s.shot('after-R1') });
