import type { Era, FilmMeta, LanguagePref, Mood, RuntimeCap, TonightFilters } from "@/lib/types";

/** Options as they read inside "Show me ___ from ___, ___ long, in ___". */
export const MOOD_OPTIONS: { value: Mood; label: string }[] = [
  { value: "any", label: "anything good" },
  { value: "easy", label: "an easy watch" },
  { value: "comedy", label: "a comedy" },
  { value: "feelgood", label: "a feel-good film" },
  { value: "date", label: "a date-night film" },
  { value: "romance", label: "a romance" },
  { value: "action", label: "an action film" },
  { value: "thriller", label: "a thriller" },
  { value: "horror", label: "a horror" },
  { value: "mindbender", label: "a mind-bender" },
  { value: "weird", label: "something weird" },
  { value: "tearjerker", label: "a tearjerker" },
  { value: "classic", label: "a classic" },
];

export const ERA_OPTIONS: { value: Era; label: string }[] = [
  { value: "any", label: "any era" },
  { value: "2020s", label: "the 2020s" },
  { value: "2010s", label: "the 2010s" },
  { value: "2000s", label: "the 2000s" },
  { value: "1990s", label: "the 1990s" },
  { value: "1980s", label: "the 1980s" },
  { value: "1970s", label: "the 1970s" },
  { value: "pre1970", label: "before 1970" },
];

export const RUNTIME_OPTIONS: { value: RuntimeCap; label: string }[] = [
  { value: "any", label: "any length" },
  { value: "under90", label: "under 1h 30m" },
  { value: "under105", label: "under 1h 45m" },
  { value: "under120", label: "under 2h" },
  { value: "under150", label: "under 2h 30m" },
];

export const LANGUAGE_OPTIONS: { value: LanguagePref; label: string }[] = [
  { value: "any", label: "any language" },
  { value: "english", label: "English" },
  { value: "foreign", label: "a language other than English" },
];

export const DEFAULT_FILTERS: TonightFilters = {
  mood: "any",
  runtimeCap: "any",
  language: "any",
  era: "any",
  allowRewatches: false,
};

export const RUNTIME_MAX: Record<RuntimeCap, number | null> = {
  under90: 90,
  under105: 105,
  under120: 120,
  under150: 150,
  any: null,
};

/** TMDB genres that make a film fit a mood, and ones that rule it out. */
export const MOOD_GENRES: Record<Mood, { want: number[]; avoid: number[] }> = {
  any: { want: [], avoid: [] },
  comedy: { want: [35], avoid: [] },
  date: { want: [10749, 35], avoid: [27, 10752, 99] },
  thriller: { want: [53, 9648, 80], avoid: [10751] },
  horror: { want: [27], avoid: [] },
  action: { want: [28, 12], avoid: [] },
  romance: { want: [10749], avoid: [] },
  weird: { want: [14, 878, 27], avoid: [10751, 28, 10752] },
  mindbender: { want: [878, 9648], avoid: [10751, 35] },
  feelgood: { want: [35, 10751, 16, 10402], avoid: [27, 53, 80, 10752] },
  tearjerker: { want: [18], avoid: [28, 27, 35, 80] },
  classic: { want: [], avoid: [] },
  easy: { want: [35, 10751, 12, 16], avoid: [27, 10752] },
};

export function inEra(year: number | null, era: Era): boolean {
  if (era === "any") return true;
  if (year === null) return false;
  if (era === "pre1970") return year < 1970;
  const start = parseInt(era, 10);
  return year >= start && year < start + 10;
}

export function eraDates(era: Era): [string, string] | null {
  if (era === "any") return null;
  if (era === "pre1970") return ["1900-01-01", "1969-12-31"];
  const start = parseInt(era, 10);
  return [`${start}-01-01`, `${start + 9}-12-31`];
}

export function moodFits(mood: Mood, year: number | null, genres: number[]): boolean {
  if (mood === "any") return true;
  if (mood === "classic") return year !== null && year < 1985;
  const { want, avoid } = MOOD_GENRES[mood];
  return genres.some((g) => want.includes(g)) && !genres.some((g) => avoid.includes(g));
}

/**
 * Does a film fit tonight? Null means we can't tell yet, because its details
 * haven't been looked up.
 */
export function fits(
  year: number | null,
  meta: FilmMeta | null | undefined,
  f: TonightFilters,
  maxMinutes: number | null = RUNTIME_MAX[f.runtimeCap]
): boolean | null {
  if (!inEra(year, f.era)) return false;
  if (f.mood === "classic" && !moodFits("classic", year, [])) return false;
  const needsMeta = (f.mood !== "any" && f.mood !== "classic") || f.language !== "any" || maxMinutes !== null;
  if (!needsMeta) return true;
  if (!meta) return null;
  if (!moodFits(f.mood, year, meta.genres)) return false;
  if (f.language === "english" && meta.language !== "en") return false;
  if (f.language === "foreign" && meta.language === "en") return false;
  if (maxMinutes !== null) return meta.runtime === null ? null : meta.runtime <= maxMinutes;
  return true;
}

export const minutes = (m: number) => (m < 60 ? `${m}m` : m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`);

/** A running time to work out an ending from. Past twelve hours, as for a whole series, a time on the clock means nothing. */
export const inOneSitting = (m?: number | null) => (m && m < 720 ? m : null);
