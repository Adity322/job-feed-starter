# Fresher Job Feed

A small job feed for freshers. It cleans `data/jobs.json` (325 fictional posts) into a duplicate-free feed of jobs that accept 0 to 1 years of experience, serves it through an API, and shows it in a mobile-first web page.

- **Backend (Python, FastAPI):** cleaning and search logic in `jobfeed/feed.py`, HTTP endpoint in `api.py`.
- **Frontend (Next.js, TypeScript, Tailwind):** city dropdown, role search, and cards that fade in as you scroll.
- **Live demo:** https://job-feed-starter-nu.vercel.app
- **Live API:** https://job-feed-starter-nzhz.onrender.com/docs (free tier, so the first request after a quiet period can take up to a minute)
- **Video walkthrough:** https://drive.google.com/file/d/1klRvjNl867E7qfG6mnZhEsC3ceZl7eic/view?usp=sharing
- **Link between them:** the page calls the API, and falls back to a bundled copy of the feed if the API is down.

## Project layout

```
job-feed-starter/
├── jobfeed/
│   └── feed.py               cleaning + search() logic
├── api.py                    FastAPI app: GET /jobs
├── data/
│   └── jobs.json             raw data (325 posts)
├── tests/
│   ├── test_feed.py          original tests
│   └── test_search.py        search() and API tests
├── scripts/
│   └── export_jobs.py        writes the cleaned feed for the frontend
├── frontend/                 Next.js app (deploy this folder on Vercel)
│   ├── app/
│   │   ├── layout.tsx        page shell, fonts, metadata
│   │   ├── page.tsx          loads the bundled feed and renders JobFeed
│   │   └── globals.css       Tailwind + scroll-reveal animation
│   ├── components/
│   │   └── JobFeed.tsx       search box, city dropdown, job cards, API call + fallback
│   ├── data/
│   │   └── fresher-feed.json cleaned feed used as the fallback (generated)
│   ├── .env.example          NEXT_PUBLIC_API_URL
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── next.config.mjs
│   └── postcss.config.mjs
├── requirements.txt          Python dependencies
├── pytest.ini                lets pytest import jobfeed
├── NOTES.md                  what broke, what changed, what was thrown away
└── ISSUE.md                  the task
```

## Run the backend

```bash
pip install -r requirements.txt
pytest -q                       # 8 tests should pass
uvicorn api:app --reload        # http://127.0.0.1:8000
```

Interactive docs are at `http://127.0.0.1:8000/docs`.

### API

`GET /jobs?city=Pune&q=analyst`

| Parameter | Meaning |
|---|---|
| `city` | City name. Ignores case and understands aliases ("bangalore" finds Bengaluru). |
| `q` | Text to find in the job title, ignoring case. |
| `fresher_only` | `true` by default. Use `false` to include all experience levels. |

The response is `{"count": N, "jobs": [...]}`, sorted newest first. In Python the same thing is `search(jobs, city=None, role_contains=None, fresher_only=True)`.

## Run the frontend

```bash
cd frontend
cp .env.example .env.local      # sets NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm install
npm run dev                     # http://localhost:3000
```

Start the backend in another terminal to use the live API. If `NEXT_PUBLIC_API_URL` is not set, or the API cannot be reached, the page uses `frontend/data/fresher-feed.json` and shows a status line saying so.

If you change the cleaning logic, regenerate the bundled copy from the project root and commit it:

```bash
python scripts/export_jobs.py
```

## Deploy

- **Frontend (Vercel):** import the repo and set the Root Directory to `frontend`. Add `NEXT_PUBLIC_API_URL` in the project settings once the API is deployed.
- **API (Render or Railway):** build command `pip install -r requirements.txt`, start command `uvicorn api:app --host 0.0.0.0 --port $PORT`.

## What was fixed

Freshers were missing and duplicates slipped through because of three bugs in `jobfeed/feed.py`: `min_years` used the wrong number ("0-2 yrs" counted as 2), `normalize_city` was case-sensitive, and `dedupe` compared raw text. Details are in `NOTES.md`.