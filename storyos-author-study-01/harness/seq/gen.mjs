// The seeded generator of the operation sequences of author study 01.
// A sequence is a list of abstract operations. Each operation is independent of the state of the page: it names its
// target with a selector number, and the engine resolves the number against the oracle when it runs the operation.
// So the minimizer can remove an operation and the rest stays valid.
import crypto from 'node:crypto';

export function prng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    weighted(table) {
      const total = table.reduce((sum, [, w]) => sum + w, 0);
      let x = next() * total;
      for (const [value, w] of table) { x -= w; if (x <= 0) return value; }
      return table[table.length - 1][0];
    },
  };
}

// Original synthetic fragments. No text of a real work is here.
const WHO = ['老周', '阿禾', '守灯的人', '船上的少年', '卖盐的女人', '测绘员', '她的弟弟', '送信的邮差', '修表匠', '渡口的哑巴'];
const WHERE = ['在堤岸尽头', '在旧仓库的二楼', '在退潮后的滩涂上', '在挂着铜铃的门廊下', '在没有路牌的岔口', '在漏雨的候船室里', '在灯塔底下的石阶上', '在晒网的空场边'];
const DID = ['数着远处的桅灯', '把一封没有署名的信折了又折', '等一艘迟到了三天的船', '听见有人喊自己的小名', '用粉笔在地上画了一条线', '把怀表贴在耳朵上', '看着雾一寸一寸地退', '把半截蜡烛按灭在碗里', '翻出一张褪色的海图', '替别人守了一夜的炉火'];
const TAIL = ['没有回头', '天就亮了', '谁也没有说话', '风忽然停了', '水面起了一层细纹', '钟敲了四下', '门在身后合上', '雨点落在铁皮上'];

export function sentence(r) {
  return `${r.pick(WHO)}${r.pick(WHERE)}${r.pick(DID)}，${r.pick(TAIL)}。`;
}

export function longText(r, size) {
  let out = '';
  while (out.length < size) out += sentence(r);
  return out.slice(0, size);
}

const PUNCT = ['“你听见了吗？”她问——没有人回答……', '‘别动！’他压低声音：“潮，要来了。”', '《潮汐手册》第三页写着：风力七级；浪高（约）两米。', '「灯」「绳」「盐」——三样东西，一样也不能少！', '她说：“我……我不记得了。”（其实记得）', '——啊？——嗯。——哦……好吧；就这样、就这样。'];
const EMOJI = ['雨停了🌧️🌈', '他比了个👍🏽就走了', '一家人👨‍👩‍👧‍👦站在岸上', '旗子🇨🇳在风里响', '她笑了😀😂🤣然后哭了', '夜里只有🌙和⭐️还有🚢'];
const IME = [['ni', 'h', 'ao', '你好'], ['zh', 'ong', 'w', 'en', '中文'], ['d', 'eng', 't', 'a', '灯塔'], ['ch', 'ao', 'x', 'i', '潮汐'], ['w', 'u', 'g', 'ang', '雾港'], ['y', 'u', 'y', 'e', '雨夜']];
const TITLE = ['潮信', '雾灯', '盐路', '夜航', '旧票', '石阶', '空舱', '回声', '铜铃', '长堤'];

