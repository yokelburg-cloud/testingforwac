/**
 * Today's pick, remembered between visits so its name and picture are in the
 * very first paint. A script in layout.tsx draws it from here; the Tonight
 * screen then takes over with the same words in the same place.
 */
export const HERO_KEY = "ln-hero";

export interface SavedHero {
  day: string;
  slug: string;
  path: string | null;
  title: string;
  facts: string[];
  /** Running time, for "ends 21:40". */
  mins: number | null;
  why: string;
}

const LONG_TITLE = 28;
const TITLE = "leading-[0.9] [text-shadow:0_2px_22px_rgb(26_4_9/0.75)]";
const SIZE_LONG = "text-[clamp(2.5rem,7vw,5rem)]";
const SIZE = "text-[clamp(3.25rem,10vw,7rem)]";
export const titleClass = (title: string) => `${TITLE} ${title.length > LONG_TITLE ? SIZE_LONG : SIZE}`;
export const FACTS_CLASS = "mt-2 font-medium";
export const WHY_CLASS = "mt-1.5 max-w-[34rem] text-dust";

export const STILL_CLASS = "h-full w-full object-cover object-[50%_25%]";
export const STILL_SIZES = "(min-width: 768px) 90vw, 60vw";

export const EARLY_WORDS = "early-words";
export const EARLY_STILL = "early-still";

/** Runs in <head> with `d` as document, `l` as localStorage and `h` as today's saved pick. Text only ever goes in as text. */
export const EARLY_SCRIPT = `var b="https://image.tmdb.org/t/p/",ss=b+"w780"+h.path+" 780w, "+b+"w1280"+h.path+" 1280w",sz=${JSON.stringify(STILL_SIZES)};
if(h.path){var k=d.createElement("link");k.rel="preload";k.as="image";k.fetchPriority="high";k.imageSrcset=ss;k.imageSizes=sz;d.head.appendChild(k)}
if(h.title&&!l.getItem("ln-tonight")){var fill=function(){var w=d.getElementById("${EARLY_WORDS}"),s=d.getElementById("${EARLY_STILL}");if(!w||!s)return;o.disconnect();if(w.firstChild)return;
var add=function(t,c,x){var e=d.createElement(t);e.className=c;e.textContent=x;w.appendChild(e);return e};
add("h1","${TITLE} "+(h.title.length>${LONG_TITLE}?"${SIZE_LONG}":"${SIZE}"),h.title).dataset.heroTitle="";
add("p","${FACTS_CLASS}",h.facts.concat(h.mins?["ends "+new Date(Date.now()+h.mins*6e4).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})]:[]).join(" \u00b7 "));
add("p","${WHY_CLASS}",h.why);
if(h.path){var i=d.createElement("img");i.alt="";i.className="${STILL_CLASS}";i.fetchPriority="high";i.dataset.heroImage="";i.sizes=sz;i.srcset=ss;s.appendChild(i)}},
o=new MutationObserver(fill);o.observe(d,{childList:true,subtree:true})}`;
