import { NextResponse } from "next/server";

import { lengthOf, resolveFilm } from "@/lib/match";
import { rateLimit } from "@/lib/rateLimit";
import { filmsRequestSchema } from "@/lib/schemas";
import { mapLimit, tmdbKey, toMeta } from "@/lib/tmdb";
import type { FilmMeta } from "@/lib/types";

/** POST /api/films: posters, genres, runtimes and scores for up to 40 films. Ones TMDB didn't answer for are left out. */
export async function POST(request: Request) {
  const limited = rateLimit(request, "batch");
  if (limited) return limited;
  const body = filmsRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That request didn't make sense." }, { status: 400 });
  if (!tmdbKey()) return NextResponse.json({ enabled: false, films: {} });

  const films: Record<string, FilmMeta | null> = {};
  await mapLimit(body.data.items, 16, async ({ slug, title, year }) => {
    try {
      const found = await resolveFilm(title, year);
      films[slug] = found && toMeta(found, await lengthOf(found));
    } catch {
      // Left out, so the app keeps what it has and asks again another time.
    }
  });
  return NextResponse.json({ enabled: true, films });
}