const WEIGHTS = {
  basic: [['type_fast', 4], ['enter', 2], ['backspace', 1.5], ['type_paused', 1], ['reload', 0.6]],
  input: [['type_fast', 3], ['type_paused', 2], ['paste', 2.2], ['punct', 2], ['emoji', 2], ['compose', 2.2],
    ['compose_cancel', 0.6], ['enter', 3], ['backspace', 2], ['backspace_join', 1.6], ['backspace_empty', 1.2],
    ['backspace_first', 1.2], ['select_replace', 2], ['type_during_save', 2], ['reload', 0.6]],
  structure: [['new_chapter', 3], ['switch_chapter', 3], ['type_then_switch', 2.5], ['switch_then_type', 1.5],
    ['rename_chapter', 2], ['delete_chapter', 1.6], ['type_fast', 3], ['enter', 1], ['undo', 1.6], ['reload', 0.6]],
  undo: [['type_fast', 3], ['type_paused', 1.5], ['enter', 2], ['paste', 1], ['backspace', 1.5], ['select_replace', 1],
    ['backspace_join', 1], ['undo', 5.5], ['redo', 3.2], ['new_chapter', 1], ['switch_chapter', 1.5],
    ['rename_chapter', 0.7], ['delete_chapter', 0.7], ['reload', 0.8], ['compose', 0.8]],
  lifecycle: [['type_fast', 3], ['enter', 1], ['reload', 2], ['type_then_reload', 3], ['reopen', 3],
    ['type_then_reopen', 2.2], ['new_chapter', 1], ['switch_chapter', 1], ['undo', 1.2], ['two_tab', 1], ['paste', 0.8]],
  twotab: [['type_fast', 2], ['enter', 2], ['two_tab', 3.5], ['reload', 1], ['switch_chapter', 0.5], ['new_chapter', 0.5]],
  window: [['type_fast', 3], ['enter', 1.5], ['type_paused', 1], ['paste', 1], ['new_chapter', 0.7],
    ['switch_chapter', 0.7], ['type_then_switch', 1], ['type_then_reload', 1], ['backspace', 1], ['punct', 0.6]],
};

export const FAULT_KINDS = ['delay', 'abort', 'status503', 'drop', 'offline'];
export const AI_SCENARIOS = ['ai_type_during', 'ai_accept_after_change', 'ai_reject_undo', 'ai_accept_undo_redo', 'ai_late_switch', 'ai_double_accept', 'ai_reject_fault'];
export const LAG = { delays: [8, 45, 150], lengths: [100, 300, 600], busy: [false, true], leaves: ['reload', 'same', 'fresh'] };
export const SELKEYS = { methods: ['shift_arrows', 'home_shift_end', 'triple_click'], spans: ['within', 'cross'], actions: ['type', 'paste', 'backspace'] };

function makeOp(r, name) {
  const sel = r.int(10000);
  switch (name) {
    case 'type_fast': return { op: name, sel, where: r.weighted([['end', 5], ['mid', 2], ['start', 1]]), body: sentence(r) };
    case 'type_paused': return { op: name, sel, chunks: Array.from({ length: r.range(2, 3) }, () => sentence(r).slice(0, r.range(8, 18))), pause_ms: r.range(650, 1100) };
    case 'paste': return { op: name, sel, size: r.weighted([[1000, 3], [3000, 2], [8000, 1.5]]), multi: r.next() < 0.3, text_seed: r.int(1e9) };
    case 'punct': return { op: name, sel, body: r.pick(PUNCT) };
    case 'emoji': return { op: name, sel, body: r.pick(EMOJI) };
    case 'compose': return { op: name, sel, ime: r.pick(IME), step_ms: r.pick([30, 120, 700]) };
    case 'compose_cancel': return { op: name, sel, ime: r.pick(IME) };
    case 'enter': return { op: name, sel, where: r.weighted([['end', 3], ['mid', 2], ['start', 0.7]]) };
    case 'backspace': return { op: name, sel, n: r.range(1, 9) };
    case 'backspace_join': case 'backspace_empty': case 'backspace_first': return { op: name, sel };
    case 'select_replace': return { op: name, sel, len: r.range(2, 12), body: sentence(r).slice(0, r.range(4, 14)) };
    case 'type_during_save': return { op: name, sel, body: sentence(r), body2: sentence(r), gap_ms: r.pick([255, 270, 300]) };
    case 'new_chapter': return { op: name, via: r.pick(['top', 'menu_below']), title: r.pick(TITLE) };
    case 'switch_chapter': return { op: name, sel };
    case 'type_then_switch': return { op: name, sel, body: sentence(r), gap_ms: r.pick([0, 0, 120, 260]) };
    case 'switch_then_type': return { op: name, sel, body: sentence(r).slice(0, 12) };
    case 'rename_chapter': return { op: name, title: r.pick(TITLE) };
    case 'delete_chapter': return { op: name, sel };
    case 'undo': return { op: name, times: r.weighted([[1, 4], [2, 2.5], [3, 1.5], [5, 0.6]]), gap_ms: r.pick([120, 400, 900]) };
    case 'redo': return { op: name, key: r.pick(['Control+y', 'Control+Shift+z']), times: r.weighted([[1, 4], [2, 2], [3, 1]]), gap_ms: r.pick([120, 400]) };
    case 'reload': return { op: name };
    case 'type_then_reload': return { op: name, sel, body: sentence(r), gap_ms: r.pick([0, 0, 100, 300, 600]) };
    case 'reopen': return { op: name, profile: r.pick(['same', 'same', 'fresh']) };
    case 'type_then_reopen': return { op: name, sel, body: sentence(r), gap_ms: r.pick([0, 150, 400, 900]), profile: r.pick(['same', 'same', 'fresh']) };
    case 'two_tab': return { op: name, sel, same: r.next() < 0.5, concurrent: r.next() < 0.4, body: sentence(r), body2: sentence(r) };
    default: throw new Error(`no operation ${name}`);
  }
}

