#!/bin/bash
# helper: put cursor at end of manuscript of the book on screen; print book title on screen
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs D02"
snap=$($A snap)
title=$(echo "$snap" | grep -oE 'button "(迟到的回信|退潮线)" \[ref=[a-z0-9]+\]' | head -1)
last=$(echo "$snap" | sed "/complementary \"写作助手对话\"/,\$d" | awk '/generic \[active\]|generic \[ref=[a-z0-9]+\]:$/{inblk=1} /paragraph \[ref=[a-z0-9]+\]: /{l=$0} END{print l}' | grep -oE 'ref=[a-z0-9]+' | head -1 | cut -d= -f2)
echo "ON SCREEN: $title ; last para ref: $last"
$A click --ref "$last" -m "核对书名后点最后一段" | head -1
$A press --key Control+End -m "光标到文末" | head -1
