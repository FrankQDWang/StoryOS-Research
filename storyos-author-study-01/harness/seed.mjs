#!/usr/bin/env node
// Seeds one finished work into the isolated StoryOS of the study, through the public command interface
// (the generated TypeScript client). It writes no database row and uses no browser.
//
//   node harness/seed.mjs --user <1..48> --work <work directory> --title <title> [--out <manifest path>] [--force]
//                         [--no-cooldown]
//
// Work directory, one of two forms:
//   1. Novella: ch01.txt ... chNN.txt. The first line of a file is the Chapter title. Each later line that is not
//      empty is one paragraph. All Chapters go into the first Volume ("第一卷").
//   2. Novel: order.json, an array of {file, title, volume, kind}. `volume` is a Volume title, or a Volume number n
//      that gives the title "第n卷" with a Chinese number. The Chapters of a Volume are together in the order. The
//      Chapter title is `title`. The text is in `file`; a first line equal to `title` is not text. `kind` goes into
//      the manifest only.
// A paragraph has no space at its start and its end (also no U+3000): the page shows the first-line indent itself.
//
// What the tool writes
//   Each paragraph becomes one paragraph Block. A new Project gets its first Volume and its first Chapter with the
//   titles of the work (Create Project has `first_chapter`), so no empty "第一卷/第一章" stays and no rename is
//   necessary. Each Chapter apart from the last gets its text in one Author Edit of the form of a paste in the Web
//   Client. The last Chapter gets one Author Edit for each paragraph, as typed text. The last Chapter is the Current
//   Chapter at the end, so the Project opens there.
//
// The budget
//   The Command Challenge budget of a Project is 10 in each clock minute for all commands apart from the Author Edit
//   and the Author Undo, which have 120. The Server counts them for each Project and each session, in fixed windows
//   that start at second 0 of a minute, and answers HTTP 429 with Retry-After above the budget. The tool counts its
//   Challenges and waits for the next minute when a budget is used. A Chapter uses two Challenges of the 10 (Create
//   Chapter and Set Current Chapter: an Author Edit goes only into the Current Chapter) and one Author Edit for each
//   1000 paragraphs or 256 KiB of text. So the rate is 5 Chapters in a minute: about 7 minutes for 36 Chapters. At
//   the end the tool waits for the next minute (--no-cooldown skips this), so that the author who opens the Project
//   next has the full budget.
//
// Failures and a second run
//   With a Project of the same title and a manifest of that Project, the tool does nothing. With a Project of the
//   same title and no manifest (a stopped run), it continues: it keeps each Chapter that is equal to the source and
//   writes each Chapter that is empty, absent or has only the first paragraphs. --force deletes each Project of the
//   same title of the user and makes the work again. After a failed command the tool reads the Project again and
//   continues, 5 times at most. The Server can answer HTTP 503 (a serialization failure of the store) while other
//   sessions write; the tool then asks the outcome query for the result of an Author Edit, and sends each other
//   command again with the same idempotency key.
//
// Known limits
//   - The seeded text is in the Author Undo Order of the Project, and the Server has no Barrier that a client can
//     set. In a new page, each 撤销 (⌘Z) with no own edit before it takes back one paragraph of the last Chapter,
//     then the last Chapter itself, then the Chapters before it, each with its whole text in one step.
//   - The Project has no Memory of the seeded Chapters. A Chapter capture is due 1 hour after the write, and then
//     the Worker does one capture in each 2 minutes for a Project.
//   - A Chapter title, a Volume title, and the limits of an Author Edit (1 MiB) are those of the Server.
//
// The session handle is read from run/sessions.json and goes only into the cookie of a request. It is in no output.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const studyRoot = path.resolve(here, '..');
const STORYOS_ROOT = process.env.STORYOS_ROOT ?? '/home/user/StoryOS';
const BASE_URL = 'http://127.0.0.1:38100';
const PRODUCT_SHA = 'b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a';
const SHARED_BUDGET = 10;
const EDIT_BUDGET = 120;
const WINDOW_MS = 60_000;
// SEED_EDIT_MAX_PARAGRAPHS makes the parts small for the test of the tool.
const EDIT_MAX_PARAGRAPHS = Number(process.env.SEED_EDIT_MAX_PARAGRAPHS ?? 1000);
const EDIT_MAX_TEXT_BYTES = 256 * 1024;
const EDITOR_CONTRACT_REVISION = 'storyos.editor-contract.release-1.v3';
const SECURITY_POLICY_REVISION = 'storyos.web-security-policy.release-1.v1';
const COORDINATE_PROFILE = 'storyos.editor.utf16-code-unit.v1';

const client = await import(path.join(STORYOS_ROOT, 'generated/typescript/storyos-public-release-1/client.mjs'));
const { RELEASE_1_PROTOCOL_PROFILE } = await import(
  path.join(STORYOS_ROOT, 'generated/typescript/storyos-public-release-1/release-profile.mjs'));