function fromWeights(r, profile, count) {
  const ops = [];
  for (let i = 0; i < count; i += 1) ops.push(makeOp(r, r.weighted(WEIGHTS[profile])));
  return ops;
}

// An AI scenario is a fixed script with three variants. The variant comes from the seed, so the three sequences of
// one scenario are different.
function aiOps(r, scenario, variant) {
  const setup = [
    { op: 'type_fast', sel: 0, where: 'end', body: sentence(r) + sentence(r) },
    { op: 'enter', sel: 9999, where: 'end' },
    { op: 'type_fast', sel: 9999, where: 'end', body: sentence(r) + sentence(r) },
    { op: 'enter', sel: 9999, where: 'end' },
    { op: 'type_fast', sel: 9999, where: 'end', body: sentence(r) + sentence(r) },
  ];
  const target = [1, 2, 0][variant];
  const request = { op: 'ai_request', target, wait: true };
  switch (scenario) {
    case 'ai_type_during':
      return [...setup, { ...request, wait: false },
        { op: 'ai_type_while_running', para: variant === 1 ? 'target' : 'other', delay_ms: [2500, 5000, 1200][variant], body: sentence(r) },
        { op: 'ai_wait' }, { op: 'ai_accept', click: 'single' }, { op: 'reload' }];
    case 'ai_accept_after_change':
      return [...setup, request,
        variant === 2 ? { op: 'ai_type_in_target', body: sentence(r).slice(0, 10) } : { op: 'ai_edit_other', how: variant === 0 ? 'type' : 'enter_before', body: sentence(r) },
        { op: 'ai_accept', click: 'single' }, { op: 'reload' }];
    case 'ai_reject_undo':
      return [...setup, request, { op: 'ai_reject' }, { op: 'undo', times: 1, gap_ms: 400 },
        ...(variant === 0 ? [{ op: 'ai_accept', click: 'single' }] : variant === 1 ? [{ op: 'ai_reject' }] : [{ op: 'reload' }, { op: 'ai_accept', click: 'single' }]),
        { op: 'reload' }];
    case 'ai_accept_undo_redo':
      return [...setup, request, { op: 'ai_accept', click: 'single' },
        ...(variant === 1 ? [{ op: 'type_fast', sel: 0, where: 'end', body: sentence(r) }, { op: 'undo', times: 1, gap_ms: 400 }] : []),
        { op: 'undo', times: 1, gap_ms: 400 }, { op: 'redo', key: variant === 2 ? 'Control+Shift+z' : 'Control+y', times: 1, gap_ms: 400 },
        { op: 'ai_accept', click: 'single' }, { op: 'reload' }];
    case 'ai_late_switch':
      return [...setup, { op: 'new_chapter', via: 'top', title: r.pick(TITLE) }, { op: 'type_fast', sel: 0, where: 'end', body: sentence(r) },
        { op: 'switch_chapter', sel: 0, to: 'first' }, { ...request, wait: false },
        { op: 'ai_switch_while_running', delay_ms: [300, 3000, 8000][variant], body: sentence(r) },
        { op: 'ai_wait', elsewhere: true }, { op: 'switch_chapter', sel: 0, to: 'first' }, { op: 'ai_accept', click: 'single' }, { op: 'reload' }];
    case 'ai_double_accept':
      return [...setup, request, { op: 'ai_accept', click: ['double', 'triple_fast', 'double_gap'][variant] },
        { op: 'undo', times: 1, gap_ms: 400 }, ...(variant === 0 ? [{ op: 'ai_accept', click: 'double' }] : []), { op: 'reload' }];
    case 'ai_reject_fault':
      return [...setup, request, { op: 'ai_reject', inject: variant === 0 ? 'status503' : 'drop' }, { op: 'reload' }];
    default: throw new Error(`no scenario ${scenario}`);
  }
}

