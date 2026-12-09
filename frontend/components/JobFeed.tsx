"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type Job = {
  id: string; title: string; company: string; city: string;
  experience: string; posted_on: string; url: string;
};

// Set NEXT_PUBLIC_API_URL (e.g. https://your-api.onrender.com) to use the live API.
// Without it, or if the API is down, the page uses the bundled copy of the feed.
const API = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

const TINTS = [
  ["#E3E8FF", "#2B3FD6"], ["#FFF1CC", "#8A5A00"], ["#DDF3E8", "#13654A"],
  ["#FDE4E1", "#A8321F"], ["#EADFF8", "#5B2A9B"], ["#DFF0F5", "#13617A"],
];
const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

function posted(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return "Posted " + new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}


// Fades and slides a card in when it scrolls into view (once).
function Reveal({ index, className, children }: { index: number; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setSeen(true); io.disconnect(); } },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <li
      ref={ref}
      style={{ transitionDelay: seen ? `${(index % 3) * 80}ms` : "0ms" }}
      className={`reveal ${seen ? "is-in" : ""} ${className}`}
    >
      {children}
    </li>
  );
}

function filterLocal(jobs: Job[], city: string, q: string) {
  const n = q.trim().toLowerCase();
  return jobs.filter((j) => (city === "All" || j.city === city) && (!n || j.title.toLowerCase().includes(n)));
}

export default function JobFeed({ jobs: bundled }: { jobs: Job[] }) {
  const [city, setCity] = useState("All");
  const [q, setQ] = useState("");
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<Job[]>(bundled);
  const [source, setSource] = useState<"bundled" | "live" | "fallback">("bundled");
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  const cityCounts = useMemo(() => {
    const m = new Map<string, number>();
    bundled.forEach((j) => m.set(j.city, (m.get(j.city) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [bundled]);

  // Read filters from the URL once, e.g. /?city=Pune&q=analyst
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get("city");
    if (c && cityCounts.some(([name]) => name === c)) setCity(c);
    setQ(p.get("q") ?? "");
    setReady(true);
  }, [cityCounts]);

  // Keep the URL in sync so a filtered view can be shared.
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (city !== "All") p.set("city", city);
    if (q.trim()) p.set("q", q.trim());
    const s = p.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  }, [city, q, ready]);

  // Fetch from the API; if it is unreachable, filter the bundled copy instead.
  useEffect(() => {
    if (!ready) return;
    if (!API) { setShown(filterLocal(bundled, city, q)); return; }

    const id = ++reqId.current;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 4000);
    const wait = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (city !== "All") params.set("city", city);
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`${API}/jobs?${params}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (id !== reqId.current) return;
        setShown(data.jobs); setSource("live");
      } catch {
        if (id !== reqId.current) return;
        setShown(filterLocal(bundled, city, q)); setSource("fallback");
      } finally {
        clearTimeout(timeout);
        if (id === reqId.current) setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(wait); clearTimeout(timeout); ctrl.abort(); };
  }, [city, q, ready, bundled]);

  const clear = () => { setCity("All"); setQ(""); };

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-paper">
        <div className="mx-auto max-w-3xl px-5 pb-6 pt-8 sm:pt-12">
          <h1 className="font-display text-[2rem] font-bold leading-[1.05] tracking-tight sm:text-5xl">
            Jobs that don&apos;t ask for experience.
          </h1>
          <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-paper/70">
            {bundled.length} openings for 0 to 1 years, cleaned of duplicates and sorted newest first.
          </p>

          <div className="relative mt-6">
            <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search by role" aria-label="Search by role"
              className="w-full rounded-xl border-0 bg-white py-3.5 pl-12 pr-4 text-base text-ink placeholder:text-ink/45 focus-visible:outline-marigold"
            />
          </div>

          <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by city">
            {[["All", bundled.length] as const, ...cityCounts].map(([name, n]) => {
              const on = city === name;
              return (
                <button
                  key={name} onClick={() => setCity(name)} aria-pressed={on}
                  className={`flex shrink-0 items-baseline gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    on ? "bg-marigold text-ink" : "bg-paper/10 text-paper hover:bg-paper/20"
                  }`}
                >
                  {name}
                  <span className={`text-xs font-medium ${on ? "text-ink/70" : "text-paper/55"}`}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20">
        <div className="flex items-center justify-between py-4 text-sm text-ink/60" aria-live="polite">
          <span>{loading ? "Updating..." : `${shown.length} ${shown.length === 1 ? "job" : "jobs"}`}</span>
          {API && source !== "bundled" && (
            <span className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${source === "live" ? "bg-emerald-500" : "bg-marigold"}`} />
              {source === "live" ? "Live from API" : "API unreachable, showing saved feed"}
            </span>
          )}
        </div>

        {shown.length === 0 ? (
          <div className="rounded-xl border border-line bg-white px-6 py-12 text-center">
            <p className="font-display text-lg font-semibold">No jobs match these filters</p>
            <p className="mt-1 text-sm text-ink/60">Try another city or a shorter search.</p>
            <button onClick={clear} className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink/90">
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((j, i) => {
              const [bg, fg] = tint(j.company);
              return (
                <Reveal
                  key={j.id} index={i}
                  className="flex items-start gap-3.5 rounded-xl border border-line bg-white px-4 py-4 shadow-[0_1px_2px_rgba(15,27,45,0.05)] sm:gap-4 sm:px-5"
                >
                  <div
                    aria-hidden style={{ background: bg, color: fg }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-display text-lg font-bold"
                  >
                    {j.company.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-[1.05rem] font-semibold leading-snug">{j.title}</h2>
                    <p className="text-sm text-ink/65">{j.company} in {j.city}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink/55">
                      <span className="rounded bg-marigold/25 px-2 py-0.5 font-semibold text-ink">{j.experience}</span>
                      <span>{posted(j.posted_on)}</span>
                    </div>
                  </div>
                  <a
                    href={j.url} target="_blank" rel="noopener noreferrer"
                    aria-label={`Apply for ${j.title} at ${j.company}`}
                    className="shrink-0 self-center rounded-lg border border-ink px-3 py-1.5 text-sm font-semibold hover:bg-ink hover:text-paper"
                  >
                    Apply
                  </a>
                </Reveal>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
