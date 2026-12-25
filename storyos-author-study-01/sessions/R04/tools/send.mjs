import { send, cmd } from './lib.mjs';
const [label, text, how] = process.argv.slice(2);
const out = await send(label, text, { how });
const shot = await cmd('shot', { name: label.replace(/\s+/g, '_'), note: `${label}：发送后的画面` });
const { final, reject_state, ...brief } = out;
console.log(JSON.stringify({ ...brief, shot: shot.screenshot, box_after: final?.box, buttons: final?.buttons, alerts: final?.alerts, panel_tail: final?.panel?.slice(-260) }, null, 1));
