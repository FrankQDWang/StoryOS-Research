#!/usr/bin/env python3
# usage: cmp.py <ref> <expected-file>  -- compares editor text against my expected text
import sys,json,subprocess,re,difflib
ref,exp=sys.argv[1],sys.argv[2]
out=subprocess.run(['node','/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','D01','read','--ref',ref],capture_output=True,text=True).stdout
t=json.loads(out.strip().splitlines()[0])['text']
m=re.match(r'^(.*?)\n\n(.*)\n\n本章 (\d+) 字',t,re.S)
if not m:
    print('RAW',repr(t)); sys.exit(1)
body=m.group(2)
e=open(exp).read().rstrip('\n')
e2=e.replace('\n','\n\n')
print('title',m.group(1),'count',m.group(3),'paras_screen',len(body.split('\n\n')),'paras_expected',len(e.split('\n')))
if body==e2: print('MATCH 逐字一致')
else:
    print('MISMATCH')
    for a,b in zip(body.split('\n'),e2.split('\n')):
        if a!=b: print(' screen:',repr(a)); print(' expect:',repr(b))
    print(' raw screen body:',repr(body))
