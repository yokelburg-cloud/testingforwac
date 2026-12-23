"use client";

import { useEffect, useSyncExternalStore } from "react";

import { deriveSlug } from "@/lib/slug";
import { kvGet, kvSet } from "@/lib/store";
import type { FilmMeta, FilmRef } from "@/lib/types";

/**
 * Posters, genres and runtimes, looked up once and kept on the device.
 *
 * Components ask for a film with useMeta(); requests made in the same moment
 * go out as one batch. undefined means "not looked up yet", null means TMDB
 * doesn't have it.
 */
type Entry = FilmMeta | null;

const KEY = "meta";
const BATCH = 40;
/** TMDB allows caching for up to six months. Refresh well before that. */
const MAX_AGE_DAYS = 60;

const cache = new Map<string, Entry>();
const stamps = new Map<string, number>();
const listeners = new Set<() => void>();
const queue = new Map<string, FilmRef>();
const inFlight = new Set<string>();
let version = 0;
let settled = 0;
let loaded: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let running = 0;
let pausedUntil = 0;

const today = () => Math.floor(Date.now() / 86_400_000);

/** Lists re-rank when lookups finish, not on every batch, so they don't jump about. */
const settle = () => {
  if (queue.size === 0 && running === 0) settled++;
};

function changed() {
  version++;
  settle();
  listeners.forEach((l) => l());
  saveTimer ??= setTimeout(() => {
    saveTimer = null;
    // Without a library there's nothing to keep, such as suggestions that turn up after it's been deleted.
    if (document.documentElement.dataset.library !== "yes") return;
    kvSet(KEY, { v: 1, entries: [...cache].map(([k, m]) => [k, m, stamps.get(k)]) }).catch(() => {});
  }, 1500);
}

/** Read the saved details. Safe to call often. */
export function loadMeta(): Promise<void> {
  loaded ??= kvGet<{ entries: [string, Entry, number][] }>(KEY)
    .then((saved) => {
      const oldest = today() - MAX_AGE_DAYS;
      for (const [slug, meta, at] of saved?.entries ?? []) {
        if (at >= oldest && !cache.has(slug)) {
          cache.set(slug, meta);
          stamps.set(slug, at);
        }
      }
      version++;
      settled++;
      listeners.forEach((l) => l());
    })
    .catch(() => {});
  return loaded;
}

/** Details that arrived with another response, saving a lookup. */
export function seedMeta(items: { slug: string; meta?: FilmMeta }[]) {
  let added = false;
  for (const { slug, meta } of items) {
    if (!meta) continue;
    const known = cache.get(slug);
    if (known && (known.runtime !== null || meta.runtime === null)) continue;
    cache.set(slug, meta);
    stamps.set(slug, today());
    added = true;
  }
  if (added) changed();
}

async function pump() {
  timer = null;
  await loadMeta();
  for (const slug of [...queue.keys()]) if (cache.has(slug)) queue.delete(slug);
  if (queue.size === 0) return;
  const wait = pausedUntil - Date.now();
  if (wait > 0) {
    timer ??= setTimeout(pump, wait);
    return;
  }
  if (running >= 2) return;

  const batch = [...queue.values()].slice(0, BATCH);
  for (const f of batch) {
    queue.delete(f.slug);
    inFlight.add(f.slug);
  }
  running++;
  if (queue.size > 0) void pump();
  try {
    const res = await fetch("/api/films", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: batch.map(({ slug, title, year }) => ({ slug, title, year })) }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json: { enabled: boolean; films: Record<string, Entry> } = await res.json();
    for (const f of batch) {
      if (!inFlight.has(f.slug)) continue; // The library was deleted while this was on its way.
      cache.set(f.slug, json.films[f.slug] ?? null);
      // Without a TMDB key, don't remember the blanks: one may be added later.
      stamps.set(f.slug, json.enabled ? today() : 0);
    }
    changed();
  } catch {
    // Offline or rate limited. Put them back and ease off.
    pausedUntil = Date.now() + 20_000;
    for (const f of batch) if (inFlight.has(f.slug)) queue.set(f.slug, f);
    timer ??= setTimeout(pump, 20_000);
  } finally {
    for (const f of batch) inFlight.delete(f.slug);
    running--;
    settle();
    listeners.forEach((l) => l());
    if (queue.size > 0) timer ??= setTimeout(pump, 0);
  }
}

/** Queue lookups. Films already known or on their way are skipped. */
export function requestMeta(films: FilmRef[]) {
  for (const f of films) if (!cache.has(f.slug) && !inFlight.has(f.slug)) queue.set(f.slug, f);
  if (queue.size > 0) timer ??= setTimeout(pump, 20);
}

export const metaOf = (slug: string): Entry | undefined => cache.get(slug);

/**
 * What the library holds for a film from TMDB. Letterboxd goes by the premiere and
 * TMDB by the release, so the same film is often dated a year later there. Another
 * film can have the same name, so once both are looked up, TMDB's ids have to agree.
 */
export function findFilm<T>(index: Map<string, T>, film: FilmRef & { meta?: Entry }): T | undefined {
  const own = index.get(film.slug);
  if (own || !film.year || !film.meta) return own;
  const earlier = deriveSlug(film.title, film.year - 1);
  const known = cache.get(earlier);
  return known && known.id !== film.meta.id ? undefined : index.get(earlier);
}

export function clearMeta() {
  cache.clear();
  stamps.clear();
  queue.clear();
  inFlight.clear();
  changed();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** One film's details, looked up if needed. */
export function useMeta(film: FilmRef | null | undefined, known?: FilmMeta | null): Entry | undefined {
  const slug = film?.slug ?? "";
  const stored = useSyncExternalStore(subscribe, () => cache.get(slug), () => undefined);
  useEffect(() => {
    if (film && !known) requestMeta([film]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, Boolean(known)]);
  return stored ?? known ?? stored;
}

/** Changes whenever details arrive. Pass it to useMemo dependencies. */
export const useMetaVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);

/** Changes only once a run of lookups has finished. */
export const useSettledVersion = () => useSyncExternalStore(subscribe, () => settled, () => 0);

/** How many films are still being looked up. */
export const usePendingLookups = () => useSyncExternalStore(subscribe, () => queue.size + inFlight.size, () => 0);
