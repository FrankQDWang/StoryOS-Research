// F-09 on main: the new chapter with a first key 150 ms after Enter (a person's speed), and an open from the home page.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder('results/F-09/focus2.jsonl');
const s = await open('F-09', 15);
try {
  for (const [gap, t] of [[150, 1], [150, 2], [150, 3], [100, 1], [100, 2], [100, 3]]) {
    await s.project(`复查F09-新章${gap}-${t}-${Date.now() % 100000}`); await s.clickBody(); await s.ime('驿站的灯火在风里摇晃。', { gap: 120, letter: 40 }); await s.settle();
    await s.page.locator('[data-add-chapter]').click(); await s.page.getByRole('menuitem', { name: /^创建章/ }).click();
    const box = s.page.locator('input[name="chapter-title"]'); await box.waitFor(); await box.fill('第二章');
    await s.page.evaluate(() => { window.__t = {}; addEventListener('keydown', (e) => { if (e.key === 'Enter') window.__t.enter = performance.now(); }, true); document.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-manuscript-editor]')) window.__t.focus = performance.now(); }); });
    const text = 'abcdefghijklmnop'; await s.page.keyboard.press('Enter');
    for (const c of text) { await sleep(gap - 30); await s.page.keyboard.press(c, { delay: 30 }); }
    await s.settle(); const a = await s.read(); const w = await s.page.evaluate(() => Math.round(window.__t.focus - window.__t.enter));
    out.add(`new-chapter-first-key-${gap}ms-after-enter-${t}`, { heading: a.heading, after: a.paras, lost: text.length - a.paras.join('').length, ms_from_enter_to_body_focus: w });
  }
  const title = `复查F09-首页打开-${Date.now() % 100000}`; await s.project(title); await s.clickBody(); await s.ime('驿站的灯火。', { gap: 120, letter: 40 }); await s.settle();
  await s.page.goto('http://127.0.0.1:38100/', { waitUntil: 'load' }); await sleep(600); await s.page.getByText(title).first().click(); await s.ready(); await sleep(1500);
  const b = await s.read(); await s.keys('qwe', 200); await sleep(700); const a = await s.read();
  out.add('open-from-home-then-type', { active_before: b.active, changed: !same(a.paras, b.paras), after: a.paras });
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 500) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
