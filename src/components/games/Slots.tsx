"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { GameShell } from "@/components/games/shared";
import { PosterCard, PosterGrid, PosterSkeletons } from "@/components/Poster";
import { ErrorNote } from "@/components/ui";
import { useDiscover, useRanked } from "@/lib/engine";
import { DEFAULT_FILTERS, minutes } from "@/lib/filters";
import { buzz } from "@/lib/haptics";
import type { Era, Mood, RuntimeCap, TonightFilters } from "@/lib/types";

const MOODS: [Mood, string][] = [
  ["comedy", "Comedy"], ["date", "Date night"], ["thriller", "Thriller"], ["horror", "Horror"], ["action", "Action"], ["romance", "Romance"],
  ["weird", "Weird"], ["mindbender", "Mind-bender"], ["feelgood", "Feel-good"], ["tearjerker", "Tearjerker"], ["classic", "Classic"], ["easy", "Easy watch"],
];
const ERAS: [Era, string][] = [
  ["2020s", "2020s"], ["2010s", "2010s"], ["2000s", "2000s"], ["1990s", "1990s"], ["1980s", "1980s"], ["1970s", "1970s"], ["pre1970", "Pre-1970"], ["any", "Any era"],
];
const LENGTHS: [RuntimeCap, string][] = [
  ["under90", "Under 1h 30m"], ["under105", "Under 1h 45m"], ["under120", "Under 2h"], ["under150", "Under 2h 30m"], ["any", "Any length"],
];
const REELS = [
  { name: "Mood", labels: MOODS.map((m) => m[1]) },
  { name: "Era", labels: ERAS.map((m) => m[1]) },
  { name: "Length", labels: LENGTHS.map((m) => m[1]) },
];
const TURNS = 5;

export function Slots() {
  const [stops, setStops] = useState([0, 3, 4]);
  const [spinning, setSpinning] = useState(false);
  const [filters, setFilters] = useState<TonightFilters | null>(null);
  const reels = useRef<(HTMLDivElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ranked = useRanked(filters ?? DEFAULT_FILTERS);
  const mine = useMemo(() => (filters ? ranked.films.slice(0, Math.min(8, ranked.exact)) : []), [ranked, filters]);
  const found = useDiscover(filters ?? DEFAULT_FILTERS, filters !== null);
  const fresh = found.films.slice(0, mine.length ? 6 : 12);

  const pull = () => {
    if (spinning) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let final = stops;
    do {
      // The classic mood means pre-1985, so don't pair it with a later era.
      final = REELS.map((r) => Math.floor(Math.random() * r.labels.length));
    } while (MOODS[final[0]][0] === "classic" && ["2020s", "2010s", "2000s", "1990s"].includes(ERAS[final[1]][0]));
    setSpinning(true);
    setFilters(null);
    buzz(20);
    timers.current.forEach(clearTimeout);
    timers.current = final.map((stop, i) => {
      const n = REELS[i].labels.length;
      const time = calm ? 1 : 1000 + i * 750;
      reels.current[i]?.animate(
        [{ transform: `translateY(${-(100 / (n * (TURNS + 1))) * stops[i]}%)` }, { transform: `translateY(${-(100 / (n * (TURNS + 1))) * (n * TURNS + stop)}%)` }],
        { duration: time, easing: "cubic-bezier(0.2, 0.6, 0.25, 1.04)" }
      );
      return setTimeout(() => {
        buzz(12);
        if (i === 2) {
          setSpinning(false);
          setFilters({ ...DEFAULT_FILTERS, mood: MOODS[final[0]][0], era: ERAS[final[1]][0], runtimeCap: LENGTHS[final[2]][0] });
        }
      }, time);
    });
    setStops(final);
  };

  return (
    <GameShell title="Lucky Slots" blurb="Pull the lever. Three reels decide the mood, the era and the length, then you see what fits.">
      <div className="mx-auto max-w-3xl rounded-2xl bg-curtain-deep p-3 sm:p-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {REELS.map((reel, i) => (
            <div key={reel.name} className="min-w-0">
              <p className="mb-1.5 text-center text-sm font-medium">{reel.name}</p>
              <div className="relative h-24 overflow-hidden rounded-md bg-screen text-ticket-ink sm:h-32">
                <div ref={(el) => void (reels.current[i] = el)} style={{ transform: `translateY(${-(100 / (reel.labels.length * (TURNS + 1))) * stops[i]}%)` }}>
                  {Array.from({ length: TURNS + 1 }, () => reel.labels)
                    .flat()
                    .map((label, j) => (
                      <div key={j} className="flex h-24 items-center justify-center px-1.5 text-center font-display text-[clamp(1.35rem,5.6vw,2.5rem)] leading-[0.92] sm:h-32" aria-hidden>
                        {label}
                      </div>
                    ))}
                </div>
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(43_7_16/0.38),transparent_28%,transparent_72%,rgb(43_7_16/0.38))]" />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={pull} disabled={spinning} className="btn-ticket mt-4 w-full !text-xl sm:mt-6">
          {spinning ? "Spinning" : filters ? "Pull again" : "Pull the lever"}
        </button>
        <p className="sr-only" role="status">
          {filters && !spinning ? REELS.map((r, i) => r.labels[stops[i]]).join(", ") : ""}
        </p>
      </div>

      {filters && (
        <div className="rise mt-10 space-y-10">
          {mine.length > 0 ? (
            <section>
              <h2 className="h2 mb-5">On your watchlist</h2>
              <PosterGrid>
                {mine.map((f) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} note={[f.year, f.meta?.runtime ? minutes(f.meta.runtime) : null].filter(Boolean).join(" · ")} />
                ))}
              </PosterGrid>
            </section>
          ) : (
            <p className="text-lg">Nothing on your watchlist matches that. {fresh.length > 0 && "These do, though."}</p>
          )}
          {(found.state !== "ready" || fresh.length > 0) && (
            <section>
              <h2 className="h2 mb-5">Not on your list yet</h2>
              {found.state === "error" ? (
                <ErrorNote onRetry={found.retry}>{found.error}</ErrorNote>
              ) : (
                <PosterGrid>
                  {found.state === "loading" ? <PosterSkeletons /> : fresh.map((f) => <PosterCard key={f.slug} film={f} meta={f.meta} />)}
                </PosterGrid>
              )}
            </section>
          )}
          {mine.length === 0 && found.state === "ready" && fresh.length === 0 && <p className="text-dust">The house wins that one. Pull again.</p>}
        </div>
      )}
    </GameShell>
  );
}
