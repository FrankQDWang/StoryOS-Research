// F-09 on main: real key events (letters) while the caret is not in the manuscript. No model request.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder(`results/F-09/focus-${process.argv[3] ?? 'run'}.jsonl`);
const T = ['驿站的灯火在风里摇晃。', '老马夫把缰绳递给少年。'];
const s = await open('F-09', Number(process.argv[2] ?? 15));
const parts = (process.argv[4] ?? 'a,b').split(',');
let n = 0;
const fresh = async (name) => { n += 1; const title = `复查F09-${name}-${n}-${Date.now() % 100000}`; await s.project(title); await s.clickBody(); await s.ime(T.join('\n'), { gap: 120, letter: 40 }); await s.settle(); return title; };
const places = () => s.page.evaluate(() => ({ composer: [...document.querySelectorAll('textarea,input,[contenteditable=true]')].filter((e) => !e.hasAttribute('data-manuscript-editor')).map((e) => (e.value ?? e.textContent)).filter(Boolean), menus: [...document.querySelectorAll('[role=menu],[role=dialog]')].length }));
const act = async (name, before, { text = 'qwe', shot, ime } = {}) => {
  await before(); const b = await s.read(); if (shot) await s.shot(`${shot}-before`);
  const r0 = s.requests.length;
  if (ime) await s.ime(ime); else await s.keys(text, 200);
  await sleep(700); const a = await s.read(); const p = await places(); if (shot) await s.shot(`${shot}-after`);
  out.add(name, { input: ime ?? text, active_before: b.active, focus_in_body_before: b.focus, active_after: a.active, body_changed: !same(b.paras, a.paras), after: a.paras, other_fields: p.composer, open_menus: p.menus, message: [a.notice, a.announcement, ...a.alerts].filter(Boolean), writes: s.requests.slice(r0).filter((r) => r.method !== 'GET').length });
};
const control = async (name) => { await s.clickBody(0); await s.key('End'); await s.keys('ok', 150); await s.settle(); out.add(name, { after: (await s.read()).paras }); };
try {
  if (parts.includes('a')) {
    for (const t of [1, 2]) {
      await fresh('刷新');
      await act(`reload-then-type-${t}`, async () => { await s.page.reload({ waitUntil: 'load' }); await s.ready(); await sleep(1500); }, { shot: t === 1 ? '1-reload' : undefined });
      await act(`reload-then-ime-${t}`, async () => {}, { ime: '申酉戌亥' });
      await control(`control-click-then-type-${t}`);
    }
    {
      await fresh('重开'); const url = s.page.url();
      await act('reopen-address-then-type', async () => { await s.newContext(); await s.page.goto(url, { waitUntil: 'load' }); await s.ready(); await sleep(1500); });
    }
    { await fresh('首页打开'); const id = s.projectId;
      await act('open-from-home-then-type', async () => { await s.page.goto('http://127.0.0.1:38100/', { waitUntil: 'load' }); await sleep(500); await s.page.locator(`a[href*="${id}"]`).first().click(); await s.ready(); await sleep(1500); }); }
  }
  if (parts.includes('b')) {
    { const title = await fresh('改名');
      await act('rename-then-type', async () => {
        await s.page.getByRole('button', { name: title }).click(); await sleep(300);
        await s.page.getByRole('menuitem', { name: '重命名' }).click(); await sleep(300);
        await s.page.keyboard.press('Control+a'); await s.keys('gaiming', 120); await s.key('Enter'); await sleep(1500);
      }, { shot: '2-rename' }); }
    await fresh('焦点');
    await act('tab-from-body-then-type', async () => { await s.clickBody(1); await s.key('Tab'); });
    await act('tab-from-body-then-space', async () => { await s.clickBody(1); await s.key('Tab'); }, { text: ' ' });
    await s.key('Escape');
    await act('click-chapter-row-then-type', async () => { await s.clickBody(1); await s.page.locator('button[data-chapter-title]').first().click(); await sleep(500); });
    await act('click-count-then-type', async () => { await s.clickBody(1); await s.page.locator('[data-manuscript-statistics] span').first().click(); await sleep(300); });
    await act('click-assistant-blank-then-type', async () => { await s.clickBody(1); await s.page.mouse.click(1250, 400); await sleep(300); });
    await act('click-contents-blank-then-type', async () => { await s.clickBody(1); await s.page.mouse.click(120, 500); await sleep(300); });
    await control('control-click-then-type-b');
  }
  if (parts.includes('c')) {
    for (const [name, delay, slow] of [['new-chapter-40ms', 40, 0], ['new-chapter-150ms-1', 150, 0], ['new-chapter-150ms-2', 150, 0], ['new-chapter-150ms-create-slow-2s', 150, 2000]]) {
      await fresh('新章');
      if (slow) await s.page.route('**/api/**', async (route) => { if (route.request().method() === 'POST' && /chapters$/.test(new URL(route.request().url()).pathname)) await sleep(slow); await route.fallback(); });
      await s.page.locator('[data-add-chapter]').click(); await s.page.getByRole('menuitem', { name: /^创建章/ }).click();
      await s.page.locator('input[name="chapter-title"]').waitFor(); await s.page.locator('input[name="chapter-title"]').fill('第二章');
      const text = 'abcdefghijklmnopqrstuvwxyz'; await s.page.keyboard.press('Enter');
      const t0 = Date.now(); let shown;
      for (const c of text) { await s.page.keyboard.press(c, { delay: Math.min(delay / 2, 30) }); await sleep(delay - Math.min(delay / 2, 30)); if (slow && !shown && Date.now() - t0 > 1000) { shown = await s.read(); await s.shot('3-new-chapter-slow-while-waiting'); } }
      await s.settle(); const a = await s.read();
      out.add(name, { typed: text, heading: a.heading, after: a.paras, lost: text.length - a.paras.join('').length, active: a.active, while_waiting: shown && { heading: shown.heading, active: shown.active, message: [shown.notice, shown.announcement, ...shown.alerts].filter(Boolean) }, create_requests: s.requests.filter((r) => r.method === 'POST').slice(-6).map((r) => r.path.replace(/[0-9a-f-]{36}/g, ':id')) });
      if (slow) await s.page.unroute('**/api/**');
    }
  }
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 500) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
