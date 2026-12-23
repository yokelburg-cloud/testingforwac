import "server-only";

import { normTitle } from "@/lib/slug";
import type { FilmMeta } from "@/lib/types";

/** Shared access to TMDB's official API. The key never leaves the server. */
const BASE = "https://api.themoviedb.org/3";
const TIMEOUT_MS = 7000;
const CACHE_TTL_MS = 6 * 3600 * 1000;
const CACHE_MAX = 1500;

const cache = new Map<string, { at: number; body: unknown }>();

export const tmdbKey = (): string | null => process.env.TMDB_API_KEY || null;

/** GET a TMDB path with caching. Null on any failure: TMDB is never essential. */
export async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const key = tmdbKey();
  if (!key) return null;

  const cacheKey = `${path}?${new URLSearchParams(params)}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.body as T;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${BASE}${path}?${new URLSearchParams({ ...params, api_key: key })}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next: { revalidate: 86_400 },
      });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      if (!res.ok) return null;
      const body = (await res.json()) as T;
      if (cache.size >= CACHE_MAX) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(cacheKey, { at: Date.now(), body });
      return body;
    } catch {
      // Timed out or offline. One more try, then give up quietly.
    }
  }
  return null;
}

export interface TmdbMovie {
  id: number;
  title?: string;
  original_title?: string;
  release_date?: string;
  genre_ids?: number[];
  genres?: { id: number }[];
  original_language?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  runtime?: number | null;
  belongs_to_collection?: { id: number } | null;
}

export const yearOf = (m: { release_date?: string }) => Number(m.release_date?.slice(0, 4)) || null;

export function toMeta(m: TmdbMovie, runtime?: number | null): FilmMeta {
  return {
    id: m.id,
    poster: m.poster_path ?? null,
    backdrop: m.backdrop_path ?? null,
    genres: m.genre_ids ?? m.genres?.map((g) => g.id) ?? [],
    language: m.original_language ?? null,
    vote: m.vote_average && (m.vote_count ?? 99) >= 10 ? Math.round(m.vote_average * 10) / 10 : null,
    runtime: runtime ?? (m.runtime || null),
  };
}

/**
 * Find the TMDB entry for a film. Prefers an exact title within a year of the
 * date given: showing no poster beats showing another film's.
 */
export async function resolveMovie(title: string, year: number | null): Promise<TmdbMovie | null> {
  const want = normTitle(title);
  const near = (m: TmdbMovie) => {
    const y = yearOf(m);
    return !year || !y || Math.abs(y - year) <= 1;
  };
  const exact = (m: TmdbMovie) =>
    normTitle(m.title ?? "") === want || normTitle(m.original_title ?? "") === want;
  const rank = (a: TmdbMovie, b: TmdbMovie) =>
    (year ? Number(yearOf(b) === year) - Number(yearOf(a) === year) : 0) || (b.vote_count ?? 0) - (a.vote_count ?? 0);

  const search = async (params: Record<string, string>) =>
    (
      await tmdbGet<{ results?: TmdbMovie[] }>("/search/movie", {
        query: title,
        include_adult: "false",
        ...params,
      })
    )?.results?.filter(near) ?? [];

  const first = await search(year ? { year: String(year) } : {});
  const best = first.filter(exact).sort(rank)[0];
  if (best && (!year || (best.vote_count ?? 0) >= 10)) return best;

  // The two sites often date a film a year apart. If the exact match is
  // something almost nobody has seen, a well-known namesake is the likelier one.
  const wider = year ? (await search({})).filter(exact).sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)) : [];
  if (best) return (wider[0]?.vote_count ?? 0) >= 100 ? wider[0] : best;
  return wider[0] ?? first[0] ?? null;
}

/** A film's own entry. Its running time and series aren't in search results, so they take this second lookup. */
export const movieById = (id: number) => tmdbGet<TmdbMovie>(`/movie/${id}`);

export async function runtimeOf(id: number): Promise<number | null> {
  return (await movieById(id))?.runtime || null;
}

/** Run work over a list with a cap on how many run at once. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

let cultKeywordId: number | null | undefined;

/** TMDB's id for the "cult film" keyword, looked up once. */
export async function getCultKeywordId(): Promise<number | null> {
  if (cultKeywordId !== undefined) return cultKeywordId;
  const data = await tmdbGet<{ results?: { id: number; name: string }[] }>("/search/keyword", {
    query: "cult film",
  });
  if (!data) return null;
  cultKeywordId = data.results?.find((k) => k.name.toLowerCase() === "cult film")?.id ?? null;
  return cultKeywordId;
}
