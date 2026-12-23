import { parseCsv } from "@/lib/csv";
import { deriveSlug, filmPageFromUrl } from "@/lib/slug";
import type { EntryType, FilmRow, ImportSummary } from "@/lib/types";

const MAX_ZIP_BYTES = 30 * 1024 * 1024; // exports are typically under 5 MB
const MAX_ROWS_PER_FILE = 50_000;

function toYear(value: string | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 1870 && n < 2100 ? n : null;
}

function toRating(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 5 ? n : null;
}

const toDate = (value: string | undefined) =>
  value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;

function rowToFilm(row: Record<string, string>, type: EntryType): FilmRow | null {
  const title = row["Name"];
  if (!title) return null;
  const year = toYear(row["Year"]);
  const link = row["Letterboxd URI"];
  return {
    film_slug: deriveSlug(title, year),
    title,
    year,
    rating: toRating(row["Rating"]),
    // Only the diary records when a film was watched. "Date" elsewhere is the
    // day it was ticked off on Letterboxd; counting it as a watch doubled up
    // every film logged a day late.
    watched_date: type === "diary" ? toDate(row["Watched Date"]) : null,
    added: toDate(row["Date"]),
    entry_type: type,
    source: "csv",
    review: null,
    // Diary links open one diary entry; the other files link the film itself.
    uri: type === "diary" ? null : filmPageFromUrl(link) ?? (link?.startsWith("https://boxd.it/") ? link : null),
  };
}

/**
 * Read a Letterboxd export ZIP into film rows. Runs in the browser, so the
 * file never leaves the device.
 */
export async function parseExportZip(
  file: Blob
): Promise<{ films: FilmRow[]; summary: ImportSummary }> {
  if (file.size > MAX_ZIP_BYTES) {
    throw new Error("That file is over 30 MB, which is too big to be a Letterboxd export.");
  }

  const { default: JSZip } = await import("jszip");
  const data = await file.arrayBuffer().catch(() => {
    throw new Error("That file wouldn't open. If your Mac unzipped it into a folder, right-click the folder, choose Compress and use the new ZIP.");
  });
  const zip = await JSZip.loadAsync(data).catch(() => {
    throw new Error("That isn't a ZIP file. Upload the export exactly as Letterboxd gave it to you.");
  });

  const readCsv = async (name: string) => {
    // Shallowest match first: exports carry deleted/ and orphaned/ copies of
    // the same file names, and those must not win.
    const entry = Object.values(zip.files)
      .filter((f) => !f.dir && f.name.split("/").pop()?.toLowerCase() === name)
      .filter((f) => !/(^|\/)(deleted|orphaned)\//i.test(f.name))
      .sort((a, b) => a.name.split("/").length - b.name.split("/").length)[0];
    return entry ? parseCsv(await entry.async("string")).slice(0, MAX_ROWS_PER_FILE) : null;
  };

  const [profile, diary, watched, ratings, watchlist, reviews] = await Promise.all(
    ["profile.csv", "diary.csv", "watched.csv", "ratings.csv", "watchlist.csv", "reviews.csv"].map(readCsv)
  );
  if (!diary && !watched && !ratings && !watchlist) {
    throw new Error(
      "There are no Letterboxd files in that ZIP. Use the one from Settings, then Data, then Export your data."
    );
  }

  const rows = new Map<string, FilmRow>();
  const counts = { diaryEntries: 0, ratings: 0, watched: 0, watchlist: 0, reviews: 0 };
  const add = (list: Record<string, string>[] | null, type: EntryType, count: keyof typeof counts) => {
    for (const row of list ?? []) {
      const film = rowToFilm(row, type);
      if (!film) continue;
      const key = `${film.film_slug}|${film.watched_date ?? ""}|${type}`;
      if (rows.has(key)) continue;
      rows.set(key, film);
      counts[count]++;
    }
  };
  add(diary, "diary", "diaryEntries");
  add(watched, "watched", "watched");
  add(ratings, "rating", "ratings");
  add(watchlist, "watchlist", "watchlist");

  const bySlug = new Map<string, FilmRow[]>();
  for (const f of rows.values()) bySlug.set(f.film_slug, [...(bySlug.get(f.film_slug) ?? []), f]);

  for (const row of reviews ?? []) {
    const text = row["Review"]?.trim();
    const film = text ? rowToFilm(row, "diary") : null;
    if (!film) continue;
    const entries = bySlug.get(film.film_slug) ?? [];
    const match = entries.find((f) => f.watched_date && f.watched_date === film.watched_date) ?? entries[0];
    if (match) match.review = text.slice(0, 10_000);
    else rows.set(`${film.film_slug}|${film.watched_date ?? ""}|diary`, { ...film, review: text.slice(0, 10_000) });
    counts.reviews++;
  }

  return {
    films: [...rows.values()],
    summary: { username: profile?.[0]?.["Username"] || null, ...counts },
  };
}

/** Until 23 December 2026 feed titles were saved with codes in them, such as "Ted&#039;s", so they looked like other films. */
const coded = (f: FilmRow) => f.source === "rss" && f.title.includes("&#");
function decoded(f: FilmRow): FilmRow {
  const title = f.title.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  return { ...f, title, film_slug: deriveSlug(title, f.year) };
}

/** Add new feed entries, skipping watches the library already has. */
export function mergeFeed(films: FilmRow[], feed: FilmRow[]): { films: FilmRow[]; added: number } {
  const seen = new Set<string>();
  const isNew = (f: FilmRow) => {
    const key = `${f.film_slug}|${f.watched_date ?? ""}`;
    return !seen.has(key) && Boolean(seen.add(key));
  };
  const good = films.filter((f) => !coded(f));
  good.filter((f) => f.entry_type !== "watchlist").forEach(isNew);
  const mended = films.filter(coded).map(decoded).filter(isNew);
  const fresh = feed.filter(isNew);
  return { films: [...good, ...mended, ...fresh], added: fresh.length };
}
