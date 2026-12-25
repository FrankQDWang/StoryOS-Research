import sys, json, difflib
raw = sys.stdin.read()
j = json.loads(raw[raw.index('{'):raw.rindex('}')+1])
got = [l for l in j['text'].split('\n') if l.strip() != '']
exp = [l for l in open(sys.argv[1]).read().split('\n') if l.strip() != '']
print('paragraphs got', len(got), 'expected', len(exp), 'chars got', sum(map(len, got)), 'expected', sum(map(len, exp)))
if got == exp:
    print('MATCH')
else:
    for d in difflib.unified_diff(exp, got, 'expected', 'screen', lineterm='', n=0):
        print(d)
