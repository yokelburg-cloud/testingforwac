"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { useFilmSheet } from "@/components/FilmSheet";
import { PosterCard, PosterGrid, PosterSkeletons } from "@/components/Poster";
import { CinemaTabs } from "@/components/StatsTabs";
import { ErrorNote } from "@/components/ui";
import { useLibrary } from "@/lib/library";
import { normTitle } from "@/lib/slug";
import { posterSrc, type CinemaFilm, type Listings } from "@/lib/types";

let cached: Listings | null = null;

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const when = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const whenLong = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** What's on in UK cinemas now, and what's coming. */
export function Coming({ built }: { built: Listings | null }) {
  const { films, status } = useLibrary();
  const [data, setData] = useState<Listings | null>(built ?? cached);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (built || cached) return;
    let live = true;
    setError(null);
    fetch("/api/upcoming")
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error ?? "Couldn't load the listings.");
        cached = json;
        if (live) setData(json);
      })
      .catch((e: Error) => live && setError(e instanceof TypeError ? "You're offline. Connect and try again." : e.message));
    return () => {
      live = false;
    };
  }, [attempt, built]);

  // Upcoming films often have no year on a watchlist, so match on the title too.
  const wanted = useMemo(() => {
    const titles = new Map<string, number | null>();
    for (const f of films) if (f.entry_type === "watchlist") titles.set(normTitle(f.title), f.year);
    return (f: CinemaFilm) => {
      const y = titles.get(normTitle(f.title));
      return y !== undefined && (y === null || f.year === null || Math.abs(y - f.year) <= 1);
    };
  }, [films]);
  const listed = data ? [...data.nowPlaying, ...data.upcoming].filter(wanted) : [];
  const today = new Date().toLocaleDateString("sv-SE");

  return (
    <div className="page">
      <CinemaTabs />
      <h1 className="h1">In cinemas</h1>
      <p className="lede mt-3">What&apos;s showing in the UK, and what&apos;s on the way.</p>
      {error && (
        <div className="mt-8 max-w-xl">
          <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>
        </div>
      )}
      {!error && (
        <div className="mt-10 space-y-14">
          {listed.length > 0 && (
            <section>
              <h2 className="h2 mb-5">From your watchlist</h2>
              <PosterGrid>
                {listed.map((f) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} note={f.date <= today ? "Out now" : when(f.date)} />
                ))}
              </PosterGrid>
            </section>
          )}
          <section>
            <h2 className="h2 mb-5">Out now</h2>
            <PosterGrid>
              {data ? (
                data.nowPlaying.slice(0, 12).map((f, i) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} note={`Since ${when(f.date)}`} eager={i < 6} status />
                ))
              ) : (
                <PosterSkeletons count={12} />
              )}
            </PosterGrid>
          </section>
          {/* Marks today, which only the visitor's own clock knows. */}
          {status !== "loading" && data && data.upcoming.length > 0 && <Calendar films={data.upcoming} wanted={wanted} today={today} />}
        </div>
      )}
    </div>
  );
}

function Calendar({ films, wanted, today }: { films: CinemaFilm[]; wanted: (f: CinemaFilm) => boolean; today: string }) {
  const { open } = useFilmSheet();
  const byDate = useMemo(() => {
    const map = new Map<string, CinemaFilm[]>();
    for (const f of films) map.set(f.date, [...(map.get(f.date) ?? []), f]);
    return map;
  }, [films]);
  const first = new Date(`${films[0].date}T12:00:00`);
  const last = new Date(`${films.at(-1)!.date}T12:00:00`);
  const [month, setMonth] = useState(() => new Date(first.getFullYear(), first.getMonth(), 1));
  const y = month.getFullYear();
  const m = month.getMonth();
  const inMonth = films.filter((f) => f.date.startsWith(iso(y, m, 1).slice(0, 7)));
  const [picked, setPicked] = useState<string | null>(null);
  const shown = picked ? (byDate.get(picked) ?? []) : inMonth;
  const days = new Date(y, m + 1, 0).getDate();
  const pad = (new Date(y, m, 1).getDay() + 6) % 7;
  const move = (by: number) => {
    setMonth(new Date(y, m + by, 1));
    setPicked(null);
  };
  const arrow = "flex h-11 w-11 items-center justify-center rounded-md bg-velvet-700 transition-colors hover:bg-velvet-600 disabled:opacity-35";

  return (
    <section>
      <h2 className="h2 mb-5">Coming up</h2>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[26rem_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="rounded-lg bg-velvet-900 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className={arrow} onClick={() => move(-1)} disabled={y === first.getFullYear() && m === first.getMonth()} aria-label="Month before">
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <h3 className="text-3xl" aria-live="polite">
              {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </h3>
            <button type="button" className={arrow} onClick={() => move(1)} disabled={y === last.getFullYear() && m === last.getMonth()} aria-label="Month after">
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="pb-1 text-xs text-dust" aria-hidden>
                {d}
              </span>
            ))}
            {Array.from({ length: pad }, (_, i) => (
              <span key={`p${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const key = iso(y, m, i + 1);
              const list = byDate.get(key) ?? [];
              const mine = list.some(wanted);
              const poster = (list.find(wanted) ?? list[0])?.meta.poster;
              if (!list.length) {
                return (
                  <span key={key} className={`flex aspect-[2/3] items-start justify-start rounded p-1 text-sm ${key === today ? "font-semibold text-ticket" : "text-dust/70"}`}>
                    {i + 1}
                  </span>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={picked === key}
                  aria-label={`${whenLong(key)}: ${list.map((f) => f.title).join(", ")}${mine ? ". On your watchlist" : ""}`}
                  onClick={() => setPicked(picked === key ? null : key)}
                  className={`relative aspect-[2/3] overflow-hidden rounded bg-velvet-700 ${picked === key ? "ring-[3px] ring-screen" : mine ? "ring-2 ring-ticket" : ""}`}
                >
                  {poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={posterSrc(poster, "w185")} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-0 top-0 rounded-br bg-velvet-950/90 px-1.5 py-0.5 text-xs font-semibold">{i + 1}</span>
                  {list.length > 1 && <span className="absolute bottom-0 right-0 rounded-tl bg-velvet-950/90 px-1 py-0.5 text-xs">+{list.length - 1}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
            <h3 className="text-2xl">{picked ? whenLong(picked) : `All of ${month.toLocaleDateString("en-GB", { month: "long" })}`}</h3>
            {picked && (
              <button type="button" className="btn-text" onClick={() => setPicked(null)}>
                Show the month
              </button>
            )}
          </div>
          {shown.length === 0 ? (
            <p className="text-dust">Nothing big is dated for this month yet.</p>
          ) : (
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {shown.map((f) => (
                <li key={f.slug}>
                  <button type="button" onClick={() => open(f, f.meta)} className="group flex w-full items-center gap-4 border-b border-velvet-800 py-3 text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={posterSrc(f.meta.poster!, "w185")} alt="" loading="lazy" decoding="async" width={56} height={84} className="h-[5.25rem] w-14 shrink-0 rounded object-cover" />
                    <span className="min-w-0">
                      <span className="block font-medium leading-tight group-hover:underline group-hover:underline-offset-4">{f.title}</span>
                      <span className="mt-1 block text-sm text-dust">
                        {when(f.date)}
                        {wanted(f) && ", on your watchlist"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
