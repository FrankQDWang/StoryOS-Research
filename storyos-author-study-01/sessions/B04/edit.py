#!/usr/bin/env python3
"""usage: edit.py <chapter> <old> <new> [--msg m]
Keeps drafts/chN_expected.txt and cursor state in drafts/.cursor_chN (offset in chars, newline = 1).
Cursor state 'END' means end of document."""
import sys,subprocess,os
ch,old,new=sys.argv[1],sys.argv[2],sys.argv[3]
msg=sys.argv[4] if len(sys.argv)>4 else 'edit'
base='/home/user/storyos-research/storyos-author-study-01/sessions/B04/drafts/'
ef=base+f'{ch}_expected.txt'; cf=base+f'.cursor_{ch}'
txt=open(ef).read()
assert txt.count(old)==1, f'old occurs {txt.count(old)} times'
cur=open(cf).read().strip() if os.path.exists(cf) else 'END'
cur=len(txt) if cur=='END' else int(cur)
pos=txt.index(old)
A=['node','/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','B04']
def run(*a):
    r=subprocess.run(A+list(a),capture_output=True,text=True)
    out=[l for l in r.stdout.split('\n') if ('alert' in l or '本章' in l or '"ok":false' in l or (l.startswith('+ ') or l.startswith('- ')))]
    print('\n'.join(l[:200] for l in out))
d=pos-cur
if d<0: run('press','--key','ArrowLeft','--times',str(-d),'-m',msg+'：移动光标')
elif d>0: run('press','--key','ArrowRight','--times',str(d),'-m',msg+'：移动光标')
if old:
    run('press','--key','Shift+ArrowRight','--times',str(len(old)),'-m',msg+'：选中')
if new:
    run('type','--value',new,'-m',msg)
else:
    run('press','--key','Delete','-m',msg)
txt=txt[:pos]+new+txt[pos+len(old):]
open(ef,'w').write(txt); open(cf,'w').write(str(pos+len(new)))
