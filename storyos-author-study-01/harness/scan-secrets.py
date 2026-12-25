#!/usr/bin/env python3
"""Refuses a commit of the study folder that holds a credential. Run it before each commit.

It searches each tracked or staged text file for the synthetic session handles of this run, for the challenge
secret, and for the usual shapes of a key, a cookie, an authorization header and a database address with a password.
"""
import json
import os
import re
import subprocess
import sys

study = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
needles = []
sessions = os.path.join(study, "run", "sessions.json")
if os.path.exists(sessions):
    needles += list(json.load(open(sessions)).keys())
secret = os.path.join(study, "run", "challenge-secret")
if os.path.exists(secret):
    needles.append(open(secret).read().strip())
patterns = [re.compile(p) for p in [
    r"(?i)authorization['\"]?\s*[:=]\s*['\"]?bearer\s+(?!proxy-injected)[A-Za-z0-9._-]{12,}",
    r"storyos_session=[0-9a-f]{16,}",
    r"postgres(?:ql)?://[^\s:/@]+:[^\s@/]+@(?!127\.0\.0\.1)",
    r"\bsk-[A-Za-z0-9]{20,}\b",
    r"\bghp_[A-Za-z0-9]{20,}\b",
    r"(?i)(api[_-]?key|secret|password)['\"]?\s*[:=]\s*['\"][A-Za-z0-9+/=_-]{24,}['\"]",
    r"[A-Za-z0-9._%+-]+@(gmail|outlook|qq|163)\.com",
]]
files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", study], capture_output=True, text=True,
                       cwd=study).stdout.split("\n")
bad = []
scanned = binary = 0
# An image or an archive has no text to search. Each other file is searched, also when it is not valid UTF-8.
BINARY = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".zip", ".gz", ".woff2", ".ico")
for name in filter(None, files):
    path = os.path.join(study, os.path.relpath(name, ".")) if not os.path.isabs(name) else name
    path = os.path.join(study, name) if not os.path.exists(path) else path
    if name.lower().endswith(BINARY):
        binary += 1
        continue
    try:
        text = open(path, "rb").read().decode("utf-8", errors="replace")
    except (FileNotFoundError, IsADirectoryError):
        continue
    scanned += 1
    if os.path.abspath(path) == os.path.abspath(__file__):
        continue
    for needle in needles:
        if needle in text:
            bad.append((name, "session handle or challenge secret"))
    for pattern in patterns:
        if pattern.search(text):
            bad.append((name, pattern.pattern[:40]))
for name, why in bad:
    print(f"SECRET-SHAPED TEXT: {name}: {why}")
print(f"text files searched: {scanned}; images and archives not searched: {binary}")
print(f"scanned {len(files)} files, {len(bad)} hits")
sys.exit(1 if bad else 0)
