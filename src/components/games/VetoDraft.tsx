"use client";

import { Undo2 } from "lucide-react";
import { useEffect, useState } from "react";

import { DealProblem, GameShell, NotEnough, useDeal, useSource, Winner } from "@/components/games/shared";
import { Poster } from "@/components/Poster";
import { Segmented } from "@/components/ui";
import { buzz } from "@/lib/haptics";

/** Take turns striking films out until one survives. */
export function VetoDraft() {
  const [source, setSource] = useSource(4);
  const deal = useDeal(source, 8);
  const [out, setOut] = useState<string[]>([]);
  const [players, setPlayers] = useState<"2" | "3" | "4">("2");
  const [over, setOver] = useState(false);
  useEffect(() => {
    setOut([]);
    setOver(false);
  }, [deal.films]);

  const board = deal.films && deal.films.length >= 4 ? deal.films.slice(0, deal.films.length >= 8 ? 8 : deal.films.length >= 6 ? 6 : 4) : [];
  const left = board.filter((f) => !out.includes(f.slug));
  const survivor = board.length > 0 && left.length === 1 ? left[0] : null;

  // Let the last stamp land before the reveal.
  useEffect(() => {
    if (!survivor) return;
    const t = setTimeout(() => setOver(true), 650);
    return () => clearTimeout(t);
  }, [survivor]);

  if (survivor && over) return <Winner film={survivor} line="The last one standing" again="New board" onAgain={deal.redeal} />;

  return (
    <GameShell title="Veto Draft" blurb="Take turns striking a film off the board. Whatever survives is what you're watching." source={source} onSource={setSource}>
      <DealProblem deal={deal} />
      {deal.films && deal.films.length < 4 && <NotEnough source={source} onSource={setSource} />}
      {!deal.films && !deal.error && <div className="skeleton h-96 rounded-lg" aria-hidden />}
      {board.length > 0 && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p aria-live="polite">
              <span className="font-display text-3xl">Player {(out.length % Number(players)) + 1}, strike one out</span>
              <span className="ml-3 text-dust">{left.length} left</span>
            </p>
            <div className="flex items-center gap-4">
              {out.length > 0 ? (
                <button type="button" className="btn-text" onClick={() => setOut((o) => o.slice(0, -1))}>
                  <Undo2 className="h-4 w-4" aria-hidden /> Undo
                </button>
              ) : (
                <Segmented
                  label="Players"
                  value={players}
                  onChange={setPlayers}
                  options={[
                    { value: "2", label: "2 players" },
                    { value: "3", label: "3" },
                    { value: "4", label: "4" },
                  ]}
                />
              )}
            </div>
          </div>
          <div className={`grid grid-cols-2 gap-x-3 gap-y-5 min-[420px]:grid-cols-4 sm:gap-x-5 ${board.length === 6 ? "sm:grid-cols-3 lg:grid-cols-6" : ""}`}>
            {board.map((film) => {
              const gone = out.includes(film.slug);
              return (
                <button
                  key={film.slug}
                  type="button"
                  disabled={gone || survivor !== null}
                  onClick={() => {
                    buzz(14);
                    setOut((o) => [...o, film.slug]);
                  }}
                  aria-label={gone ? `${film.title}, struck out` : `Strike out ${film.title}`}
                  className="group flex flex-col justify-start text-left"
                  style={{ containerType: "inline-size" }}
                >
                  <div className="relative w-full">
                    <Poster film={film} meta={film.meta} sizes="(min-width: 768px) 280px, 45vw" className={`transition-[filter,opacity] duration-300 ${gone ? "opacity-30 grayscale" : "md:group-hover:brightness-110"}`} />
                    {gone && (
                      <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                        <span className="stamp border-4 border-curtain-lit px-[0.35em] font-display text-[clamp(1.75rem,26cqw,3.5rem)] leading-tight text-curtain-lit" style={{ transform: "rotate(-8deg)" }}>
                          Out
                        </span>
                      </span>
                    )}
                  </div>
                  <span className={`mt-2 line-clamp-2 block text-sm font-medium leading-tight ${gone ? "text-dust line-through" : ""}`}>{film.title}</span>
                  <span className="text-xs text-dust">{film.year}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </GameShell>
  );
}
