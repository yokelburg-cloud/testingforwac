"use client";

/**
 * "tab" in an iPhone or iPad's browser, "app" from its Home Screen, nothing
 * anywhere else. The script in layout.tsx works it out before the first paint;
 * notes just for iPhones use the .if-ios classes in globals.css.
 */
export const iosMode = () => (typeof document === "undefined" ? undefined : (document.documentElement.dataset.ios as "tab" | "app" | undefined));

/** Phones leave the keyboard up after a search, over the answer. Computers keep their place in the box. */
export function closeKeyboard() {
  if (window.matchMedia("(pointer: coarse)").matches) (document.activeElement as HTMLElement | null)?.blur();
}
