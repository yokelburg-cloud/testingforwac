"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DEFAULT_FILTERS } from "@/lib/filters";
import { useLibrary } from "@/lib/library";
import { findFilm, metaOf, seedMeta, useSettledVersion } from "@/lib/meta";
import { buildTaste, onePerSeries, rankLibrary, type RankOptions, type RankResult, type Taste } from "@/lib/recommend";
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
  const [state, setState] = useState<Discovery["state"]>("loading");
  const [raw, setRaw] = useState<Candidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const seeds = useMemo(() => {
    const loved = new Map(
      films
        .filter((f) => f.entry_type !== "watchlist" && (f.rating ?? 0) >= 4.5)
        .map((f) => [f.film_slug, { slug: f.film_slug, title: f.title, year: f.year, rating: f.rating! }])
    );
    const list = [...loved.values()];
    const day = Math.floor(Date.now() / 86_400_000);
    // Three favourites a day, so the same two films don't steer it forever.
    return list.length <= 3 ? list : [0, 1, 2].map((i) => list[(day * 3 + i * 7) % list.length]).filter((f, i, a) => a.indexOf(f) === i);
  }, [films]);

  const { mood, runtimeCap, language, era } = filters;
  const key = JSON.stringify([mood, runtimeCap, language, era, seeds.map((s) => s.slug), new Date().toDateString()]);
  const tasteRef = useRef(taste);
  tasteRef.current = taste;

  useEffect(() => {
    if (!enabled || status !== "ready") return;
    const hit = discoverCache.get(key);
    if (hit) {
      setRaw(hit);
      setState("ready");
      return;
    }
    let live = true;
    setState("loading");
    setError(null);
    postJson<{ films: Candidate[] }>("/api/discover", {
      filters: { mood, runtimeCap, language, era, allowRewatches: false },
      seeds,
      affinity: affinityOf(tasteRef.current),
    })
      .then(({ films: found }) => {
        seedMeta(found);
        discoverCache.set(key, found);
        if (!live) return;
        setRaw(found);
        setState("ready");
      })
      .catch((e: Error) => {
        if (!live) return;
        setError(e.message);
        setState("error");
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, status, attempt]);

  // The library's own films go first, so the one kept from a series is one they haven't logged.
  const fresh = useMemo(() => onePerSeries(raw.filter((c) => !findFilm(index, c))), [raw, index]);
  return { films: fresh, state, error, retry: useCallback(() => setAttempt((n) => n + 1), []) };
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
