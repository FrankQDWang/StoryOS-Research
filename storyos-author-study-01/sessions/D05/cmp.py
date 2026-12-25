import json,subprocess,sys,difflib,re
H=['node','/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','D05']
snap=subprocess.run(H+['snap'],capture_output=True,text=True).stdout.splitlines()
ref=None;seen=False
for l in snap:
    if 'heading "第一章" [level=2]' in l: seen=True; continue
    if seen:
        m=re.match(r'\s*- generic (\[active\] )?\[ref=(e\d+)\]:\s*$',l)
        if m: ref=m.group(2); break
print('editor ref',ref)
out=subprocess.run(H+['read','--ref',ref,'-m','核对正文'],capture_output=True,text=True).stdout
j=json.loads(out.strip().splitlines()[0])
actual=[p for p in j['text'].split('\n') if p!='']
exp=[p for p in open(sys.argv[1]).read().split('\n') if p!='']
if actual==exp:
    print('MATCH',len(''.join(exp)),'chars',len(exp),'paras')
else:
    print('MISMATCH')
    for l in difflib.unified_diff(exp,actual,'expected','actual',lineterm='',n=0): print(l)
