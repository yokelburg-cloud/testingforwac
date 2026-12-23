"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { clearMeta, loadMeta, requestMeta } from "@/lib/meta";
import { kvDelete, kvGet, kvSet } from "@/lib/store";
import type { FilmRow, ImportSummary } from "@/lib/types";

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
}

interface LibraryValue {
  status: "loading" | "empty" | "ready";
  profile: Profile | null;
  films: FilmRow[];
  friends: Friend[];
  index: Map<string, FilmStatus>;
  importZip: (file: Blob) => Promise<ImportSummary>;
  startWithFeed: (username: string) => Promise<number>;
  startWithSample: () => Promise<void>;
  /** Pull new diary entries. Returns how many were added. */
  sync: () => Promise<number>;
  updateProfile: (patch: Partial<Profile>) => void;
  addFriend: (username: string) => Promise<Friend>;
  addFriendZip: (file: Blob, fallbackName: string) => Promise<Friend>;
  removeFriend: (username: string) => void;
  exportBackup: () => Blob;
  restoreBackup: (file: Blob) => Promise<number>;
  reset: () => Promise<void>;
}

const Ctx = createContext<LibraryValue | null>(null);
/** Read before first paint by the script in layout.tsx. */
export const HAS_LIBRARY_KEY = "ln-has-library";
const SYNC_EVERY_MS = 6 * 3600_000;

