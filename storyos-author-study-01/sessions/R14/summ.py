import json,sys,re
for name in sys.argv[1:]:
    rows=[json.loads(l) for l in open(f'sessions/R14/polls/{name}.jsonl')]
    obs=[r for r in rows if r['kind']=='observer'][0]['entries'] or []
    start=[r for r in rows if r['kind']=='start'][0]; sent=[r for r in rows if r['kind']=='sent'][0]
    print('==',name,'load start',start['load'],'sent',sent['load'],'wall',start['wall'])
    prev=None
    base=None
    for e in obs:
        if e['dispatch']!=prev: print('  dispatch',e['s'],e['dispatch'],'len',e['len'],repr(e['tail'][-30:])); prev=e['dispatch']
    # first after s>=0 where tail lacks 正在处理
    post=[e for e in obs if e['s']>=0]
    proc=[e for e in post if '正在处理' in e['tail']]
    nonproc=[e for e in post if '正在处理' not in e['tail']]
    if proc: print('  processing text first',proc[0]['s'],'last',proc[-1]['s'])
    if nonproc: print('  first non-processing change',nonproc[0]['s'],repr(nonproc[0]['tail'][-25:]))
    # gaps > 1.5s between consecutive observer entries
    for a,b in zip(post,post[1:]):
        if b['s']-a['s']>1.5: print('  gap',a['s'],'->',b['s'],repr(b['tail'][-40:]))
    polls=[r for r in rows if r['kind']=='poll']
    seen=set()
    for r in polls:
        k=(r['dispatch'],tuple(r['buttons'] or []),r.get('count'))
        if k not in seen: seen.add(k); print('  poll',r['s'],r['dispatch'],r['buttons'],r.get('count'))
    for r in rows:
        if r['kind'] in('stop-click',): print('  ',r)
    last=[r for r in polls if r.get('text')]
    if last: print('  FINAL TEXT TAIL:',repr(last[-1]['text'][-400:]))
