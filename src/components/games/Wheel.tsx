"use client";

import { useEffect, useRef, useState } from "react";

import { DealProblem, GameShell, NotEnough, useDeal, useSource, Winner } from "@/components/games/shared";
import { Poster } from "@/components/Poster";
import { DEAL_KEY } from "@/lib/early";
import { buzz } from "@/lib/haptics";
import { inRow } from "@/lib/near";
import type { Candidate } from "@/lib/types";

const LOOPS = 4;

/** A strip of film runs through the gate and stops on one frame. */
export function Wheel() {
  const [source, setSource] = useSource(4);
  const deal = useDeal(source, 14, DEAL_KEY);
  const strip = useRef<HTMLDivElement>(null);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Candidate | null>(null);
  const films = deal.films ?? [];
  // The page opens on the posters you can see. The rest follow once it has settled, so the reel never spins blank.
  const [warm, setWarm] = useState(false);
  const halt = useRef<(() => void) | null>(null);

  useEffect(() => {
    setWinner(null);
    setSpinning(false);
    const t = setTimeout(() => setWarm(true), 1500);
    return () => {
      clearTimeout(t);
      // A spin that's still going has nothing to announce once these films are gone.
      halt.current?.();
    };
  }, [deal.films]);

  const spin = () => {
    const el = strip.current;
    if (!el || spinning || films.length < 4) return;
    setSpinning(true);
    buzz(15);
    const index = (LOOPS - 2) * films.length + Math.floor(Math.random() * films.length);
    const frame = el.children[index] as HTMLElement;
    const gate = el.parentElement!.clientWidth / 2;
    // Stop slightly off centre, the way a real reel would.
    const nudge = (Math.random() - 0.5) * frame.offsetWidth * 0.5;
    const to = frame.offsetLeft + frame.offsetWidth / 2 - gate + nudge;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = el.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-to}px)` }], {
      duration: calm ? 1 : 3400,
      easing: "cubic-bezier(0.12, 0.72, 0.14, 1)",
      fill: "forwards",
    });
    let pause: ReturnType<typeof setTimeout> | undefined;
    halt.current = () => {
      run.cancel();
      clearTimeout(pause);
    };
    run.finished
      .then(() => {
        buzz([20, 40, 30]);
        pause = setTimeout(() => setWinner(films[index % films.length]), calm ? 0 : 450);
      })
      .catch(() => {});
  };

  if (winner) return <Winner film={winner} line="The reel stopped on" again="Spin again" onAgain={deal.redeal} />;

  return (
    <GameShell title="Spin the Wheel" blurb="Can't face another decision? Let the reel make it." source={source} onSource={setSource} early>
      <DealProblem deal={deal} />
      {deal.films && films.length < 4 && <NotEnough source={source} onSource={setSource} />}
      {!deal.films && !deal.error && <div className="skeleton h-64 rounded-lg" aria-hidden />}
      {films.length >= 4 && (
        <>
          <div className="relative -mx-4 overflow-hidden bg-black sm:mx-0 sm:rounded-lg">
            <div className="film-strip" aria-hidden />
            <div className="relative py-1">
              <div ref={strip} className="ml-[calc(50%-11.875rem)] flex w-max gap-2.5 sm:ml-[calc(50%-40.375rem)]" aria-hidden>
                {Array.from({ length: LOOPS }, () => films)
                  .flat()
                  .map((f, i) => (
                    <Poster key={i} film={f} meta={f.meta} eager={i < inRow(5, 7) || warm || spinning} sizes="(min-width: 640px) 180px, 110px" className="w-[7.5rem] shrink-0 !rounded-sm sm:w-44" />
                  ))}
              </div>
            </div>
            <div className="film-strip" aria-hidden />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[8.5rem] -translate-x-1/2 border-x-[3px] border-ticket sm:w-[12rem]" aria-hidden>
              <span className="absolute -top-px left-1/2 -translate-x-1/2 border-x-[11px] border-t-[13px] border-x-transparent border-t-ticket" />
              <span className="absolute -bottom-px left-1/2 -translate-x-1/2 border-x-[11px] border-b-[13px] border-x-transparent border-b-ticket" />
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 short:mt-5">
            <button type="button" className="btn-ticket min-w-44 !text-xl" onClick={spin} disabled={spinning}>
              {spinning ? "Rolling" : "Spin"}
            </button>
            <button type="button" className="btn-text" onClick={deal.redeal} disabled={spinning}>
              Swap the films
            </button>
          </div>
        </>
      )}
    </GameShell>
  );
}
