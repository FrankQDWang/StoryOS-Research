#!/bin/bash
# compact state: paragraphs as "len:text" plus selection
/home/user/storyos-research/storyos-author-study-01/sessions/R01/st.sh "$1" | awk '/^sel|^float|^本章/{print; next} /^active/{next} {printf "  [%s] %s(%s) %s\n",$1,$3,$4,$5}'
