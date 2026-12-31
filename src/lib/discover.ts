import "server-only";

import { CATALOG } from "@/lib/catalog";
import { eraDates, fits, inEra, MOOD_GENRES, RUNTIME_MAX } from "@/lib/filters";
import { resolveFilm, resolveMovie } from "@/lib/match";
import { dailyRoll, tasteReasons, tasteScore, type Taste } from "@/lib/recommend";
import { deriveSlug } from "@/lib/slug";
import { getCultKeywordId, mapLimit, movieById, pagesIn, tmdbGet, tmdbKey, toMeta, yearOf, type Page, type TmdbMovie } from "@/lib/tmdb";
import type { Candidate, FilmRef, TonightFilters } from "@/lib/types";

/**
 * Films from beyond the library, found through TMDB's official API:
 *
 *   loved   films TMDB links to ones the viewer rated highly
 *   great   highly rated by thousands of voters
 *   gem     highly rated by only a few hundred
 *   cult    TMDB's "cult film" keyword
 *   tagged  the hand-tagged catalogue, for moods genres can't describe
 *
 * The caller drops anything already in the library, so the viewer's film list
 * never has to be sent here.
 */
export function toCandidate(m: TmdbMovie, base: number, taste: Taste, lead: string[]): Candidate | null {
  if (!m.title) return null;
  const year = yearOf(m);
  const meta = toMeta(m);
  const slug = deriveSlug(m.title, year);
  return {
    slug,
    title: m.title,
    year,
    meta,
    score: base + tasteScore(meta, year, taste) + dailyRoll(slug) * 2,
    reasons: [...lead, ...tasteReasons(meta, year, taste)],
    seen: false,
    discovery: true,
  };
}

/** Null if there's nothing to show because TMDB didn't answer. An empty list means nothing fits. */
export async function discover(
  filters: TonightFilters,
  seeds: (FilmRef & { rating: number })[],
  taste: Taste,
  page: number
): Promise<Candidate[] | null> {
  if (!tmdbKey()) return [];

  const shared: Record<string, string> = { include_adult: "false", sort_by: "vote_average.desc" };
  // The first five pages of each list take turns, one a day.
  const turn = (Math.floor(Date.now() / 86_400_000) + page - 1) % 5;
  const { want, avoid } = MOOD_GENRES[filters.mood];
  const liked = [...taste.genres].filter(([, d]) => d >= 0.1).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([g]) => g);
  const genres = want.length ? want : liked;
  if (genres.length) shared.with_genres = genres.join("|");
  if (avoid.length) shared.without_genres = avoid.join(",");
  const max = RUNTIME_MAX[filters.runtimeCap];
  if (max) shared["with_runtime.lte"] = String(max);
  shared["with_runtime.gte"] = "60";
  const dates = filters.mood === "classic" && filters.era === "any" ? ["1920-01-01", "1984-12-31"] : eraDates(filters.era);
  if (dates) [shared["primary_release_date.gte"], shared["primary_release_date.lte"]] = dates;
  if (filters.language === "english") shared.with_original_language = "en";

  const yearAgo = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);
  const settled: Record<string, string> = dates && dates[1] < yearAgo ? {} : { "primary_release_date.lte": yearAgo };

  let unanswered = false;
  const lane = async (params: Record<string, string>, base: number, why: (score: string) => string) => {
    const ask = (n: number) => tmdbGet<Page>("/discover/movie", { ...shared, ...params, page: String(n + 1) });
    let data = await ask(turn);
    // A narrow choice has fewer pages than that, so only those take turns.
    const pages = data ? pagesIn(data) : 0;
    if (pages && turn >= pages) data = await ask(turn % pages);
    if (!data) unanswered = true;
    return (data?.results ?? []).map((m) => toCandidate(m, base, taste, [why((m.vote_average ?? 0).toFixed(1))]));
  };

  const loved = async () => {
    const lists = await Promise.all(
      seeds.map(async (seed) => {
        const found = await resolveFilm(seed.title, seed.year).catch(() => null);
        // Nothing comes of a series. TMDB only has films like a film.
        const data = found && found.id > 0 ? await tmdbGet<Page>(`/movie/${found.id}/recommendations`) : null;
        return (data?.results ?? []).slice(0, 12).map((m) => toCandidate(m, 3.5, taste, [`Because you loved ${seed.title}.`]));
      })
    );
    return lists.flat();
  };

  const tagged = async () => {
    if (filters.mood === "any") return [];
    const picks = CATALOG.filter((e) => e.m.includes(filters.mood) && inEra(e.y, filters.era))
      .sort((a, b) => dailyRoll(b.t) - dailyRoll(a.t))
      .slice(0, 10);
    const found = await mapLimit(picks, 10, (e) => resolveMovie(e.t, e.y).catch(() => null));
    return found.map((m) => m && toCandidate(m, 2.5, taste, []));
  };

  const cult = await getCultKeywordId();
  if (cult === undefined) unanswered = true;
  const lanes = await Promise.all([
    loved(),
    tagged(),
    // New releases open with inflated scores, so both of these wait a year.
    lane({ ...settled, "vote_count.gte": "3000", "vote_average.gte": "7.4" }, 2, (n) => `${n} out of 10 on TMDB, from thousands of votes.`),
    lane({ ...settled, "vote_count.gte": "600", "vote_count.lte": "3000", "vote_average.gte": "7.3" }, 2, (n) => `Less well known, but ${n} out of 10 on TMDB.`),
    cult
      ? lane({ with_keywords: String(cult), "vote_count.gte": "150", "vote_average.gte": "6.4" }, 1.5, () => "A cult favourite.")
      : Promise.resolve([]),
  ]);

  const best = new Map<string, Candidate>();
  for (const c of lanes.flat()) {
    if (!c || (best.get(c.slug)?.score ?? -Infinity) >= c.score) continue;
    // Recommendation lists ignore tonight's filters, so check them here.
    if (fits(c.year, c.meta, { ...filters, runtimeCap: "any" }) === false) continue;
    best.set(c.slug, c);
  }

  const top = [...best.values()].sort((a, b) => b.score - a.score).slice(0, 36);
  await mapLimit(top, 18, async (c) => {
    const film = await movieById(c.meta!.id);
    c.meta!.runtime = film?.runtime || null;
    if (film?.belongs_to_collection) c.series = { id: film.belongs_to_collection.id, released: film.release_date || "9999" };
  });
  const films = top.filter((c) => !max || !c.meta!.runtime || c.meta!.runtime <= max);
  return films.length === 0 && unanswered ? null : films;
}
