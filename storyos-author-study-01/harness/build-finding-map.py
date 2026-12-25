#!/usr/bin/env python3
"""Merges the candidate maps (evidence/notes/finding-map/m*.json) with the changes of the second readers
(m*.challenge.json) and the coordinator assignments of the rows that the catalog did not cover.
Writes evidence/notes/finding-map.json: one row for each reviewer candidate, and the session counts of each finding."""
import collections
import glob
import json
import os

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTES = os.path.join(STUDY, "evidence", "notes")
# Rows that the first catalog did not cover. The coordinator assigned them to the two clusters added after the map.
EXTRA = json.load(open(os.path.join(NOTES, "finding-map", "coordinator-extra.json"), encoding="utf-8"))


def main():
    rows = {}
    for path in sorted(glob.glob(os.path.join(NOTES, "finding-map", "m?.json"))):
        for row in json.load(open(path, encoding="utf-8"))["rows"]:
            rows[(row["session"], row["idx"])] = dict(row, changed_by=None)
    for path in sorted(glob.glob(os.path.join(NOTES, "finding-map", "m?.challenge.json"))):
        for change in json.load(open(path, encoding="utf-8")).get("changes", []):
            key = (change["session"], change["idx"])
            if key in rows:
                rows[key].update(finding=change["to"], role=change.get("role") or rows[key]["role"],
                                 why=change.get("why", ""), changed_by="second reader")
    for item in EXTRA:
        key = (item["session"], item["idx"])
        if key in rows and rows[key]["finding"] == "OTHER":
            rows[key].update(finding=item["finding"], changed_by="coordinator")
    # The title of each candidate, from the review file.
    for (session, idx), row in rows.items():
        review = json.load(open(os.path.join(STUDY, "sessions", session, "review.json"), encoding="utf-8"))
        candidate = review["candidate_findings"][idx]
        row.update(title=candidate["title"], category=candidate["category"], severity_guess=candidate["severity_guess"])
    total = sum(len(json.load(open(p, encoding="utf-8"))["candidate_findings"])
                for p in glob.glob(os.path.join(STUDY, "sessions", "[A-E]0*", "review.json")))
    counts = collections.defaultdict(lambda: {"occurrence": set(), "related": set(), "counter_example": set()})
    for (session, _), row in rows.items():
        counts[row["finding"]][row["role"] if row["role"] in ("occurrence", "related", "counter_example") else "occurrence"].add(session)
    out = {"candidates_in_reviews": total, "rows_mapped": len(rows),
           "by_finding": {k: {role: sorted(v) for role, v in roles.items()} for k, roles in sorted(counts.items())},
           "rows": [rows[k] for k in sorted(rows)]}
    json.dump(out, open(os.path.join(NOTES, "finding-map.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"candidates {total}, mapped {len(rows)}")
    for k, roles in sorted(counts.items()):
        print(f"  {k}: occurrence {len(roles['occurrence'])} sessions, related {len(roles['related'])}, counter {len(roles['counter_example'])}")


if __name__ == "__main__":
    main()
