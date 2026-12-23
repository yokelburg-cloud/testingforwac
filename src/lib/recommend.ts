import { fits, moodFits } from "@/lib/filters";
import { GENRE_NAMES } from "@/lib/genres";
import type { Candidate, FilmMeta, FilmRow, TonightFilters } from "@/lib/types";

/**
 * The pick engine. It runs on the viewer's own device, over their own library:
 * no model, no server, and the same answer all evening.
 */

export type MetaOf = (slug: string) => FilmMeta | null | undefined;

export interface Taste {
  average: number | null;
  /** Stars above or below the viewer's own average, by genre id. */
  genres: Map<number, number>;
  /** The same, by decade. */
  decades: Map<number, number>;
}

const GENRE_PLURAL: Record<number, string> = {
  28: "action films", 12: "adventures", 16: "animated films", 35: "comedies", 80: "crime films",
  99: "documentaries", 18: "dramas", 10751: "family films", 14: "fantasies", 36: "history films",
  27: "horrors", 10402: "music films", 9648: "mysteries", 10749: "romances", 878: "sci-fi films",
  53: "thrillers", 10752: "war films", 37: "westerns",
};
export const genrePlural = (id: number) => GENRE_PLURAL[id] ?? "films like this";

/** How the viewer rates each genre and decade against their own average. */
export function buildTaste(films: FilmRow[], metaOf: MetaOf): Taste {
  const best = new Map<string, FilmRow>();
  for (const f of films) {
    if (f.rating === null || f.entry_type === "watchlist") continue;
    const seen = best.get(f.film_slug);
    if (!seen || f.rating > seen.rating!) best.set(f.film_slug, f);
  }
  const rated = [...best.values()];
  if (rated.length === 0) return { average: null, genres: new Map(), decades: new Map() };

  const average = rated.reduce((s, f) => s + f.rating!, 0) / rated.length;
  if (rated.length < 20) return { average, genres: new Map(), decades: new Map() };

  const tally = (keysOf: (f: FilmRow) => number[]) => {
    const sums = new Map<number, { sum: number; n: number }>();
    for (const f of rated)
      for (const k of keysOf(f)) {
        const t = sums.get(k) ?? { sum: 0, n: 0 };
        sums.set(k, { sum: t.sum + f.rating!, n: t.n + 1 });
      }
    const out = new Map<number, number>();
    for (const [k, { sum, n }] of sums) {
      if (n < 5) continue;
      // Pull small samples toward zero, so four lucky westerns don't outrank
      // a genre with sixty ratings behind it.
      out.set(k, (sum / n - average) * Math.min(1, n / 25));
    }
    return out;
  };
  return {
    average,
    genres: tally((f) => metaOf(f.film_slug)?.genres ?? []),
    decades: tally((f) => (f.year ? [Math.floor(f.year / 10) * 10] : [])),
  };
}

