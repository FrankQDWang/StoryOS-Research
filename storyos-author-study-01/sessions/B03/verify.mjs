// usage: node verify.mjs <ref> <expected-file>
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const [ref, file] = process.argv.slice(2);
const out = execFileSync('node', ['/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','B03','read','--ref',ref,'-m','核对正文'], {encoding:'utf8'});
const j = JSON.parse(out.split('\n')[0]);
const norm = s => s.split(/\n+/).map(x=>x.trim()).filter(Boolean);
const a = norm(j.text), e = norm(readFileSync(file,'utf8'));
let ok = a.length===e.length;
for (let i=0;i<Math.max(a.length,e.length);i++){ if(a[i]!==e[i]){ ok=false; console.log('DIFF para',i+1,'\n  expected:',e[i],'\n  actual:  ',a[i]); } }
console.log(ok?'MATCH':'MISMATCH','paras actual',a.length,'expected',e.length,'chars',a.join('').length);
