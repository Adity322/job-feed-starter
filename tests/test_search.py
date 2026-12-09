from fastapi.testclient import TestClient

from api import app
from jobfeed.feed import load, search

JOBS = load()


def test_search_default_is_fresher_only_and_newest_first():
    res = search(JOBS)
    assert res and all(j["experience"] for j in res)
    dates = [j["posted_on"] for j in res]
    assert dates == sorted(dates, reverse=True)


def test_search_city_is_case_and_alias_insensitive():
    a = search(JOBS, city="bangalore")
    b = search(JOBS, city="BENGALURU")
    assert a and [j["id"] for j in a] == [j["id"] for j in b]
    assert all(j["city"] == "Bengaluru" for j in a)


def test_search_role_contains_ignores_case():
    res = search(JOBS, role_contains="ANALYST")
    assert res and all("analyst" in j["title"].lower() for j in res)


def test_search_fresher_only_false_returns_more():
    assert len(search(JOBS, fresher_only=False)) > len(search(JOBS))


def test_api_jobs_endpoint():
    c = TestClient(app)
    r = c.get("/jobs", params={"city": "Pune", "q": "analyst"})
    assert r.status_code == 200
    body = r.json()
    assert body["count"] == len(body["jobs"])
    assert all(j["city"] == "Pune" and "analyst" in j["title"].lower() for j in body["jobs"])