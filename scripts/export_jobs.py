"""Write the cleaned fresher feed for the frontend. Run from the repo root:
    python scripts/export_jobs.py
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from jobfeed.feed import load, search

jobs = search(load(), fresher_only=True)  # cleaned, deduped, newest first
out = os.path.join("frontend", "data", "fresher-feed.json")
with open(out, "w") as f:
    json.dump(jobs, f, indent=1)
print(f"wrote {len(jobs)} jobs to {out}")
