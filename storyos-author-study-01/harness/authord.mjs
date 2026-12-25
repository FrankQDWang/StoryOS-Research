// The browser daemon of one synthetic author session of author study 01.
// It holds one headless Chromium with one private context, and it takes JSON commands on a loopback port.
// Each command and its visible result goes to sessions/<id>/events.jsonl. No cookie, header or key is logged.
//
// Usage: node authord.mjs <session-id> <user-index> <mode>
//   mode: blind | guided | engineer. Only engineer permits page scripts and network faults.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const studyRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [sessionId, userIndexText, mode = 'blind'] = process.argv.slice(2);
const userIndex = Number(userIndexText);
const origin = process.env.STUDY_ORIGIN ?? 'http://127.0.0.1:38100';
// The default pause between two typed characters. The first value was 8 ms, which is much faster than a person types.
const TYPE_DELAY_MS = Number(process.env.STUDY_TYPE_DELAY_MS ?? 45);
const dir = path.join(studyRoot, 'sessions', sessionId);
fs.mkdirSync(path.join(dir, 'shots'), { recursive: true });
const eventsPath = path.join(dir, 'events.jsonl');
const netPath = path.join(dir, 'net.jsonl');
const handles = Object.keys(JSON.parse(fs.readFileSync(path.join(studyRoot, 'run', 'sessions.json'), 'utf8')));
const handle = handles[userIndex - 1];
if (!handle) throw new Error(`no synthetic user ${userIndex}`);

const now = () => new Date().toISOString();
const log = (file, record) => fs.appendFileSync(file, JSON.stringify(record) + '\n');
let seq = fs.existsSync(eventsPath) ? fs.readFileSync(eventsPath, 'utf8').split('\n').filter(Boolean).length : 0;

// STUDY_HEADED=1 with a DISPLAY (a virtual display) gives a browser with real windows: a tab in the background is
// hidden, and two windows side by side are both visible. The default is the headless browser.
const headed = !!process.env.STUDY_HEADED;
const browser = await chromium.launch({ headless: !headed });
// A daemon without its browser is of no use: it stops, and the next command of the session starts a new one.
browser.on('disconnected', () => { try { fs.rmSync(path.join(dir, 'daemon.json'), { force: true }); } catch {} process.exit(1); });
let context;
let pages = [];
let page;
let contextNumber = 0;
let lastUrl = origin + '/';
let offline = false;
const faults = [];

// Request paths keep their IDs, which are random and carry no secret. Query strings are dropped.
const cleanPath = (url) => { try { return new URL(url).pathname; } catch { return '?'; } };

function watch(p) {
  const started = new Map();
  p.on('request', (request) => {
    if (cleanPath(request.url()).startsWith('/api') || request.method() !== 'GET') started.set(request, Date.now());
  });
  const done = async (request, failure) => {
    const begin = started.get(request);
    if (begin === undefined) return;
    started.delete(request);
    const response = failure ? null : await request.response().catch(() => null);
    log(netPath, { ts: now(), ctx: contextNumber, method: request.method(), path: cleanPath(request.url()),
      status: response ? response.status() : null, failure: failure ?? null, ms: Date.now() - begin });
  };
  p.on('requestfinished', (request) => done(request, null));
  p.on('requestfailed', (request) => done(request, request.failure()?.errorText ?? 'failed'));
  p.on('console', (message) => {
    if (message.type() === 'error') log(netPath, { ts: now(), ctx: contextNumber, console_error: message.text().slice(0, 300) });
  });
  p.on('pageerror', (error) => log(netPath, { ts: now(), ctx: contextNumber, page_error: String(error).slice(0, 300) }));
  p.on('framenavigated', (frame) => { if (frame === p.mainFrame()) lastUrl = p.url(); });
}

async function openContext() {
  contextNumber += 1;
  context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await context.addCookies([{ name: 'storyos_session', value: handle, url: origin }]);
  page = await context.newPage();
  pages = [page];
  watch(page);
}
await openContext();

const settle = (ms = 350) => page.waitForTimeout(ms);
let previous = '';

