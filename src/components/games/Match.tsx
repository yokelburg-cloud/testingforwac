"use client";

import { Check, RotateCcw, Undo2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useFilmSheet } from "@/components/FilmSheet";
import { DealProblem, factsOf, GameShell, NotEnough, useDeal, useSource } from "@/components/games/shared";
import { Poster, PosterCard, PosterGrid } from "@/components/Poster";
import { AskTwice } from "@/components/ui";
import { buzz } from "@/lib/haptics";
import { useLibrary } from "@/lib/library";
import { sameFilm, useMeta, useMetaVersion } from "@/lib/meta";
import type { Candidate } from "@/lib/types";

const KEY = "ln-match-saved";
/** Only which film it is gets kept. The rest comes from TMDB, whose details mustn't be stored for good. */
const bare = ({ slug, title, year }: Candidate): Candidate => ({ slug, title, year, score: 0, reasons: [], seen: false });
/** The card is as big as the height allows, so the buttons under it stay clear of the tabs. */
const PHONE_CARD =
  "max-w-[clamp(10rem,(100svh-23rem-env(safe-area-inset-bottom))*0.6667,24rem)] short:max-w-[clamp(10rem,(100svh-20rem-env(safe-area-inset-bottom))*0.6667,24rem)]";
const DESK_CARD = "sm:max-w-[clamp(13rem,(100dvh-26.5rem)*0.6667,24rem)]";
type Verdict = "no" | "maybe" | "yes";

function Card({ film, onDecide, leaving }: { film: Candidate; onDecide: (v: Verdict) => void; leaving: Verdict | null }) {
  const meta = useMeta(film, film.meta);
  const { open } = useFilmSheet();
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dx, setDx] = useState(0);
  const lean = leaving === "yes" ? 1 : leaving === "no" ? -1 : 0;
  const transform = leaving
    ? leaving === "maybe"
      ? "translateY(-40%) scale(0.9)"
      : `translateX(${lean * 130}%) rotate(${lean * 16}deg)`
    : `translateX(${dx}px) rotate(${dx / 22}deg)`;
  return (
    <div
      className="absolute inset-0 cursor-grab touch-pan-y [container-type:inline-size] select-none [-webkit-touch-callout:none] overflow-hidden rounded-xl bg-velvet-800 active:cursor-grabbing"
      style={{ transform, opacity: leaving ? 0 : 1, transition: start.current ? "none" : "transform 0.24s ease-out, opacity 0.24s" }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button") || leaving) return;
        start.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => start.current && setDx(e.clientX - start.current.x)}
      onPointerUp={() => {
        if (!start.current) return;
        start.current = null;
        if (Math.abs(dx) > 90) onDecide(dx > 0 ? "yes" : "no");
        setDx(0);
      }}
      onPointerCancel={() => {
        start.current = null;
        setDx(0);
      }}
    >
      <Poster film={film} meta={meta} eager titled={false} sizes="(min-width: 640px) 380px, 88vw" className="h-full w-full !rounded-none" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-velvet-950 from-35% via-velvet-950/90 via-70% to-transparent p-5 pb-3 pt-16">
        <h2 className="text-[clamp(1.5rem,16cqw,2.25rem)] leading-[0.95]">{film.title}</h2>
        <p className="mt-1 text-sm font-medium">{factsOf(film.year, meta)}</p>
        {film.reasons[0] && <p className="mt-1 text-sm text-dust [@container(max-width:13rem)]:hidden">{film.reasons[0]}</p>}
        <button type="button" className="btn-text" onClick={() => open(film, meta)}>
          Details
        </button>
      </div>
      {Math.abs(dx) > 36 && (
        <span className={`absolute top-6 rounded-md border-4 px-3 font-display text-4xl leading-tight ${dx > 0 ? "left-6 -rotate-12 border-ticket text-ticket" : "right-6 rotate-12 border-screen text-screen"}`} aria-hidden>
          {dx > 0 ? "Yes" : "No"}
        </span>
      )}
    </div>
  );
}

