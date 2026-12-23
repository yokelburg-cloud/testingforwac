import "server-only";

import { XMLParser } from "fast-xml-parser";

import { APP_NAME } from "@/lib/site";
import { deriveSlug, filmPageFromUrl } from "@/lib/slug";
import type { FilmRow } from "@/lib/types";

interface RssItem {
  link?: string;
  "letterboxd:filmTitle"?: string | number;
  "letterboxd:filmYear"?: string | number;
  "letterboxd:memberRating"?: string | number;
  "letterboxd:watchedDate"?: string;
}

export class FeedError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Read someone's public Letterboxd feed: their latest diary entries, which can be as few as ten. */
export async function fetchFeed(username: string): Promise<{ films: FilmRow[] }> {
  const res = await fetch(`https://letterboxd.com/${username.toLowerCase()}/rss/`, {
    signal: AbortSignal.timeout(10_000),
    headers: { "User-Agent": `${APP_NAME.replace(/\W+/g, "")}/2.0 (personal library sync)` },
    cache: "no-store", // Someone's diary is theirs. The server keeps no copy.
  }).catch(() => {
    throw new FeedError("Letterboxd didn't answer. Try again in a minute.", 502);
  });
  if (res.status === 404) {
    throw new FeedError(`There's no public Letterboxd profile called ${username}. Check the spelling.`, 404);
  }
  if (!res.ok) throw new FeedError("Letterboxd turned the request away. Try again in a few minutes.", 502);

  // Letterboxd writes an apostrophe as &#039;, which the reader leaves alone unless it's told.
  const doc = new XMLParser({ ignoreAttributes: true, parseTagValue: false, htmlEntities: true }).parse(await res.text());
  const items: RssItem[] = [doc?.rss?.channel?.item ?? []].flat();

  const films: FilmRow[] = [];
  for (const item of items) {
    const title = item["letterboxd:filmTitle"];
    if (!title) continue; // lists have no film title
    const year = Number(item["letterboxd:filmYear"]) || null;
    const rating = Number(item["letterboxd:memberRating"]);
    const watched = item["letterboxd:watchedDate"];
    films.push({
      film_slug: deriveSlug(String(title), year),
      title: String(title),
      year,
      rating: rating > 0 && rating <= 5 ? rating : null,
      watched_date: watched && /^\d{4}-\d{2}-\d{2}$/.test(watched) ? watched : null,
      added: null,
      entry_type: "rss",
      source: "rss",
      review: null,
      uri: filmPageFromUrl(item.link),
    });
  }

  return { films };
}
