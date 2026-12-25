#!/usr/bin/env python3
# reports which of my expected files the editor body (ref e70) currently matches
import sys,json,subprocess,glob
ref=sys.argv[1]; pat=sys.argv[2] if len(sys.argv)>2 else 'drafts/T3_S*.txt'
out=subprocess.run(['node','/home/user/storyos-research/storyos-author-study-01/harness/a.mjs','D01','read','--ref',ref],capture_output=True,text=True).stdout
body=json.loads(out.strip().splitlines()[0])['text']
hit=[f for f in sorted(glob.glob(pat)) if open(f).read().rstrip('\n').replace('\n','\n\n')==body]
print('matches',hit if hit else 'NONE: '+repr(body))