/** A steady pseudo-random number in 0..1, so picks vary by day but not by click. */
export function dailyRoll(slug: string, day = new Date().toDateString()): number {
  let h = 2166136261;
  for (const ch of slug + day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export function tasteScore(meta: FilmMeta | null | undefined, year: number | null, taste: Taste): number {
  let score = 0;
  const deltas = (meta?.genres ?? []).map((g) => taste.genres.get(g)).filter((d): d is number => d !== undefined);
  if (deltas.length) score += (deltas.reduce((s, d) => s + d, 0) / deltas.length) * 5;
  if (year) score += (taste.decades.get(Math.floor(year / 10) * 10) ?? 0) * 2;
  if (meta?.vote) score += Math.max(-2, Math.min(3, (meta.vote - 6.5) * 1.3));
  return score;
}

/** Taste sentences that apply to a film, strongest first. */
export function tasteReasons(meta: FilmMeta | null | undefined, year: number | null, taste: Taste): string[] {
  const out: string[] = [];
  const top = (meta?.genres ?? [])
    .map((g) => ({ g, d: taste.genres.get(g) ?? 0 }))
    .sort((a, b) => b.d - a.d)[0];
  if (top && top.d >= 0.12 && GENRE_NAMES[top.g]) out.push(`You rate ${genrePlural(top.g)} above your average.`);
  if (year) {
    const decade = Math.floor(year / 10) * 10;
    if ((taste.decades.get(decade) ?? 0) >= 0.12) out.push(`You're fond of the ${decade}s.`);
  }
  if (meta?.vote && meta.vote >= 7.6) out.push(`TMDB voters give it ${meta.vote.toFixed(1)} out of 10.`);
  return out;
}

/**
 * One film from each series, so sequels can't fill a row. It's the earliest one
 * here, in the place the best of them earned: a Map keeps its first position.
 */
export function onePerSeries(films: Candidate[]): Candidate[] {
  const kept = new Map<string | number, Candidate>();
  for (const f of films) {
    const key = f.series?.id ?? f.slug;
    const held = kept.get(key);
    if (!held || (f.series && held.series && f.series.released < held.series.released)) kept.set(key, f);
  }
  return [...kept.values()];
}

const monthYear = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

export interface RankOptions {
  /** Overrides the runtime filter, for "I need to be done by 11". */
  maxMinutes?: number | null;
  /** Which films to draw from. */
  source?: "watchlist" | "seen" | "all";
}

export interface RankResult {
  films: Candidate[];
  /** How many fit every filter. The rest are near misses, listed after. */
  exact: number;
}

/** Rank the library for tonight, best first. */
export function rankLibrary(
  films: FilmRow[],
  filters: TonightFilters,
  metaOf: MetaOf,
  taste: Taste,
  { maxMinutes, source }: RankOptions = {}
): RankResult {
  const from = source ?? (filters.allowRewatches ? "all" : "watchlist");
  const seen = new Map<string, { rating: number | null; last: string | null }>();
  const links = new Map<string, string>();
  for (const f of films) {
    if (f.uri && !links.has(f.film_slug)) links.set(f.film_slug, f.uri);
    if (f.entry_type === "watchlist") continue;
    const s = seen.get(f.film_slug) ?? { rating: null, last: null };
    if (f.rating !== null) s.rating = Math.max(s.rating ?? 0, f.rating);
    if (f.watched_date && (!s.last || f.watched_date > s.last)) s.last = f.watched_date;
    seen.set(f.film_slug, s);
  }

  const now = Date.now();
  const exact: Candidate[] = [];
  const unsure: Candidate[] = [];
  const done = new Set<string>();

  for (const f of films) {
    if (done.has(f.film_slug)) continue;
    const history = seen.get(f.film_slug);
    const isWatchlist = f.entry_type === "watchlist";
    if (from === "watchlist" && (!isWatchlist || history)) continue;
    if (from === "seen" && !history) continue;
    if (!isWatchlist && !history) continue;
    done.add(f.film_slug);

    const meta = metaOf(f.film_slug);
    const fit = fits(f.year, meta, filters, maxMinutes);
    if (fit === false) continue;

    let score = tasteScore(meta, f.year, taste) + dailyRoll(f.film_slug) * 3;
    const reasons: string[] = [];
    if (history) {
      // A rewatch has to earn its place, and not be something from last month.
      if (from === "all" && (history.rating ?? 0) < 3.5) continue;
      score += ((history.rating ?? 3) - 3) * 2;
      const months = history.last ? (now - Date.parse(history.last)) / 2.63e9 : 24;
      if (months < 9) score -= 5;
      if (history.rating) reasons.push(`You gave it ${history.rating} stars${history.last ? ` in ${history.last.slice(0, 4)}` : ""}.`);
      else if (history.last) reasons.push(`You last saw it in ${monthYear(history.last)}.`);
      if (months >= 36) reasons.push(`It's been ${Math.floor(months / 12)} years.`);
    } else {
      score += 5;
      if (f.added) {
        const days = (now - Date.parse(f.added)) / 86_400_000;
        if (days < 45) score += 1.5;
        reasons.push(days < 45 ? "You added it to your watchlist recently." : `On your watchlist since ${monthYear(f.added)}.`);
      } else reasons.push("On your watchlist.");
    }
    // The first genre TMDB lists is the main one.
    if (filters.mood !== "any" && meta && moodFits(filters.mood, f.year, meta.genres.slice(0, 1))) score += 1.5;

    (fit ? exact : unsure).push({
      slug: f.film_slug,
      title: f.title,
      year: f.year,
      score,
      reasons: [...reasons.slice(0, 1), ...tasteReasons(meta, f.year, taste), ...reasons.slice(1)],
      seen: Boolean(history),
      uri: links.get(f.film_slug) ?? null,
      meta: meta ?? undefined,
    });
  }

  const byScore = (a: Candidate, b: Candidate) => b.score - a.score;
  return { films: [...exact.sort(byScore), ...unsure.sort(byScore)], exact: exact.length };
}
