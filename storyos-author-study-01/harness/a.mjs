#!/usr/bin/env node
// The command line of one synthetic author session. It sends one command to the browser daemon of the session.
//
//   node a.mjs <session> start <user-index> [blind|guided|engineer]
//   node a.mjs <session> <command> [--key value ...] [-m "note on the intent of this step"]
//
// Author commands: snap, shot, click, hover, fill, focus, type, ime, press, paste, read, wheel, wait, waitfor, home,
// back, reload, reopen, newtab, tab, url, stop. A target is --ref e12 (from the snapshot), or --role button
// --name 文本, or --text 文本, --label, --placeholder. The text of type, fill and paste is --value, or the file after
// --file, or standard input with --stdin.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const studyRoot = path.resolve(here, '..');
const [session, cmd, ...rest] = process.argv.slice(2);
if (!session || !cmd) { console.error('usage: a.mjs <session> <command> [options]'); process.exit(2); }
const dir = path.join(studyRoot, 'sessions', session);
const daemonFile = path.join(dir, 'daemon.json');

if (cmd === 'start') {
  fs.mkdirSync(dir, { recursive: true });
  fs.rmSync(daemonFile, { force: true });
  const child = spawn(process.execPath, [path.join(here, 'authord.mjs'), session, rest[0] ?? '1', rest[1] ?? 'blind'], {
    detached: true, stdio: ['ignore', fs.openSync(path.join(dir, 'daemon.log'), 'a'), fs.openSync(path.join(dir, 'daemon.log'), 'a')],
  });
  child.unref();
  for (let i = 0; i < 100 && !fs.existsSync(daemonFile); i += 1) await new Promise((resolve) => setTimeout(resolve, 100));
  console.log(fs.existsSync(daemonFile) ? `started ${session}` : `failed to start ${session}; see ${path.join(dir, 'daemon.log')}`);
  process.exit(fs.existsSync(daemonFile) ? 0 : 1);
}

const args = { cmd };
for (let i = 0; i < rest.length; i += 1) {
  const token = rest[i];
  if (token === '-m') { args.note = rest[++i]; continue; }
  if (token === '--stdin') { args.value = fs.readFileSync(0, 'utf8'); continue; }
  if (token === '--file') { args.value = fs.readFileSync(rest[++i], 'utf8'); continue; }
  if (!token.startsWith('--')) { console.error(`unexpected argument ${token}`); process.exit(2); }
  const key = token.slice(2);
  const next = rest[i + 1];
  if (next === undefined || next.startsWith('--') || next === '-m') { args[key] = true; continue; }
  i += 1;
  args[key] = /^-?\d+$/.test(next) && !['value', 'name', 'text', 'key', 'ref', 'label', 'placeholder', 'task', 'state', 'note'].includes(key) ? Number(next)
    : next === 'true' ? true : next === 'false' ? false : next;
}
if (typeof args.value === 'string' && cmd !== 'paste') args.value = args.value.replace(/\n$/, '');

// The browser of a session starts on the first command, with the user of the session metadata.
function alive() {
  try { process.kill(JSON.parse(fs.readFileSync(daemonFile, 'utf8')).pid, 0); return true; } catch { return false; }
}
if (!alive()) {
  if (cmd === 'stop') process.exit(0);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'metadata.json'), 'utf8'));
  fs.rmSync(daemonFile, { force: true });
  const mode = meta.mode === 'strict_blind' || !meta.mode ? 'blind' : meta.daemon_mode ?? 'blind';
  const child = spawn(process.execPath, [path.join(here, 'authord.mjs'), session, String(meta.user_index), mode], {
    detached: true, stdio: ['ignore', fs.openSync(path.join(dir, 'daemon.log'), 'a'), fs.openSync(path.join(dir, 'daemon.log'), 'a')],
  });
  child.unref();
  for (let i = 0; i < 150 && !fs.existsSync(daemonFile); i += 1) await new Promise((resolve) => setTimeout(resolve, 100));
}
const { port } = JSON.parse(fs.readFileSync(daemonFile, 'utf8'));
const response = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify(args) });
const result = await response.json();
const { snapshot, changed, ...summary } = result;
console.log(JSON.stringify(summary));
if (snapshot) console.log(snapshot);
if (changed) console.log('页面变化（- 消失的行，+ 出现的行；要看整页用 snap）：\n' + changed);
process.exit(result.ok ? 0 : 1);
