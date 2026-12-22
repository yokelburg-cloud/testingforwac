import type { Metadata } from "next";
import Link from "next/link";

import { ART } from "@/components/games/art";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Games" };

const GROUPS = [
  {
    title: "When you can't agree",
    games: [
      { slug: "faceoff", name: "Final Cut", desc: "Eight films, head to head, until one is left." },
      { slug: "veto", name: "Veto Draft", desc: "Take turns striking films out. The survivor wins." },
      { slug: "coin", name: "Coin Flip", desc: "Down to two? Heads or tails." },
    ],
  },
  {
    title: "When it's just you",
    games: [
      { slug: "match", name: "Movie Match", desc: "Swipe through films and keep the ones you'd watch." },
      { slug: "wheel", name: "Spin the Wheel", desc: "Let the reel run, and watch where it stops." },
      { slug: "slots", name: "Lucky Slots", desc: "Three reels pick the mood, era and length." },
    ],
  },
  {
    title: "When you've got all night",
    games: [
      { slug: "double", name: "Double Feature", desc: "Pairs and trios that belong together." },
      { slug: "gauntlet", name: "The Gauntlet", desc: "A themed film every day, and a streak to protect." },
    ],
  },
];

export default function PlayPage() {
  return (
    <div className="page">
      <PageHead title="Settle it with a game">Eight ways to stop scrolling and start watching.</PageHead>
      <div className="space-y-12">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h2 className="h2 mb-4">{g.title}</h2>
            <ul className={`grid gap-3 sm:gap-4 ${g.games.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
              {g.games.map((game) => (
                <li key={game.slug}>
                  <Link
                    href={`/${game.slug}`}
                    className="group grid h-full grid-cols-[8.5rem_1fr] items-stretch overflow-hidden rounded-lg bg-velvet-900 transition-colors hover:bg-velvet-800 md:flex md:flex-col"
                  >
                    <span className="flex min-h-28 items-center bg-velvet-700 p-2.5 transition-colors group-hover:bg-curtain-deep md:h-44 md:p-5">{ART[game.slug]}</span>
                    <span className="self-center p-4 md:self-start md:p-5">
                      <span className="block font-display text-[1.875rem] leading-none md:text-4xl">{game.name}</span>
                      <span className="mt-1.5 block leading-snug text-dust">{game.desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
