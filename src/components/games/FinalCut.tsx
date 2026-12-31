"use client";

import { useEffect, useState } from "react";

import { DealProblem, factsOf, GameShell, NotEnough, useDeal, useSource, Winner } from "@/components/games/shared";
import { Poster } from "@/components/Poster";
import { buzz } from "@/lib/haptics";
import { useMeta } from "@/lib/meta";
import type { Candidate } from "@/lib/types";

const ROUND: Record<number, string> = { 8: "Quarter-finals", 4: "Semi-finals", 2: "The final" };

function Contender({ film, onPick }: { film: Candidate; onPick: () => void }) {
  const meta = useMeta(film, film.meta);
  return (
    <button type="button" onClick={onPick} className="rise group flex w-full flex-col text-center" style={{ containerType: "inline-size" }}>
      <Poster film={film} meta={meta} eager sizes="(min-width: 768px) 320px, 45vw" className="w-full transition-transform duration-200 group-active:scale-95 md:group-hover:-translate-y-1.5" />
      <span className="mt-3 font-display text-[clamp(1.5rem,5vw,2.25rem)] leading-[0.95]">{film.title}</span>
      <span className="mt-1 text-sm text-dust">{factsOf(film.year, meta)}</span>
    </button>
  );
}

/** Knockout: eight films, head to head, until one is left. */
export function FinalCut() {
  const [source, setSource] = useSource(4);
  const deal = useDeal(source, 8);
  const [round, setRound] = useState<Candidate[]>([]);
  const [through, setThrough] = useState<Candidate[]>([]);

  // New films can come in behind a finished game, when the app refreshes. The winner stays until someone plays again.
  useEffect(() => {
    const films = deal.films ?? [];
    setRound((r) => (r.length === 1 ? r : films.slice(0, films.length >= 8 ? 8 : films.length >= 4 ? 4 : 0)));
    setThrough([]);
  }, [deal.films]);
  const replay = () => {
    setRound([]);
    deal.redeal();
  };

  if (round.length === 1) return <Winner film={round[0]} line="The winner is" again="Play again" onAgain={replay} />;

  const match = through.length;
  const pair = round.slice(match * 2, match * 2 + 2);
  const choose = (film: Candidate) => {
    buzz(12);
    const next = [...through, film];
    if (next.length * 2 >= round.length) {
      setRound(next);
      setThrough([]);
    } else setThrough(next);
  };

  return (
    <GameShell title="Final Cut" blurb="Eight films go in, one comes out. Tap the one you'd rather watch. Playing together? Pass the phone each time." source={source} onSource={setSource}>
      <DealProblem deal={deal} />
      {deal.films && deal.films.length < 4 && <NotEnough source={source} onSource={setSource} />}
      {!deal.films && !deal.error && <div className="skeleton mx-auto h-96 max-w-3xl rounded-lg" aria-hidden />}
      {deal.films && pair.length === 2 && (
        <div className="mx-auto max-w-3xl [container-type:inline-size]">
          <div className="mb-5 flex items-baseline justify-between gap-4" aria-live="polite">
            <h2 className="text-3xl">{ROUND[round.length]}</h2>
            <p className="text-dust">
              {round.length === 2 ? "Last one" : `Match ${match + 1} of ${round.length / 2}`}
            </p>
          </div>
          <div key={`${round.length}-${match}`} className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 sm:gap-6">
            <Contender film={pair[0]} onPick={() => choose(pair[0])} />
            <span className="pt-[calc(37.5cqw-2.75rem)] font-display text-2xl text-dust" aria-hidden>
              or
            </span>
            <Contender film={pair[1]} onPick={() => choose(pair[1])} />
          </div>
        </div>
      )}
    </GameShell>
  );
}
