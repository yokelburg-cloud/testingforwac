"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Auditorium } from "@/components/Auditorium";
import { useFilmSheet } from "@/components/FilmSheet";
import { NeedsLibrary } from "@/components/NeedsLibrary";
import { Empty, ErrorNote, Segmented } from "@/components/ui";
import { shuffle, usePool, type PoolSource } from "@/lib/engine";
import { minutes } from "@/lib/filters";
import { GENRE_NAMES } from "@/lib/genres";
import { buzz } from "@/lib/haptics";
import { useLibrary } from "@/lib/library";
import { useMeta } from "@/lib/meta";
import { setTonight } from "@/lib/tonight";
import type { Candidate, FilmMeta } from "@/lib/types";

export const SOURCES: { value: PoolSource; label: string }[] = [
  { value: "watchlist", label: "Watchlist" },
  { value: "seen", label: "Seen" },
  { value: "new", label: "New to me" },
];

export const factsOf = (year: number | null, meta?: FilmMeta | null) =>
  [year, meta?.runtime ? minutes(meta.runtime) : null, (meta?.genres ?? []).slice(0, 2).map((g) => GENRE_NAMES[g]).filter(Boolean).join(", ")]
    .filter(Boolean)
    .join(" · ");

/** Starts on whichever pile has enough films in it. */
export function useSource(needs: number): [PoolSource, (s: PoolSource) => void] {
  const { status, index } = useLibrary();
  const [source, setSource] = useState<PoolSource>("watchlist");
  const chosen = useRef(false);
  useLayoutEffect(() => {
    if (status !== "ready" || chosen.current) return;
    chosen.current = true;
    let list = 0;
    for (const f of index.values()) if (f.watchlist && !f.seen) list++;
    if (list < needs) setSource(index.size - list >= needs ? "seen" : "new");
  }, [status, index, needs]);
  return [source, setSource];
}

export interface Deal {
  films: Candidate[] | null;
  error: string | null;
  redeal: () => void;
}

/** The hand a saved first screen was drawn with, so the real page opens on the same films. */
function savedHand(key: string, source: PoolSource, pool: Candidate[], count: number): Candidate[] | null {
  try {
    const saved: { source: PoolSource; slugs: string[] } | null = JSON.parse(localStorage.getItem(key) ?? "null");
    if (saved?.source !== source) return null;
    const films = saved.slugs.map((s) => pool.find((f) => f.slug === s)).filter((f): f is Candidate => Boolean(f));
    return films.length === count ? films : null;
  } catch {
    return null;
  }
}

/**
 * Deal some films at random from a pile. The hand stays put until redealt.
 * With `keep`, the first hand is remembered under that name.
 */
export function useDeal(source: PoolSource, count: number, keep?: string): Deal {
  const { status } = useLibrary();
  const pool = usePool(source);
  const latest = useRef(pool.films);
  latest.current = pool.films;
  const [hand, setHand] = useState<{ source: PoolSource; films: Candidate[] } | null>(null);
  const [round, setRound] = useState(0);
  const ready = status === "ready" && !pool.loading && !pool.error;
  // Before paint, so the films never blink out while a saved first screen hands over.
  useLayoutEffect(() => {
    if (!ready) return;
    const known = keep && round === 0 ? savedHand(keep, source, latest.current, count) : null;
    // Draw from the best sixty, so a game never offers something you'd hate.
    const films = known ?? shuffle(latest.current.slice(0, Math.max(60, count))).slice(0, count);
    if (keep && !known && round === 0) {
      try {
        localStorage.setItem(keep, JSON.stringify({ source, slugs: films.map((f) => f.slug) }));
      } catch {}
    }
    setHand({ source, films });
  }, [ready, source, round, count, keep]);
  return {
    films: ready && hand?.source === source ? hand.films : null,
    error: pool.error,
    redeal: useCallback(() => {
      if (pool.error) pool.retry();
      else setRound((r) => r + 1);
    }, [pool]),
  };
}

/** With little height to spare, the link and the blurb go and the title shrinks, so the game's own button starts in view. */
const PAGE = "!pt-4 md:!pt-8 short:[&_h1]:!text-[2rem]";

