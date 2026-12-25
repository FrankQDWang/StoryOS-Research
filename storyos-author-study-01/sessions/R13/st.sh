#!/bin/bash
cd /home/user/storyos-research/storyos-author-study-01 && node harness/a.mjs R13 eval --script "$(cat sessions/R13/state.js)" -m "${1:-读状态}" | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps(d.get('value',d),ensure_ascii=False))"
