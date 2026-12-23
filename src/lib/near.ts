"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Tells a poster when it's worth downloading. Browsers fetch "lazy" pictures
 * several screens ahead, which on a phone means paying for posters nobody
 * scrolls to. Until the first scroll only what's on screen counts. After that
 * the next screen and a half is fetched ahead, so they're there in time.
 */
const waiting = new Map<Element, () => void>();
let watcher: IntersectionObserver | null = null;
let scrolled = false;

function watch() {
  watcher?.disconnect();
  const options: IntersectionObserverInit & { scrollMargin?: string } = scrolled
    ? { rootMargin: "1200px 0px", scrollMargin: "0px 400px" }
    : { rootMargin: "40px 0px" };
  watcher = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      waiting.get(e.target)?.();
      waiting.delete(e.target);
      watcher?.unobserve(e.target);
    }
  }, options);
  for (const el of waiting.keys()) watcher.observe(el);
}

/** How many posters a row shows at once. Those load with the page. */
export const inRow = (phone: number, desktop: number) => (window.innerWidth >= 640 ? desktop : phone);

export function useNear(always: boolean): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(always);
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    if (always) {
      setNear(true);
      return;
    }
    if (!watcher) {
      watch();
      // Captured, so sideways rows count too.
      window.addEventListener("scroll", () => ((scrolled = true), watch()), { once: true, capture: true, passive: true });
    }
    waiting.set(el, () => setNear(true));
    watcher!.observe(el);
    return () => {
      waiting.delete(el);
      watcher?.unobserve(el);
    };
  }, [near, always]);
  return [ref, near || always];
}
