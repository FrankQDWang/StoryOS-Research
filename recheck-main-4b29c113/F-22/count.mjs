// F-22 on main: what "本章 N 字" counts. Text goes in with the simulated input method, Enter with a key event.
import { open, recorder, sleep, chars } from '../_lib-group2.mjs';
const out = recorder('results/F-22/count.jsonl');
const s = await open('F-22', Number(process.argv[2] ?? 18));
const say = async (name) => { await sleep(500); const st = await s.read(); const n = chars(st.paras); const shown = Number((st.count ?? '').replace(/\D/g, '')); out.add(name, { paragraphs: st.paras.length, characters: n, shown: st.count, difference: shown - n, equals_characters_plus_separators: shown === n + st.paras.length - 1 }); return st; };
const float = () => s.page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /^\s*\d+ 字\s*$/.test(e.textContent)).map((e) => e.textContent.trim()));
try {
  for (const t of [1, 2, 3]) {
    await s.project(`复查F22-字数-${t}-${Date.now() % 100000}`); await s.clickBody();
    await s.ime('今天下雪了，渡口很安静。'); await say(`try${t}-one-paragraph`);
    await s.key('Enter'); await s.ime('第二段开始，她没有回头。'); await say(`try${t}-two-paragraphs-of-12`);
    if (t === 1) await s.shot('1-two-paragraphs-of-12-show-25');
    await s.key('Enter'); await say(`try${t}-plus-empty-paragraph`);
    await s.key('Backspace'); await say(`try${t}-backspace-1`);
    await s.key('Backspace'); await say(`try${t}-backspace-2`);
  }
  await s.key('Control+Home'); await s.key('Control+Shift+End'); await sleep(500);
  out.add('selection-float-two-paragraphs', { selected: (await s.read()).selection, numbers: await float() }); await s.shot('2-selection-float');
  await s.key('Control+Home'); await s.page.locator('[data-manuscript-editor] > *').first().hover(); await sleep(400);
  const buttons = await s.page.evaluate(() => [...document.querySelectorAll('.editor-panel button, [data-paragraph-menu], [data-block-menu]')].filter((b) => b.offsetParent).map((b) => b.getAttribute('aria-label') ?? b.textContent));
  out.add('visible-buttons-at-paragraph', { buttons });
  const menu = s.page.getByRole('button', { name: /段落/ }).first();
  if (await menu.count()) { await menu.click(); await sleep(400); out.add('paragraph-menu', { text: await s.page.evaluate(() => [...document.querySelectorAll('[role=menu],[role=dialog]')].map((e) => e.innerText)) }); await s.shot('3-paragraph-menu'); }
  // A help text for the count: hover on it.
  await s.key('Escape'); await s.page.locator('[data-manuscript-statistics]').hover(); await sleep(800);
  out.add('count-hover', { html: await s.page.evaluate(() => document.querySelector('[data-manuscript-statistics]').outerHTML.slice(0, 500)), tooltips: await s.page.evaluate(() => [...document.querySelectorAll('[role=tooltip]')].map((e) => e.textContent)) });
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
