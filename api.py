"""Small HTTP API: GET /jobs?city=Pune&q=analyst  ->  JSON, newest first."""
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from jobfeed.feed import load, search

app = FastAPI(title="Fresher Job Feed")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])

JOBS = load()


@app.get("/jobs")
def jobs(
    city: Optional[str] = None,
    q: Optional[str] = None,
    fresher_only: bool = Query(True),
):
    results = search(JOBS, city=city, role_contains=q, fresher_only=fresher_only)
    return {"count": len(results), "jobs": results}