const OPS = client.RELEASE_1_OPERATIONS;
const BINDING = {
  client_contract_revision: RELEASE_1_PROTOCOL_PROFILE.release_identity.web_client_contract_revision,
  security_policy_revision: SECURITY_POLICY_REVISION,
};

// ---------- command line ----------
function parseArgs(argv) {
  const args = { force: false, cooldown: true };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--force') args.force = true;
    else if (token === '--no-cooldown') args.cooldown = false;
    else if (['--user', '--work', '--title', '--out'].includes(token)) args[token.slice(2)] = argv[++i];
    else fail(`unexpected argument ${token}`, 2);
  }
  const user = Number(args.user);
  if (!Number.isInteger(user) || user < 1 || user > 48 || !args.work || !args.title) {
    fail('usage: seed.mjs --user <1..48> --work <work directory> --title <title> [--out <manifest path>] [--force] [--no-cooldown]', 2);
  }
  return { user, work: path.resolve(args.work), title: String(args.title), out: args.out, force: args.force,
    cooldown: args.cooldown };
}

let secret = '';
/** Removes the session handle from a text. The handle goes into no output. */
const clean = (text) => secret ? String(text).split(secret).join('[session]') : String(text);
const started = Date.now();
function log(message) {
  const seconds = String(Math.round((Date.now() - started) / 1000)).padStart(4, ' ');
  process.stdout.write(clean(`[${seconds}s] ${message}\n`));
}
function fail(message, code = 1) {
  process.stderr.write(clean(`seed: ${message}\n`));
  process.exit(code);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- the work ----------
const CHINESE_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function chineseNumber(n) {
  if (n < 10) return CHINESE_DIGITS[n];
  if (n < 20) return `十${n % 10 === 0 ? '' : CHINESE_DIGITS[n % 10]}`;
  if (n < 100) return `${CHINESE_DIGITS[Math.floor(n / 10)]}十${n % 10 === 0 ? '' : CHINESE_DIGITS[n % 10]}`;
  return String(n);
}
/** The lines of a text file with no byte order mark, each with no space at its start or its end. */
function linesOf(file) {
  return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
    .map((line) => line.replace(/^[\s\u3000]+|[\s\u3000]+$/g, ''));
}
function volumeTitleOf(volume) {
  if (typeof volume === 'number' || /^\d+$/.test(String(volume))) return `第${chineseNumber(Number(volume))}卷`;
  return String(volume).trim();
}
/** Reads the work: the Volumes in their order, and each Chapter with its Volume, its title and its paragraphs. */
function readWork(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) fail(`the work directory does not exist: ${dir}`);
  const chapters = [];
  const orderFile = path.join(dir, 'order.json');
  if (fs.existsSync(orderFile)) {
    const order = JSON.parse(fs.readFileSync(orderFile, 'utf8'));
    if (!Array.isArray(order) || order.length === 0) fail('order.json is not an array with items');
    for (const [index, item] of order.entries()) {
      if (!item || typeof item.file !== 'string' || typeof item.title !== 'string') {
        fail(`order.json item ${index + 1} has no file or no title`);
      }
      const file = path.join(dir, item.file);
      if (!fs.existsSync(file)) fail(`order.json item ${index + 1}: the file does not exist: ${item.file}`);
      const title = item.title.trim();
      const lines = linesOf(file);
      const first = lines.findIndex((line) => line !== '');
      if (first >= 0 && lines[first] === title) lines.splice(0, first + 1);
      chapters.push({ volume: volumeTitleOf(item.volume ?? 1), title, kind: item.kind,
        file: item.file, paragraphs: lines.filter((line) => line !== '') });
    }
  } else {
    const files = fs.readdirSync(dir).filter((name) => /^ch\d+\.txt$/.test(name))
      .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
    if (files.length === 0) fail(`the work directory has no order.json and no chNN.txt: ${dir}`);
    for (const name of files) {
      const lines = linesOf(path.join(dir, name)).filter((line) => line !== '');
      if (lines.length === 0) fail(`${name} is empty`);
      chapters.push({ volume: '第一卷', title: lines[0], file: name, paragraphs: lines.slice(1) });
    }
  }
  const volumes = [];
  for (const chapter of chapters) {
    if (chapter.title === '') fail(`${chapter.file} has an empty Chapter title`);
    if (chapter.volume === '') fail(`${chapter.file} has an empty Volume title`);
    if (!volumes.includes(chapter.volume)) volumes.push(chapter.volume);
    else if (volumes.at(-1) !== chapter.volume) {
      fail(`${chapter.file}: the Chapters of the Volume ${chapter.volume} are not together in the order`);
    }
  }
  return { volumes, chapters };
}
/** The character count of the product profile: the Unicode scalar values, and one line feed between two Blocks. */
function characterCount(paragraphs) {
  let count = Math.max(paragraphs.length - 1, 0);
  for (const text of paragraphs) for (const _scalar of text) count += 1;
  return count;
}

