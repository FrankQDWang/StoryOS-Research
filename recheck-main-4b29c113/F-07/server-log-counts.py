# F-07: counts the POST commands in the log of the test server (read only) and tells which had an overlap with another POST command.
import json, collections, datetime
rows = []
for line in open('/home/user/storyos-recheck/run/server.err'):
    try: d = json.loads(line)
    except ValueError: continue
    s = d.get('span') or {}
    if d.get('fields', {}).get('message') == 'close' and s.get('name') == 'request_span' and s.get('method') == 'POST' and s.get('status') and 'challenges' not in s['route']:
        t = datetime.datetime.fromisoformat(d['timestamp'].replace('Z', '+00:00')).timestamp()
        rows.append((t - s['elapsed_us'] / 1e6, t, s['route'].replace('/api/v1/projects/{project_id}', ''), s['status']))
rows.sort()
def overlap(i):
    a, b = rows[i][0], rows[i][1]
    j = i - 1
    while j >= 0 and rows[j][0] > a - 3:
        if rows[j][1] > a: return True
        j -= 1
    return i + 1 < len(rows) and rows[i + 1][0] < b
t = lambda x: datetime.datetime.utcfromtimestamp(x).isoformat(timespec='seconds') + 'Z'
print('from', t(rows[0][0]), 'to', t(rows[-1][1]), 'commands', len(rows))
c = collections.Counter((overlap(i), r[3] >= 500) for i, r in enumerate(rows))
print('overlap with another command: 5xx', c[(True, True)], 'of', c[(True, True)] + c[(True, False)])
print('no overlap: 5xx', c[(False, True)], 'of', c[(False, True)] + c[(False, False)])
for k, v in sorted(collections.Counter((r[2], r[3]) for r in rows).items()): print(k, v)
