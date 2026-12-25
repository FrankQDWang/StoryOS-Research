import json,sys
d=json.loads(open(sys.argv[1]).read().split('\n')[0])['value']
t0=d['firstKey'][0] if d['firstKey'] else d['log'][0]['t']
print('entries',d['n'],'keys',d['nKeys'],'firstKey',d['firstKey'],'lastKey',d['lastKey'], 'typing span ms', (d['lastKey'][0]-d['firstKey'][0]) if d['firstKey'] else None, 'dump at', d['now']-t0)
prevS=None; prevV=None
for e in d['log']:
    S=(e.get('saveState'), e.get('failure'))
    V=(e.get('smallText'), e.get('smallW'), e.get('notice'), e.get('hits'), e.get('lines'), e.get('dialogs'), e.get('pseudo'))
    if S!=prevS or V!=prevV:
        print(f"{e['t']-t0:>7} ms  state={S[0]} unsettled={e.get('unsettled')} failure={S[1]!r} | VISIBLE small={V[0]!r} w={V[1]} notice={V[2]!r} hits={V[3]!r} lines={V[4]!r} dialogs={V[5]!r} pseudo={V[6]!r} status={e.get('statusText')!r} edLen={e.get('edLen')}")
    prevS=S; prevV=V
