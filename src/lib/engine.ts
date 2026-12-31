"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { DEFAULT_FILTERS } from "@/lib/filters";
import { useLibrary } from "@/lib/library";
import { findFilm, metaOf, seedMeta, useSettledVersion } from "@/lib/meta";
import { buildTaste, onePerSeries, rankLibrary, type RankOptions, type RankResult, type Taste } from "@/lib/recommend";
import { filmDay } from "@/lib/tonight";
import type { Candidate, TonightFilters } from "@/lib/types";

export function useTaste(): Taste {
  const { films } = useLibrary();
  const version = useSettledVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => buildTaste(films, metaOf), [films, version]);
}

/** The library ranked for tonight. */
export function useRanked(filters: TonightFilters, { maxMinutes, source }: RankOptions = {}): RankResult {
  const { films } = useLibrary();
  const taste = useTaste();
  const version = useSettledVersion();
  return useMemo(
    () => rankLibrary(films, filters, metaOf, taste, { maxMinutes, source }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [films, filters, taste, maxMinutes, source, version]
  );
}

const affinityOf = (taste: Taste) =>
  Object.fromEntries([...taste.genres].map(([g, d]) => [g, Math.round(d * 100) / 100]));

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error("You're offline. Connect to the internet and try again.");
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "That didn't work. Try again in a minute.");
  return json as T;
}

const discoverCache = new Map<string, Candidate[]>();
const discoverListeners = new Set<() => void>();
const onDiscovered = (l: () => void) => {
  discoverListeners.add(l);
  return () => void discoverListeners.delete(l);
};

/** Today as a number, which goes up by one at 6 each morning. */
const dayNumber = () => {
  const d = filmDay();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
};
const unannounced = () => () => {};

export interface Discovery {
  films: Candidate[];
  state: "loading" | "ready" | "error";
  error: string | null;
  retry: () => void;
}

/** Films from outside the library that suit tonight. */
export function useDiscover(filters: TonightFilters, enabled = true): Discovery {
  const { films, index, status } = useLibrary();
  const taste = useTaste();
  // Films and failures both go by the question they were for, so none is ever shown for another.
  const [failed, setFailed] = useState<{ key: string; error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  // A new day can begin while the page is open. Read like this, it counts as a change, so React won't skip the lookup.
  const day = useSyncExternalStore(unannounced, dayNumber, dayNumber);
  const seeds = useMemo(() => {
    const loved = new Map(
      films
        .filter((f) => f.entry_type !== "watchlist" && (f.rating ?? 0) >= 4.5)
        .map((f) => [f.film_slug, { slug: f.film_slug, title: f.title, year: f.year, rating: f.rating! }])
    );
    const list = [...loved.values()];
    // Three favourites a day, so the same two films don't steer it forever.
    return list.length <= 3 ? list : [0, 1, 2].map((i) => list[(day * 3 + i * 7) % list.length]).filter((f, i, a) => a.indexOf(f) === i);
  }, [films, day]);

  const { mood, runtimeCap, language, era } = filters;
  const key = JSON.stringify([mood, runtimeCap, language, era, seeds.map((s) => s.slug), day]);
  const found = useSyncExternalStore(onDiscovered, () => discoverCache.get(key), () => undefined);
  const tasteRef = useRef(taste);
  tasteRef.current = taste;

  useEffect(() => {
    setFailed(null);
    if (!enabled || status !== "ready" || discoverCache.has(key)) return;
    let live = true;
    postJson<{ films: Candidate[] }>("/api/discover", {
      filters: { mood, runtimeCap, language, era, allowRewatches: false },
      seeds,
      affinity: affinityOf(tasteRef.current),
    })
      .then((answer) => {
        seedMeta(answer.films);
        // The first answer stands, so films already on screen don't change.
        if (!discoverCache.has(key)) discoverCache.set(key, answer.films);
        discoverListeners.forEach((l) => l());
      })
      .catch((e: Error) => {
        if (live) setFailed({ key, error: e.message });
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, status, attempt]);

  const error = found || failed?.key !== key ? null : failed.error;
  // The library's own films go first, so the one kept from a series is one they haven't logged.
  const fresh = useMemo(() => onePerSeries((found ?? []).filter((c) => !findFilm(index, c))), [found, index]);
  return {
    films: fresh,
    state: found ? "ready" : error === null ? "loading" : "error",
    error,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
  };
}

export type PoolSource = "watchlist" | "seen" | "new";

/** Films for a game to draw from. */
export function usePool(source: PoolSource): { films: Candidate[]; loading: boolean; error: string | null; retry: () => void } {
  const ranked = useRanked(DEFAULT_FILTERS, { source: source === "seen" ? "seen" : "watchlist" });
  const found = useDiscover(DEFAULT_FILTERS, source === "new");
  if (source === "new") return { films: found.films, loading: found.state === "loading", error: found.error, retry: found.retry };
  return { films: ranked.films, loading: false, error: null, retry: () => {} };
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