// After an action, the author sees what changed. The result gives the changed lines, and the full snapshot when
// most of the page changed or when the caller asks for it.
function changes(current) {
  const before = previous.split('\n');
  const after = current.split('\n');
  previous = current;
  const key = (line) => line.replace(/ \[ref=[a-z0-9]+\]/g, '').replace(/ \[(active|cursor=pointer)\]/g, '');
  const beforeKeys = new Map();
  for (const line of before) beforeKeys.set(key(line), (beforeKeys.get(key(line)) ?? 0) + 1);
  const afterKeys = new Map();
  for (const line of after) afterKeys.set(key(line), (afterKeys.get(key(line)) ?? 0) + 1);
  const added = [];
  for (const line of after) { const k = key(line); const n = beforeKeys.get(k) ?? 0; if (n > 0) beforeKeys.set(k, n - 1); else added.push('+ ' + line.trim()); }
  const removed = [];
  for (const line of before) { const k = key(line); const n = afterKeys.get(k) ?? 0; if (n > 0) afterKeys.set(k, n - 1); else removed.push('- ' + line.trim()); }
  if (before.length < 3 || added.length > after.length * 0.6) return { snapshot: current };
  if (added.length === 0 && removed.length === 0) return { changed: '（页面内容没有变化）' };
  return { changed: [...removed.slice(0, 40), ...(removed.length > 40 ? [`- …另有 ${removed.length - 40} 行消失`] : []), ...added].join('\n'), lines: after.length };
}

// The snapshot is the accessibility tree that an author can perceive. Long text lines are cut for brevity, and
// the read command gives the full text of one element.
async function snapshot(full = false) {
  let text;
  try { text = await page.ariaSnapshot({ mode: 'ai', timeout: 5000 }); } catch (error) { return `snapshot failed: ${String(error).slice(0, 200)}`; }
  if (full) return text;
  return text.split('\n').map((line) => {
    if (line.length <= 150) return line;
    const refMatch = line.match(/\[ref=e\d+\]/);
    return `${line.slice(0, 110)}…〔共${line.trim().length}字符${refMatch ? '，可用 read ' + refMatch[0].slice(5, -1) + ' 读全文' : ''}〕`;
  }).join('\n');
}

function target(args) {
  if (args.ref) return page.locator(`aria-ref=${args.ref}`);
  if (args.role) return page.getByRole(args.role, { name: args.name, exact: args.exact ?? false }).nth(args.nth ?? 0);
  if (args.label) return page.getByLabel(args.label).nth(args.nth ?? 0);
  if (args.placeholder) return page.getByPlaceholder(args.placeholder).nth(args.nth ?? 0);
  if (args.text) return page.getByText(args.text, { exact: args.exact ?? false }).nth(args.nth ?? 0);
  throw new Error('give a ref, a role and name, a label, a placeholder, or a text');
}

const engineerOnly = new Set(['eval', 'fault', 'clearfaults', 'offline', 'goto', 'cdp']);

