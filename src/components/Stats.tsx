"use client";

import { useMemo, useState } from "react";

import { AsTable, Bars } from "@/components/charts";
import { NeedsLibrary } from "@/components/NeedsLibrary";
import { StatsTabs } from "@/components/StatsTabs";
import { useLibrary } from "@/lib/library";
import { metaOf, usePendingLookups, useSettledVersion } from "@/lib/meta";
import { genrePlural } from "@/lib/recommend";
import { chartData, computeSnapshot, movieBuffProfile, type ChartData } from "@/lib/stats";

const nf = (n: number) => n.toLocaleString("en-GB");
const niceDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export function Stats() {
  return (
    <NeedsLibrary title="Your stats" above={<StatsTabs />} early>
      <Body />
    </NeedsLibrary>
  );
}

function Body() {
  const { films } = useLibrary();
  const version = useSettledVersion();
  const pending = usePendingLookups();
  const snapshot = useMemo(() => computeSnapshot(films), [films]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => chartData(films, metaOf), [films, version]);
  const build = useMemo(() => movieBuffProfile(films), [films]);

  if (snapshot.totalFilms === 0) {
    return (
      <div className="page">
        <h1 className="h1">Your stats</h1>
        <p className="lede mt-4">There&apos;s nothing to count until you&apos;ve logged a film or two.</p>
      </div>
    );
  }

  const topDecade = [...data.decades].sort((a, b) => b.count - a.count)[0];
  const topRating = data.ratings.indexOf(Math.max(...data.ratings));
  return (
    <div className="page">
      <StatsTabs />
      <h1 className="h1">{nf(snapshot.totalFilms)} films and counting</h1>
      <p className="lede mt-3">
        You&apos;ve rated {nf(snapshot.totalRated)} of them
        {snapshot.averageRating !== null && `, averaging ${snapshot.averageRating.toFixed(2)} stars`}
        {snapshot.watchlistCount > 0 && `, with ${nf(snapshot.watchlistCount)} more on your watchlist`}.
      </p>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <Heatmap data={data} />

        <section className="panel">
          <h2 className="h2">{snapshot.totalRated > 0 ? `You hand out ${(topRating + 1) / 2} stars most often` : "No ratings yet"}</h2>
          <p className="mb-6 mt-2 text-dust">How many films got each rating, out of five.</p>
          <Bars
            label="Films by star rating"
            bars={data.ratings.map((n, i) => ({
              key: String(i),
              label: i % 2 ? String((i + 1) / 2) : i === 0 ? "½" : "",
              value: n,
              tip: `${nf(n)} ${n === 1 ? "film" : "films"} at ${(i + 1) / 2} ${i === 1 ? "star" : "stars"}`,
            }))}
          />
          <AsTable head={["Stars", "Films"]} rows={data.ratings.map((n, i) => [String((i + 1) / 2), n])} />
        </section>

        <Genres data={data} pending={pending} />

        <section className="panel">
          <h2 className="h2">{topDecade ? `Mostly from the ${topDecade.decade}s` : "No release years yet"}</h2>
          <p className="mb-6 mt-2 text-dust">Films you&apos;ve seen, by the decade they came out.</p>
          <Bars
            label="Films by decade"
            bars={data.decades.map((d) => ({
              key: String(d.decade),
              label: `${String(d.decade).slice(2)}s`,
              value: d.count,
              tip: `${nf(d.count)} ${d.count === 1 ? "film" : "films"} from the ${d.decade}s`,
            }))}
          />
          <AsTable head={["Decade", "Films"]} rows={data.decades.map((d) => [`${d.decade}s`, d.count])} />
        </section>
      </div>

      <section className="mt-5 grid grid-cols-1 gap-6 rounded-lg bg-curtain-deep p-6 sm:p-9 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <div>
          <h2 className="text-[clamp(2.5rem,7vw,4rem)] leading-[0.92]">{build.title}</h2>
          <p className="mt-2 font-medium">
            Level {build.level} film fan, {build.tier} tier
          </p>
          <p className="mt-4 max-w-[38rem] leading-relaxed">{build.roast}</p>
        </div>
        <div className="grid content-center gap-6 sm:grid-cols-2 lg:grid-cols-1">
          {[
            { title: "Strengths", list: build.strengths },
            { title: "Weaknesses", list: build.weaknesses },
          ].map((g) => (
            <div key={g.title}>
              <h3 className="mb-1.5 text-2xl">{g.title}</h3>
              <ul className="space-y-1">
                {g.list.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const HEAT = ["bg-velvet-700", "bg-[#a34a60]", "bg-ticket-deep", "bg-screen"];

function Heatmap({ data }: { data: ChartData }) {
  const [day, setDay] = useState<{ date: string; titles: string[] } | null>(null);
  const total = data.weeks.flat().reduce((s, d) => s + d.titles.length, 0);
  const months = data.weeks.map((w, i) => {
    const m = new Date(`${w[0].date}T12:00:00`).toLocaleDateString("en-GB", { month: "short" });
    const before = i > 0 ? new Date(`${data.weeks[i - 1][0].date}T12:00:00`).toLocaleDateString("en-GB", { month: "short" }) : null;
    return m !== before && i < data.weeks.length - 1 ? m : "";
  });
  // The first month may only get a week. Give the next one the room.
  if (months.slice(1, 4).some(Boolean)) months[0] = "";
  return (
    <section className="panel min-w-0">
      <h2 className="h2">{data.watchDays > 0 ? `A film on ${data.watchDays} of the last 180 days` : "Nothing logged in six months"}</h2>
      <p className="mb-5 mt-2 text-dust">
        Longest run of days in a row, ever: {data.streak}.
      </p>
      <div onPointerLeave={() => setDay(null)} role="img" aria-label={`${total} films logged across ${data.watchDays} days in the last six months`}>
        <div className="grid grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, auto)", gridTemplateColumns: `repeat(${data.weeks.length}, minmax(0, 1fr))` }}>
          {data.weeks.flat().map((d) => (
            <span
              key={d.date}
              onPointerEnter={() => setDay(d)}
              onClick={() => setDay(d)}
              className={`aspect-square rounded-[3px] ${HEAT[Math.min(3, d.titles.length)]} ${day?.date === d.date ? "outline outline-2 outline-screen" : ""}`}
            />
          ))}
        </div>
        <div className="mt-2 grid text-xs text-dust" style={{ gridTemplateColumns: `repeat(${data.weeks.length}, minmax(0, 1fr))` }}>
          {months.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm text-dust">
        <span>{day ? `${niceDay(day.date)}: ${day.titles.length ? day.titles.join(", ") : "nothing logged"}` : "Tap a square to see that day."}</span>
        <span className="flex items-center gap-1.5">
          None
          {HEAT.map((c) => (
            <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />
          ))}
          3 or more
        </span>
      </div>
      <AsTable head={["Day", "Films"]} rows={data.weeks.flat().filter((d) => d.titles.length).reverse().map((d) => [niceDay(d.date), d.titles.length])} />
    </section>
  );
}

function Genres({ data, pending }: { data: ChartData; pending: number }) {
  const { genres, average } = data;
  if (genres.length < 3 || average === null) {
    return (
      <section className="panel">
        <h2 className="h2">Your taste by genre</h2>
        <p className="mt-2 text-dust">{pending > 0 ? "Still looking up genres. Give it a moment." : "Rate a few more films and your favourite genres will show here."}</p>
      </section>
    );
  }
  const values = genres.map((g) => g.average);
  const lo = Math.floor(Math.min(...values, average) * 4 - 0.4) / 4;
  const hi = Math.min(5, Math.ceil(Math.max(...values, average) * 4 + 0.4) / 4);
  const at = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <section className="panel">
      <h2 className="h2">
        {capital(genrePlural(genres[0].id))} score highest with you, {genrePlural(genres.at(-1)!.id)} lowest
      </h2>
      <p className="mb-5 mt-2 text-dust">Your average rating by genre. The line is your overall average, {average.toFixed(2)}.</p>
      <ul>
        {genres.map((g) => (
          <li key={g.id} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-3 rounded text-sm hover:bg-velvet-800" title={`${g.name}: ${g.average.toFixed(2)} stars across ${g.count} films`}>
            <span>{g.name}</span>
            <span className="relative h-7" aria-hidden>
              <span className="absolute inset-x-0 top-1/2 h-px bg-velvet-700" />
              <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-velvet-500" style={{ left: at(average) }} />
              <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ticket ring-2 ring-velvet-900" style={{ left: at(g.average) }} />
            </span>
            <span className="text-right tabular-nums">{g.average.toFixed(2)}</span>
          </li>
        ))}
      </ul>
      {pending > 0 && <p className="mt-3 text-sm text-dust">Still looking up {pending} films, so this may shift.</p>}
    </section>
  );
}
