# Compare the manuscript paragraphs on screen (from a snap file) with my expected drafts.
import re,sys
snap=open(sys.argv[1],encoding='utf-8').read()
seg=snap.split('heading "第一章"',1)[1].split('写作助手对话',1)[0]
actual=[m.group(1) for m in re.finditer(r'- paragraph \[ref=\w+\]: (.+)',seg)]
exp=[]
for f in sys.argv[2:]:
    exp+= [l for l in open(f,encoding='utf-8').read().split('\n') if l.strip()]
trunc=[a for a in actual if '〔共' in a]
ok=True
if len(actual)!=len(exp): ok=False; print('PARA COUNT',len(actual),len(exp))
for i,(a,e) in enumerate(zip(actual,exp)):
    if '〔共' in a:
        pre=a.split('…〔共')[0]
        if not e.startswith(pre): ok=False; print('DIFF',i,a,'|',e)
    elif a!=e: ok=False; print('DIFF',i,a,'|',e)
print('MATCH' if ok else 'MISMATCH','paras',len(actual),'truncated',len(trunc))
