import { dailyRoll } from "@/lib/recommend";
import type { FilmRef, FilmRow } from "@/lib/types";

export interface Shelf {
  username: string;
  films: FilmRow[];
}
export interface TogetherPick extends FilmRef {
  why: string;
  score: number;
}
export interface Together {
  /** Films nobody has seen, or that one of you loves and the others haven't seen. */
  picks: TogetherPick[];
  /** How alike your ratings are, pair by pair. */
  agreement: { pair: [string, string]; percent: number | null; shared: number }[];
  /** Films you've all seen and rated, furthest apart first. */
  rows: (FilmRef & { ratings: { username: string; rating: number }[]; gap: number })[];
  /** Films everyone rated 4 or more. */
  loved: FilmRef[];
}

const names = (list: string[]) => (list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

export function compareShelves(shelves: Shelf[]): Together {
  const info = new Map<string, FilmRef & { by: Map<string, { seen: boolean; wants: boolean; rating: number | null }> }>();
  for (const s of shelves) {
    for (const f of s.films) {
      const film = info.get(f.film_slug) ?? { slug: f.film_slug, title: f.title, year: f.year, by: new Map() };
      const mine = film.by.get(s.username) ?? { seen: false, wants: false, rating: null };
      if (f.entry_type === "watchlist") mine.wants = true;
      else mine.seen = true;
      if (f.rating !== null) mine.rating = Math.max(mine.rating ?? 0, f.rating);
      film.by.set(s.username, mine);
      info.set(f.film_slug, film);
    }
  }

  const picks: TogetherPick[] = [];
  const rows: Together["rows"] = [];
  const loved: FilmRef[] = [];
  for (const { by, ...film } of info.values()) {
    const people = [...by].map(([username, v]) => ({ username, ...v }));
    const seen = people.filter((p) => p.seen);
    const wants = people.filter((p) => p.wants && !p.seen);
    const fans = seen.filter((p) => (p.rating ?? 0) >= 4);

    if (seen.length === shelves.length) {
      const ratings = people.flatMap((p) => (p.rating !== null ? [{ username: p.username, rating: p.rating }] : []));
      if (ratings.length === shelves.length) {
        const values = ratings.map((r) => r.rating);
        rows.push({ ...film, ratings, gap: Math.max(...values) - Math.min(...values) });
        if (Math.min(...values) >= 4) loved.push(film);
      }
      continue;
    }
    if (wants.length >= 2) {
      picks.push({ ...film, score: 10 * wants.length + fans.length * 2, why: wants.length > 2 ? "On everyone's watchlist." : shelves.length === 2 ? "On both your watchlists." : `${names(wants.map((p) => p.username))} both want to see it.` });
    } else if (wants.length === 1 && fans.length > 0) {
      picks.push({ ...film, score: 6 + Math.max(...fans.map((f) => f.rating!)), why: `${wants[0].username} wants to see it, and ${names(fans.map((f) => f.username))} gave it ${fans[0].rating} stars.` });
    }
  }

  const agreement: Together["agreement"] = [];
  for (let i = 0; i < shelves.length; i++) {
    for (let j = i + 1; j < shelves.length; j++) {
      const [a, b] = [shelves[i].username, shelves[j].username];
      let diff = 0;
      let shared = 0;
      for (const { by } of info.values()) {
        const x = by.get(a)?.rating;
        const y = by.get(b)?.rating;
        if (x == null || y == null) continue;
        diff += Math.abs(x - y);
        shared++;
      }
      // Two strangers rating at random land about 1.5 stars apart, so scale
      // against 3 rather than 5. Otherwise everyone looks 80% alike.
      agreement.push({ pair: [a, b], shared, percent: shared >= 3 ? Math.round(Math.max(0, 1 - diff / shared / 3) * 100) : null });
    }
  }
  return {
    picks: picks.sort((a, b) => b.score - a.score || dailyRoll(b.slug) - dailyRoll(a.slug)).slice(0, 60),
    agreement,
    rows: rows.sort((a, b) => b.gap - a.gap).slice(0, 5),
    loved: loved.slice(0, 12),
  };
}