/** Flick through films and keep the ones you'd watch. */
export function Match() {
  const [source, setSource] = useSource(4);
  const deal = useDeal(source, 40);
  const [deck, setDeck] = useState<Candidate[]>([]);
  const [history, setHistory] = useState<{ film: Candidate; verdict: Verdict; kept: boolean }[]>([]);
  const [saved, setSaved] = useState<Candidate[]>([]);
  const [leaving, setLeaving] = useState<Verdict | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    try {
      const kept: Candidate[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (kept.length > 0) keep(kept);
    } catch {}
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    setDeck(deal.films ?? []);
    setHistory([]);
  }, [deal.films]);

  // One kept from New to me can later come up in your own list, dated a year earlier. It's still one film.
  const { index } = useLibrary();
  const version = useMetaVersion();
  const keepers = useMemo(() => {
    const once: Candidate[] = [];
    for (const f of saved) if (!once.some((k) => sameFilm(index, k.slug, f.slug))) once.push(f);
    return once;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, index, version]);

  const keep = (next: Candidate[]) => {
    setSaved(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.map(bare)));
    } catch {}
  };

  const decide = (verdict: Verdict) => {
    const film = deck[0];
    if (!film || leaving) return;
    buzz(verdict === "yes" ? [15, 30, 15] : 10);
    setLeaving(verdict);
    timer.current = setTimeout(() => {
      const kept = verdict === "yes" && !saved.some((s) => sameFilm(index, s.slug, film.slug));
      if (kept) keep([film, ...saved]);
      setDeck((d) => (verdict === "maybe" ? [...d.slice(1), film] : d.slice(1)));
      setHistory((h) => [...h, { film, verdict, kept }]);
      setLeaving(null);
    }, 230);
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last || leaving) return;
    setDeck((d) => [last.film, ...d.filter((f) => f.slug !== last.film.slug)]);
    if (last.kept) keep(saved.filter((s) => s.slug !== last.film.slug));
    setHistory((h) => h.slice(0, -1));
  };

  const top = deck[0];
  return (
    <GameShell title="Movie Match" blurb="Swipe right to keep a film, left to pass. The ones you keep are saved below." source={source} onSource={setSource} compact>
      <DealProblem deal={deal} />
      {deal.films && deal.films.length < 4 && <NotEnough source={source} onSource={setSource} />}
      {!deal.films && !deal.error && <div className={`skeleton mx-auto aspect-[2/3] w-full rounded-xl ${PHONE_CARD} ${DESK_CARD}`} aria-hidden />}
      {deal.films && deal.films.length >= 4 && (
        <div className="lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-14">
          <div className={`mx-auto w-full max-w-[24rem] ${DESK_CARD}`}>
            <div className={`relative mx-auto aspect-[2/3] w-full overflow-visible ${PHONE_CARD} sm:max-w-none`} onKeyDown={(e) => {
              if (e.key === "ArrowLeft") decide("no");
              if (e.key === "ArrowRight") decide("yes");
            }}>
              {deck[1] && (
                <div className="absolute inset-0 scale-[0.96]" aria-hidden>
                  <Poster film={deck[1]} meta={deck[1].meta} eager sizes="(min-width: 640px) 380px, 88vw" className="h-full w-full !rounded-xl brightness-50" />
                </div>
              )}
              {top ? (
                <Card key={top.slug} film={top} onDecide={decide} leaving={leaving} />
              ) : (
                <div className="flex h-full flex-col items-center justify-center rounded-xl bg-velvet-900 p-6 text-center">
                  <h2 className="h2">That&apos;s the lot</h2>
                  <p className="mt-2 text-dust">{saved.length > 0 ? "Your keepers are saved." : "Nothing took your fancy?"}</p>
                  <button type="button" className="btn-ticket mt-5" onClick={deal.redeal}>
                    Deal more
                  </button>
                </div>
              )}
            </div>
            {top && (
              <div className="mt-5 grid grid-cols-3 gap-2.5 short:mt-3">
                <button type="button" className="btn-quiet !px-2" onClick={() => decide("no")}>
                  <X className="h-5 w-5" aria-hidden /> No
                </button>
                <button type="button" className="btn-quiet !px-2" onClick={() => decide("maybe")}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> Later
                </button>
                <button type="button" className="btn-ticket !px-2" onClick={() => decide("yes")}>
                  <Check className="h-5 w-5" aria-hidden /> Yes
                </button>
              </div>
            )}
            <div className="mt-2 flex min-h-11 items-center justify-center">
              {history.length > 0 && (
                <button type="button" className="btn-text" onClick={undo}>
                  <Undo2 className="h-4 w-4" aria-hidden /> Undo
                </button>
              )}
            </div>
          </div>

          <section className="mt-8 lg:mt-0">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="h2">Keepers</h2>
              {saved.length > 0 && (
                <AskTwice sure="Yes, clear them all" onYes={() => keep([])}>
                  Clear all
                </AskTwice>
              )}
            </div>
            {saved.length === 0 ? (
              <p className="text-dust">Films you say yes to turn up here, and stay until you clear them.</p>
            ) : (
              <PosterGrid>
                {keepers.map((f) => (
                  <PosterCard key={f.slug} film={f} meta={f.meta} />
                ))}
              </PosterGrid>
            )}
          </section>
        </div>
      )}
    </GameShell>
  );
}