// ---------- the transport ----------
function uuidV7() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let now = Date.now();
  for (let offset = 5; offset >= 0; offset -= 1) { bytes[offset] = now & 0xff; now = Math.floor(now / 256); }
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
function sessionFetch(handle) {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set('origin', BASE_URL);
    headers.set('cookie', `storyos_session=${handle}`);
    return fetch(input, { ...init, headers });
  };
}
function describe(error) {
  if (error instanceof client.StoryOSProtocolError) {
    return `HTTP ${error.status} ${String(error.responseBody ?? '').slice(0, 300)}`;
  }
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
/** Calls a read or a Challenge again after a failure that is not an answer of the Server, or a 5xx answer. */
async function withRetries(name, action, attempts = 4) {
  for (let attempt = 1; ; attempt += 1) {
    try { return await action(); } catch (error) {
      const status = error instanceof client.StoryOSProtocolError ? error.status : undefined;
      if (attempt >= attempts || (status !== undefined && status < 500)) throw error;
      log(`  ${name} failed (${describe(error)}); attempt ${attempt + 1} in ${attempt * 2}s`);
      await sleep(attempt * 2000);
    }
  }
}

/**
 * The local count of the Challenges of the two budgets of the Server, by the clock minute that the Server also uses:
 * `shared` for each command apart from the Author Edit, and `edit` for the Author Edit.
 */
const budgets = {
  shared: { limit: SHARED_BUDGET, bucket: -1, used: 0, issued: 0, name: 'Command Challenges' },
  edit: { limit: EDIT_BUDGET, bucket: -1, used: 0, issued: 0, name: 'Author Edit Challenges' },
};
let waitedMs = 0;
async function takeBudget(budget) {
  for (;;) {
    const bucket = Math.floor(Date.now() / WINDOW_MS);
    if (bucket !== budget.bucket) { budget.bucket = bucket; budget.used = 0; }
    if (budget.used < budget.limit) { budget.used += 1; budget.issued += 1; return; }
    await waitForNextWindow(((bucket + 1) * WINDOW_MS - Date.now()) + 1000, `the ${budget.limit} ${budget.name} of this minute are used`);
  }
}
async function waitForNextWindow(ms, reason) {
  log(`  ${reason}; waiting ${Math.ceil(ms / 1000)}s for the next minute`);
  waitedMs += ms;
  await sleep(ms);
}

/** A command that the Server answered and did not apply. A later round reads the Project again. */
class CommandError extends Error {}

// A fault for the test of the tool: SEED_FAULT=<operation>:<n>:<before|after> makes send n of the operation fail
// before the request goes out, or after the Server answered it.
const fault = (process.env.SEED_FAULT ?? '').split(':');
const sends = new Map();
async function sendWithFault(operation, send) {
  const count = (sends.get(operation) ?? 0) + 1;
  sends.set(operation, count);
  const active = fault[0] === operation && Number(fault[1]) === count;
  if (active && fault[2] === 'before') throw new TypeError('test fault: the request did not go out');
  const response = await send();
  if (active && fault[2] === 'after') throw new TypeError('test fault: the answer was lost');
  return response;
}

/**
 * The result of an Author Edit after a failed send, from the outcome query of the Server. The query completes an
 * Author Edit that the Server admitted and did not settle (for example after HTTP 503 with a serialization failure),
 * and a repeat of such a command gets HTTP 409. Gives the committed response, or 'unsent' when the command did not
 * arrive.
 */
async function authorEditOutcome(project, idempotencyKey, nonce) {
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    await sleep(attempt * 500);
    let outcome;
    try {
      outcome = (await client.getApplyAuthorEditOutcome({ baseUrl: BASE_URL, fetchImpl: project.fetchImpl,
        projectId: project.projectId, idempotencyKey, antiForgery: nonce })).outcome;
    } catch (error) {
      log(`  the outcome query of the Author Edit failed (${describe(error)})`);
      continue;
    }
    if (outcome.outcome_kind === 'committed') return outcome.response;
    if (outcome.outcome_kind === 'still_unknown') {
      if (outcome.observation.observation_kind === 'challenge_issued') return 'unsent';
      continue;
    }
    throw new CommandError(`the Author Edit was not applied: ${outcome.outcome_kind} ${
      outcome.reason ?? outcome.reconfirmation_reason ?? ''}`);
  }
  throw new CommandError('the result of the Author Edit is not known');
}

/**
 * Sends one Project command: gets its Command Challenge in the budget, then sends the command. After a failure with
 * no answer or with a 5xx answer, an Author Edit gets its result from the outcome query, and each other command goes
 * out one more time with the same idempotency key and the same nonce, which the Server answers with the first result.
 */
