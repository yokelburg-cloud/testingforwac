import { NextResponse } from "next/server";

import { GENRE_NAMES } from "@/lib/genres";
import { lengthOf, resolveFilm, type Found } from "@/lib/match";
import { rateLimit } from "@/lib/rateLimit";
import { tmdbGet, tmdbKey, toMeta, yearOf, type TmdbMovie } from "@/lib/tmdb";
import type { FilmDetails } from "@/lib/types";

const REGION = "GB";

interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}
interface Person {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}
interface Detail extends TmdbMovie {
  overview?: string;
  tagline?: string;
  credits?: { cast?: Person[]; crew?: (Person & { job: string })[] };
  videos?: { results?: { key: string; site: string; type: string; official?: boolean; name: string }[] };
  "watch/providers"?: {
    results?: Record<string, { link?: string; flatrate?: Provider[]; free?: Provider[]; ads?: Provider[]; rent?: Provider[]; buy?: Provider[] }>;
  };
  release_dates?: { results?: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
}

/** TMDB's page for a series, a season or an episode, which it lays out differently. */
interface SeriesDetail extends Pick<Detail, "overview" | "tagline" | "credits" | "videos" | "watch/providers"> {
  /** Everyone in it, by how many episodes they made. Single episodes have the plain credits and guest stars. */
  aggregate_credits?: {
    cast?: (Person & { roles?: { character?: string }[] })[];
    crew?: (Person & { jobs?: { job: string; episode_count: number }[] })[];
  };
  guest_stars?: Person[];
  content_ratings?: { results?: { iso_3166_1: string; rating: string }[] };
}

/** The same details as a film's, for a series or part of one. */
async function seriesDetail(film: Found): Promise<Detail | null> {
  const page = (path: string) =>
    tmdbGet<SeriesDetail>(`/tv/${path}`, { append_to_response: "aggregate_credits,credits,videos,watch/providers,content_ratings" });
  const [show, part, runtime] = await Promise.all([
    page(`${film.part?.series ?? -film.id}`),
    film.part ? page(`${film.part.series}/${film.part.path}`) : null,
    lengthOf(film).catch(() => null),
  ]);
  const own = film.part ? part : show;
  if (!show || !own) return null;

  const everyone = own.aggregate_credits;
  const directors = (everyone?.crew ?? [])
    .map((c) => ({ ...c, job: "Director", episodes: Math.max(0, ...(c.jobs ?? []).filter((j) => /^(Series )?Director$/.test(j.job)).map((j) => j.episode_count)) }))
    .filter((c) => c.episodes > 0)
    .sort((a, b) => b.episodes - a.episodes);
  return {
    ...film,
    runtime,
    genres: film.genre_ids?.map((id) => ({ id })),
    tagline: own.tagline,
    overview: own.overview || show.overview,
    credits: everyone
      ? { cast: everyone.cast?.map((c) => ({ ...c, character: c.roles?.[0]?.character })), crew: directors }
      : { cast: [...(own.credits?.cast ?? []), ...(own.guest_stars ?? [])], crew: own.credits?.crew },
    videos: own.videos,
    "watch/providers": show["watch/providers"],
    release_dates: {
      results: show.content_ratings?.results?.map((r) => ({ iso_3166_1: r.iso_3166_1, release_dates: [{ certification: r.rating }] })),
    },
  };
}

/** GET /api/film?id=…, or ?title=…&year=…: everything the film page shows. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  if (!tmdbKey()) return NextResponse.json({ error: "Film details aren't set up on this site yet." }, { status: 503 });

  const q = new URL(request.url).searchParams;
  let film: Found | null = { id: Number(q.get("id")) || 0 };
  if (film.id <= 0) {
    const title = q.get("title")?.slice(0, 300);
    if (!title) return NextResponse.json({ error: "Which film?" }, { status: 400 });
    film = await resolveFilm(title, Number(q.get("year")) || null).catch(() => null);
  }
  const m =
    film &&
    (film.id > 0
      ? await tmdbGet<Detail>(`/movie/${film.id}`, { append_to_response: "credits,videos,watch/providers,release_dates" })
      : await seriesDetail(film));
  if (!m) return NextResponse.json({ error: "No details came back from TMDB for this one." }, { status: 404 });

  const local = m["watch/providers"]?.results?.[REGION];
  const names = (list?: Provider[]) =>
    (list ?? []).slice(0, 6).map((p) => ({ id: p.provider_id, name: p.provider_name, logo: p.logo_path }));
  const stream = [...(local?.flatrate ?? []), ...(local?.free ?? []), ...(local?.ads ?? [])];
  const videos = (m.videos?.results ?? []).filter((v) => v.site === "YouTube");
  const trailer =
    videos.find((v) => v.type === "Trailer" && v.official) ?? videos.find((v) => v.type === "Trailer") ?? videos.find((v) => v.type === "Teaser");

  const details: FilmDetails = {
    meta: toMeta(m),
    title: m.title ?? "",
    year: yearOf(m),
    tagline: m.tagline || null,
    overview: m.overview || null,
    genres: (m.genres ?? []).map((g) => GENRE_NAMES[g.id]).filter(Boolean).slice(0, 3),
    certificate:
      m.release_dates?.results?.find((r) => r.iso_3166_1 === REGION)?.release_dates.find((r) => r.certification)?.certification ?? null,
    directors: (m.credits?.crew ?? []).filter((c) => c.job === "Director").slice(0, 3).map(({ id, name }) => ({ id, name })),
    cast: (m.credits?.cast ?? []).slice(0, 10).map((c) => ({ id: c.id, name: c.name, role: c.character || null, photo: c.profile_path ?? null })),
    trailer: trailer ? { key: trailer.key, name: trailer.name } : null,
    watch: {
      link: local?.link ?? null,
      stream: names([...new Map(stream.map((p) => [p.provider_id, p])).values()]),
      rent: names(local?.rent?.length ? local.rent : local?.buy),
    },
  };
  // The length of a series is asked for separately. If it's missing, that may have gone wrong, so this answer isn't kept.
  const whole = m.id > 0 || m.runtime;
  return NextResponse.json(details, {
    headers: { "Cache-Control": whole ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" : "no-store" },
  });
}
