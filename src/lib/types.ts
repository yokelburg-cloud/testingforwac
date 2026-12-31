// Types shared across the app.

export type Mood =
  | "any"
  | "comedy"
  | "date"
  | "thriller"
  | "horror"
  | "action"
  | "romance"
  | "weird"
  | "mindbender"
  | "feelgood"
  | "tearjerker"
  | "classic"
  | "easy";
export type Intensity = "light" | "medium" | "heavy" | "extreme";
export type RuntimeCap = "under90" | "under105" | "under120" | "under150" | "any";
export type LanguagePref = "english" | "foreign" | "any";
export type Era =
  | "any"
  | "2020s"
  | "2010s"
  | "2000s"
  | "1990s"
  | "1980s"
  | "1970s"
  | "pre1970";
export type EntryType = "diary" | "watched" | "rating" | "watchlist" | "rss";

/** One line of a library: a diary entry, a rating, a watchlist item. */
export interface FilmRow {
  /** Stable key built from title + year, so every import source agrees. */
  film_slug: string;
  title: string;
  year: number | null;
  rating: number | null;
  /** When it was watched. Null when Letterboxd doesn't know. */
  watched_date: string | null;
  /** When it was added to Letterboxd (watchlist age, bulk-marked films). */
  added: string | null;
  entry_type: EntryType;
  source: "csv" | "rss";
  review: string | null;
  /** The film's own Letterboxd page. */
  uri: string | null;
}

export interface FilmRef {
  slug: string;
  title: string;
  year: number | null;
}

/** What TMDB knows about a film. Cached on the device once looked up. */
export interface FilmMeta {
  /** TMDB's number for it. Below zero for a series or part of one, which TMDB numbers separately. */
  id: number;
  poster: string | null;
  backdrop: string | null;
  genres: number[];
  language: string | null;
  vote: number | null;
  runtime: number | null;
}

export interface TonightFilters {
  mood: Mood;
  runtimeCap: RuntimeCap;
  language: LanguagePref;
  era: Era;
  allowRewatches: boolean;
}

/** A film the app can suggest, whether it's in the library or new. */
export interface Candidate extends FilmRef {
  score: number;
  /** Short sentences explaining the pick, strongest first. */
  reasons: string[];
  seen: boolean;
  /** True when it isn't in the library at all. */
  discovery?: boolean;
  uri?: string | null;
  meta?: FilmMeta;
  /** The series it's part of, by TMDB's id, and its release date, which gives its place there. */
  series?: { id: number; released: string };
}

export interface Provider {
  id: number;
  name: string;
  logo: string;
}

/** Everything the film page shows. */
export interface FilmDetails {
  meta: FilmMeta;
  title: string;
  year: number | null;
  tagline: string | null;
  overview: string | null;
  genres: string[];
  certificate: string | null;
  directors: { id: number; name: string }[];
  cast: { id: number; name: string; role: string | null; photo: string | null }[];
  trailer: { key: string; name: string } | null;
  watch: { link: string | null; stream: Provider[]; rent: Provider[] };
}

export interface PersonSummary {
  id: number;
  name: string;
  photo: string | null;
  role: string | null;
  knownFor: string[];
}

export interface PersonFilm extends FilmRef {
  role: string | null;
  meta: FilmMeta;
}

export interface CinemaFilm extends FilmRef {
  /** Release date, YYYY-MM-DD. */
  date: string;
  meta: FilmMeta;
}

export interface TasteSnapshot {
  totalFilms: number;
  totalRated: number;
  averageRating: number | null;
  topDecades: { decade: string; count: number }[];
  topRated: { title: string; year: number | null; slug: string; rating: number }[];
  recentWatches: {
    title: string;
    year: number | null;
    slug: string;
    watched_date: string | null;
    rating: number | null;
  }[];
  mostWatchedYear: { year: number; count: number } | null;
  watchlistCount: number;
}

export interface ImportSummary {
  username: string | null;
  diaryEntries: number;
  ratings: number;
  watched: number;
  watchlist: number;
  reviews: number;
}

export const STREMIO_SEARCH_URL = (title: string) =>
  `https://web.stremio.com/#/search?search=${encodeURIComponent(title)}`;

/**
 * A link that always lands on the right film: the address from the export when
 * there is one, then Letterboxd's own TMDB redirect, then a search.
 */
export function letterboxdUrl(title: string, uri?: string | null, tmdbId?: number | null): string {
  if (uri) return uri;
  if (tmdbId && tmdbId > 0) return `https://letterboxd.com/tmdb/${tmdbId}/`;
  return `https://letterboxd.com/search/films/${encodeURIComponent(title)}/`;
}

export interface Listings {
  nowPlaying: CinemaFilm[];
  upcoming: CinemaFilm[];
}

export const posterSrc = (path: string, size: "w185" | "w342" | "w500" = "w342") =>
  `https://image.tmdb.org/t/p/${size}${path}`;
export const stillSrc = (path: string, size: "w780" | "w1280" = "w1280") =>
  `https://image.tmdb.org/t/p/${size}${path}`;
