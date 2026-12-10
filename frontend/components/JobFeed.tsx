"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type Job = {
  id: string; title: string; company: string; city: string;
  experience: string; posted_on: string; url: string;
};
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
function CityDropdown({ value, options, onChange }: { value: string; options: [string, number][]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const selected = Math.max(0, options.findIndex(([n]) => n === value));
  const label = (n: string) => (n === "All" ? "All cities" : n);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent | TouchEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("touchstart", outside);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("touchstart", outside);
    };
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`city-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const choose = (i: number) => { onChange(options[i][0]); setOpen(false); btn.current?.focus(); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); setActive(selected); setOpen(true); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={wrap} className="relative sm:w-56">
      <button
        ref={btn} type="button" onClick={() => { setActive(selected); setOpen((o) => !o); }} onKeyDown={onKeyDown}
        aria-haspopup="listbox" aria-expanded={open} aria-controls="city-list" aria-label="Filter by city"
        className="flex w-full items-center justify-between gap-3 rounded-xl bg-white px-4 py-3.5 text-left text-base font-medium text-ink focus-visible:outline-marigold"
      >
        <span className="truncate">
          {label(options[selected][0])} <span className="font-normal text-ink/50">({options[selected][1]})</span>
        </span>
        <svg aria-hidden className={`h-5 w-5 shrink-0 text-ink/60 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          id="city-list" role="listbox" aria-label="Cities" aria-activedescendant={`city-opt-${active}`}
          className="pop absolute left-0 right-0 top-full z-30 mt-2 max-h-[min(24rem,60vh)] overflow-auto rounded-xl bg-white p-1.5 text-ink shadow-xl ring-1 ring-ink/10"
        >
          {options.map(([name, n], i) => {
            const on = i === selected;
            return (
              <li
                key={name} id={`city-opt-${i}`} role="option" aria-selected={on}
                onMouseEnter={() => setActive(i)} onClick={() => choose(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] ${
                  i === active ? "bg-ink/5" : ""
                } ${on ? "font-semibold" : ""}`}
              >
                <span className="flex items-center gap-2">
                  <svg aria-hidden className={`h-4 w-4 text-ultra ${on ? "" : "invisible"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                  {label(name)}
                </span>
                <span className="text-sm font-normal text-ink/50">{n}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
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

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const c = p.get("city");
    if (c && cityCounts.some(([name]) => name === c)) setCity(c);
    setQ(p.get("q") ?? "");
    setReady(true);
  }, [cityCounts]);

  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (city !== "All") p.set("city", city);
    if (q.trim()) p.set("q", q.trim());
    const s = p.toString();
    window.history.replaceState(null, "", s ? `?${s}` : window.location.pathname);
  }, [city, q, ready]);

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

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Search by role" aria-label="Search by role"
                className="w-full rounded-xl border-0 bg-white py-3.5 pl-12 pr-4 text-base text-ink placeholder:text-ink/45 focus-visible:outline-marigold"
              />
            </div>

            <CityDropdown value={city} onChange={setCity} options={[["All", bundled.length], ...cityCounts]} />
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