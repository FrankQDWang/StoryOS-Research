import sys,json,re
exp=open(sys.argv[1]).read().strip().split('\n')
raw=sys.stdin.read()
m=re.search(r'\{"ok".*?\}\s*$',raw.split('\n')[0])
try:
    txt=json.loads(raw.split('\n')[0])['text']
except Exception:
    txt=raw
act=[l for l in txt.split('\n') if l.strip()!='']
print('expected paras',len(exp),'actual paras',len(act))
ok=True
for i in range(max(len(exp),len(act))):
    e=exp[i] if i<len(exp) else None
    a=act[i] if i<len(act) else None
    if e!=a:
        ok=False
        print('DIFF para',i+1); print(' E:',repr(e)); print(' A:',repr(a))
print('MATCH' if ok else 'MISMATCH')
