"use client";

import { ChevronDown, RotateCcw, Search, Ticket, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { Auditorium } from "@/components/Auditorium";
import { useFilmSheet } from "@/components/FilmSheet";
import { PosterCard, PosterGrid, PosterSkeletons } from "@/components/Poster";
import { ErrorNote, Spinner } from "@/components/ui";
import { postJson, useDiscover, useRanked, useTaste } from "@/lib/engine";
import { DEFAULT_FILTERS, ERA_OPTIONS, inOneSitting, LANGUAGE_OPTIONS, minutes, MOOD_OPTIONS, RUNTIME_OPTIONS } from "@/lib/filters";
import { GENRE_NAMES } from "@/lib/genres";
import { buzz } from "@/lib/haptics";
import { EARLY_WORDS, FACTS_CLASS, HERO_KEY, titleClass, WHY_CLASS, type SavedHero } from "@/lib/hero";
import { closeKeyboard } from "@/lib/ios";
import { useLibrary } from "@/lib/library";
import { findFilm, metaOf, seedMeta, useMeta, usePendingLookups } from "@/lib/meta";
import { deriveSlug } from "@/lib/slug";
import { setTonight, useTonight } from "@/lib/tonight";
import type { Candidate, RuntimeCap, TonightFilters } from "@/lib/types";

const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function savedHero(): SavedHero | null {
  try {
    const h = JSON.parse(localStorage.getItem(HERO_KEY) ?? "null");
    return h?.day === new Date().toDateString() ? h : null;
  } catch {
    return null;
  }
}

/** Minutes from now until a clock time, tomorrow's if it has already gone. */
function minutesUntil(time: string): number {
  const [h, m] = time.split(":").map(Number);
  const end = new Date();
  end.setHours(h, m, 0, 0);
  if (end.getTime() <= Date.now()) end.setDate(end.getDate() + 1);
  return Math.floor((end.getTime() - Date.now()) / 60_000);
}

/** A native select that reads as part of the sentence. */
function Blank<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <span className="relative inline-flex min-h-11 max-w-full items-center rounded align-middle has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-screen">
      <span aria-hidden className="inline-flex items-center gap-1 border-b-2 border-ticket-deep font-semibold leading-tight text-ticket">
        {options.find((o) => o.value === value)?.label}
        <ChevronDown className="h-4 w-4 shrink-0" />
      </span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="absolute inset-0 w-full cursor-pointer appearance-none bg-velvet-900 text-base text-screen opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

export function Tonight() {
  const { status } = useLibrary();
  if (status !== "ready") {
    return (
      <Auditorium loading curtain early>
        {/* Filled before paint with today's pick. The space on the right is where the buttons go. */}
        <div className="min-h-[22rem] lg:min-h-[17rem] lg:pr-[24rem]">
          <div id={EARLY_WORDS} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />
        </div>
      </Auditorium>
    );
  }
  return <Picker />;
}

type Length = RuntimeCap | "doneby";

function Picker() {
  const { profile } = useLibrary();
  const router = useRouter();
  const { open } = useFilmSheet();
  const tonight = useTonight();
  const pending = usePendingLookups();

  const [filters, setFilters] = useState<TonightFilters>(DEFAULT_FILTERS);
  const [doneBy, setDoneBy] = useState<string | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  const left = doneBy ? minutesUntil(doneBy) : undefined;
  const ranked = useRanked(filters, { maxMinutes: left });
  const fitting = useMemo(() => ranked.films.slice(0, ranked.exact), [ranked]);
  const key = JSON.stringify([filters, doneBy]);
  const isDefault = key === JSON.stringify([DEFAULT_FILTERS, null]);

  // The pick stays put while details load behind it. It moves only when the
  // filters change or someone asks for the next film.
  const [choice, setChoice] = useState<{ key: string; slug: string } | null>(() => {
    const hero = savedHero();
    return hero ? { key: JSON.stringify([DEFAULT_FILTERS, null]), slug: hero.slug } : null;
  });
  const [passed, setPassed] = useState<string[]>([]);
  const held = choice?.key === key ? fitting.find((f) => f.slug === choice.slug) : undefined;
  const pick = held ?? fitting.find((f) => !passed.includes(f.slug)) ?? fitting[0] ?? null;
  const meta = useMeta(pick, pick?.meta);

  useEffect(() => {
    if (pick && (choice?.key !== key || choice.slug !== pick.slug)) setChoice({ key, slug: pick.slug });
  }, [pick, choice, key]);

  const next = () => {
    if (!pick) return;
    buzz(10);
    const seen = [...passed.filter((s) => s !== pick.slug), pick.slug];
    const following = fitting.find((f) => !seen.includes(f.slug));
    // Been through them all? Start again from the top.
    setPassed(following ? seen : [pick.slug]);
    const target = following ?? fitting.find((f) => f.slug !== pick.slug);
    if (target) setChoice({ key, slug: target.slug });
  };
  const back = () => {
    const last = passed.at(-1);
    if (!last) return;
    setPassed((p) => p.slice(0, -1));
    setChoice({ key, slug: last });
  };
  const watch = () => {
    if (!pick) return;
    buzz([15, 40, 25]);
    setTonight({ slug: pick.slug, title: pick.title, year: pick.year, uri: pick.uri, meta: meta ?? undefined, startedAt: Date.now() });
    router.push("/tonight");
  };

  const set = (patch: Partial<TonightFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const genres = (meta?.genres ?? []).slice(0, 2).map((g) => GENRE_NAMES[g]).filter(Boolean);
  const mins = meta?.runtime ?? null;
  const basics = pick ? [pick.year?.toString(), mins ? minutes(mins) : null, genres.join(", ")].filter((f): f is string => Boolean(f)) : [];
  const sitting = inOneSitting(mins);
  const facts = sitting ? [...basics, `ends ${clock(Date.now() + sitting * 60_000)}`] : basics;
  const why = pick?.reasons.slice(0, 2).join(" ") ?? "";

  // Remember today's pick for the first paint of the next visit.
  const hero = pick && isDefault ? { slug: pick.slug, path: meta?.backdrop ?? null, title: pick.title, facts: basics, mins: sitting, why } : null;
  const heroJson = hero && JSON.stringify({ day: new Date().toDateString(), ...hero } satisfies SavedHero);
  useEffect(() => {
    if (!heroJson) return;
    try {
      localStorage.setItem(HERO_KEY, heroJson);
    } catch {}
  }, [heroJson]);
  const checking = !pick && pending > 0;

  return (
    <>
      <Auditorium still={meta?.backdrop} loading={checking || (pick !== null && meta === undefined)} curtain className={tonight ? "has-reminder" : ""}>
        {tonight && (
          <Link href="/tonight" className="mb-5 flex min-h-11 w-fit max-w-full items-center gap-2.5 rounded-md bg-velvet-950/85 px-4 py-2 font-medium leading-snug short:mb-3">
            <Ticket className="h-5 w-5 shrink-0 text-ticket" aria-hidden />
            {/* On a phone the film gets a line of its own, so its name isn't cut short. */}
            <span className="min-w-0 text-balance break-words">
              <span className="block text-sm text-dust sm:inline sm:text-base sm:text-screen">Tonight you&apos;re watching</span> {tonight.title}
            </span>
          </Link>
        )}

        {pick ? (
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
            <div aria-live="polite" className="min-w-0">
              <h1 data-hero-title className={titleClass(pick.title)}>
                {pick.title}
              </h1>
              <p className={FACTS_CLASS}>{facts.join(" · ")}</p>
              <p className={WHY_CLASS}>{why}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
              <button type="button" className="btn-ticket grow lg:grow-0" onClick={watch}>
                Watch this
              </button>
              <button type="button" className="btn-quiet grow lg:grow-0" onClick={next} disabled={fitting.length < 2}>
                Next film
              </button>
              <button type="button" className="btn-text mr-4 lg:mr-0 lg:px-2" onClick={() => open(pick, meta)}>
                Details
              </button>
              {passed.length > 0 && (
                <button type="button" className="btn-text lg:px-2" onClick={back}>
                  Back
                </button>
              )}
            </div>
          </div>
        ) : checking ? (
          <div className="min-h-32">
            <h1 className="text-[clamp(2.5rem,8vw,5rem)] leading-[0.92]">Checking your films</h1>
            <p className="mt-2 text-dust">Looking up running times and genres. This only happens once.</p>
          </div>
        ) : (
          <div>
            <h1 className="text-[clamp(2.5rem,8vw,5rem)] leading-[0.92]">
              {isDefault ? "Your watchlist is empty" : "Nothing fits all of that"}
            </h1>
            <p className="mt-2 max-w-[34rem] text-dust">
              {isDefault
                ? profile?.origin === "feed"
                  ? "Your public diary doesn't include your watchlist. Upload your export to add it, or let me pick from films you've seen."
                  : "Add some films on Letterboxd and upload a new export, or let me pick from films you've seen."
                : "Loosen one of the choices below, or see what's new to you further down."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {!filters.allowRewatches && (
                <button type="button" className="btn-ticket" onClick={() => set({ allowRewatches: true })}>
                  Include films I&apos;ve seen
                </button>
              )}
              {isDefault ? (
                <Link href="/setup" className="btn-quiet">
                  Upload an export
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() => {
                    setFilters(DEFAULT_FILTERS);
                    setDoneBy(null);
                  }}
                >
                  Start over
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-7 border-t border-velvet-500/60 pt-3 text-lg leading-[2.6rem] md:text-xl md:leading-[2.9rem]">
          Show me <Blank label="Mood" value={filters.mood} options={MOOD_OPTIONS} onChange={(mood) => set({ mood })} /> from{" "}
          <Blank label="Era" value={filters.era} options={ERA_OPTIONS} onChange={(era) => set({ era })} />,{" "}
          <Blank<Length>
            label="Length"
            value={doneBy ? "doneby" : filters.runtimeCap}
            options={[...RUNTIME_OPTIONS, { value: "doneby", label: "finished by" }]}
            onChange={(v) => {
              if (v === "doneby") {
                setDoneBy("23:00");
                set({ runtimeCap: "any" });
              } else {
                setDoneBy(null);
                set({ runtimeCap: v });
              }
            }}
          />{" "}
          {doneBy && (
            <input
              type="time"
              aria-label="Finish by"
              value={doneBy}
              onChange={(e) => e.target.value && setDoneBy(e.target.value)}
              className="h-10 rounded border border-velvet-500 bg-velvet-900 px-2 text-base font-semibold [color-scheme:dark]"
            />
          )}
          {doneBy ? " in " : "in "}
          <Blank label="Language" value={filters.language} options={LANGUAGE_OPTIONS} onChange={(language) => set({ language })} />.
          <div className="flex flex-wrap items-center gap-x-6 text-base">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 leading-tight">
              <input
                type="checkbox"
                checked={filters.allowRewatches}
                onChange={(e) => set({ allowRewatches: e.target.checked })}
                className="h-5 w-5 accent-curtain-lit"
              />
              Include films I&apos;ve seen
            </label>
            {!isDefault && (
              <button
                type="button"
                className="btn-text"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setDoneBy(null);
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Start over
              </button>
            )}
          </div>
        </div>
      </Auditorium>

      <div className="page space-y-14 md:space-y-20">
        <Shortlist
          films={fitting.filter((f) => f.slug !== pick?.slug)}
          total={fitting.length}
          pending={isDefault ? 0 : pending}
          rewatches={filters.allowRewatches}
          resetKey={key}
        />
        <Describe />
        <NewToYou filters={filters} />
        <OnThisDay />
        {profile?.origin === "sample" && (
          <p className="text-dust">
            You&apos;re looking at a made-up library.{" "}
            <Link href="/setup" className="font-medium text-ticket underline underline-offset-4">
              Bring your own films
            </Link>
          </p>
        )}
      </div>
    </>
  );
}

function Shortlist({
  films,
  total,
  pending,
  rewatches,
  resetKey,
}: {
  films: Candidate[];
  total: number;
  pending: number;
  rewatches: boolean;
  resetKey: string;
}) {
  const [shown, setShown] = useState({ key: resetKey, n: 12 });
  const n = shown.key === resetKey ? shown.n : 12;
  if (films.length === 0) return null;
  return (
    <section>
      <h2 className="h2">Also in the running</h2>
      <p className="mb-5 mt-2 text-dust">
        {total.toLocaleString("en-GB")} {total === 1 ? "film" : "films"} {rewatches ? "in your library" : "on your watchlist"} {total === 1 ? "fits" : "fit"}.
        {pending > 0 && ` Still checking ${pending}, so more may turn up.`}
      </p>
      <PosterGrid>
        {films.slice(0, n).map((f) => (
          <PosterCard key={f.slug} film={f} meta={f.meta} note={[f.year, f.meta?.runtime ? minutes(f.meta.runtime) : null].filter(Boolean).join(" · ")} />
        ))}
      </PosterGrid>
      {films.length > n && (
        <button type="button" className="btn-quiet mt-7" onClick={() => setShown({ key: resetKey, n: n + 24 })}>
          Show more
        </button>
      )}
    </section>
  );
}

interface Described {
  text: string;
  understood: string[];
  ignored: string[];
  mine: Candidate[];
  fresh: Candidate[];
}

const IDEAS = ["a funny 90s crime film", "something like Arrival", "Korean thriller under 2 hours"];

function Describe() {
  const { films, index } = useLibrary();
  const taste = useTaste();
  const id = useId();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<{ query: string; error: string } | null>(null);
  const [result, setResult] = useState<Described | null>(null);
  // The words being looked up. Newer ones take their place and Clear drops them, and then their answer doesn't count.
  const asked = useRef<string | null>(null);

  async function search(query: string) {
    if (!query.trim() || query === asked.current) return;
    asked.current = query;
    setText(query);
    setBusy(true);
    setFailed(null);
    try {
      const json = await postJson<{ understood: string[]; ignored: string[]; ids: number[]; films: Candidate[] }>("/api/describe", {
        text: query,
        affinity: Object.fromEntries([...taste.genres].map(([g, d]) => [g, Math.round(d * 100) / 100])),
      });
      if (asked.current !== query) return;
      seedMeta(json.films);
      const ids = new Set(json.ids);
      const mine = new Map<string, Candidate>();
      for (const f of films) {
        // Until its own details are in, they may only be here under TMDB's year, often the one after.
        const m = metaOf(f.film_slug) ?? (f.year ? metaOf(deriveSlug(f.title, f.year + 1)) : null);
        if (f.entry_type === "watchlist" && !index.get(f.film_slug)?.seen && m && ids.has(m.id)) {
          mine.set(f.film_slug, { slug: f.film_slug, title: f.title, year: f.year, score: 0, reasons: [], seen: false, uri: f.uri, meta: m });
        }
      }
      setResult({
        text: query,
        understood: json.understood,
        ignored: json.ignored,
        mine: [...mine.values()],
        fresh: json.films.filter((f) => !findFilm(index, f)).slice(0, 12),
      });
    } catch (e) {
      if (asked.current !== query) return;
      setResult(null); // The last search's films would look like this one's.
      setFailed({ query, error: e instanceof Error ? e.message : "That didn't work. Try again." });
    } finally {
      if (asked.current === query) {
        asked.current = null;
        setBusy(false);
      }
    }
  }

  const nothing = result && result.mine.length + result.fresh.length === 0;
  return (
    <section>
      <h2 className="h2">Or say what you fancy</h2>
      <form
        className="mt-4 flex max-w-2xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          closeKeyboard();
          void search(text);
        }}
      >
        <label htmlFor={id} className="sr-only">
          Describe a film
        </label>
        <input id={id} className="field" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="A funny heist film from the 90s" enterKeyHint="search" />
        <button type="submit" className="btn-quiet shrink-0" disabled={busy || !text.trim()} aria-label="Search">
          {busy ? <Spinner label="" /> : <Search className="h-5 w-5" aria-hidden />}
        </button>
      </form>
      {!result && !failed && (
        <p className="mt-2 text-dust">
          Try{" "}
          {IDEAS.map((idea, i) => (
            <span key={idea}>
              {i > 0 && (i === IDEAS.length - 1 ? " or " : ", ")}
              <button
                type="button"
                className="inline min-h-8 text-left text-screen underline decoration-velvet-500 decoration-2 underline-offset-4 hover:decoration-ticket"
                onClick={() => void search(idea)}
              >
                {idea}
              </button>
            </span>
          ))}
          .
        </p>
      )}
      {failed && (
        <div className="mt-4 max-w-2xl">
          <ErrorNote onRetry={() => search(text.trim() ? text : failed.query)}>{failed.error}</ErrorNote>
        </div>
      )}
      {result && (
        <div className="mt-5" aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center gap-x-5">
            <p>
              {result.understood.length > 0 && <>Looked for {result.understood.join(", ")}. </>}
              {result.ignored.length > 0 && <span className="text-dust">Didn&apos;t recognise {result.ignored.join(", ")}.</span>}
            </p>
            <button
              type="button"
              className="btn-text"
              onClick={() => {
                asked.current = null;
                setBusy(false);
                setResult(null);
                setText("");
              }}
            >
              <X className="h-4 w-4" aria-hidden /> Clear
            </button>
          </div>
          {nothing && (
            <p className="text-dust">
              No films came back. Try naming a genre, a decade, an actor or a film it should be like.
            </p>
          )}
          {result.mine.length > 0 && (
            <div className="mb-9">
              <h3 className="mb-3 text-2xl">On your watchlist</h3>
              <PosterGrid>
                {result.mine.map((f) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} />
                ))}
              </PosterGrid>
            </div>
          )}
          {result.fresh.length > 0 && (
            <>
              <h3 className="mb-3 text-2xl">New to you</h3>
              <PosterGrid>
                {result.fresh.map((f) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} />
                ))}
              </PosterGrid>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function NewToYou({ filters }: { filters: TonightFilters }) {
  const found = useDiscover(filters);
  if (found.state === "ready" && found.films.length === 0) return null;
  return (
    <section>
      <h2 className="h2">Not on your list yet</h2>
      <p className="mb-5 mt-2 text-dust">Films you haven&apos;t logged, chosen from what you rate highly.</p>
      {found.state === "error" ? (
        <ErrorNote onRetry={found.retry}>{found.error}</ErrorNote>
      ) : (
        <div className="scroll-row -mx-4 scroll-pl-4 px-4 sm:-mx-6 sm:scroll-pl-6 sm:px-6">
          {found.state === "loading" ? (
            <div className="flex gap-3">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="w-32 md:w-40">
                  <PosterSkeletons count={1} />
                </div>
              ))}
            </div>
          ) : (
            found.films.slice(0, 18).map((f) => (
              <div key={f.slug} className="w-32 md:w-40">
                <PosterCard film={f} meta={f.meta} note={f.reasons[0] ?? f.year} sizes="(min-width: 768px) 160px, 112px" />
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

function OnThisDay() {
  const { films } = useLibrary();
  const past = useMemo(() => {
    const now = new Date();
    const md = `-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const hits = films.filter((f) => f.watched_date?.endsWith(md) && !f.watched_date.startsWith(String(now.getFullYear())));
    return [...new Map(hits.map((f) => [f.film_slug + f.watched_date, f])).values()].sort((a, b) => (a.watched_date! < b.watched_date! ? 1 : -1)).slice(0, 6);
  }, [films]);
  if (past.length === 0) return null;
  return (
    <section>
      <h2 className="h2 mb-5">You watched these on this day</h2>
      <PosterGrid>
        {past.map((f) => (
          <PosterCard key={f.film_slug + f.watched_date} film={{ slug: f.film_slug, title: f.title, year: f.year }} note={`In ${f.watched_date!.slice(0, 4)}${f.rating ? `, ${f.rating} stars` : ""}`} />
        ))}
      </PosterGrid>
    </section>
  );
}
