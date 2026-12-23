"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { clearMeta, loadMeta, requestMeta } from "@/lib/meta";
import { kvDelete, kvGet, kvSetAll, kvUpdate } from "@/lib/store";
import { setTonight } from "@/lib/tonight";
import type { FilmRef, FilmRow, ImportSummary } from "@/lib/types";

/**
 * The viewer's library. It's stored in this browser and nowhere else: there's
 * no account, and the export ZIP is read on the device.
 */
export interface Profile {
  username: string | null;
  avatar: string | null;
  /** Where the films came from. */
  origin: "zip" | "feed" | "sample";
  importedAt: string;
  syncedAt: string | null;
}

export interface Friend {
  username: string;
  avatar: string | null;
  origin: "zip" | "feed";
  addedAt: string;
  films: FilmRow[];
  /** Their export didn't say who they are, so the name is one you typed. */
  unnamed?: boolean;
}

/** What the library knows about one film. */
export interface FilmStatus {
  seen: boolean;
  watchlist: boolean;
  rating: number | null;
  lastWatched: string | null;
  uri: string | null;
}

interface Saved {
  profile: Profile;
  films: FilmRow[];
}
interface Backup extends Saved {
  app: "letterboxd-night";
  version: 1;
  friends: Friend[];
  extras?: Record<string, string | null>;
}
/** Kept outside the library, but part of what someone would miss. */
const EXTRAS = ["ln-gauntlet", "ln-match-saved"];
const NOT_SAVED = "That didn't save, so nothing has changed. Close this page, open it again and try once more. It also happens in private tabs, and when the device is full.";
/** Thrown before anything has changed, so the screen can ask first. */
export class Replaces extends Error {}

interface LibraryValue {
  status: "loading" | "empty" | "ready" | "failed";
  profile: Profile | null;
  films: FilmRow[];
  friends: Friend[];
  index: Map<string, FilmStatus>;
  importZip: (file: Blob, sure?: boolean) => Promise<ImportSummary>;
  startWithFeed: (username: string, sure?: boolean) => Promise<number>;
  startWithSample: () => Promise<void>;
  /** Pull new diary entries. Returns how many were added. */
  sync: () => Promise<number>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  addFriend: (username: string) => Promise<Friend>;
  addFriendZip: (file: Blob, fallbackName: string) => Promise<Friend>;
  removeFriend: (username: string) => void;
  exportBackup: () => Blob;
  restoreBackup: (file: Blob, sure?: boolean) => Promise<number>;
  reset: () => Promise<void>;
}

const Ctx = createContext<LibraryValue | null>(null);
/** Read before first paint by the script in layout.tsx. */
export const HAS_LIBRARY_KEY = "ln-has-library";
const SYNC_EVERY_MS = 6 * 3600_000;

