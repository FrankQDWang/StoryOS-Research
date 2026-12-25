import sys, json, re
raw = sys.stdin.read()
line = [l for l in raw.splitlines() if l.startswith('{')][0]
text = json.loads(line)["text"]
got = [p for p in re.split(r'\n+', text) if p != '']
exp = [p for p in open(sys.argv[1], encoding='utf-8').read().split('\n') if p != '']
print("paragraphs got/expected:", len(got), len(exp), "chars:", sum(map(len, got)), sum(map(len, exp)))
print("MATCH" if got == exp else "MISMATCH")
if got != exp:
    for i in range(max(len(got), len(exp))):
        g = got[i] if i < len(got) else None
        e = exp[i] if i < len(exp) else None
        if g != e:
            print("para", i + 1, "\n  expected:", e, "\n  actual:  ", g)
