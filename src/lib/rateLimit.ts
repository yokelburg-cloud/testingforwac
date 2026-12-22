import "server-only";

import { NextResponse } from "next/server";

/**
 * Per-visitor request limits for the routes that spend a shared budget: the
 * TMDB key and our standing with letterboxd.com.
 *
 * In memory on purpose. Each warm server instance keeps its own window, so the
 * ceiling is approximate, but the bursts that do damage hit one instance and
 * are stopped there.
 */
const windows = new Map<string, number[]>();
const MAX_KEYS = 5000;

export interface Limit {
  limit: number;
  windowMs: number;
}

export const LIMITS = {
  /** Single lookups made as someone browses. */
  browse: { limit: 150, windowMs: 5 * 60_000 },
  /** Batched lookups. A first import of a large library needs dozens. */
  batch: { limit: 150, windowMs: 5 * 60_000 },
  /** Requests to letterboxd.com. */
  feed: { limit: 30, windowMs: 60 * 60_000 },
} satisfies Record<string, Limit>;

function allow(key: string, { limit, windowMs }: Limit): boolean {
  const now = Date.now();
  const hits = (windows.get(key) ?? []).filter((t) => t > now - windowMs);
  if (hits.length >= limit) {
    windows.set(key, hits);
    return false;
  }
  hits.push(now);
  if (!windows.has(key) && windows.size >= MAX_KEYS) {
    const oldest = windows.keys().next().value;
    if (oldest !== undefined) windows.delete(oldest);
  }
  windows.set(key, hits);
  return true;
}

/** Returns a 429 to send straight back, or null when the request may proceed. */
export function rateLimit(request: Request, bucket: keyof typeof LIMITS): NextResponse | null {
  // Vercel overwrites this header, so a visitor can't forge it there.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const limit = LIMITS[bucket];
  if (allow(`${bucket}:${ip}`, limit)) return null;
  return NextResponse.json(
    { error: "That's a lot of requests at once. Give it a minute, then try again." },
    { status: 429, headers: { "Retry-After": "60" } }
  );
}
