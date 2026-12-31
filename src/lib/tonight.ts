"use client";

import { useSyncExternalStore } from "react";

import type { FilmMeta, FilmRef } from "@/lib/types";

/** The film chosen for tonight. Lasts until 6 the next morning. */
export interface Feature extends FilmRef {
  meta?: FilmMeta;
  uri?: string | null;
  startedAt: number;
}

/** Film nights run past midnight, so a day here ends at 6 in the morning, like the ticket. */
export const filmDay = () => {
  const d = new Date();
  d.setHours(d.getHours() - 6);
  return d;
};

const KEY = "ln-tonight";
const listeners = new Set<() => void>();
let current: Feature | null | undefined;

/** Over at 6 the morning after it started. */
function over(startedAt: number) {
  const end = new Date(startedAt);
  if (end.getHours() >= 6) end.setDate(end.getDate() + 1);
  end.setHours(6, 0, 0, 0);
  return Date.now() >= end.getTime();
}

/**
 * The start that a time on the clock means: one that's just gone, if the film
 * could still be on, or else the next. Worked out from now each time, because
 * an iPhone's wheel sends every time it rolls past.
 */
export function startAt(hours: number, mins: number) {
  const d = new Date();
  d.setHours(hours, mins, 0, 0);
  if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1);
  if (Date.now() - d.getTime() > 4 * 3_600_000 || over(d.getTime())) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function read(): Feature | null {
  if (current === undefined) {
    try {
      current = JSON.parse(localStorage.getItem(KEY) ?? "null") as Feature | null;
    } catch {
      current = null;
    }
  }
  // Checked every time: a phone can bring the app back the next evening just as it was left.
  if (current && over(current.startedAt)) {
    current = null;
    try {
      localStorage.removeItem(KEY); // The home page draws its first words early only when there's no ticket.
    } catch {}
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
      document.addEventListener("visibilitychange", l);
      return () => {
        listeners.delete(l);
        document.removeEventListener("visibilitychange", l);
      };
    },
    read,
    () => null
  );