async function fetchFeed(username: string): Promise<FilmRow[]> {
  const res = await fetch(`/api/feed?user=${encodeURIComponent(username)}`).catch(() => {
    throw new Error("You're offline. Connect to the internet and try again.");
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Couldn't reach Letterboxd. Try again in a minute.");
  return json.films;
}

function flag(on: boolean) {
  try {
    if (on) localStorage.setItem(HAS_LIBRARY_KEY, "1");
    else localStorage.removeItem(HAS_LIBRARY_KEY);
  } catch {}
  document.documentElement.dataset.library = on ? "yes" : "no";
}

/**
 * The first version (August 2026) kept its things under other names. Bring over
 * the streak and the kept films, then delete the lot: the rest is old film
 * details, and TMDB only lets those be kept for six months.
 */
function tidyFirstVersion() {
  try {
    const old = Object.keys(localStorage).filter((k) => k.startsWith("lbnight-"));
    const read = (k: string) => JSON.parse(localStorage.getItem(k) ?? "null");
    // Both versions may have been used, so join the two and let the newer one win.
    const days = read("lbnight-gauntlet");
    if (days) localStorage.setItem("ln-gauntlet", JSON.stringify({ ...days, ...read("ln-gauntlet") }));
    const kept: FilmRef[] = read("ln-match-saved") ?? [];
    const more = ((read("lbnight-match-saved") ?? []) as FilmRef[]).filter((f) => !kept.some((k) => k.slug === f.slug));
    if (more.length > 0) localStorage.setItem("ln-match-saved", JSON.stringify([...kept, ...more.map(({ slug, title, year }) => ({ slug, title, year, score: 0, reasons: [], seen: false }))]));
    old.forEach((k) => localStorage.removeItem(k));
  } catch {}
}
if (typeof window !== "undefined") tidyFirstVersion();

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LibraryValue["status"]>("loading");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const current = useRef<Saved | null>(null);
  const friendsRef = useRef<Friend[]>([]);

  const show = useCallback((next: Saved) => {
    current.current = next;
    setSaved(next);
    setStatus("ready");
    flag(true);
  }, []);
  const showFriends = useCallback((list: Friend[]) => {
    friendsRef.current = list;
    setFriends(list);
  }, []);

  /** Kept on the device first and shown second, so the screen never claims something that wasn't saved. */
  const save = useCallback(async (change: (now: Saved | undefined) => Saved | undefined) => {
    const next = await kvUpdate("library", change).catch(() => {
      throw new Error(NOT_SAVED);
    });
    if (next) show(next);
  }, [show]);

  /** Changes the list on the device, not the copy in memory, so an old tab can't wipe anyone. */
  const saveFriends = useCallback(async (change: (list: Friend[]) => Friend[]) => {
    const next = await kvUpdate<Friend[]>("friends", (list) => change(list ?? [])).catch(() => {
      throw new Error(NOT_SAVED);
    });
    showFriends(next ?? []);
  }, [showFriends]);

  const sync = useCallback(async () => {
    const username = current.current?.profile.username;
    if (!username || current.current?.profile.origin === "sample") return 0;
    const { mergeFeed } = await import("@/lib/import");
    const feed = await fetchFeed(username);
    let added = 0;
    await save((now) => {
      // It may have been deleted or replaced while Letterboxd was answering.
      if (now?.profile.username !== username) return undefined;
      const merged = mergeFeed(now.films, feed);
      added = merged.added;
      return { films: merged.films, profile: { ...now.profile, syncedAt: new Date().toISOString() } };
    });
    return added;
  }, [save]);

  useEffect(() => {
    // Film details come along too, so posters are there from the first render.
    Promise.all([kvGet<Saved>("library"), kvGet<Friend[]>("friends"), loadMeta()])
      .then(([lib, pals]) => {
        if (pals) showFriends(pals);
        if (!lib) {
          setStatus("empty");
          flag(false);
          return;
        }
        show(lib);
        const stale = !lib.profile.syncedAt || Date.now() - Date.parse(lib.profile.syncedAt) > SYNC_EVERY_MS;
        // Quietly pick up anything logged since last time.
        if (stale && navigator.onLine) setTimeout(() => sync().catch(() => {}), 2500);
      })
      .catch(() => {
        // A failed read isn't an empty library. Nothing may be saved over it.
        if (document.documentElement.dataset.library === "yes") return setStatus("failed");
        setStatus("empty");
        flag(false);
      });
  }, [sync, show, showFriends]);

  // A phone can bring the app back days later just as it was left, so check then too.
  useEffect(() => {
    let tried = Date.now();
    const back = () => {
      const p = current.current?.profile;
      if (document.hidden || !p || !navigator.onLine || Date.now() - tried < 10 * 60_000) return;
      if (p.syncedAt && Date.now() - Date.parse(p.syncedAt) < SYNC_EVERY_MS) return;
      tried = Date.now();
      sync().catch(() => {});
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [sync]);

  // Look up the whole library in the background, watchlist first, so filters
  // and taste work on real genres and runtimes.
  const films = useMemo(() => saved?.films ?? [], [saved]);
  useEffect(() => {
    if (films.length === 0) return;
    const run = () => {
      const refs = [...films]
        .sort((a, b) => Number(b.entry_type === "watchlist") - Number(a.entry_type === "watchlist"))
        .map((f) => ({ slug: f.film_slug, title: f.title, year: f.year }));
      void loadMeta().then(() => requestMeta(refs));
    };
    const t = setTimeout(run, 1200);
    return () => clearTimeout(t);
  }, [films]);

  const index = useMemo(() => {
    const map = new Map<string, FilmStatus>();
    for (const f of films) {
      const s = map.get(f.film_slug) ?? { seen: false, watchlist: false, rating: null, lastWatched: null, uri: null };
      if (f.entry_type === "watchlist") s.watchlist = true;
      else s.seen = true;
      if (f.rating !== null) s.rating = Math.max(s.rating ?? 0, f.rating);
      if (f.watched_date && (!s.lastWatched || f.watched_date > s.lastWatched)) s.lastWatched = f.watched_date;
      s.uri ??= f.uri;
      map.set(f.film_slug, s);
    }
    return map;
  }, [films]);

  const value = useMemo<LibraryValue>(() => {
    const now = () => new Date().toISOString();
    const notMe = (username: string) => {
      if (current.current?.profile.username?.toLowerCase() === username.toLowerCase())
        throw new Error("That's your own library. Add someone else's.");
    };
    const persist = () => void navigator.storage?.persist?.().catch(() => {});
    /** What the device holds. Another tab may have changed it since this one looked. */
    const stored = () =>
      kvGet<Saved>("library").catch(() => {
        throw new Error(NOT_SAVED);
      });
    const real = (lib: Saved | undefined) => lib !== undefined && lib.profile.origin !== "sample";
    const askFirst = async (sure: boolean, text: string) => {
      if (!sure && real(await stored())) throw new Replaces(text);
    };

    return {
      status,
      profile: saved?.profile ?? null,
      films,
      friends,
      index,
      sync,

      async importZip(file, sure = false) {
        const { parseExportZip, mergeFeed } = await import("@/lib/import");
        const { films: parsed, summary } = await parseExportZip(file);
        const old = await stored();
        const sameUser = old && real(old) && (!summary.username || !old.profile.username || old.profile.username.toLowerCase() === summary.username.toLowerCase());
        if (!sameUser) await askFirst(sure, `That's ${summary.username}'s export. It would replace your films with theirs.`);
        // Keep anything logged since the export was made. Older feed entries go, as they may have been corrected on Letterboxd.
        const made = parsed.reduce((day, f) => (f.added && f.added > day ? f.added : day), "");
        const merged = sameUser ? mergeFeed(parsed, old.films.filter((f) => f.source === "rss" && (f.watched_date ?? "") > made)).films : parsed;
        await save(() => ({
          films: merged,
          profile: {
            username: summary.username ?? (sameUser ? old.profile.username : null),
            avatar: sameUser ? old.profile.avatar : null,
            origin: "zip",
            importedAt: now(),
            syncedAt: null,
          },
        }));
        persist();
        void sync().catch(() => {});
        return summary;
      },

      async startWithFeed(username, sure = false) {
        await askFirst(sure, "This replaces the films you've brought in with just the latest diary entries, and no watchlist.");
        const feed = await fetchFeed(username);
        if (feed.length === 0) {
          throw new Error("That profile's diary is empty or private, so there's nothing to go on. Upload your export instead.");
        }
        await save(() => ({
          films: feed,
          profile: { username, avatar: null, origin: "feed", importedAt: now(), syncedAt: now() },
        }));
        persist();
        return feed.length;
      },

      async startWithSample() {
        const { sampleLibrary } = await import("@/lib/sample");
        // Films brought in from another tab win.
        await save((lib) => (real(lib) ? lib : {
          films: sampleLibrary(),
          profile: { username: null, avatar: null, origin: "sample", importedAt: now(), syncedAt: now() },
        }));
      },

      async updateProfile(patch) {
        await save((lib) => lib && { ...lib, profile: { ...lib.profile, ...patch } });
      },

      async addFriend(username) {
        notMe(username);
        const feed = await fetchFeed(username);
        if (feed.length === 0) throw new Error(`${username}'s diary is empty or private.`);
        const { mergeFeed } = await import("@/lib/import");
        const same = (f: Friend) => f.username.toLowerCase() === username.toLowerCase();
        await saveFriends((list) => {
          const old = list.find(same);
          const friend: Friend = old
            ? { ...old, films: mergeFeed(old.films, feed).films, unnamed: false }
            : { username, avatar: null, origin: "feed", addedAt: now(), films: feed };
          return [...list.filter((f) => !same(f)), friend];
        });
        return friendsRef.current.at(-1)!;
      },

      async addFriendZip(file, fallbackName) {
        const { parseExportZip } = await import("@/lib/import");
        const { films: theirs, summary } = await parseExportZip(file);
        const username = summary.username ?? (fallbackName || "Friend");
        notMe(username);
        const old = friendsRef.current.find((f) => f.username.toLowerCase() === username.toLowerCase());
        const friend: Friend = { username, avatar: old?.avatar ?? null, origin: "zip", addedAt: now(), films: theirs, unnamed: !summary.username };
        await saveFriends((list) => [...list.filter((f) => f.username.toLowerCase() !== username.toLowerCase()), friend]);
        return friend;
      },

      removeFriend(username) {
        void saveFriends((list) => list.filter((f) => f.username !== username)).catch(() => {});
      },

      exportBackup() {
        const extras = Object.fromEntries(EXTRAS.map((k) => [k, localStorage.getItem(k)]));
        const backup: Backup = { app: "letterboxd-night", version: 1, ...current.current!, friends: friendsRef.current, extras };
        return new Blob([JSON.stringify(backup)], { type: "application/json" });
      },

      async restoreBackup(file, sure = false) {
        const backup = await file.text().then(JSON.parse).catch(() => null) as Backup | null;
        if (backup?.app !== "letterboxd-night" || !Array.isArray(backup.films) || !backup.profile) {
          throw new Error("That isn't a backup from this app.");
        }
        const more = EXTRAS.some((k) => typeof backup.extras?.[k] === "string");
        await askFirst(sure, `This replaces the films${more ? ", friends, Movie Match keepers and Gauntlet streak" : " and friends"} on this device with the ones in that backup.`);
        const library: Saved = { films: backup.films, profile: backup.profile };
        const pals = Array.isArray(backup.friends) ? backup.friends : [];
        await kvSetAll({ library, friends: pals }).catch(() => {
          throw new Error(NOT_SAVED);
        });
        show(library);
        showFriends(pals);
        try {
          for (const k of EXTRAS) {
            const v = backup.extras?.[k];
            if (typeof v === "string") localStorage.setItem(k, v);
          }
        } catch {}
        persist();
        return backup.films.length;
      },

      async reset() {
        await Promise.all([kvDelete("library"), kvDelete("friends"), kvDelete("meta")]).catch(() => {
          throw new Error("That didn't work. Close the app, open it again and try once more.");
        });
        current.current = null;
        friendsRef.current = [];
        clearMeta();
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch {}
        setTonight(null);
        setSaved(null);
        setFriends([]);
        setStatus("empty");
        flag(false);
      },
    };
  }, [status, saved, films, friends, index, sync, save, saveFriends, show, showFriends]);

  return (
    <Ctx.Provider value={value}>
      {/* The marker lets tests wait for the library without guessing at timings. */}
      <div data-library={status} className="contents">
        {status === "failed" ? (
          <main id="main" className="page" role="alert">
            <h1 className="h1">Your films didn&apos;t open</h1>
            <p className="lede mt-4">Nothing has been deleted. If this keeps happening, close the app and open it again.</p>
            <button type="button" className="btn-ticket mt-7" onClick={() => location.reload()}>
              Try again
            </button>
          </main>
        ) : (
          children
        )}
      </div>
    </Ctx.Provider>
  );
}

export function useLibrary(): LibraryValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useLibrary needs a LibraryProvider above it");
  return value;
}
