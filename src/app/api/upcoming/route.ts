import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/rateLimit";
import { deriveSlug } from "@/lib/slug";
import { tmdbGet, tmdbKey, toMeta, yearOf, type TmdbMovie } from "@/lib/tmdb";
import type { CinemaFilm } from "@/lib/types";

const REGION = "GB";

/** GET /api/upcoming: what's in UK cinemas now, and what's next. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  if (!tmdbKey()) return NextResponse.json({ error: "Cinema listings aren't set up on this site yet." }, { status: 503 });

  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  // Types 2 and 3 are cinema releases, so streaming premieres stay out.
  const list = async (from: string, to: string, pages: number) => {
    const data = await Promise.all(
      Array.from({ length: pages }, (_, i) =>
        tmdbGet<{ results?: TmdbMovie[] }>("/discover/movie", {
          region: REGION,
          with_release_type: "2|3",
          "release_date.gte": from,
          "release_date.lte": to,
          sort_by: "popularity.desc",
          include_adult: "false",
          page: String(i + 1),
        })
      )
    );
    if (data.every((d) => d === null)) return null;
    return data.flatMap((d) => d?.results ?? []);
  };
  const [now, next] = await Promise.all([list(day(-42), day(0), 1), list(day(1), day(150), 3)]);
  if (!now || !next) return NextResponse.json({ error: "TMDB didn't answer. Try again in a minute." }, { status: 502 });

  const seen = new Set<number>();
  const clean = (movies: TmdbMovie[]) =>
    movies.flatMap((m): CinemaFilm[] => {
      if (!m.title || !m.release_date || !m.poster_path || seen.has(m.id)) return [];
      seen.add(m.id);
      return [{ slug: deriveSlug(m.title, yearOf(m)), title: m.title, year: yearOf(m), date: m.release_date, meta: toMeta(m) }];
    });
  const nowPlaying = clean(now).slice(0, 18);
  const upcoming = clean(next)
    .filter((f) => f.date > day(0))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 48);
  return NextResponse.json(
    { nowPlaying, upcoming },
    { headers: { "Cache-Control": "public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400" } }
  );
}
