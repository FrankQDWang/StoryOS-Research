// usage: node check.mjs <chapter-button-name> <expected-file>  — open a chapter from the outline, read its text, compare with my draft
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const [name, file] = process.argv.slice(2);
const run = (...a) => execFileSync('node', ['/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','B03',...a], {encoding:'utf8'});
const out = run('click','--role','button','--name',name,'-m','打开「'+name+'」核对正文');
const lines = out.split('\n');
let ref=null;
{ const m = out.match(/^\+ - paragraph \[ref=([a-z]\d+e)(\d+)\]/m); if(m) ref = m[1]+(Number(m[2])-1); }
const cnt = (out.match(/本章 \d+ 字/)||[''])[0];
if(!ref){ console.log('NO EDITOR REF FOUND; count:',cnt); console.log(lines.filter(l=>/generic|heading/.test(l)).slice(0,12).join('\n')); process.exit(0); }
const j = JSON.parse(run('read','--ref',ref,'-m','核对正文').split('\n')[0]);
const norm = s => s.split(/\n+/).map(x=>x.trim()).filter(Boolean);
const a = norm(j.text), e = norm(readFileSync(file,'utf8'));
let ok = a.length===e.length;
for (let i=0;i<Math.max(a.length,e.length);i++){ if(a[i]!==e[i]){ ok=false; console.log('DIFF para',i+1,'\n  expected:',e[i],'\n  actual:  ',a[i]); } }
console.log(name, ok?'MATCH':'MISMATCH','paras actual',a.length,'expected',e.length,'chars',a.join('').length, cnt, 'ref', ref);