export function GameShell({
  title,
  blurb,
  source,
  onSource,
  controls,
  compact = false,
  early = false,
  children,
}: {
  title: string;
  blurb: string;
  source?: PoolSource;
  onSource?: (s: PoolSource) => void;
  controls?: React.ReactNode;
  /** Drop the blurb on phones, for games that need the height. */
  compact?: boolean;
  /** Keep the first screen on the device. See lib/early.ts. */
  early?: boolean;
  children: React.ReactNode;
}) {
  const back = (
    <Link href="/play" className={`btn-text mb-3 !text-dust ${compact ? "hidden sm:inline-flex" : "short:hidden"}`}>
      <ArrowLeft className="h-4 w-4" aria-hidden /> All games
    </Link>
  );
  const lede = <p className={`lede mt-2.5 ${compact ? "hidden sm:block" : "short:hidden"}`}>{blurb}</p>;
  return (
    <NeedsLibrary title={title} above={back} lede={lede} className={PAGE} early={early}>
      <div className={`page ${PAGE}`}>
        {back}
        <div className="mb-7 flex flex-col gap-5 short:mb-3 short:gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="h1">{title}</h1>
            {lede}
          </div>
          {(source || controls) && (
            <div className="flex min-w-0 flex-col gap-3 lg:items-end">
              {source && onSource && <Segmented label="Pick from" value={source} onChange={onSource} options={SOURCES} />}
              {controls}
            </div>
          )}
        </div>
        {children}
      </div>
    </NeedsLibrary>
  );
}

/** Shown when a pile can't fill a game. */
export function NotEnough({ source, onSource }: { source: PoolSource; onSource: (s: PoolSource) => void }) {
  return (
    <Empty title="Not enough films in that pile">
      <p>
        {source === "watchlist"
          ? "Your watchlist is a bit short for this one. Try films you've seen, or something new."
          : source === "seen"
            ? "There aren't enough films you've seen to play with yet."
            : "Couldn't find enough new films just now."}
      </p>
      <div className="flex flex-wrap gap-3">
        {SOURCES.filter((s) => s.value !== source).map((s) => (
          <button key={s.value} type="button" className="btn-quiet" onClick={() => onSource(s.value)}>
            {s.label}
          </button>
        ))}
      </div>
    </Empty>
  );
}

export function DealProblem({ deal }: { deal: Deal }) {
  return deal.error ? <ErrorNote onRetry={deal.redeal}>{deal.error}</ErrorNote> : null;
}

export async function celebrate() {
  buzz([20, 40, 30]);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  const burst = (x: number, angle: number) =>
    confetti({ particleCount: 70, spread: 62, startVelocity: 48, angle, origin: { x, y: 0.62 }, colors: ["#ffb9c4", "#fff1ec", "#d8264a", "#f593a4"], disableForReducedMotion: true });
  burst(0.05, 58);
  burst(0.95, 122);
}

/** The reveal every game ends on. */
export function Winner({ film, line, again, onAgain }: { film: Candidate; line: string; again: string; onAgain: () => void }) {
  const router = useRouter();
  const { open } = useFilmSheet();
  const meta = useMeta(film, film.meta);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    void celebrate();
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  return (
    <Auditorium still={meta?.backdrop} loading={meta === undefined}>
      <div className="mx-auto max-w-[46rem] text-center">
        <p className="text-lg font-medium [text-shadow:0_1px_12px_rgb(26_4_9/0.9)]">{line}</p>
        <h1
          ref={heading}
          tabIndex={-1}
          className={`mt-1 leading-[0.9] outline-none [text-shadow:0_2px_22px_rgb(26_4_9/0.75)] ${
            film.title.length > 28 ? "text-[clamp(2.5rem,7vw,4.75rem)]" : "text-[clamp(3.5rem,11vw,7rem)]"
          }`}
        >
          {film.title}
        </h1>
        <p className="mt-2.5 font-medium">{factsOf(film.year, meta)}</p>
        {film.reasons[0] && <p className="mx-auto mt-1.5 max-w-[30rem] text-dust">{film.reasons[0]}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn-ticket"
            onClick={() => {
              setTonight({ slug: film.slug, title: film.title, year: film.year, uri: film.uri, meta: meta ?? undefined, startedAt: Date.now() });
              router.push("/tonight");
            }}
          >
            Watch this
          </button>
          <button type="button" className="btn-quiet" onClick={onAgain}>
            {again}
          </button>
          <button type="button" className="btn-text px-2" onClick={() => open(film, meta)}>
            Details
          </button>
        </div>
      </div>
    </Auditorium>
  );
}