const commands = {
  async snap(a) { return { snapshot: await snapshot(a.full) }; },
  async shot(a) {
    const name = `${String(seq).padStart(4, '0')}-${(a.name ?? 'shot').replace(/[^\w\u4e00-\u9fff-]+/g, '_')}.png`;
    await page.screenshot({ path: path.join(dir, 'shots', name), fullPage: !!a.fullPage });
    return { screenshot: path.join('sessions', sessionId, 'shots', name), quiet: true };
  },
  async click(a) { await target(a).click({ timeout: 8000, button: a.button ?? 'left', clickCount: a.count ?? 1, position: a.position }); },
  async hover(a) { await target(a).hover({ timeout: 8000 }); },
  async fill(a) { await target(a).fill(a.value ?? '', { timeout: 8000 }); },
  async focus(a) { await target(a).focus({ timeout: 8000 }); },
  async type(a) { await page.keyboard.type(a.value ?? '', { delay: a.delay ?? TYPE_DELAY_MS }); },
  async press(a) { for (let i = 0; i < (a.times ?? 1); i += 1) await page.keyboard.press(a.key, { delay: a.delay ?? 0 }); },
  // Types Chinese text as an input method does: a composition of pinyin letters, then a commit of one phrase.
  // The "type" command inserts a Chinese character with no key event and no composition, which a person never does.
  // --delay is the pause after each commit (ms), --letter the time for each pinyin letter (ms), --chunk a fixed phrase length.
  async ime(a) {
    const cdp = await context.newCDPSession(page);
    const text = a.value ?? '';
    const sizes = a.chunk ? [a.chunk] : [2, 3, 2, 4, 1, 2, 3];
    const gap = a.delay ?? 300;
    const letter = a.letter ?? 80;
    const punct = /[，。！？；：、“”‘’（）《》—…·\s]/;
    const key = (type) => cdp.send('Input.dispatchKeyEvent', { type, key: 'Process', code: 'KeyA', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
    let i = 0;
    let n = 0;
    let commits = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '\n') { await page.keyboard.press('Enter'); i += 1; await page.waitForTimeout(gap); continue; }
      if (punct.test(ch)) {
        await key('rawKeyDown'); await cdp.send('Input.insertText', { text: ch }); await key('keyUp');
        i += 1; commits += 1; await page.waitForTimeout(Math.round(gap / 2)); continue;
      }
      const size = sizes[n % sizes.length];
      n += 1;
      let phrase = '';
      while (phrase.length < size && i < text.length && text[i] !== '\n' && !punct.test(text[i])) { phrase += text[i]; i += 1; }
      const letters = 'zhongwenshuru'.slice(0, Math.max(2, phrase.length * 2));
      for (let k = 1; k <= letters.length; k += 1) {
        await key('rawKeyDown');
        await cdp.send('Input.imeSetComposition', { text: letters.slice(0, k), selectionStart: k, selectionEnd: k });
        await key('keyUp');
        await page.waitForTimeout(letter);
      }
      await key('rawKeyDown'); await cdp.send('Input.insertText', { text: phrase }); await key('keyUp');
      commits += 1;
      await page.waitForTimeout(gap);
    }
    await cdp.detach();
    return { commits };
  },
  async paste(a) {
    await page.evaluate((value) => navigator.clipboard.writeText(value), a.value ?? '');
    await page.keyboard.press('Control+v');
  },
  async read(a) { return { text: await target(a).innerText({ timeout: 8000 }), quiet: true }; },
  async wheel(a) { await page.mouse.wheel(0, a.dy ?? 600); },
  async wait(a) { await page.waitForTimeout(Math.min(a.ms ?? 1000, 120000)); },
  async waitfor(a) {
    const started = Date.now();
    const locator = a.text ? page.getByText(a.text, { exact: false }).first() : target(a);
    try { await locator.waitFor({ state: a.gone ? 'hidden' : 'visible', timeout: Math.min(a.timeout ?? 60000, 300000) }); }
    catch { return { waited_ms: Date.now() - started, appeared: false }; }
    return { waited_ms: Date.now() - started, appeared: true };
  },
  // Watches the page until its content stops changing, as an author who waits for the screen to settle.
  async idle(a) {
    const started = Date.now();
    const limit = Math.min(a.timeout ?? 240000, 600000);
    const quietFor = a.quiet_ms ?? 6000;
    let last = await snapshot(true);
    let stableSince = Date.now();
    while (Date.now() - started < limit) {
      await page.waitForTimeout(1500);
      const next = await snapshot(true);
      // A visible busy sign (the processing text or the stop button) tells an author that work still runs.
      const busy = /正在处理|button "停止"/.test(next);
      if (next !== last || busy) { last = next; stableSince = Date.now(); }
      else if (Date.now() - stableSince >= quietFor) return { waited_ms: Date.now() - started, settled: true };
    }
    return { waited_ms: Date.now() - started, settled: false };
  },
  // A task marker of the session record. It does nothing in the browser.
  async mark(a) { return { task: a.task, state: a.state, quiet: true }; },
  async home() { await page.goto(origin + '/', { waitUntil: 'load' }); },
  async back() { await page.goBack(); },
  async reload() { await page.reload({ waitUntil: 'load' }); },
  // Closes the browser context and opens a new one, as an author who closes the browser and comes back.
  // "last" restores the address that was open, as a bookmark or a restored tab does. The default is the front page.
  async reopen(a) {
    const url = a.last ? lastUrl : origin + '/';
    await context.close();
    await openContext();
    await page.goto(url, { waitUntil: 'load' });
    return { context: contextNumber, opened: cleanPath(url) };
  },
  async newtab(a) {
    const next = await context.newPage();
    watch(next);
    pages.push(next);
    page = next;
    await page.goto(a.last === false ? origin + '/' : lastUrl, { waitUntil: 'load' });
    return { tab: pages.length - 1 };
  },
  async tab(a) { page = pages[a.index]; await page.bringToFront(); return { tab: a.index }; },
  // Opens the same address in a second window of the same browser (not a tab). With a headed browser the two
  // windows are both visible at the same time, as two windows side by side on a desk.
  async newwindow(a) {
    const [next] = await Promise.all([
      context.waitForEvent('page'),
      page.evaluate((url) => { window.open(url, '_blank', 'popup,width=1200,height=850,left=200,top=60'); }, a.last === false ? origin + '/' : lastUrl),
    ]);
    await next.waitForLoadState('load');
    watch(next);
    pages.push(next);
    page = next;
    return { tab: pages.length - 1, window: true };
  },
  // Turns off the focus emulation of the automation tool on each open page. With it on, each page reports that it
  // is visible and has focus all the time. With it off in a headed browser, a background tab reports hidden.
  async realfocus() {
    const states = [];
    for (const one of pages) {
      const cdp = await context.newCDPSession(one);
      await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
      await cdp.detach();
      states.push(await one.evaluate(() => [document.visibilityState, document.hasFocus()]));
    }
    return { states };
  },
  // Selects a tab for the next commands and does not bring it to the front (two windows stay as they are).
  async use(a) { page = pages[a.index]; return { tab: a.index }; },
  async url() { return { url: cleanPath(page.url()), quiet: true }; },
  // Engineer commands.
  async goto(a) { await page.goto(a.url.startsWith('http') ? a.url : origin + a.url, { waitUntil: 'load' }); },
  async eval(a) { return { value: await page.evaluate(a.script), quiet: true }; },
  async offline(a) { offline = !!a.on; await context.setOffline(offline); return { offline }; },
  async fault(a) {
    // One fault on requests whose method and path match: delay (ms), abort, or status (fulfil with an error status).
    const pattern = new RegExp(a.path);
    const handler = async (route) => {
      const request = route.request();
      if ((a.method && request.method() !== a.method) || !pattern.test(cleanPath(request.url()))) return route.fallback();
      if (a.times !== undefined) { if (a.times <= 0) return route.fallback(); a.times -= 1; }
      log(netPath, { ts: now(), ctx: contextNumber, fault: a.kind, method: request.method(), path: cleanPath(request.url()) });
      if (a.kind === 'delay') { await new Promise((resolve) => setTimeout(resolve, a.ms ?? 3000)); return route.fallback(); }
      if (a.kind === 'abort') return route.abort('connectionfailed');
      if (a.kind === 'status') return route.fulfill({ status: a.status ?? 503, body: '' });
      if (a.kind === 'drop-response') { await route.fetch().catch(() => null); return route.abort('connectionfailed'); }
      return route.fallback();
    };
    await context.route('**/*', handler);
    faults.push(handler);
    return { faults: faults.length };
  },
  async clearfaults() { for (const handler of faults.splice(0)) await context.unroute('**/*', handler); return { faults: 0 }; },
};

