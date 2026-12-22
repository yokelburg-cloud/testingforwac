import { CATALOG } from "@/lib/catalog";
import { GENRE_NAMES } from "@/lib/genres";
import type { MetaOf } from "@/lib/recommend";
import type { FilmRow, Mood, TasteSnapshot } from "@/lib/types";

export interface BuffProfile {
  level: number;
  title: string;
  tier: "S" | "A" | "B" | "C" | "F";
  roast: string;
  strengths: string[];
  weaknesses: string[];
}

/**
 * A light-hearted read of what someone's library says about them.
 */
export function movieBuffProfile(films: FilmRow[]): BuffProfile {
  // Your build describes a library, not a viewing log: a film rewatched five
  // times is still one film and shouldn't drag the decade mix or the average
  // rating five times as hard.
  const bySlug = new Map<string, FilmRow>();
  for (const f of films) {
    if (f.entry_type === "watchlist") continue;
    const existing = bySlug.get(f.film_slug);
    if (!existing || (existing.rating === null && f.rating !== null)) {
      bySlug.set(f.film_slug, f);
    }
  }
  const watched = [...bySlug.values()];
  const total = watched.length;
  const ratings = [...bestRatingBySlug(watched).values()];
  const avg = ratings.length > 0 ? ratings.reduce((s, r) => s + r, 0) / ratings.length : null;
  const watchlistCount = new Set(
    films.filter((f) => f.entry_type === "watchlist").map((f) => f.film_slug)
  ).size;
  const reviews = new Set(films.filter((f) => f.review).map((f) => f.film_slug)).size;

  const decadeCounts = new Map<number, number>();
  const dated = watched.filter((f) => f.year);
  for (const f of dated) {
    const d = Math.floor((f.year as number) / 10) * 10;
    decadeCounts.set(d, (decadeCounts.get(d) ?? 0) + 1);
  }
  const pct = (from: number, to: number) =>
    dated.length === 0
      ? 0
      : [...decadeCounts.entries()]
          .filter(([d]) => d >= from && d < to)
          .reduce((s, [, c]) => s + c, 0) / dated.length;
  const preOld = pct(1900, 1980);
  const modern = pct(2010, 2100);
  const nineties = pct(1990, 2000);
  const spread = [...decadeCounts.values()].filter((c) => c >= Math.max(3, dated.length * 0.04))
    .length;

  // Mood signals: match library titles against the tagged catalog. Sparse
  // but honest, only kicks in with enough matches to mean something.
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const ownedTitles = new Set(watched.map((f) => norm(f.title)));
  const moodCounts = new Map<Mood, number>();
  let matched = 0;
  for (const entry of CATALOG) {
    if (ownedTitles.has(norm(entry.t))) {
      matched++;
      for (const m of entry.m) moodCounts.set(m, (moodCounts.get(m) ?? 0) + 1);
    }
  }
  const moodShare = (...moods: Mood[]) =>
    matched === 0 ? 0 : moods.reduce((s, m) => s + (moodCounts.get(m) ?? 0), 0) / matched;
  const moodsKnown = matched >= 15;

  // Level: volume first, breadth bonus.
  const volumeLevel =
    total < 25 ? 1 : total < 50 ? 2 : total < 100 ? 3 : total < 200 ? 4 : total < 300 ? 5
    : total < 450 ? 6 : total < 650 ? 7 : total < 900 ? 8 : total < 1200 ? 9 : 10;
  const level = Math.min(10, volumeLevel + (spread >= 6 ? 1 : 0));

  const share = (n: number) => `${Math.round(n * 100)}%`;
  const build = (title: string, tier: BuffProfile["tier"], roast: string, strengths: string[], weaknesses: string[]): BuffProfile => ({
    level, title, tier, roast, strengths, weaknesses,
  });

  if (total < 30)
    return build("Fresh Install", "C", `Only ${total} films logged. You're still in the tutorial, and picking fights with film bros in starter gear.`,
      ["Nowhere to go but up", "Still finds everything surprising"], ["Misses most references", "Easily talked into sequels"]);
  if (preOld >= 0.35)
    return build("The Old Head", level >= 7 ? "S" : "A", `${share(preOld)} of your library is from before 1980. You'd win any argument about film history. Hand you the remote at a party, though, and the room empties.`,
      ["Knows who shot it", "Can't be out-snobbed"], ["\"Is it in colour?\"", "Hard to please on a Friday"]);
  if (avg !== null && avg <= 2.9 && ratings.length > 50)
    return build("The Hater", "B", `An average of ${avg.toFixed(2)} stars across ${ratings.length} ratings. Nothing is ever good enough. Honestly, respect.`,
      ["Devastating takedowns", "Standards that never slip"], ["Joy", "Being invited back"]);
  if (avg !== null && avg >= 4.2 && ratings.length > 50)
    return build("The Enjoyer", "B", `An average of ${avg.toFixed(2)} stars. Everything's a banger in your world, and you may be the happiest person on Letterboxd.`,
      ["Never disappointed", "Great company at the cinema"], ["Ratings that mean nothing", "Recommends everything"]);
  if (moodsKnown && moodShare("horror") >= 0.25)
    return build("The Edgelord", "B", "A quarter of the films I recognise in your library are horrors. You've stopped flinching, and people have started to notice.",
      ["Doesn't look away", "Sorted for Halloween"], ["Date nights are a gamble", "Nobody else will watch it"]);
  if (moodsKnown && moodShare("action") >= 0.3 && pct(1980, 2000) >= 0.3)
    return build("The Dad Movie Build", "A", "Heavy on action, built on the 80s and 90s. The dad movie collection works on anyone, in any room, at any time of day.",
      ["Pleases literally any crowd", "Knows a good explosion"], ["Asleep by the third act", "Has opinions about stunts"]);
  if (moodsKnown && moodShare("romance", "date") >= 0.3)
    return build("The Hopeless Romantic", "A", "Nearly a third of your films are about people falling for each other. You know how it ends every time, and you cry anyway.",
      ["Unbeatable on date night", "In touch with your feelings"], ["Cynics", "Trailers with strings on them"]);
  if (moodsKnown && moodShare("feelgood") >= 0.35)
    return build("The Comfort Watcher", "C", "A huge chunk of your library is there to make you feel better. Brilliant with nieces and nephews. Less so in a room full of film students armed with nothing but Paddington.",
      ["Pretentiousness bounces off", "Always cosy"], ["\"Seen anything sad lately?\"", "Endings that don't resolve"]);
  if (pct(1960, 1990) >= 0.45)
    return build("Boomer Nostalgia", "C", "Almost half your library sits between the 60s and the 80s. You found your era, moved in and stopped answering the door.",
      ["Deadly in a pub quiz", "Owns the soundtrack"], ["Anything after 2000", "\"They don't make them like that\""]);
  if (moodsKnown && moodShare("classic", "mindbender") >= 0.35 && avg !== null && avg >= 3.2 && avg <= 4.1)
    return build("The Arthouse Nerd", level >= 6 ? "S" : "A", "Proper classics, a lot of mind-benders, and ratings that show some actual judgement. It's almost annoying how well rounded this is.",
      ["Strong on old and new", "Can take on any snob"], ["Hard work at parties", "The long answer to a short question"]);
  if (watchlistCount > total)
    return build("The Dreamer", "C", `${watchlistCount} films on the watchlist, ${total} actually watched. A backlog isn't a personality. Press play.`,
      ["Excellent taste in intentions", "Never short of ideas"], ["Finishing things", "Choosing things"]);
  if (modern >= 0.65)
    return build("The Hype Beast", level >= 6 ? "A" : "B", `${share(modern)} of your library is from 2010 onwards. You're there on opening night, every time. The rest of film history is still waiting for a call.`,
      ["Always up to date", "Big opening-weekend energy"], ["Anything before 2000", "\"Have you seen the original?\""]);
  if (reviews >= 20)
    return build("The Essayist", "A", `${reviews} written reviews. You don't watch films so much as file reports on them, and the group chat is better for it.`,
      ["Articulate takedowns", "Good for the walk home"], ["Just enjoying it", "Brevity"]);
  if (nineties >= 0.3)
    return build("The Film Bro", "B", `${share(nineties)} of your library is from the 1990s. Quotable, dependable, and yes, everyone knows there's a Tarantino in your top four.`,
      ["Can quote all of it", "Knows what works"], ["Predictable", "Subtitles"]);
  if (spread >= 7)
    return build("The Renaissance Watcher", level >= 7 ? "S" : "A", `Real numbers across ${spread} different decades. There isn't a gap to poke at, which must be exhausting for everyone else.`,
      ["No blind spots", "Fits in with any crowd"], ["Picking a favourite", "Being brief"]);
  return build("The All-Rounder", level >= 6 ? "A" : "B", "A solid, sensible library with nothing taken to extremes. You can hold your own in most conversations and survive most movie nights.",
    ["Few weak spots", "Reliably good picks"], ["No signature move", "Out-flexed by specialists"]);
}

