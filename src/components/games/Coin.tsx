"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { celebrate, GameShell } from "@/components/games/shared";
import { buzz } from "@/lib/haptics";
import { shuffle } from "@/lib/engine";
import { iosMode } from "@/lib/ios";
import { useLibrary } from "@/lib/library";

/** Down to two? Flip for it. */
export function Coin() {
  const { films } = useLibrary();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [turn, setTurn] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const list = useMemo(() => [...new Set(films.filter((f) => f.entry_type === "watchlist").map((f) => f.title))].sort(), [films]);
  const ready = a.trim() && b.trim();
  const flip = () => {
    if (flipping || !ready) return;
    const heads = Math.random() < 0.5;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setResult(null);
    setFlipping(true);
    buzz(12);
    setTurn((t) => t - (t % 360) + 360 * 5 + (heads ? 0 : 180));
    timer.current = setTimeout(
      () => {
        setFlipping(false);
        setResult(heads ? a.trim() : b.trim());
        void celebrate();
      },
      calm ? 50 : 1900
    );
  };
  const face = "absolute inset-0 flex items-center justify-center rounded-full border-[10px] p-6 text-center font-display text-[clamp(1.5rem,6vw,2.25rem)] leading-[0.95] [backface-visibility:hidden] short:p-3 short:text-[1.3rem]";

  return (
    <GameShell title="Coin Flip" blurb="Down to two and nobody's budging? Settle it." compact>
      <div className="mx-auto max-w-2xl">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {[
            { id: "coin-a", label: "Heads", value: a, set: setA },
            { id: "coin-b", label: "Tails", value: b, set: setB },
          ].map((f) => (
            <div key={f.id}>
              <label htmlFor={f.id} className="mb-1.5 block font-medium">
                {f.label}
              </label>
              <input id={f.id} className="field" list={iosMode() ? undefined : "coin-films"} value={f.value} maxLength={80} onChange={(e) => { f.set(e.target.value); setResult(null); }} placeholder="A film" autoComplete="off" autoCorrect="off" spellCheck={false} />
            </div>
          ))}
        </div>
        {!iosMode() && (
          <datalist id="coin-films">
            {list.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        )}
        {list.length > 1 && (
          <button
            type="button"
            className="btn-text mt-2"
            onClick={() => {
              const [x, y] = shuffle(list);
              setA(x);
              setB(y);
              setResult(null);
            }}
          >
            Fill in two from my watchlist
          </button>
        )}

        <div className="mx-auto my-5 aspect-square w-[clamp(7.5rem,100svh-30rem,10rem)] [perspective:900px] short:my-3 sm:my-8 sm:w-56" aria-hidden>
          <div
            className={`relative h-full w-full [transform-style:preserve-3d] ${flipping ? "coin-toss" : ""}`}
            style={{ transform: `rotateX(${turn}deg)`, transition: flipping ? "transform 1.8s cubic-bezier(0.3, 0.1, 0.25, 1)" : "none" }}
          >
            <div className={`${face} border-ticket-deep bg-ticket text-ticket-ink`}>
              <span className="line-clamp-4 pb-[0.15em]">{a.trim() || "Heads"}</span>
            </div>
            <div className={`${face} border-curtain bg-curtain-deep text-screen [transform:rotateX(180deg)]`}>
              <span className="line-clamp-4 pb-[0.15em]">{b.trim() || "Tails"}</span>
            </div>
          </div>
        </div>

        <div className="text-center">
          <p role="status" className="min-h-12 font-display text-[clamp(2.25rem,8vw,3.5rem)] leading-[0.95] short:min-h-9">
            {result ? `It's ${result}` : ""}
          </p>
          <button type="button" className="btn-ticket mt-3 min-w-44 !text-xl short:mt-1" onClick={flip} disabled={flipping || !ready}>
            {flipping ? "In the air" : result ? "Flip again" : "Flip"}
          </button>
          {!ready && <p className="mt-3 text-dust">Type two films to flip between.</p>}
        </div>
      </div>
    </GameShell>
  );
}