async function projectCommand(project, operation, request, send, { shared = true, accept = ['authoritative_applied'] } = {}) {
  const idempotencyKey = uuidV7();
  const digest = await client[`digest${operation[0].toUpperCase()}${operation.slice(1)}`](request);
  const checked = (response) => {
    const kind = response.effect?.kind;
    if (kind !== undefined && !accept.includes(kind)) {
      throw new CommandError(`${operation} did not apply: ${kind} ${response.effect.reason ?? ''}`);
    }
    return response;
  };
  const budget = shared ? budgets.shared : budgets.edit;
  let nonce;
  let failures = 0;
  for (;;) {
    try {
      if (nonce === undefined) {
        await takeBudget(budget);
        nonce = (await client.createProjectCommandChallenge({
          baseUrl: BASE_URL, fetchImpl: project.fetchImpl, projectId: project.projectId,
          request: { method: OPS[operation].method, route_template: OPS[operation].routeTemplate,
            command_schema: request.command_schema, canonical_command_digest: digest, idempotency_key: idempotencyKey },
        })).nonce;
      }
      const antiForgery = nonce;
      return checked(await sendWithFault(operation, () => send({ baseUrl: BASE_URL, fetchImpl: project.fetchImpl,
        projectId: project.projectId, idempotencyKey, antiForgery, request })));
    } catch (error) {
      if (error instanceof CommandError) throw error;
      const status = error instanceof client.StoryOSProtocolError ? error.status : undefined;
      if (status === 429) {
        // Another client of the same session and Project used the budget of the Server. The Server gives the wait.
        budget.used = budget.limit;
        nonce = undefined;
        await waitForNextWindow(((error.retryAfterSeconds ?? 60) + 1) * 1000, `${operation}: HTTP 429 from the Server`);
        continue;
      }
      const transient = error instanceof TypeError
        || (error instanceof client.StoryOSProtocolError && (status === undefined || status >= 500));
      if (!transient) throw new CommandError(`${operation} failed: ${describe(error)}`);
      failures += 1;
      log(`  ${operation} failed (${describe(error)})`);
      if (operation === 'applyAuthorEdit' && nonce !== undefined) {
        const response = await authorEditOutcome(project, idempotencyKey, nonce);
        if (response !== 'unsent') {
          log('  the outcome query gave the committed result of the Author Edit');
          return checked(response);
        }
      }
      if (failures >= 3) throw new CommandError(`${operation} failed ${failures} times: ${describe(error)}`);
      await sleep(failures * 2000);
    }
  }
}
const envelope = () => ({ ...BINDING, correlation_id: uuidV7() });

// ---------- the Project ----------
async function createProject(fetchImpl, title, volumeTitle, chapterTitle) {
  const idempotencyKey = uuidV7();
  const input = { title, first_chapter: { volume_title: volumeTitle, chapter_title: chapterTitle }, ...envelope() };
  const challenge = await withRetries('createProjectChallenge', () => client.createProjectChallenge({
    baseUrl: BASE_URL, fetchImpl,
    request: { command_schema: OPS.createProject.requestSchema, create_project_input: input, idempotency_key: idempotencyKey },
  }));
  const created = await withRetries('createProject', () => client.createProject({
    baseUrl: BASE_URL, fetchImpl, idempotencyKey, antiForgery: challenge.nonce,
    request: { command_schema: OPS.createProject.requestSchema,
      prospective_project_id: challenge.prospective_project_id, create_project_input: input },
  }));
  return created.project.project_id;
}
async function deleteProject(project, revision) {
  await projectCommand(project, 'deleteProject', {
    command_schema: OPS.deleteProject.requestSchema,
    delete_project_input: { expected_project_revision: revision, ...envelope() },
  }, client.deleteProject, { accept: ['deleted'] });
}
const readTree = (project) => withRetries('getManuscriptTree', () => client.getManuscriptTree(
  { baseUrl: BASE_URL, fetchImpl: project.fetchImpl, projectId: project.projectId }));
const readChapter = (project, chapterId) => withRetries('getChapter', () => client.getChapter(
  { baseUrl: BASE_URL, fetchImpl: project.fetchImpl, projectId: project.projectId, chapterId }));
const readProject = (project) => withRetries('getProject', () => client.getProject(
  { baseUrl: BASE_URL, fetchImpl: project.fetchImpl, projectId: project.projectId }));

async function createVolume(project, title) {
  const response = await projectCommand(project, 'createVolume', {
    command_schema: OPS.createVolume.requestSchema,
    create_volume_input: { title, expected_tree_revision: project.treeRevision, ...envelope() },
  }, client.createVolume);
  project.treeRevision = response.effect.tree_revision;
  return response.effect.volume_id;
}
async function createChapter(project, volumeId, title) {
  const response = await projectCommand(project, 'createChapter', {
    command_schema: OPS.createChapter.requestSchema,
    create_chapter_input: { title, expected_tree_revision: project.treeRevision, ...envelope() },
  }, (options) => client.createChapter({ ...options, volumeId }));
  project.treeRevision = response.effect.tree_revision;
  project.currentChapterId = response.effect.current_chapter_id;
  return response.effect.chapter_id;
}
async function renameNode(project, operation, inputName, idName, id, title, order) {
  const response = await projectCommand(project, operation, {
    command_schema: OPS[operation].requestSchema,
    [inputName]: { title, order, expected_tree_revision: project.treeRevision, ...envelope() },
  }, (options) => client[operation]({ ...options, [idName]: id }), { accept: ['authoritative_applied', 'no_effect'] });
  if (response.effect.kind === 'authoritative_applied') project.treeRevision = response.effect.tree_revision;
}

