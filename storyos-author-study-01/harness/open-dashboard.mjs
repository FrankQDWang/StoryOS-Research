#!/usr/bin/env node
// Opens dashboard/index.html from file:// in headless Chromium and checks that it works offline.
//
//   node harness/open-dashboard.mjs                         the checks; one line of JSON; exit 0 when each passes
//   node harness/open-dashboard.mjs --shot <png> [--width 1440] [--theme dark]   also saves a full-page screenshot
//   node harness/open-dashboard.mjs --file <index.html>     checks a different file
//
// The checks: no console error, no request to a scheme other than file, window.STUDY_DATA is there and its count of
// instances equals the count at the top of the page, a click on a filter changes the length of a list, and one
// evidence link or more goes to a file that is on the disk.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const file = path.resolve(option('--file', path.join(here, '..', 'dashboard', 'index.html')));
const shot = option('--shot', null);
const width = Number(option('--width', 1440));
const theme = option('--theme', 'light');

const out = { ok: false, file, checks: {}, errors: [] };
const fail = (message) => { out.errors.push(message); };

let browser;
try {
  if (!fs.existsSync(file)) throw new Error(`the page is not there: ${file}`);
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'zh-CN', colorScheme: theme === 'dark' ? 'dark' : 'light' });
  const page = await context.newPage();
  const consoleErrors = [];
  const foreign = [];
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 200)); });
  page.on('pageerror', (error) => consoleErrors.push(String(error).slice(0, 200)));
  page.on('request', (request) => {
    const scheme = request.url().split(':', 1)[0];
    if (!['file', 'data', 'blob', 'about'].includes(scheme)) foreign.push(request.url().slice(0, 120));
  });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });

  // 1. The embedded data and the count at the top of the page.
  const top = await page.evaluate(() => {
    const data = window.STUDY_DATA;
    if (!data) return null;
    const cell = document.querySelector('#cov-instances-value');
    const coverage = (data.coverage || []).find((c) => c.key === 'instances');
    return {
      shown: cell ? Number(cell.textContent.trim()) : null,
      coverage: coverage ? coverage.value : null,
      summary: data.summary && data.summary.instances ? data.summary.instances.total : null,
      done: (data.instances || []).filter((i) => i.status === 'done').length,
      listed: (data.instances || []).length,
      state: (document.querySelector('#study-state') || {}).dataset ? document.querySelector('#study-state').dataset.state : null,
    };
  });
  out.checks.study_data = Boolean(top);
  if (!top) fail('window.STUDY_DATA is not there');
  else {
    out.instances = top.summary;
    out.instances_listed = top.listed;
    out.state = top.state;
    out.checks.instances_match = top.shown === top.summary && top.coverage === top.summary && top.done === top.summary;
    if (!out.checks.instances_match) fail(`instances differ: page ${top.shown}, coverage ${top.coverage}, summary ${top.summary}, done ${top.done}`);
  }

  // 2. A click on a filter changes the length of a list.
  const count = () => page.evaluate(() => Number(document.querySelector('#instance-list').dataset.count));
  const before = await count();
  const chip = await page.evaluate(() => {
    const data = window.STUDY_DATA;
    const sizes = {};
    data.instances.forEach((i) => { sizes[i.group] = (sizes[i.group] || 0) + 1; });
    const group = Object.keys(sizes).find((g) => sizes[g] > 0 && sizes[g] < data.instances.length);
    return group || null;
  });
  if (chip) {
    await page.click(`[data-filter-group="${chip}"]`);
    const after = await count();
    const rows = await page.evaluate(() => document.querySelectorAll('#instance-list [data-inst]').length);
    out.checks.filter_changes_list = after !== before && after === rows && after > 0;
    out.filter = { group: chip, before, after };
    if (!out.checks.filter_changes_list) fail(`the filter did not change the list: ${before} -> ${after} (${rows} rows)`);
    await page.click(`[data-filter-group="${chip}"]`);
    if ((await count()) !== before) fail('the list did not come back after the filter was cleared');
  } else {
    out.checks.filter_changes_list = false;
    fail('there is no group that a filter can separate');
  }

  // 3. One evidence link or more goes to a file on the disk. Each link must be a relative path.
  const links = await page.evaluate(() => Array.from(document.querySelectorAll('a[data-evidence]')).map((a) => a.getAttribute('href')));
  let present = 0;
  let absolute = 0;
  for (const href of links) {
    if (/^[a-z]+:|^\//i.test(href)) { absolute += 1; continue; }
    const target = path.resolve(path.dirname(file), decodeURIComponent(href.split('#')[0]));
    if (fs.existsSync(target)) present += 1;
  }
  out.evidence_links = { total: links.length, on_disk: present, not_relative: absolute };
  out.checks.evidence_on_disk = present > 0 && absolute === 0;
  if (!out.checks.evidence_on_disk) fail(`evidence links: ${links.length} in the page, ${present} on the disk, ${absolute} not relative`);

  // 4. Each section shows something: content or an empty state.
  const blank = await page.evaluate(() => Array.from(document.querySelectorAll('main section')).filter((s) => {
    const body = s.querySelector('.body');
    return !body || !body.textContent.trim();
  }).map((s) => s.id));
  out.checks.sections_filled = blank.length === 0;
  if (blank.length) fail(`sections with nothing in them: ${blank.join(', ')}`);

  if (shot) {
    fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
    if (theme === 'dark') await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await page.mouse.move(0, 0);
    await page.screenshot({ path: path.resolve(shot), fullPage: true });
    out.screenshot = path.resolve(shot);
    // Where each section is in the screenshot, so that a reader can cut it.
    out.sections = await page.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('main section')).map((s) => {
      const box = s.getBoundingClientRect();
      return [s.id, [Math.round(box.top + window.scrollY), Math.round(box.height)]];
    })));
  }

  // 5. The page asked for nothing outside file:// and logged no error (also during the clicks above).
  out.checks.no_console_error = consoleErrors.length === 0;
  if (consoleErrors.length) fail(`console errors: ${consoleErrors.slice(0, 3).join(' | ')}`);
  out.checks.no_foreign_request = foreign.length === 0;
  if (foreign.length) fail(`requests to another scheme: ${foreign.slice(0, 3).join(' | ')}`);

  out.ok = out.errors.length === 0;
} catch (error) {
  fail(String(error && error.message ? error.message : error).slice(0, 300));
} finally {
  if (browser) await browser.close().catch(() => {});
}
console.log(JSON.stringify(out));
process.exit(out.ok ? 0 : 1);
