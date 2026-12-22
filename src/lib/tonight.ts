"use client";

import { useSyncExternalStore } from "react";

import type { FilmMeta, FilmRef } from "@/lib/types";

/** The film chosen for tonight. Lasts until 6 the next morning. */
export interface Feature extends FilmRef {
  meta?: FilmMeta;
  uri?: string | null;
  startedAt: number;
}

const KEY = "ln-tonight";
const listeners = new Set<() => void>();
let current: Feature | null | undefined;

function read(): Feature | null {
  if (current !== undefined) return current;
  try {
    const f = JSON.parse(localStorage.getItem(KEY) ?? "null") as Feature | null;
    if (f) {
      const end = new Date(f.startedAt);
      if (end.getHours() >= 6) end.setDate(end.getDate() + 1);
      end.setHours(6, 0, 0, 0);
      current = Date.now() < end.getTime() ? f : null;
    } else current = null;
  } catch {
    current = null;
  }
  return current;
}

export function setTonight(film: Feature | null) {
  current = film;
  try {
    if (film) localStorage.setItem(KEY, JSON.stringify(film));
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

export const useTonight = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    read,
    () => null
  );
