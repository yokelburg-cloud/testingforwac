"use client";

import { Check, Share2 } from "lucide-react";
import { useMemo, useState } from "react";

import { AsTable, Bars } from "@/components/charts";
import { NeedsLibrary } from "@/components/NeedsLibrary";
import { PosterCard } from "@/components/Poster";
import { StatsTabs } from "@/components/StatsTabs";
import { useLibrary } from "@/lib/library";
import { metaOf, useSettledVersion } from "@/lib/meta";
import { shareText } from "@/lib/share";
import { yearInReview, yearsLogged } from "@/lib/stats";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const plural = (n: number, one: string) => `${n.toLocaleString("en-GB")} ${one}${n === 1 ? "" : "s"}`;

function span(mins: number): string {
  const days = Math.floor(mins / 1440);
  const hours = Math.round((mins % 1440) / 60);
  if (days === 0) return plural(Math.max(1, Math.round(mins / 60)), "hour");
  return hours ? `${plural(days, "day")} and ${plural(hours, "hour")}` : plural(days, "day");
}

export function Wrapped() {
  return (
    <NeedsLibrary title="Your year in film" above={<StatsTabs />}>
      <Body />
    </NeedsLibrary>
  );
}

function Body() {
  const { films } = useLibrary();
  const version = useSettledVersion();
  const years = useMemo(() => yearsLogged(films), [films]);
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked ?? years[0] ?? new Date().getFullYear();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const r = useMemo(() => yearInReview(films, year, metaOf), [films, year, version]);
  const [copied, setCopied] = useState(false);

  if (years.length === 0) {
    return (
      <div className="page">
        <StatsTabs />
        <h1 className="h1">No dates to go on</h1>
        <p className="lede mt-4">Films need a watched date to land in a year. Add some to your Letterboxd diary, then upload a new export.</p>
      </div>
    );
  }

  const current = year === new Date().getFullYear();
  const busiest = r.months.indexOf(Math.max(...r.months));
  const facts = [
    r.average !== null && { value: r.average.toFixed(2), label: "average rating" },
    r.topDecade !== null && { value: `${r.topDecade}s`, label: "most-watched decade" },
    { value: String(r.streak), label: r.streak === 1 ? "day in a row, at best" : "days in a row, at best" },
    { value: r.perWeek.toFixed(1), label: "films a week" },
  ].filter((f): f is { value: string; label: string } => Boolean(f));

  const share = async () => {
    const text = `My ${year} in film: ${plural(r.films, "film")}, ${span(r.minutes)} of watching${r.average ? `, ${r.average.toFixed(2)} stars on average` : ""}${r.best[0] ? `. Best of the lot: ${r.best[0].title}` : ""}.`;
    if ((await shareText(text)) === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="page">
      <StatsTabs />
      <div role="group" aria-label="Year" className="scroll-row -mx-4 mb-8 !gap-1 px-4 sm:mx-0 sm:px-0">
        {years.map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={y === year}
            onClick={() => setPicked(y)}
            className={`min-h-11 rounded-md px-4 font-display text-2xl leading-none transition-colors ${y === year ? "bg-velvet-700 text-screen" : "text-dust hover:text-screen"}`}
          >
            {y}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[clamp(3.5rem,14vw,9rem)] leading-[0.86]">
            {plural(r.films, "film")} in {year}
          </h1>
          <p className="lede mt-4">
            That&apos;s about {span(r.minutes)} in front of a screen
            {current ? " so far" : ""}
            {r.viewings > r.films ? `, counting ${plural(r.viewings - r.films, "rewatch").replace("rewatchs", "rewatches")}` : ""}.
          </p>
        </div>
        <button type="button" className="btn-ticket" onClick={share}>
          {copied ? <Check className="h-5 w-5" aria-hidden /> : <Share2 className="h-5 w-5" aria-hidden />}
          <span role="status">{copied ? "Copied" : `Share your ${year}`}</span>
        </button>
      </div>

      {r.best.length > 0 && (
        <section className="mt-12">
          <h2 className="h2 mb-5">Your best of {year}</h2>
          <div className="grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-4 md:grid-cols-6">
            {r.best.map((f) => (
              <PosterCard key={f.film_slug} film={{ slug: f.film_slug, title: f.title, year: f.year }} note={`${f.rating} stars`} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="panel">
          <h2 className="h2">{MONTHS[busiest]} was your busiest month</h2>
          <p className="mb-6 mt-2 text-dust">Films watched each month.</p>
          <Bars
            label={`Films watched each month of ${year}`}
            bars={r.months.map((n, i) => ({ key: MONTHS[i], label: MONTHS[i][0], value: n, tip: `${plural(n, "film")} in ${MONTHS[i]}` }))}
          />
          <AsTable head={["Month", "Films"]} rows={r.months.map((n, i) => [MONTHS[i], n])} />
        </section>
        <dl className="grid grid-cols-2 content-center gap-x-6 gap-y-8 py-4 lg:pl-6">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-col-reverse justify-end">
              <dt className="text-dust">{f.label}</dt>
              <dd className="font-display text-[3.25rem] leading-none">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {r.first && r.last && (
        <p className="mt-12 max-w-[46rem] font-display text-[clamp(1.875rem,5vw,3rem)] leading-[1.05]">
          {r.first.film_slug === r.last.film_slug
            ? `${r.first.title} was the only one you logged.`
            : `You started ${year} with ${r.first.title}, and ${current ? "most recently watched" : "saw it out with"} ${r.last.title}.`}
        </p>
      )}
    </div>
  );
}