/** The Editor Session of the run. Its base snapshot is the current Chapter of the Project. */
async function openEditorSession(project) {
  const response = await projectCommand(project, 'createEditorSession',
    { command_schema: OPS.createEditorSession.requestSchema, ...envelope() }, client.createEditorSession);
  project.session = { id: response.editor_session.editor_session_id, intents: 0 };
  return response.base_snapshot;
}
/** Gives the base snapshot of `chapterId` as the current Chapter, with as few Challenges as possible. */
async function snapshotOf(project, chapterId) {
  if (project.session === undefined) {
    const snapshot = await openEditorSession(project);
    if (snapshot.chapter_id === chapterId) return snapshot;
  }
  let state = await withRetries('getEditorSession', () => client.getEditorSession({ baseUrl: BASE_URL,
    fetchImpl: project.fetchImpl, projectId: project.projectId, editorSessionId: project.session.id }));
  if (state.base_snapshot.chapter_id === chapterId) return state.base_snapshot;
  const target = await readChapter(project, chapterId);
  const response = await projectCommand(project, 'setCurrentChapter', {
    command_schema: OPS.setCurrentChapter.requestSchema,
    set_current_chapter_input: { chapter_id: chapterId, expected_current_chapter_id: state.base_snapshot.chapter_id,
      expected_target_revision_id: target.chapter.current_revision.revision_id,
      editor_session_id: project.session.id, ...envelope() },
  }, client.setCurrentChapter, { accept: ['authoritative_applied', 'no_effect'] });
  project.currentChapterId = chapterId;
  state = await withRetries('getEditorSession', () => client.getEditorSession({ baseUrl: BASE_URL,
    fetchImpl: project.fetchImpl, projectId: project.projectId, editorSessionId: project.session.id }));
  if (state.base_snapshot.chapter_id !== chapterId) {
    // The session keeps its first snapshot: a new session opens the Chapter that is current now.
    const snapshot = await openEditorSession(project);
    if (snapshot.chapter_id !== chapterId) throw new Error(`the Editor Session did not open the Chapter (${response.effect.kind})`);
    return snapshot;
  }
  return state.base_snapshot;
}

/** The parts of `paragraphs` that one Author Edit each can have. */
function editParts(paragraphs) {
  const parts = [];
  let part = [];
  let bytes = 0;
  for (const text of paragraphs) {
    const size = Buffer.byteLength(JSON.stringify(text));
    if (part.length > 0 && (part.length >= EDIT_MAX_PARAGRAPHS || bytes + size > EDIT_MAX_TEXT_BYTES)) {
      parts.push(part); part = []; bytes = 0;
    }
    part.push(text);
    bytes += size;
  }
  if (part.length > 0) parts.push(part);
  return parts;
}
/**
 * Writes `paragraphs` into the Chapter of `snapshot`, which is empty or has the first paragraphs already (a run that
 * stopped between two parts). One Author Edit has the form of a paste of many paragraphs in the Web Client: the text
 * goes into one Block, and a split after each paragraph makes the next Block.
 */
async function writeChapter(project, snapshot, paragraphs, typed) {
  let revisionId = snapshot.authoritative_head_revision_id;
  let blocks = snapshot.materialized_revision.blocks;
  if (snapshot.proposal_head_revision_ids.length > 0) throw new CommandError('the Chapter has an open Proposal');
  const present = isEmptyChapter(blocks) ? 0 : blocks.length;
  if (blocks.length === 0 || (present > 0 && !isStartOf(blocks, paragraphs))) {
    throw new CommandError('the Chapter of the Editor Session is not the start of the source');
  }
  let edits = 0;
  // A typed Chapter gets one Author Edit for each paragraph, so that one Author Undo takes back one paragraph.
  const rest = paragraphs.slice(present);
  // The selection of a unit with one primitive is the place of the primitive: the Core compares the two.
  const unit = (normalized_primitives) => {
    const [first] = normalized_primitives;
    const at = normalized_primitives.length === 1 && first.kind === 'split_block' ? first.offset : 0;
    return { normalized_primitives, selection_snapshot: { coordinate_profile: COORDINATE_PROFILE, from: at, to: at } };
  };
  for (const part of typed ? rest.map((text) => [text]) : editParts(rest)) {
    const last = blocks.at(-1);
    const primitives = [];
    let target = last.manuscript_block_id;
    if (present > 0 || edits > 0) {
      // A later part starts a new Block after the last paragraph of the part before it.
      const next = uuidV7();
      primitives.push({ kind: 'split_block', manuscript_block_id: target, offset: last.text.length, new_manuscript_block_id: next });
      target = next;
    }
    primitives.push({ kind: 'replace_block_selection', manuscript_block_id: target, from: 0, to: 0, text: part.join('') });
    for (let index = 1; index < part.length; index += 1) {
      const next = uuidV7();
      primitives.push({ kind: 'split_block', manuscript_block_id: target, offset: part[index - 1].length, new_manuscript_block_id: next });
      target = next;
    }
    project.session.intents += 1;
    const response = await projectCommand(project, 'applyAuthorEdit', {
      command_schema: OPS.applyAuthorEdit.requestSchema, ...envelope(),
      editor_session_id: project.session.id,
      chapter_id: snapshot.chapter_id,
      expected_authoritative_revision_id: revisionId,
      expected_proposal_head_revision_ids: [],
      target_refs: snapshot.target_refs,
      observed_ownership_partition: snapshot.observed_ownership_partition,
      editor_contract_revision: EDITOR_CONTRACT_REVISION,
      undo_group_id: uuidV7(),
      completed_intent_record_id: uuidV7(),
      local_intent_sequence: String(project.session.intents),
      // Typed: the Enter and the text are two units, as two acts of the author in one save.
      author_edit_units: typed ? primitives.map((primitive) => unit([primitive])) : [unit(primitives)],
    }, client.applyAuthorEdit, { shared: false });
    revisionId = response.effect.authoritative_revision.revision_id;
    blocks = response.effect.authoritative_revision.blocks;
    edits += 1;
  }
  return edits;
}
const isStartOf = (blocks, paragraphs) => blocks.length < paragraphs.length
  && blocks.every((block, index) => block.block_kind === 'paragraph' && block.text === paragraphs[index]);