/** Longest run of consecutive days with at least one watch. */
export function longestStreak(dates: string[]): number {
  const unique = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of unique) {
    const t = new Date(`${d}T12:00:00`).getTime();
    run = prev !== null && t - prev === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

/**
 * Collapse rows that describe the same viewing.
 *
 * One watch can land twice, once from the export ZIP and again from the public
 * feed. Same film on the same day is one viewing, so anything counting watches
 * dedupes first. Rewatches on different dates survive.
 */
export function uniqueViewings(films: FilmRow[]): FilmRow[] {
  const byViewing = new Map<string, FilmRow>();
  for (const f of films) {
    const key = `${f.film_slug}|${f.watched_date ?? ""}`;
    const existing = byViewing.get(key);
    // Prefer the copy carrying a rating, then the one carrying a review.
    if (
      !existing ||
      (existing.rating === null && f.rating !== null) ||
      (!existing.review && f.review)
    ) {
      byViewing.set(key, f);
    }
  }
  return [...byViewing.values()];
}

/** Each film's highest rating across rewatches, keyed by slug. */
export function bestRatingBySlug(films: FilmRow[]): Map<string, number> {
  const best = new Map<string, number>();
  for (const f of films) {
    if (f.rating !== null) {
      best.set(f.film_slug, Math.max(best.get(f.film_slug) ?? 0, f.rating));
    }
  }
  return best;
}

export function computeSnapshot(films: FilmRow[]): TasteSnapshot {
  const watched = uniqueViewings(films.filter((f) => f.entry_type !== "watchlist"));
  const ratedBySlug = bestRatingBySlug(watched);
  const uniqueRated = ratedBySlug.size;
  const watchlist = films.filter((f) => f.entry_type === "watchlist");

  // Dedupe by slug for counts (a rewatch is still one film).
  const uniqueWatched = new Map<string, FilmRow>();
  for (const f of watched) {
    const existing = uniqueWatched.get(f.film_slug);
    if (!existing || (existing.rating === null && f.rating !== null)) {
      uniqueWatched.set(f.film_slug, f);
    }
  }

  const decadeCounts = new Map<string, number>();
  const yearCounts = new Map<number, number>();
  for (const f of uniqueWatched.values()) {
    if (f.year) {
      const decade = `${Math.floor(f.year / 10) * 10}s`;
      decadeCounts.set(decade, (decadeCounts.get(decade) ?? 0) + 1);
      yearCounts.set(f.year, (yearCounts.get(f.year) ?? 0) + 1);
    }
  }

  const topDecades = [...decadeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([decade, count]) => ({ decade, count }));

  const mostWatchedYearEntry = [...yearCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  const topRated = [...uniqueWatched.values()]
    .filter((f): f is FilmRow & { rating: number } => f.rating !== null)
    .sort((a, b) => b.rating - a.rating || (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 20)
    .map((f) => ({ title: f.title, year: f.year, slug: f.film_slug, rating: f.rating }));

  const recentWatches = watched
    .filter((f) => f.watched_date)
    .sort((a, b) => (b.watched_date! < a.watched_date! ? -1 : 1))
    .slice(0, 20)
    .map((f) => ({ title: f.title, year: f.year, slug: f.film_slug, watched_date: f.watched_date, rating: f.rating }));

  // Averaged over distinct films, not rows: otherwise a film you rewatched
  // three times pulls the average three times as hard, and the number stops
  // matching the "Rated N" count sitting next to it.
  const ratings = [...ratedBySlug.values()];
  const averageRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 100) / 100
      : null;

  return {
    totalFilms: uniqueWatched.size,
    totalRated: uniqueRated,
    averageRating,
    topDecades,
    topRated,
    recentWatches,
    mostWatchedYear: mostWatchedYearEntry
      ? { year: mostWatchedYearEntry[0], count: mostWatchedYearEntry[1] }
      : null,
    watchlistCount: new Set(watchlist.map((f) => f.film_slug)).size,
  };
}


const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export interface ChartData {
  /** Weeks of seven days, Monday first. Days still to come are left out. */
  weeks: { date: string; titles: string[] }[][];
  watchDays: number;
  streak: number;
  /** Ten counts, half a star to five stars. */
  ratings: number[];
  decades: { decade: number; count: number }[];
  /** Average rating by genre, highest first. */
  genres: { id: number; name: string; average: number; count: number }[];
  average: number | null;
}

export function chartData(films: FilmRow[], metaOf: MetaOf): ChartData {
  const watched = uniqueViewings(films.filter((f) => f.entry_type !== "watchlist"));
  const byDay = new Map<string, string[]>();
  for (const f of watched) if (f.watched_date) byDay.set(f.watched_date, [...(byDay.get(f.watched_date) ?? []), f.title]);

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const day = new Date(today);
  day.setDate(today.getDate() - 7 * 25 - ((today.getDay() + 6) % 7));
  const weeks: ChartData["weeks"] = [];
  for (let i = 0; day <= today; i++, day.setDate(day.getDate() + 1)) {
    if (i % 7 === 0) weeks.push([]);
    weeks.at(-1)!.push({ date: isoDay(day), titles: byDay.get(isoDay(day)) ?? [] });
  }

  const best = bestRatingBySlug(watched);
  const ratings = Array.from({ length: 10 }, () => 0);
  for (const r of best.values()) ratings[Math.min(9, Math.max(0, Math.round(r * 2) - 1))]++;

  const perDecade = new Map<number, Set<string>>();
  for (const f of watched) {
    if (!f.year) continue;
    const d = Math.floor(f.year / 10) * 10;
    perDecade.set(d, (perDecade.get(d) ?? new Set()).add(f.film_slug));
  }
  const known = [...perDecade.keys()];
  const decades: ChartData["decades"] = [];
  // Keep empty decades in, so the gap shows.
  if (known.length) for (let d = Math.min(...known); d <= Math.max(...known); d += 10) decades.push({ decade: d, count: perDecade.get(d)?.size ?? 0 });

  const byGenre = new Map<number, { sum: number; n: number }>();
  for (const [slug, r] of best)
    for (const g of metaOf(slug)?.genres ?? []) {
      const t = byGenre.get(g) ?? { sum: 0, n: 0 };
      byGenre.set(g, { sum: t.sum + r, n: t.n + 1 });
    }
  const all = [...best.values()];
  return {
    weeks,
    watchDays: weeks.flat().filter((d) => d.titles.length > 0).length,
    streak: longestStreak(watched.flatMap((f) => f.watched_date ?? [])),
    ratings,
    decades,
    genres: [...byGenre]
      .filter(([id, { n }]) => n >= 8 && GENRE_NAMES[id])
      .map(([id, { sum, n }]) => ({ id, name: GENRE_NAMES[id], average: sum / n, count: n }))
      .sort((a, b) => b.average - a.average),
    average: all.length ? all.reduce((s, r) => s + r, 0) / all.length : null,
  };
}

export interface YearReview {
  year: number;
  films: number;
  viewings: number;
  months: number[];
  average: number | null;
  topDecade: number | null;
  best: FilmRow[];
  first: FilmRow | null;
  last: FilmRow | null;
  streak: number;
  perWeek: number;
  minutes: number;
  /** How many films we know the running time of. */
  timed: number;
}

/** Years with at least one dated film, newest first. */
export const yearsLogged = (films: FilmRow[]) =>
  [...new Set(films.flatMap((f) => (f.entry_type !== "watchlist" && f.watched_date ? [Number(f.watched_date.slice(0, 4))] : [])))].sort((a, b) => b - a);

export function yearInReview(films: FilmRow[], year: number, metaOf: MetaOf): YearReview {
  const rows = uniqueViewings(films.filter((f) => f.entry_type !== "watchlist" && f.watched_date?.startsWith(String(year)))).sort((a, b) =>
    a.watched_date! < b.watched_date! ? -1 : 1
  );
  const months = Array.from({ length: 12 }, () => 0);
  const decades = new Map<number, number>();
  const unique = new Map<string, FilmRow>();
  for (const f of rows) {
    months[Number(f.watched_date!.slice(5, 7)) - 1]++;
    const known = unique.get(f.film_slug);
    if (!known || (f.rating ?? 0) > (known.rating ?? 0)) unique.set(f.film_slug, f);
  }
  for (const f of unique.values()) if (f.year) decades.set(Math.floor(f.year / 10) * 10, (decades.get(Math.floor(f.year / 10) * 10) ?? 0) + 1);

  const ratings = [...bestRatingBySlug(rows).values()];
  const times = rows.map((f) => metaOf(f.film_slug)?.runtime).filter((r): r is number => Boolean(r));
  const total = times.reduce((s, t) => s + t, 0);
  const typical = times.length ? total / times.length : 108;
  const now = new Date();
  const weeks = year === now.getFullYear() ? Math.max(1, (now.getTime() - new Date(year, 0, 1).getTime()) / 604_800_000) : 52.2;
  return {
    year,
    films: unique.size,
    viewings: rows.length,
    months,
    average: ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : null,
    topDecade: [...decades].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    best: [...unique.values()].filter((f) => f.rating !== null).sort((a, b) => b.rating! - a.rating!).slice(0, 6),
    first: rows[0] ?? null,
    last: rows.at(-1) ?? null,
    streak: longestStreak(rows.map((f) => f.watched_date!)),
    perWeek: rows.length / weeks,
    minutes: Math.round(total + (rows.length - times.length) * typical),
    timed: times.length,
  };
}

export interface Badge {
  label: string;
  desc: string;
  have: number;
  need: number;
}

export function badges(films: FilmRow[]): Badge[] {
  const s = computeSnapshot(films);
  const watched = films.filter((f) => f.entry_type !== "watchlist");
  const decades = new Set(watched.flatMap((f) => (f.year ? [Math.floor(f.year / 10)] : []))).size;
  const reviews = new Set(films.filter((f) => f.review).map((f) => f.film_slug)).size;
  const streak = longestStreak(watched.flatMap((f) => f.watched_date ?? []));
  return [
    { label: "First Steps", desc: "Log your first film", have: s.totalFilms, need: 1 },
    { label: "Century Club", desc: "Watch 100 films", have: s.totalFilms, need: 100 },
    { label: "Cinephile", desc: "Watch 250 films", have: s.totalFilms, need: 250 },
    { label: "Obsessed", desc: "Watch 500 films", have: s.totalFilms, need: 500 },
    { label: "The Archivist", desc: "Watch 1,000 films", have: s.totalFilms, need: 1000 },
    { label: "The Critic", desc: "Rate 100 films", have: s.totalRated, need: 100 },
    { label: "Time Traveller", desc: "Watch films from 7 decades", have: decades, need: 7 },
    { label: "Wordsmith", desc: "Write 10 reviews", have: reviews, need: 10 },
    { label: "The Dreamer", desc: "Put 50 films on your watchlist", have: s.watchlistCount, need: 50 },
    { label: "On a Roll", desc: "Watch a film 7 days running", have: streak, need: 7 },
  ];
}