export async function fetchFeed(username: string): Promise<{ films: FilmRow[]; avatar: string | null }> {
  const res = await fetch(`/api/feed?user=${encodeURIComponent(username)}`).catch(() => {
    throw new Error("You're offline. Connect to the internet and try again.");
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Couldn't reach Letterboxd. Try again in a minute.");
  return json;
}

function flag(on: boolean) {
  try {
    if (on) localStorage.setItem(HAS_LIBRARY_KEY, "1");
    else localStorage.removeItem(HAS_LIBRARY_KEY);
  } catch {}
  document.documentElement.dataset.library = on ? "yes" : "no";
}

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LibraryValue["status"]>("loading");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const current = useRef<Saved | null>(null);
  const friendsRef = useRef<Friend[]>([]);

  const save = useCallback(async (next: Saved) => {
    current.current = next;
    await kvSet("library", next).catch(() => {
      throw new Error("This browser wouldn't save your library. Private windows often block storage, so try a normal one.");
    });
    setSaved(next);
    setStatus("ready");
    flag(true);
  }, []);

  const saveFriends = useCallback((next: Friend[]) => {
    friendsRef.current = next;
    setFriends(next);
    kvSet("friends", next).catch(() => {});
  }, []);

  const sync = useCallback(async () => {
    const lib = current.current;
    if (!lib?.profile.username || lib.profile.origin === "sample") return 0;
    const { mergeFeed } = await import("@/lib/import");
    const feed = await fetchFeed(lib.profile.username);
    const latest = current.current ?? lib;
    const { films, added } = mergeFeed(latest.films, feed.films);
    await save({
      films,
      profile: { ...latest.profile, avatar: latest.profile.avatar ?? feed.avatar, syncedAt: new Date().toISOString() },
    });
    return added;
  }, [save]);

  useEffect(() => {
    // Film details come along too, so posters are there from the first render.
    Promise.all([kvGet<Saved>("library"), kvGet<Friend[]>("friends"), loadMeta()])
      .then(([lib, pals]) => {
        if (pals) {
          friendsRef.current = pals;
          setFriends(pals);
        }
        if (!lib) {
          setStatus("empty");
          flag(false);
          return;
        }
        current.current = lib;
        setSaved(lib);
        setStatus("ready");
        flag(true);
        const stale = !lib.profile.syncedAt || Date.now() - Date.parse(lib.profile.syncedAt) > SYNC_EVERY_MS;
        // Quietly pick up anything logged since last time.
        if (stale && navigator.onLine) setTimeout(() => sync().catch(() => {}), 2500);
      })
      .catch(() => {
        setStatus("empty");
        flag(false);
      });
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

    return {
      status,
      profile: saved?.profile ?? null,
      films,
      friends,
      index,
      sync,

      async importZip(file) {
        const { parseExportZip, mergeFeed } = await import("@/lib/import");
        const { films: parsed, summary } = await parseExportZip(file);
        const old = current.current;
        const sameUser = old && old.profile.origin !== "sample" && (!summary.username || !old.profile.username || old.profile.username.toLowerCase() === summary.username.toLowerCase());
        // Keep anything logged since the export was made.
        const merged = sameUser ? mergeFeed(parsed, old.films.filter((f) => f.source === "rss")).films : parsed;
        await save({
          films: merged,
          profile: {
            username: summary.username ?? (sameUser ? old.profile.username : null),
            avatar: sameUser ? old.profile.avatar : null,
            origin: "zip",
            importedAt: now(),
            syncedAt: null,
          },
        });
        persist();
        void sync().catch(() => {});
        return summary;
      },

      async startWithFeed(username) {
        const feed = await fetchFeed(username);
        if (feed.films.length === 0) {
          throw new Error("That profile's diary is empty or private, so there's nothing to go on. Upload your export instead.");
        }
        await save({
          films: feed.films,
          profile: { username, avatar: feed.avatar, origin: "feed", importedAt: now(), syncedAt: now() },
        });
        persist();
        return feed.films.length;
      },

      async startWithSample() {
        const { sampleLibrary } = await import("@/lib/sample");
        await save({
          films: sampleLibrary(),
          profile: { username: null, avatar: null, origin: "sample", importedAt: now(), syncedAt: now() },
        });
      },

      updateProfile(patch) {
        const lib = current.current;
        if (lib) void save({ ...lib, profile: { ...lib.profile, ...patch } });
      },

      async addFriend(username) {
        notMe(username);
        const feed = await fetchFeed(username);
        if (feed.films.length === 0) throw new Error(`${username}'s diary is empty or private.`);
        const old = friendsRef.current.find((f) => f.username.toLowerCase() === username.toLowerCase());
        const { mergeFeed } = await import("@/lib/import");
        const friend: Friend = old
          ? { ...old, avatar: feed.avatar, films: mergeFeed(old.films, feed.films).films }
          : { username, avatar: feed.avatar, origin: "feed", addedAt: now(), films: feed.films };
        saveFriends([...friendsRef.current.filter((f) => f !== old), friend]);
        return friend;
      },

      async addFriendZip(file, fallbackName) {
        const { parseExportZip } = await import("@/lib/import");
        const { films: theirs, summary } = await parseExportZip(file);
        const username = summary.username ?? (fallbackName || "Friend");
        notMe(username);
        const old = friendsRef.current.find((f) => f.username.toLowerCase() === username.toLowerCase());
        const friend: Friend = { username, avatar: old?.avatar ?? null, origin: "zip", addedAt: now(), films: theirs };
        saveFriends([...friendsRef.current.filter((f) => f !== old), friend]);
        return friend;
      },

      removeFriend(username) {
        saveFriends(friendsRef.current.filter((f) => f.username !== username));
      },

      exportBackup() {
        const backup: Backup = { app: "letterboxd-night", version: 1, ...current.current!, friends: friendsRef.current };
        return new Blob([JSON.stringify(backup)], { type: "application/json" });
      },

      async restoreBackup(file) {
        const backup = await file.text().then(JSON.parse).catch(() => null) as Backup | null;
        if (backup?.app !== "letterboxd-night" || !Array.isArray(backup.films) || !backup.profile) {
          throw new Error("That isn't a backup from this app.");
        }
        await save({ films: backup.films, profile: backup.profile });
        saveFriends(Array.isArray(backup.friends) ? backup.friends : []);
        persist();
        return backup.films.length;
      },

      async reset() {
        await Promise.all([kvDelete("library"), kvDelete("friends"), kvDelete("meta")]);
        current.current = null;
        friendsRef.current = [];
        clearMeta();
        try {
          localStorage.clear();
          sessionStorage.clear();
        } catch {}
        setSaved(null);
        setFriends([]);
        setStatus("empty");
        flag(false);
      },
    };
  }, [status, saved, films, friends, index, sync, save, saveFriends]);

  return (
    <Ctx.Provider value={value}>
      {/* The marker lets tests wait for the library without guessing at timings. */}
      <div data-library={status} className="contents">
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function useLibrary(): LibraryValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useLibrary needs a LibraryProvider above it");
  return value;
}