const sameText = (blocks, paragraphs) => blocks.length === paragraphs.length
  && blocks.every((block, index) => block.block_kind === 'paragraph' && block.text === paragraphs[index]);
const isEmptyChapter = (blocks) => blocks.length === 0 || (blocks.length === 1 && blocks[0].text === '');

// ---------- the run ----------
const args = parseArgs(process.argv.slice(2));
const work = readWork(args.work);
const safeTitle = args.title.replace(/[\\/:*?"<>|\s]+/g, '_');
const manifestPath = path.resolve(args.out ?? path.join(studyRoot, 'fixtures', 'seeded', `${safeTitle}-u${args.user}.json`));

const sessions = JSON.parse(fs.readFileSync(path.join(studyRoot, 'run', 'sessions.json'), 'utf8'));
const handles = Object.keys(sessions);
if (handles.length < args.user) fail(`run/sessions.json has no session for the user ${args.user}`);
secret = handles[args.user - 1];
const fetchImpl = sessionFetch(secret);

const totalParagraphs = work.chapters.reduce((sum, chapter) => sum + chapter.paragraphs.length, 0);
const totalChars = work.chapters.reduce((sum, chapter) => sum + characterCount(chapter.paragraphs), 0);
log(`work: ${work.volumes.length} Volume(s), ${work.chapters.length} Chapter(s), ${totalParagraphs} paragraphs, ${totalChars} characters`);
for (const chapter of work.chapters) {
  if (chapter.paragraphs.length === 0) log(`  warning: ${chapter.file} has no paragraph; its Chapter stays empty`);
}

const listed = await withRetries('listProjects', () => client.listProjects({ baseUrl: BASE_URL, fetchImpl }));
if (listed.owner_user_id !== sessions[secret]) fail(`the session ${args.user} of run/sessions.json is not the session of its User`);
const sameTitle = listed.projects.filter((item) => item.title === args.title);
if (sameTitle.length > 1 && !args.force) fail(`the user ${args.user} has ${sameTitle.length} Projects with the title ${args.title}`);
let existing = sameTitle[0];
if (existing && !args.force && fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.project_id === existing.project_scope.project_id) {
    log(`skipped: the Project ${args.title} of the user ${args.user} exists with its manifest ${manifestPath} (use --force to make it again)`);
    process.exit(0);
  }
  fail(`the manifest ${manifestPath} names another Project than the one with the title ${args.title}; use --force`);
}
if (args.force) {
  for (const item of sameTitle) {
    const project = { fetchImpl, projectId: item.project_scope.project_id };
    await deleteProject(project, item.revision);
    log(`--force: deleted the Project ${item.project_scope.project_id}`);
  }
  fs.rmSync(manifestPath, { force: true });
  existing = undefined;
  // A Project that is new has its own budget.
  budgets.shared.bucket = -1;
}

// The estimate for a new Project: one Challenge of the shared budget for the Editor Session and for each later Volume,
// and two for each later Chapter (Create Chapter, Set Current Chapter). The first window can start late in its minute.
const sharedCommands = 1 + (work.volumes.length - 1) + 2 * (work.chapters.length - 1);
const waits = Math.max(0, Math.ceil(sharedCommands / SHARED_BUDGET) - 1);
log(`estimate: ${sharedCommands} Command Challenges of the shared budget (10 in each clock minute, 5 Chapters in a minute): ${
  waits === 0 ? 'some seconds' : `${waits - 1} to ${waits} min`}${args.cooldown ? ', then up to 60s of cooldown' : ''}`);

const project = { fetchImpl, projectId: undefined, treeRevision: undefined, session: undefined, currentChapterId: undefined };
if (existing) {
  project.projectId = existing.project_scope.project_id;
  log(`continuing the Project ${project.projectId} (same title, no manifest)`);
} else {
  project.projectId = await createProject(fetchImpl, args.title, work.volumes[0], work.chapters[0].title);
  log(`created the Project ${project.projectId} with ${work.volumes[0]} / ${work.chapters[0].title}`);
}

/**
 * One round: reads the tree, then makes each absent Volume and Chapter and writes each Chapter that is not complete.
 * A round can start again after a failure, because it keeps each Chapter that is equal to the source.
 */
const reported = new Set();
let written = 0;
async function converge() {
  const tree = await readTree(project);
  project.treeRevision = tree.tree_revision;
  const results = [];
  const volumeIds = [];
  if (tree.volumes.length > work.volumes.length) fail('the Project has more Volumes than the work; use --force');
  for (const [volumeIndex, volumeTitle] of work.volumes.entries()) {
    const planned = work.chapters.filter((chapter) => chapter.volume === volumeTitle);
    let node = tree.volumes[volumeIndex];
    if (node === undefined) {
      const volumeId = await createVolume(project, volumeTitle);
      node = { volume_id: volumeId, title: volumeTitle, chapters: [] };
      log(`Volume ${volumeIndex + 1}/${work.volumes.length} ${volumeTitle}: created`);
    } else if (node.title !== volumeTitle) {
      if (node.chapters.length > 1) fail(`the Volume ${volumeIndex + 1} of the Project has the title ${node.title}, not ${volumeTitle}; use --force`);
      await renameNode(project, 'updateVolume', 'update_volume_input', 'volumeId', node.volume_id, volumeTitle, node.order);
      log(`Volume ${volumeIndex + 1}/${work.volumes.length}: renamed ${node.title} to ${volumeTitle}`);
    }
    volumeIds.push(node.volume_id);
    if (node.chapters.length > planned.length) fail(`the Volume ${volumeTitle} of the Project has more Chapters than the work; use --force`);
    for (const [chapterIndex, chapter] of planned.entries()) {
      const label = `Chapter ${results.length + 1}/${work.chapters.length} ${chapter.title}`;
      const present = node.chapters[chapterIndex];
      let chapterId;
      if (present === undefined) {
        chapterId = await createChapter(project, node.volume_id, chapter.title);
      } else {
        chapterId = present.chapter_id;
        if (present.title !== chapter.title) {
          const read = await readChapter(project, chapterId);
          if (!isEmptyChapter(read.chapter.current_revision.blocks)) {
            fail(`${label}: the Project has the Chapter ${present.title} with text at this place; use --force`);
          }
          await renameNode(project, 'updateChapter', 'update_chapter_input', 'chapterId', chapterId, chapter.title, present.order);
        }
      }
      results.push({ plan: chapter, chapterId });
      const blocks = (await readChapter(project, chapterId)).chapter.current_revision.blocks;
      if (sameText(blocks, chapter.paragraphs) || (chapter.paragraphs.length === 0 && isEmptyChapter(blocks))) {
        if (!reported.has(chapterId)) log(`${label}: ${present === undefined ? 'created, no text' : 'kept, equal to the source'}`);
      } else if (!isEmptyChapter(blocks) && !isStartOf(blocks, chapter.paragraphs)) {
        fail(`${label}: the Chapter has other text than the source; use --force`);
      } else {
        const typed = chapter === work.chapters.at(-1);
        const edits = await writeChapter(project, await snapshotOf(project, chapterId), chapter.paragraphs, typed);
        written += 1;
        log(`${label}: ${chapter.paragraphs.length} paragraphs, ${characterCount(chapter.paragraphs)} characters, ${edits} Author Edit(s)`);
      }
      reported.add(chapterId);
    }
  }
  return { results, volumeIds };
}
const ROUNDS = 5;
async function withRounds(action) {
  for (let round = 1; ; round += 1) {
    try {
      return await action();
    } catch (error) {
      if (round >= ROUNDS) fail(`stopped after ${ROUNDS} rounds: ${describe(error)}. Run the same command again to continue.`);
      log(`  round ${round} stopped: ${describe(error)}; reading the Project again in ${round * 3}s`);
      await sleep(round * 3000);
      project.session = undefined;
    }
  }
}
const converged = await withRounds(converge);
const { results, volumeIds } = converged;
// The Project opens at its last Chapter, where the author continues.
const lastChapterId = results.at(-1).chapterId;
if ((await readProject(project)).project.open.current_chapter_id !== lastChapterId) {
  await withRounds(() => snapshotOf(project, lastChapterId));
  log('the last Chapter is the current Chapter again');
}
let undoFrontierChapterId = null;
if (project.session !== undefined) {
  const state = await withRetries('getEditorSession', () => client.getEditorSession({ baseUrl: BASE_URL, fetchImpl,
    projectId: project.projectId, editorSessionId: project.session.id }));
  undoFrontierChapterId = state.author_undo_frontier_chapter_id ?? null;
  if (undoFrontierChapterId !== null && undoFrontierChapterId !== lastChapterId) {
    log('  note: the latest Author Action is not in the last Chapter (a continued run), so 撤销 in the last Chapter names another Chapter');
  }
}

// ---------- the read back ----------
const tree = await readTree(project);
const treeChapters = tree.volumes.flatMap((volume) => volume.chapters.map((chapter) => ({ ...chapter, volume: volume.title })));
const treeMatches = tree.volumes.length === work.volumes.length
  && tree.volumes.every((volume, index) => volume.title === work.volumes[index])
  && treeChapters.length === results.length
  && treeChapters.every((chapter, index) => chapter.chapter_id === results[index].chapterId
    && chapter.title === results[index].plan.title && chapter.volume === results[index].plan.volume);
if (!treeMatches) log('read back: the Volumes and the Chapters of the tree are NOT those of the work, in its order');
const chapters = [];
for (const { plan, chapterId } of results) {
  const read = await readChapter(project, chapterId);
  const blocks = read.chapter.current_revision.blocks;
  const verified = read.chapter.title === plan.title
    && (sameText(blocks, plan.paragraphs) || (plan.paragraphs.length === 0 && isEmptyChapter(blocks)));
  if (!verified) {
    const at = plan.paragraphs.findIndex((text, index) => blocks[index]?.text !== text);
    log(`read back: ${plan.title} is NOT equal to the source (${blocks.length} Blocks, ${plan.paragraphs.length} paragraphs, first difference at paragraph ${at + 1})`);
  }
  chapters.push({ title: plan.title, chapter_id: chapterId, volume: plan.volume,
    ...plan.kind === undefined ? {} : { kind: plan.kind }, source_file: plan.file,
    paragraphs: plan.paragraphs.length, chars: characterCount(plan.paragraphs), verified });
}
let productCharacterCount = null;
try {
  const statistics = await client.getStatistics({ baseUrl: BASE_URL, fetchImpl, projectId: project.projectId });
  if (statistics.completeness === 'complete') productCharacterCount = Number(statistics.manuscript.character_count);
} catch (error) { log(`  statistics read failed (${describe(error)})`); }
const opened = await readProject(project);

const allVerified = treeMatches && chapters.every((chapter) => chapter.verified);
const manifest = {
  title: args.title,
  user_index: args.user,
  project_id: project.projectId,
  volumes: work.volumes.map((title, index) => ({ title, volume_id: volumeIds[index],
    chapters: work.chapters.filter((chapter) => chapter.volume === title).length })),
  chapters,
  total_chars: totalChars,
  seeded_at: new Date().toISOString(),
  method: 'public command API',
  sha: PRODUCT_SHA,
  verified: allVerified,
  tree_verified: treeMatches,
  total_paragraphs: totalParagraphs,
  product_character_count: productCharacterCount,
  current_chapter_id: opened.project.open.kind === 'current_chapter' ? opened.project.open.current_chapter_id : null,
  source: path.relative(studyRoot, args.work).startsWith('..') ? path.basename(args.work) : path.relative(studyRoot, args.work),
  count_profile: 'storyos.statistics.unicode-16.0.0.v1: Unicode scalar values, and one line feed between two paragraphs',
  elapsed_seconds: Math.round((Date.now() - started) / 1000),
  author_undo_frontier_chapter_id: undoFrontierChapterId,
  command_challenges_shared_budget: budgets.shared.issued,
  author_edits: budgets.edit.issued,
  budget_wait_seconds: Math.round(waitedMs / 1000),
};
const failedPath = manifestPath.replace(/\.json$/, '') + '.failed.json';
if (allVerified) {
  const minute = Math.floor(Date.now() / WINDOW_MS);
  if (args.cooldown && Object.values(budgets).some((budget) => budget.bucket === minute && budget.used > 0)) {
    const ms = (minute + 1) * WINDOW_MS - Date.now() + 1000;
    log(`cooldown: waiting ${Math.ceil(ms / 1000)}s, so that the Project starts its next minute with the full budget`);
    await sleep(ms);
  }
  manifest.elapsed_seconds = Math.round((Date.now() - started) / 1000);
  fs.rmSync(failedPath, { force: true });
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, clean(`${JSON.stringify(manifest, null, 2)}\n`));
  log(`done: ${chapters.length} Chapter(s) (${written} written now), ${totalChars} characters, all read back equal; product count ${
    productCharacterCount ?? 'not ready'}; waited ${manifest.budget_wait_seconds}s for the budget`);
  log(`manifest: ${manifestPath}`);
} else {
  fs.mkdirSync(path.dirname(failedPath), { recursive: true });
  fs.writeFileSync(failedPath, clean(`${JSON.stringify(manifest, null, 2)}\n`));
  fail(`the read back is not equal to the source; see ${failedPath}`);
}
