import { NextResponse } from "next/server";

import { deriveSlug } from "@/lib/slug";
import { rateLimit } from "@/lib/rateLimit";
import { tmdbGet, tmdbKey, toMeta, yearOf, type TmdbMovie } from "@/lib/tmdb";
import type { PersonFilm, PersonSummary } from "@/lib/types";

interface RawPerson {
  id: number;
  name: string;
  profile_path?: string | null;
  known_for_department?: string;
  known_for?: { title?: string }[];
  popularity?: number;
}
type Credit = TmdbMovie & { job?: string; character?: string; order?: number };

const summary = (p: RawPerson): PersonSummary => ({
  id: p.id,
  name: p.name,
  photo: p.profile_path ?? null,
  role: p.known_for_department === "Directing" ? "Director" : p.known_for_department === "Acting" ? "Actor" : p.known_for_department ?? null,
  knownFor: (p.known_for ?? []).map((k) => k.title).filter((t): t is string => Boolean(t)).slice(0, 2),
});

/** GET /api/person?q=… searches; ?id=… returns someone's films, newest first. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  if (!tmdbKey()) return NextResponse.json({ error: "People search isn't set up on this site yet." }, { status: 503 });

  const params = new URL(request.url).searchParams;
  const headers = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };
  const q = params.get("q")?.trim().slice(0, 100);
  if (q) {
    const data = await tmdbGet<{ results?: RawPerson[] }>("/search/person", { query: q, include_adult: "false" });
    if (!data) return NextResponse.json({ error: "TMDB didn't answer. Try again." }, { status: 502 });
    return NextResponse.json({ people: (data.results ?? []).slice(0, 8).map(summary) }, { headers });
  }

  const id = Number(params.get("id"));
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Who are you looking for?" }, { status: 400 });
  const person = await tmdbGet<RawPerson & { movie_credits?: { cast?: Credit[]; crew?: Credit[] } }>(`/person/${id}`, {
    append_to_response: "movie_credits",
  });
  if (!person) return NextResponse.json({ error: "Couldn't load their films. Try again." }, { status: 502 });

  const today = new Date().toISOString().slice(0, 10);
  const films = new Map<number, PersonFilm>();
  const add = (list: Credit[], role: (c: Credit) => string | null) => {
    for (const c of list) {
      if (!c.title || films.has(c.id) || !c.release_date || c.release_date > today) continue;
      if ((c.vote_count ?? 0) < 20) continue; // home videos, bonus features
      const year = yearOf(c);
      films.set(c.id, { slug: deriveSlug(c.title, year), title: c.title, year, role: role(c), meta: toMeta(c) });
    }
  };
  add((person.movie_credits?.crew ?? []).filter((c) => c.job === "Director"), () => "Director");
  add(
    (person.movie_credits?.cast ?? []).filter((c) => !/\b(self|himself|herself|archive)\b/i.test(c.character ?? "")),
    (c) => c.character || null
  );
  return NextResponse.json(
    { person: summary(person), films: [...films.values()].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).slice(0, 120) },
    { headers }
  );
}
