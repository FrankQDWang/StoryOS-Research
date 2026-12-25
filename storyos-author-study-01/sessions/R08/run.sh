#!/bin/bash
# Runs one attempt and prints a short record.
cd /home/user/storyos-research/storyos-author-study-01/sessions/R08
cut -d" " -f1-3 /proc/loadavg
node attempt.mjs "$@" | node -e '
const r=JSON.parse(require("fs").readFileSync(0,"utf8")); for (const k of ["live_after_return","outside_just_after_typing","outside_after_return","dialogs_before_leave","dialogs_after_return","paragraphs","leave_result","label","text_file","requests_after_last_key_tail","title","started","finished","input_events","type_cmd_ms","is_prefix","url_after_leave_step","non_200","console_or_page_errors"]) delete r[k]; r.status_timeline=(r.status_timeline||[]).map(x=>`${x.t_from_first_key_s}s/${x.t_from_last_key_s}s:${x.status}`); console.log(JSON.stringify(r))'
