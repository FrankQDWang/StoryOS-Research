// One headless browser that the recheck scripts of F-01 to F-07 share, so this group has at most 2 browsers.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('/home/user/storyos-recheck/harness/a.mjs')('playwright');
const server = await chromium.launchServer({ headless: true });
fs.writeFileSync('/home/user/storyos-recheck/results/.g1-browser-ws', server.wsEndpoint());
process.on('SIGTERM', async () => { fs.rmSync('/home/user/storyos-recheck/results/.g1-browser-ws', { force: true }); await server.close(); process.exit(0); });
