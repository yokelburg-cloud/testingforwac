"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { useFilmSheet } from "@/components/FilmSheet";
import { factsOf, GameShell } from "@/components/games/shared";
import { Poster } from "@/components/Poster";
import { ErrorNote } from "@/components/ui";
import { useDiscover, useRanked } from "@/lib/engine";
import { DEFAULT_FILTERS } from "@/lib/filters";
import { buzz } from "@/lib/haptics";
import { useLibrary } from "@/lib/library";
import { useMeta } from "@/lib/meta";
import { filmDay } from "@/lib/tonight";
import type { Candidate, Era, TonightFilters } from "@/lib/types";

const KEY = "ln-gauntlet";
const ERAS: Era[] = ["1990s", "1980s", "2000s", "1970s", "2010s", "pre1970", "2020s"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function themes(week: number): { name: string; blurb: string; filters: TonightFilters }[] {
  const era = ERAS[week % ERAS.length];
  const f = (patch: Partial<TonightFilters>) => ({ ...DEFAULT_FILTERS, ...patch });
  return [
    { name: "Short and Sweet Monday", blurb: "Ease into the week with something under 1h 45m.", filters: f({ mood: "easy", runtimeCap: "under105" }) },
    { name: "Time Machine Tuesday", blurb: `This week's stop: ${era === "pre1970" ? "before 1970" : `the ${era}`}.`, filters: f({ era }) },
    { name: "Weird Wednesday", blurb: "Something strange for the middle of the week.", filters: f({ mood: "weird" }) },
    { name: "Throwback Thursday", blurb: "A classic, from before 1985.", filters: f({ mood: "classic" }) },
    { name: "Fright Friday", blurb: "A horror. Earn your weekend.", filters: f({ mood: "horror" }) },
    { name: "Big Night Saturday", blurb: "Action, spectacle, no time limit.", filters: f({ mood: "action" }) },
    { name: "Comfort Sunday", blurb: "Something warm to finish on.", filters: f({ mood: "feelgood" }) },
  ];
}

function TodaysFilm({ film }: { film: Candidate }) {
  const meta = useMeta(film, film.meta);
  const { open } = useFilmSheet();
  return (
    <button type="button" onClick={() => open(film, meta)} className="group flex w-full items-center gap-4 text-left" style={{ containerType: "normal" }}>
      <Poster film={film} meta={meta} sizes="128px" eager className="w-24 shrink-0 transition-transform group-hover:-translate-y-1 sm:w-32" />
      <span className="min-w-0">
        <span className="block font-display text-[clamp(1.75rem,6vw,2.75rem)] leading-[0.95]">{film.title}</span>
        <span className="mt-1.5 block text-sm font-medium">{factsOf(film.year, meta)}</span>
        <span className="mt-1 block text-sm text-dust">{film.discovery ? "Not on your watchlist, but it fits the theme." : film.reasons[0]}</span>
      </span>
    </button>
  );
}

/** A themed film for every day of the week, and a streak to keep up. */
export function Gauntlet() {
  const { films } = useLibrary();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [now, setNow] = useState(filmDay);
  // A phone can bring this page back days later just as it was left.
  useEffect(() => {
    const check = () => setNow((n) => (iso(n) === iso(filmDay()) ? n : filmDay()));
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
    } catch {}
  }, []);

  const weekday = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekday);
  const week = themes(Math.floor(monday.getTime() / (7 * 86_400_000)));
  const today = week[weekday];
  const todayKey = iso(now);

  const filters = useMemo(() => themes(Math.floor(monday.getTime() / (7 * 86_400_000)))[weekday].filters, [weekday]); // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = useRanked(filters);
  const mine = ranked.exact > 0 ? ranked.films[0] : null;
  const found = useDiscover(filters, !mine);
  const pick = mine ?? found.films[0] ?? null;

  // Days with a logged film count too, so nobody has to tick boxes twice.
  const logged = useMemo(() => new Set(films.map((f) => f.watched_date).filter(Boolean)), [films]);
  const isDone = (d: Date) => Boolean(done[iso(d)]) || logged.has(iso(d));
  let streak = 0;
  const cursor = new Date(now);
  if (!isDone(cursor)) cursor.setDate(cursor.getDate() - 1);
  while (isDone(cursor) && streak < 5000) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const toggle = () => {
    const next = { ...done, [todayKey]: !done[todayKey] };
    if (next[todayKey]) buzz([15, 30, 15]);
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <GameShell title="The Gauntlet" blurb="A themed film every day of the week. How long can you keep it going?">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <section className="panel">
          <h2 className="h2">{today.name}</h2>
          <p className="mt-2 text-dust">{today.blurb}</p>
          <div className="mt-6 min-h-36 sm:min-h-48">
            {pick ? (
              <TodaysFilm film={pick} />
            ) : found.state === "loading" ? (
              <div className="skeleton h-36 w-24 rounded-md sm:h-48 sm:w-32" aria-hidden />
            ) : found.state === "error" ? (
              <ErrorNote onRetry={found.retry}>{found.error}</ErrorNote>
            ) : (
              <p>Nothing to suggest for today&apos;s theme. Pick your own and it still counts.</p>
            )}
          </div>
          <div className="mt-6">
            {logged.has(todayKey) ? (
              <p className="flex items-center gap-2 font-medium">
                <Check className="h-5 w-5 text-ticket" aria-hidden /> You&apos;ve logged a film today, so today counts.
              </p>
            ) : (
              <button type="button" className={done[todayKey] ? "btn-quiet" : "btn-ticket"} onClick={toggle}>
                {done[todayKey] ? "Watched. Undo?" : "I watched it"}
              </button>
            )}
          </div>
        </section>

        <aside>
          <p className="mb-4 flex items-baseline gap-3">
            <span className="font-display text-6xl leading-none">{streak}</span>
            <span>{streak === 1 ? "day in a row" : "days in a row"}</span>
          </p>
          <ol className="space-y-1">
            {week.map((t, i) => {
              const day = new Date(monday);
              day.setDate(monday.getDate() + i);
              const hit = isDone(day);
              return (
                <li key={t.name} className={`flex min-h-12 items-center gap-3 rounded-md px-3 py-2 ${i === weekday ? "bg-velvet-700" : ""}`}>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${hit ? "bg-ticket text-ticket-ink" : "border-2 border-velvet-500"}`}>
                    {hit && <Check className="h-4 w-4" aria-hidden />}
                    <span className="sr-only">{hit ? "Done" : i < weekday ? "Missed" : "To come"}</span>
                  </span>
                  <span className={i < weekday && !hit ? "text-dust" : ""}>
                    {t.name.replace(` ${DAYS[i]}`, "")} <span className="text-dust">{DAYS[i]}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm text-dust">
            Films you log on Letterboxd count by themselves.{" "}
            <Link href="/profile" className="underline underline-offset-4 hover:text-screen">
              Update my library
            </Link>
          </p>
        </aside>
      </div>
    </GameShell>
  );
}
