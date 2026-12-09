# NOTES
**What broke:** freshers were missing and duplicates slipped through.
- `min_years` used the last number, so "0-2 yrs" became 2 and "1-3 years" became 3 and both were dropped.
- `normalize_city` matched aliases case-sensitively ("Bangalore" was not cleaned, "bangalore" was).
- `dedupe` compared raw text, so "DATA ANALYST"/"Data Analyst" and "pune"/"Pune" counted as different posts.
- Plain `pytest -q` could not import `jobfeed` (no path config).
**What I changed:** `min_years` returns the smallest number; `normalize_city` lowercases before the lookup; `dedupe` keys on company, title and normalized city, ignoring case and spaces (URL not in the key, so `?utm_source=` no longer matters); added `pytest.ini`.
**What I threw away:** the `nums[-1]` logic, the case-sensitive dedupe key and exact-match alias lookup. Tests untouched.