/** The operation list of one seed and profile, with the delay between two typed characters. */
export function generate(seed, profile, count) {
  const plan = generateOps(seed, profile, count);
  if (plan.type_delay_ms === undefined) plan.type_delay_ms = prng(seed * 31 + 7).weighted([[45, 6], [8, 3], [150, 1]]);
  return plan;
}

function generateOps(seed, profile, count) {
  const r = prng(seed * 7919 + 13);
  const n = count ?? r.range(9, 13);
  const three = { op: 'paste', sel: 0, size: 1000, multi: true, text_seed: r.int(1e9) };
  const lag = profile.match(/^lag_d(\d+)_n(\d+)_(solo|busy)_(reload|same|fresh)$/);
  if (lag) {
    return { ops: [{ op: 'lag_run', delay_ms: Number(lag[1]), length: Number(lag[2]), concurrent: lag[3] === 'busy', leave: lag[4], static_ms: 8000, text_seed: r.int(1e9) }], fault: 'none', link: 'none', type_delay_ms: Number(lag[1]) };
  }
  const rapid = profile.match(/^ratelimit_switch_(\d+)ms$/);
  if (rapid) {
    return { ops: [{ op: 'type_fast', sel: 0, where: 'end', body: sentence(r) }, { op: 'new_chapter', via: 'top', title: r.pick(TITLE) }, { op: 'type_fast', sel: 0, where: 'end', body: sentence(r) },
      { op: 'rapid_switches', count: 14, interval_ms: Number(rapid[1]) }, { op: 'type_fast', sel: 0, where: 'end', body: sentence(r) }, { op: 'reload' }], fault: 'none', link: 'none', type_delay_ms: 45, no_pace: true };
  }
  const keys = profile.match(/^selkeys_(shift_arrows|home_shift_end|triple_click|ctrl_a|shift_up_backward|mouse_drag|shift_click)_(within|cross)_(type|paste|backspace|type_two_lines)(_dwell)?$/);
  if (keys) {
    return { ops: [three, { op: 'select_keys', method: keys[1], span: keys[2], action: keys[3], body: sentence(r), dwell_ms: keys[4] ? 3000 : 350 }, { op: 'undo', times: 1, gap_ms: 400 }, { op: 'redo', key: 'Control+Shift+z', times: 1, gap_ms: 400 }, { op: 'reload' }], fault: 'none', link: 'none', type_delay_ms: 45 };
  }
  const split = profile.match(/^enterundo_(mid|start|end)_(first|middle|last)_(plain|typed|redo)$/);
  if (split) {
    const sel = { first: 0, middle: 1, last: 2 }[split[2]];
    const extra = split[3] === 'typed' ? [{ op: 'type_fast', sel: sel + 1, where: 'start', body: sentence(r).slice(0, 10) }, { op: 'undo', times: 2, gap_ms: 400 }]
      : split[3] === 'redo' ? [{ op: 'undo', times: 1, gap_ms: 400 }, { op: 'redo', key: 'Control+y', times: 1, gap_ms: 400 }, { op: 'undo', times: 1, gap_ms: 120 }]
        : [{ op: 'undo', times: 1, gap_ms: 400 }];
    return { ops: [three, { op: 'enter', sel, where: split[1] }, ...extra, { op: 'reload' }], fault: 'none', link: 'none', type_delay_ms: 45 };
  }
  if (AI_SCENARIOS.includes(profile.replace(/_v\d$/, ''))) {
    const [, scenario, variant] = profile.match(/^(.*?)(?:_v(\d))?$/);
    return { ops: aiOps(r, scenario, Number(variant ?? seed % 3)), fault: 'none', link: 'real_model', type_delay_ms: 45 };
  }
  const faultMatch = profile.match(/^fault_(control|delay|abort|status503|drop|offline)$/);
  if (faultMatch) {
    // The control and each fault kind of one seed have the same operations. Only the fault differs.
    const kind = faultMatch[1] === 'control' ? 'none' : faultMatch[1];
    const before = [{ op: 'type_fast', sel: 0, where: 'end', body: sentence(r) }, ...fromWeights(r, 'basic', r.range(1, 2))];
    const inside = fromWeights(r, 'window', r.range(3, 4));
    const after = [{ op: 'type_fast', sel: r.int(10000), where: 'end', body: sentence(r) }, r.pick([{ op: 'reload' }, { op: 'reopen', profile: 'same' }, { op: 'switch_chapter', sel: 1 }])];
    const params = { delay_ms: r.range(3000, 8000), times: r.range(1, 3) };
    return { ops: [...before, { op: 'fault_on', kind, ...params }, ...inside, { op: 'fault_off', kind }, ...after], fault: kind, link: 'none' };
  }
  if (!WEIGHTS[profile]) throw new Error(`no profile ${profile}`);
  const ops = fromWeights(r, profile, n);
  if (r.next() < 0.8) ops.unshift({ op: 'type_fast', sel: 0, where: 'end', body: sentence(r) });
  return { ops, fault: 'none', link: 'none' };
}

