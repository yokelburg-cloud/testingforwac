import "server-only";

import type { Criteria } from "@/lib/describe";
import { minutes } from "@/lib/filters";
import { toCandidate } from "@/lib/discover";
import { GENRE_NAMES } from "@/lib/genres";
import { resolveMovie } from "@/lib/match";
import type { Taste } from "@/lib/recommend";
import { mapLimit, runtimeOf, tmdbGet, yearOf, type TmdbMovie } from "@/lib/tmdb";
import type { Candidate } from "@/lib/types";

export interface DescribeResult {
  /** What was searched for, in words the viewer can check. */
  understood: string[];
  /** Words that matched nothing and were left out. */
  ignored: string[];
  /** Every match's TMDB id, so the device can spot ones on the watchlist. */
  ids: number[];
  films: Candidate[];
}

const LANGUAGE_NAMES = new Intl.DisplayNames(["en"], { type: "language" });

async function keywordId(topic: string): Promise<number | null> {
  const singular = topic.replace(/ies$/, "y").replace(/([^s])s$/, "$1");
  for (const q of new Set([topic, singular])) {
    const data = await tmdbGet<{ results?: { id: number; name: string }[] }>("/search/keyword", { query: q });
    const hit = data?.results?.find((k) => [topic, singular].includes(k.name.toLowerCase()));
    if (hit) return hit.id;
  }
  return null;
}

export async function searchDescription(c: Criteria, taste: Taste): Promise<DescribeResult> {
  const understood: string[] = [];
  const ignored: string[] = [];
  const params: Record<string, string> = { include_adult: "false", sort_by: "vote_count.desc" };

  const [person, liked, topics] = await Promise.all([
    c.person
      ? tmdbGet<{ results?: { id: number; name: string; known_for_department?: string }[] }>("/search/person", {
          query: c.person.name,
          include_adult: "false",
        }).then((d) => d?.results?.[0] ?? null)
      : null,
    c.like ? resolveMovie(c.like, null) : null,
    Promise.all(c.topics.map(async (t) => ({ t, id: await keywordId(t) }))),
  ]);

  if (liked) understood.push(`films like ${liked.title}`);
  else if (c.like) ignored.push(c.like);
  if (person) {
    const crew = c.person!.role === "crew" || (!c.person!.role && person.known_for_department === "Directing");
    params[crew ? "with_crew" : "with_cast"] = String(person.id);
    understood.push(crew ? `made by ${person.name}` : `with ${person.name}`);
  } else if (c.person) ignored.push(c.person.name);

  if (c.genres.length) {
    params.with_genres = c.genres.join(",");
    understood.push(...c.genres.map((g) => GENRE_NAMES[g].toLowerCase()));
  }
  if (c.avoid.length) {
    params.without_genres = c.avoid.join(",");
    understood.push(`no ${c.avoid.slice(0, 2).map((g) => GENRE_NAMES[g].toLowerCase()).join(" or ")}`);
  }
  const labels: Record<string, string> = { surrealism: "surreal", mindfuck: "mind-bending", "cult film": "cult" };
  const found = topics.filter((t) => t.id !== null);
  if (found.length) params.with_keywords = found.map((t) => t.id).join(found.length > 1 ? "|" : ",");
  understood.push(...found.map((t) => labels[t.t] ?? t.t));
  ignored.push(...topics.filter((t) => t.id === null && !labels[t.t]).map((t) => t.t));

  if (c.years) {
    params["primary_release_date.gte"] = `${c.years[0]}-01-01`;
    params["primary_release_date.lte"] = `${c.years[1]}-12-31`;
    const [a, b] = c.years;
    understood.push(a === b ? `from ${a}` : b - a === 9 ? `${a}s` : a === 1920 ? `before ${b + 1}` : `since ${a}`);
  }
  params["with_runtime.gte"] = String(c.minMinutes ?? 45);
  if (c.maxMinutes) {
    params["with_runtime.lte"] = String(c.maxMinutes);
    understood.push(`under ${minutes(c.maxMinutes)}`);
  }
  if (c.minMinutes) understood.push(`over ${minutes(c.minMinutes)}`);
  if (c.language === "foreign") understood.push("not in English");
  else if (c.language) {
    params.with_original_language = c.language;
    understood.push(`in ${LANGUAGE_NAMES.of(c.language) ?? c.language}`);
  }
  if (understood.length === 0) return { understood, ignored, ids: [], films: [] };

  const narrow = Boolean(person || found.length);
  params["vote_count.gte"] = narrow ? "20" : "200";

  let movies: TmdbMovie[];
  if (liked) {
    const lists = await Promise.all(
      ["recommendations", "similar"].flatMap((kind) =>
        [1, 2].map((page) => tmdbGet<{ results?: TmdbMovie[] }>(`/movie/${liked.id}/${kind}`, { page: String(page) }))
      )
    );
    movies = lists.flatMap((l) => l?.results ?? []).filter((m) => {
      const y = yearOf(m);
      const g = m.genre_ids ?? [];
      return (
        (m.vote_count ?? 0) >= 40 &&
        c.genres.every((x) => g.includes(x)) &&
        !c.avoid.some((x) => g.includes(x)) &&
        (!c.years || (y !== null && y >= c.years[0] && y <= c.years[1])) &&
        (!c.language || (c.language === "foreign" ? m.original_language !== "en" : m.original_language === c.language))
      );
    });
  } else {
    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) =>
        tmdbGet<{ results?: TmdbMovie[] }>("/discover/movie", { ...params, page: String(page) })
      )
    );
    movies = pages.flatMap((p) => p?.results ?? []);
    if (c.language === "foreign") movies = movies.filter((m) => m.original_language !== "en");
  }

  const unique = [...new Map(movies.map((m) => [m.id, m])).values()];
  const ranked = unique
    .map((m) => toCandidate(m, 0, taste, []))
    .filter((x): x is Candidate => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
  await mapLimit(ranked, 20, async (f) => {
    f.meta!.runtime = await runtimeOf(f.meta!.id);
  });
  const fitsLength = (f: Candidate) => {
    const r = f.meta!.runtime;
    return r === null || ((!c.maxMinutes || r <= c.maxMinutes) && (!c.minMinutes || r >= c.minMinutes));
  };
  return { understood, ignored, ids: unique.map((m) => m.id), films: ranked.filter(fitsLength) };
}
