import "server-only";

import { normTitle } from "@/lib/slug";
import { tmdbGet, yearOf, type TmdbMovie } from "@/lib/tmdb";

/**
 * Which TMDB entry is this film? Letterboxd's export only gives a name and a year,
 * and the wrong film's poster is worse than none.
 */

interface Series {
  id: number;
  name?: string;
  original_name?: string;
  first_air_date?: string;
  genre_ids?: number[];
}

interface Season {
  id: number;
  season_number: number;
  name: string;
  air_date?: string | null;
  poster_path?: string | null;
  vote_average?: number;
  episodes?: {
    id: number;
    name: string;
    air_date?: string | null;
    runtime?: number | null;
    still_path?: string | null;
    vote_average?: number;
    vote_count?: number;
    episode_number: number;
  }[];
}

/** An entry for a film, or for a series or part of one, which have ids below zero. */
export interface Found extends TmdbMovie {
  /** The series this is a season or an episode of, and where in it. */
  part?: { series: number; path: string };
}

/** TMDB's genres for series, in terms of the ones it has for films. */
const FILM_GENRES: Record<number, number[]> = { 10759: [28, 12], 10762: [10751], 10765: [878, 14], 10768: [10752] };

/** TMDB numbers its series separately. Below zero, a series can't be taken for the film with the same number. */
const asFilm = ({ name, original_name, first_air_date, genre_ids = [], ...rest }: Series): Found => ({
  ...rest,
  id: -rest.id,
  title: name,
  original_title: original_name,
  release_date: first_air_date,
  genre_ids: [...new Set(genre_ids.flatMap((g) => FILM_GENRES[g] ?? g))],
});

/** No answer isn't the same as no such film, so it's an error here, and the app can ask again later. */
export async function ask<T>(path: string, params?: Record<string, string>): Promise<T> {
  const data = await tmdbGet<T>(path, params);
  if (!data) throw new Error("TMDB didn't answer.");
  return data;
}

async function search(name: string, year?: number): Promise<Found[]> {
  const params = { query: name, include_adult: "false", ...(year && { year: String(year) }) };
  const { results = [] } = await ask<{ results?: Found[] }>("/search/movie", params);
  // Commas can throw it, as in "Jeanne Dielman, 23, quai du Commerce, 1080 Bruxelles".
  const plain = name.replace(/,/g, "");
  return results.length > 0 || plain === name ? results : search(plain, year);
}

async function searchSeries(name: string): Promise<Found[]> {
  const { results } = await ask<{ results?: Series[] }>("/search/tv", { query: name, include_adult: "false" });
  return (results ?? []).map(asFilm);
}

const yearIn = (date?: string | null) => yearOf({ release_date: date ?? "" });
const apart = (date: string | null | undefined, year: number) => Math.abs((yearIn(date) ?? Infinity) - year);
const fame = (film: Found) => Math.log10((film.vote_count ?? 0) + 1);

