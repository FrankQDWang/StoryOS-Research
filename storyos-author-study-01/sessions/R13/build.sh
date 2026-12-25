#!/bin/bash
# usage: build.sh <title> <delay_ms>   builds two chapters with three paragraphs each
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R13"; t=$1; d=${2:-45}
$A home --quiet -m "$t：回首页" >/dev/null
$A fill --label 项目标题 --value "$t" --quiet -m "$t：填标题" >/dev/null
$A click --role button --name 创建项目 --quiet -m "$t：创建项目" >/dev/null
$A idle --quiet_ms 2000 --quiet >/dev/null
$A click --role paragraph --nth 0 --quiet -m "$t：点第一章正文" >/dev/null
$A type --value "一章甲段：周砚在渡口等了三天船。" --delay $d --quiet -m "$t：一章甲" >/dev/null
$A press --key Enter --quiet >/dev/null
$A type --value "一章乙段：第四天清晨雾散了，船还是没有来。" --delay $d --quiet -m "$t：一章乙" >/dev/null
$A press --key Enter --quiet >/dev/null
$A type --value "一章丙段：他决定沿着河岸往下游走。" --delay $d --quiet -m "$t：一章丙" >/dev/null
$A idle --quiet_ms 3000 --quiet >/dev/null
$A click --role button --name 新建 --exact true --quiet -m "$t：新建" >/dev/null
$A click --role menuitem --name 创建章 --quiet -m "$t：创建章" >/dev/null
$A type --value "第二章" --delay 120 --quiet -m "$t：章标题" >/dev/null
$A press --key Enter --quiet >/dev/null
$A idle --quiet_ms 2000 --quiet >/dev/null
$A type --value "二章甲段：下游的镇子叫白沙。" --delay $d --quiet -m "$t：二章甲" >/dev/null
$A press --key Enter --quiet >/dev/null
$A type --value "二章乙段：镇口有个卖茶的老人认出了他的口音。" --delay $d --quiet -m "$t：二章乙" >/dev/null
$A press --key Enter --quiet >/dev/null
$A type --value "二章丙段：老人说，渡口的船半个月前就沉了。" --delay $d --quiet -m "$t：二章丙" >/dev/null
$A idle --quiet_ms 5000 --quiet >/dev/null
echo "load=$(cut -d' ' -f1 /proc/loadavg)"; sessions/R13/st.sh "$t：建好后的状态"
