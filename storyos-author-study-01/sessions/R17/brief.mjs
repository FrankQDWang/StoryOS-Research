import fs from 'node:fs';
for (const id of process.argv.slice(2)) {
  const r = JSON.parse(fs.readFileSync(new URL(`attempts/${id}.json`, import.meta.url), 'utf8'));
  const { probes, shots, screen_at_end, pre_close_probe, after, net, input_result, close_result, ...b } = r;
  console.log(JSON.stringify(b));
  console.log('screen_at_end', screen_at_end.chars, screen_at_end.equals_original, screen_at_end.probe.save['data-save-state'], screen_at_end.probe.save['data-unsettled-intent-count']);
  console.log('pre_close', pre_close_probe.save['data-save-state'], pre_close_probe.save['data-unsettled-intent-count'], JSON.stringify(pre_close_probe.small), JSON.stringify(pre_close_probe.notice), JSON.stringify(pre_close_probe.noticeRect));
  const { probe, ...a } = after; console.log('after', JSON.stringify(a), 'state', probe.save?.['data-save-state'], JSON.stringify(probe.small), JSON.stringify(probe.notice), JSON.stringify(probe.alerts));
  console.log('net', JSON.stringify(net));
  console.log(probes.map((p) => [p.at_s, p.load, p.save['data-save-state'], p.save['data-unsettled-intent-count'], p.len, p.statChars, JSON.stringify(p.small), JSON.stringify((p.notice ?? '').slice(0, 12)), JSON.stringify(p.noticeRect)].join(' ')).join('\n'));
}