/** The default profile of a sequence number. `--profile` replaces it. */
export function planned(id) {
  if (id <= 5) return 'basic';
  if (id <= 30) return 'input';
  if (id <= 50) return 'structure';
  if (id <= 72) return 'undo';
  if (id <= 88) return 'lifecycle';
  if (id <= 96) return 'twotab';
  if (id <= 126) { const kinds = ['control', ...FAULT_KINDS]; return `fault_${kinds[(id - 97) % 6]}`; }
  if (id <= 144) return `${AI_SCENARIOS[Math.floor((id - 127) / 3)]}_v${(id - 127) % 3}`;
  if (id <= 146) return `ai_reject_fault_v${id - 145}`;
  if (id <= 200) {
    // 147 to 173: one author. 174 to 200: another author types at the same time.
    const x = id - 147; const busy = x >= 27; const y = x % 27;
    return `lag_d${LAG.delays[Math.floor(y / 9)]}_n${LAG.lengths[Math.floor(y / 3) % 3]}_${busy ? 'busy' : 'solo'}_${LAG.leaves[y % 3]}`;
  }
  if (id <= 218) { const x = id - 201; return `selkeys_${SELKEYS.methods[Math.floor(x / 6)]}_${SELKEYS.spans[Math.floor(x / 3) % 2]}_${SELKEYS.actions[x % 3]}`; }
  if (id <= 230) {
    const x = id - 219;
    if (x < 9) return `enterundo_${['mid', 'start', 'end'][Math.floor(x / 3)]}_${['first', 'middle', 'last'][x % 3]}_plain`;
    return `enterundo_mid_${['first', 'middle', 'last'][x - 9]}_${['typed', 'redo', 'typed'][x - 9]}`;
  }
  if (id <= 242) {
    // More ways to make a selection over several paragraphs, with three seconds between the selection and the input.
    const x = id - 231;
    return `selkeys_${['ctrl_a', 'shift_up_backward', 'mouse_drag', 'shift_click'][Math.floor(x / 3)]}_cross_${['type', 'type_two_lines', 'paste'][x % 3]}_dwell`;
  }
  if (id <= 245) return ['selkeys_ctrl_a_cross_backspace_dwell', 'selkeys_ctrl_a_cross_paste', 'selkeys_ctrl_a_cross_type'][id - 243];
  if (id <= 248) return `ratelimit_switch_${[1000, 3000, 5500][id - 246]}ms`;
  return ['input', 'structure', 'undo', 'lifecycle'][id % 4];
}

/** The seed of a sequence number. The six fault sequences of one base share a seed, so they share their operations. */
export function plannedSeed(id) {
  if (id >= 97 && id <= 126) return 9700 + Math.floor((id - 97) / 6);
  return id;
}

/** The key that makes two sequences the same: each action with its class of state before it and its class of timing. */
export function signature(records, fault, link, delay) {
  const parts = records.map((rec) => [rec.op, rec.variant ?? '', rec.pre ?? '', rec.timing ?? ''].join('|'));
  const normalized = `${link};${fault};type${delay}ms;${parts.join('>')}`;
  return { key: crypto.createHash('sha1').update(normalized).digest('hex').slice(0, 16), normalized };
}
