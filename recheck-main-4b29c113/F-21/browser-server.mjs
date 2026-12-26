// One browser for more than one recheck script, so that the group never has more than two browsers.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/home/user/storyos-recheck/harness/a.mjs')('playwright');
const server = await chromium.launchServer();
fs.writeFileSync('/tmp/claude-0/s/251886641984/scratchpad/browser-ws', server.wsEndpoint());
process.on('SIGTERM', async () => { await server.close(); process.exit(0); });
