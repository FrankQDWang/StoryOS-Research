#!/bin/bash
# usage: savequote.sh REF OUTFILE  -- reads an element's full text and stores it as plain text
node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs C02 read --ref "$1" -m "读全文存档" | python3 -c "
import json,sys
raw=sys.stdin.read()
d=json.JSONDecoder().raw_decode(raw)[0]
open(sys.argv[1],'w',encoding='utf-8').write(d.get('text',''))
print(d.get('text',''))
" "$2"