const server = http.createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;
  const args = JSON.parse(body || '{}');
  const name = args.cmd;
  const started = Date.now();
  let result;
  seq += 1;
  try {
    if (name === 'stop') {
      response.end(JSON.stringify({ ok: true }));
      log(eventsPath, { seq, ts: now(), cmd: 'stop' });
      await browser.close();
      process.exit(0);
    }
    if (!commands[name]) throw new Error(`unknown command ${name}`);
    if (engineerOnly.has(name) && mode !== 'engineer') throw new Error(`the command ${name} is not available to an author`);
    const out = (await commands[name](args)) ?? {};
    const quiet = out.quiet || args.quiet;
    delete out.quiet;
    if (name === 'snap') previous = out.snapshot;
    else if (!quiet) {
      await settle(args.settle);
      const current = await snapshot();
      Object.assign(out, args.full ? { snapshot: current } : changes(current));
      if (args.full) previous = current;
    }
    result = { ok: true, ms: Date.now() - started, url: cleanPath(page.url()), ...out };
  } catch (error) {
    result = { ok: false, ms: Date.now() - started, error: String(error.message ?? error).split('\n')[0].slice(0, 300) };
    if (!page.isClosed()) result.snapshot = await snapshot().catch(() => undefined);
  }
  const { snapshot: snap, changed, ...summary } = result;
  if (changed) summary.changed_lines = changed.split('\n').length;
  const logged = { ...args };
  for (const key of ['value', 'script']) if (typeof logged[key] === 'string' && logged[key].length > 400) logged[key] = `${logged[key].slice(0, 400)}…(${logged[key].length})`;
  log(eventsPath, { seq, ts: now(), ctx: contextNumber, note: args.note, ...logged, result: summary,
    snapshot_chars: snap ? snap.length : undefined });
  if (snap && args.keep !== false) fs.writeFileSync(path.join(dir, 'last-snapshot.txt'), snap);
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify(result));
});
server.listen(0, '127.0.0.1', () => {
  fs.writeFileSync(path.join(dir, 'daemon.json'), JSON.stringify({ port: server.address().port, pid: process.pid, mode, user: userIndex, started: now() }));
});
