import { NextResponse } from "next/server";

import { GENRE_NAMES } from "@/lib/genres";
import { rateLimit } from "@/lib/rateLimit";
import { resolveMovie, tmdbGet, tmdbKey, toMeta, yearOf, type TmdbMovie } from "@/lib/tmdb";
import type { FilmDetails } from "@/lib/types";

const REGION = "GB";

interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}
interface Detail extends TmdbMovie {
  overview?: string;
  tagline?: string;
  credits?: {
    cast?: { id: number; name: string; character?: string; profile_path?: string | null }[];
    crew?: { id: number; name: string; job: string }[];
  };
  videos?: { results?: { key: string; site: string; type: string; official?: boolean; name: string }[] };
  "watch/providers"?: {
    results?: Record<string, { link?: string; flatrate?: Provider[]; free?: Provider[]; ads?: Provider[]; rent?: Provider[]; buy?: Provider[] }>;
  };
  release_dates?: { results?: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
}

/** GET /api/film?id=…, or ?title=…&year=…: everything the film page shows. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  if (!tmdbKey()) return NextResponse.json({ error: "Film details aren't set up on this site yet." }, { status: 503 });

  const q = new URL(request.url).searchParams;
  let id = Number(q.get("id")) || null;
  if (!id) {
    const title = q.get("title")?.slice(0, 300);
    if (!title) return NextResponse.json({ error: "Which film?" }, { status: 400 });
    id = (await resolveMovie(title, Number(q.get("year")) || null))?.id ?? null;
  }
  const m = id && (await tmdbGet<Detail>(`/movie/${id}`, { append_to_response: "credits,videos,watch/providers,release_dates" }));
  if (!m) return NextResponse.json({ error: "TMDB doesn't have details for this one." }, { status: 404 });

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
  return NextResponse.json(details, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" },
  });
}
