import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/rateLimit";
import { filmsRequestSchema } from "@/lib/schemas";
import { mapLimit, resolveMovie, runtimeOf, tmdbKey, toMeta } from "@/lib/tmdb";
import type { FilmMeta } from "@/lib/types";

/** POST /api/films: posters, genres, runtimes and scores for up to 40 films. */
export async function POST(request: Request) {
  const limited = rateLimit(request, "batch");
  if (limited) return limited;
  const body = filmsRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That request didn't make sense." }, { status: 400 });
  if (!tmdbKey()) return NextResponse.json({ enabled: false, films: {} });

  const films: Record<string, FilmMeta | null> = {};
  await mapLimit(body.data.items, 16, async ({ slug, title, year }) => {
    const movie = await resolveMovie(title, year);
    films[slug] = movie ? toMeta(movie, await runtimeOf(movie.id)) : null;
  });
  return NextResponse.json({ enabled: true, films });
}
