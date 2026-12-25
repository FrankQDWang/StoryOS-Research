#!/bin/bash
# prints the enabled state of 撤销/重做 in the 更多 menu, then closes the menu
cd /home/user/storyos-research/storyos-author-study-01
node harness/a.mjs R13 click --role button --name 更多 --exact true --quiet -m "${1:-看更多菜单}" >/dev/null
node harness/a.mjs R13 eval --script "[...document.querySelectorAll('[role=menuitem]')].map(e=>e.innerText.replace(/\n/g,' ')+(e.getAttribute('aria-disabled')==='true'||e.hasAttribute('data-disabled')||e.disabled?' [不可用]':' [可用]'))" -m "${1:-看更多菜单}：读菜单项" | python3 -c "import sys,json; print(json.dumps(json.load(sys.stdin).get('value'),ensure_ascii=False))"
[ -n "$2" ] && node harness/a.mjs R13 shot --name "$2" >/dev/null
node harness/a.mjs R13 press --key Escape --quiet >/dev/null
