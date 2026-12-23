/**
 * The first screen of a page, kept on the device as ready-made markup so it can
 * be on screen before any of the app's code has arrived. The app draws the
 * pages itself (EarlyPrints.tsx), out of sight, whenever the library changes;
 * a script in layout.tsx puts the right one in place; React then takes over
 * with the same markup in the same spot.
 */
export const EARLY_PAGES = ["/stats", "/profile", "/wheel"] as const;
export type EarlyPath = (typeof EARLY_PAGES)[number];

/** Markup from an older design could look wrong, so each design keeps its own. */
const PREFIX = `ln-page:${process.env.LN_DESIGN}:`;
const SIGNED = "ln-pages-for";
const DAY = "ln-page-day:";
/** Sixty days, like the film details in lib/meta.ts. TMDB's limit is six months. */
const MAX_AGE_MS = 60 * 86_400_000;
export const DEAL_KEY = "ln-next-reel";

/** Runs in <head>, with `d` as document and `l` as localStorage. */
export const EARLY_PAGE_SCRIPT = `var m=l.getItem("${PREFIX}"+location.pathname);if(m&&Date.now()-Date.parse(l.getItem("${DAY}"+location.pathname))<${MAX_AGE_MS}){var po=new MutationObserver(function(){var e=d.getElementById("early-page");if(e){po.disconnect();e.innerHTML=m}});po.observe(d,{childList:true,subtree:true})}`;

export const printedFor = () => {
  try {
    return localStorage.getItem(SIGNED);
  } catch {
    return null;
  }
};

export const printedToday = (path: EarlyPath) => {
  try {
    return localStorage.getItem(DAY + path) === new Date().toDateString();
  } catch {
    return true;
  }
};

export function savePrint(path: EarlyPath, html: string | null) {
  try {
    localStorage.setItem(DAY + path, new Date().toDateString());
    if (html) localStorage.setItem(PREFIX + path, html);
    else localStorage.removeItem(PREFIX + path);
  } catch {
    // Storage full or blocked. The page just waits for its code, as before.
  }
}

export function signPrints(signature: string) {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("ln-page:") && !k.startsWith(PREFIX)) localStorage.removeItem(k);
    localStorage.setItem(SIGNED, signature);
  } catch {}
}