const SUBTITLE = /:| [-–—] | \(/;

/**
 * The likeliest of these to be the film with this name and year. Votes decide, with ten times
 * as many worth one point. A name spelled differently costs one, as "Dracula" is from "Drácula".
 * One that only fits without its subtitle costs two, and one that only fits in the original
 * language four. Being a series costs one, and each year out four. Films TMDB has `listed`
 * under this year and dates later are let off that. They were first shown this year, and
 * that's the one Letterboxd goes by.
 */
function likeliest(found: Found[], name: string, year: number | null, listed = false) {
  const want = normTitle(name);
  let best: { film: Found; score: number; exact: boolean } | null = null;
  for (const film of found) {
    const title = film.title ?? "";
    const fit = [title, title.split(SUBTITLE)[0], film.original_title ?? ""].findIndex((t) => normTitle(t) === want);
    if (fit < 0) continue;
    const gap = year ? apart(film.release_date, year) : 0;
    if (gap === Infinity || (gap > 1 && !listed)) continue;
    const late = listed && (yearOf(film) ?? 0) > (year ?? 0);
    // Without a year, somebody typed the name, and they may well leave out the accents.
    const spelled = !year || fit > 0 || title.toLowerCase() === name.toLowerCase();
    const score = fame(film) - (spelled ? 0 : 1) - fit * 2 - (film.id < 0 ? 1 : 0) - (late ? 0 : gap * 4);
    if (!best || score > best.score) best = { film, score, exact: fit === 0 };
  }
  return best;
}

/** The other names a film goes by, such as its title in another country. */
async function otherNames(id: number): Promise<string[]> {
  const m = await ask<{
    alternative_titles?: { titles?: { title: string }[] };
    translations?: { translations?: { data?: { title?: string } }[] };
  }>(`/movie/${id}`, { append_to_response: "alternative_titles,translations" });
  return [
    ...(m.alternative_titles?.titles ?? []).map((t) => t.title),
    ...(m.translations?.translations ?? []).map((t) => t.data?.title ?? ""),
  ];
}

async function match(name: string, year: number, series: boolean): Promise<Found | null> {
  // Films TMDB says came out that year somewhere, even if it dates them by another.
  const listed = await search(name, year);
  let best = likeliest(listed, name, year, true);
  // Ten votes settle it. If hardly anyone has seen it, a namesake dated a year apart may be likelier.
  if (!best?.exact || best.score < 1) {
    const others = (await Promise.all([search(name), series ? searchSeries(name) : []])).flat();
    const other = likeliest(others, name, year);
    if (other && (!best || other.score > best.score)) best = other;
  }
  if (best) return best.film;

  // TMDB searches a film's other names too, but also turns up films that only share a word.
  const guess = listed.find((m) => apart(m.release_date, year) <= 1);
  if (guess && (await otherNames(guess.id)).some((n) => normTitle(n) === normTitle(name))) return guess;
  return series ? partOfSeries(name, year) : null;
}

/** Letterboxd has parts of some series as films, such as "Black Mirror: San Junipero". TMDB keeps them with the series. */
async function partOfSeries(name: string, year: number): Promise<Found | null> {
  const [, show, rest] = name.match(/^(.+?): (.+)$/) ?? [];
  if (!rest) return null;
  // TMDB has more than one "Doctor Who", and the latest had its first specials the year before it began.
  const started = (await searchSeries(show)).filter((s) => (yearOf(s) ?? Infinity) <= year + 1);
  const likely = started.flatMap((s) => likeliest([s], show, null) ?? []).sort((a, b) => b.score - a.score);
  for (const { film } of likely.slice(0, 3)) {
    const part = await partCalled(rest, film, year);
    if (part) return { ...part, title: name };
  }
  return null;
}

/** The season or episode of a series that has this name and is from around this year. */
async function partCalled(name: string, series: Found, year: number): Promise<Found | null> {
  const path = `/tv/${-series.id}`;
  const { seasons = [] } = await ask<{ seasons?: Season[] }>(path);
  // Season 0 is its specials. TMDB sends twenty seasons at once at most.
  const near = seasons.filter((s) => s.season_number === 0 || apart(s.air_date, year) <= 1).slice(0, 20);
  if (near.length === 0) return null;
  const part = (s: Season) => `season/${s.season_number}`;
  const found = await ask<Record<string, Season | undefined>>(path, { append_to_response: near.map(part).join(",") });

  const want = normTitle(name);
  for (const season of near) {
    const episodes = found[part(season)]?.episodes ?? [];
    const whole = { ...series, poster_path: season.poster_path ?? series.poster_path };
    // A season with a name of its own, such as "Twin Peaks: The Return", which may have the series' name in it too.
    if ([season.name, season.name.replace(/^.+?: /, "")].some((n) => normTitle(n) === want))
      return {
        ...whole,
        id: -season.id,
        release_date: season.air_date ?? "",
        vote_average: season.vote_average,
        runtime: episodes.reduce((sum, e) => sum + (e.runtime ?? 0), 0),
        part: { series: -series.id, path: part(season) },
      };
    const e = episodes.find((x) => normTitle(x.name) === want && apart(x.air_date, year) <= 1);
    if (e)
      return {
        ...whole,
        id: -e.id,
        release_date: e.air_date ?? "",
        backdrop_path: e.still_path ?? series.backdrop_path,
        vote_average: e.vote_average,
        vote_count: e.vote_count,
        runtime: e.runtime,
        part: { series: -series.id, path: `${part(season)}/episode/${e.episode_number}` },
      };
  }
  return null;
}

/**
 * The film with this name and year. Without a year, the best known one.
 * Null if TMDB doesn't have it, and an error if TMDB doesn't answer.
 */
export async function resolveMovie(name: string, year: number | null): Promise<TmdbMovie | null> {
  if (year) return match(name, year, false);
  const found = await search(name);
  if (found.length === 0) return null;
  // People shorten names. TMDB's own first choice wins if it's a hundred times better known than the one that fits.
  const best = likeliest(found, name, null);
  return best && best.score >= fame(found[0]) - 2 ? best.film : found[0];
}

/**
 * The entry for something on Letterboxd, which has some series among its films.
 * Null if TMDB doesn't have it, and an error if TMDB doesn't answer.
 */
export async function resolveFilm(name: string, year: number | null): Promise<Found | null> {
  if (year) return match(name, year, true);
  // Letterboxd leaves out the year when there's no date yet, so an older film of the same name is another one.
  // It may have come out since the export, though, which could be last year by now.
  const from = new Date().getFullYear() - 1;
  const coming = (await search(name)).filter((m) => normTitle(m.title ?? "") === normTitle(name) && (yearOf(m) ?? Infinity) >= from);
  return coming.find((m) => !yearOf(m)) ?? coming[0] ?? null;
}

/** How long a film is, or a whole series. Null if TMDB doesn't say, and an error if it doesn't answer. */
export async function lengthOf(film: Found): Promise<number | null> {
  if (film.id > 0) return (await ask<TmdbMovie>(`/movie/${film.id}`)).runtime || null;
  if (film.part) return film.runtime || null;
  const s = await ask<{ number_of_episodes?: number; "season/1"?: Season }>(`/tv/${-film.id}`, { append_to_response: "season/1" });
  const lengths = (s["season/1"]?.episodes ?? []).flatMap((e) => e.runtime || []);
  if (lengths.length === 0) return null;
  const typical = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  return Math.round(typical * (s.number_of_episodes || lengths.length));
}
