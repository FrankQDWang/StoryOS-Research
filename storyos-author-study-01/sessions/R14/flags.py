import json,sys
rows=[json.loads(l) for l in open(f'sessions/R14/polls/{sys.argv[1]}.jsonl')]
prev=None;last=''
for r in rows:
    if r['kind']=='poll':
        if r.get('text') is not None: last=r['text']
        flag=(r['dispatch'],tuple((r['buttons'] or [])[-3:]),last[-70:])
        if flag!=prev: print(r['s'],r['dispatch'],(r['buttons'] or [])[-3:],repr(last[-110:])); prev=flag
    elif r['kind'] in('shot','end','stop-click','sent'): print(r)
print('last poll s',[r['s'] for r in rows if r['kind']=='poll'][-1])
