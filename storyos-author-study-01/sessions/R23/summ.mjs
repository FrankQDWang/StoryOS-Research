// Prints a short summary of the run_case output on standard input.
import fs from 'node:fs';
const lines = fs.readFileSync(0, 'utf8').split('\n');
let tag = '';
for (const line of lines) {
  if (line.startsWith('===')) { console.log('\n' + line); continue; }
  if (line.startsWith('--- ')) { tag = line.slice(4); continue; }
  if (line.startsWith('页面变化') || line.startsWith('+ ') || line.startsWith('- ') || line.startsWith('（页面')) { if (/Ctrl/.test(tag)) console.log('   [' + tag + '] ' + line.slice(0, 160)); continue; }
  if (!line.startsWith('{')) continue;
  let o; try { o = JSON.parse(line); } catch { console.log('   [' + tag + '] ' + line.slice(0, 300)); continue; }
  if (o.screenshot) { console.log('   shot ' + o.screenshot); continue; }
  const v = o.value;
  if (v && v.paras) {
    console.log(`[${tag}] ${v.count} paras=${JSON.stringify(v.paras)} sel=${v.sel.anchor}@${v.sel.aOff}${v.sel.collapsed ? '' : ' RANGE'} announce=${JSON.stringify(v.announce)}`);
    if (Array.isArray(v.log)) for (const e of v.log) {
      if (e.k === 'paste' && e.phase === 'capture') console.log(`     paste types=${e.types} html=${JSON.stringify((e.html || '').slice(0, 160))}`);
      else if (e.k === 'paste') console.log(`     paste defaultPrevented=${e.defaultPrevented}`);
      else if (e.k === 'error') console.log(`     ERROR ${e.msg}`);
      else if (e.k === 'securitypolicyviolation') console.log(`     CSP ${e.violatedDirective} sample=${e.sample} ${e.disposition}`);
      else if (e.phase === 'capture' && e.inputType !== 'insertText' && e.inputType !== 'insertParagraph') console.log(`     ${e.k} ${e.inputType}`);
    }
  } else if (v && typeof v === 'object') console.log(`[${tag}] ${JSON.stringify(v).slice(0, 400)}`);
}
