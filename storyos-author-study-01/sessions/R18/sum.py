# Prints a compact form of an attempt log of R18: one line for each editor state.
import json, sys
for line in open(sys.argv[1]):
    line = line.strip()
    if not line.startswith('{'):
        print(line); continue
    try: d = json.loads(line)
    except Exception: print(line[:200]); continue
    v = d.get('value')
    if isinstance(v, dict) and 'paras' in v:
        print(f"  [{v['t'][11:23]}] focus={v['focus']} sel={v['sel']['para']}:{v['sel']['offset']} {v['count']} notes={v['notes']}")
        for i, p in enumerate(v['paras']): print(f"      P{i+1}: {p}")
    else:
        d.pop('url', None); print(json.dumps(d, ensure_ascii=False)[:220])
