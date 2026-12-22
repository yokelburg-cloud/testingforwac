import { CATALOG } from "@/lib/catalog";
import { dailyRoll } from "@/lib/recommend";
import { deriveSlug } from "@/lib/slug";
import type { FilmRow } from "@/lib/types";

/** A made-up viewer, so people can look around before importing anything. */
export function sampleLibrary(): FilmRow[] {
  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
  const roll = (key: string) => dailyRoll(key, "sample");
  const shuffled = [...CATALOG].sort((a, b) => roll(a.t) - roll(b.t));

  const row = (e: (typeof CATALOG)[number], patch: Partial<FilmRow>): FilmRow => ({
    film_slug: deriveSlug(e.t, e.y), title: e.t, year: e.y, rating: null, watched_date: null,
    added: null, entry_type: "diary", source: "csv", review: null, uri: null, ...patch,
  });

  const films = shuffled.slice(0, 48).map((e, i) => row(e, { entry_type: "watchlist", added: day(20 + i * 17) }));
  shuffled.slice(48).forEach((e, i) => {
    // This viewer loves thrillers and mind-benders, and finds musicals a slog.
    const lean = (e.m.includes("thriller") ? 0.5 : 0) + (e.m.includes("mindbender") ? 0.5 : 0) - (e.m.includes("feelgood") ? 0.4 : 0);
    const rating = Math.min(5, Math.max(1.5, Math.round((3.1 + lean + (roll(e.t + "r") - 0.35) * 2) * 2) / 2));
    const ago = Math.floor(i * 6.5 + roll(e.t + "d") * 5);
    films.push(row(e, { rating, watched_date: day(ago), added: day(ago) }));
    if (rating >= 4.5 && i % 3 === 0) films.push(row(e, { rating, watched_date: day(ago + 400), added: day(ago + 400) }));
  });
  return films;
}
