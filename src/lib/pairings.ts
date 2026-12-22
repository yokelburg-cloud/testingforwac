import type { Candidate } from "@/lib/types";

export type Strategy = "era" | "contrast" | "marathon" | "person";
export interface Pairing {
  films: Candidate[];
  why: string;
}

const decade = (y: number) => Math.floor(y / 10) * 10;
const byYear = (a: Candidate, b: Candidate) => a.year! - b.year!;

/** Turn a shuffled pile into up to four bills. */
export function pairUp(pool: Candidate[], strategy: Exclude<Strategy, "person">): Pairing[] {
  const films = pool.filter((f) => f.year !== null);
  const out: Pairing[] = [];
  if (strategy === "era") {
    const groups = new Map<number, Candidate[]>();
    for (const f of films) groups.set(decade(f.year!), [...(groups.get(decade(f.year!)) ?? []), f]);
    // One pair from each decade before any decade gets a second.
    for (let round = 0; out.length < 4 && round < 4; round++) {
      for (const [d, list] of groups) {
        const pair = list.slice(round * 2, round * 2 + 2);
        if (pair.length === 2 && out.length < 4) out.push({ films: pair.sort(byYear), why: `Both from the ${d}s, so the mood holds all night.` });
      }
    }
  } else if (strategy === "contrast") {
    const sorted = films.slice(0, 16).sort(byYear);
    while (sorted.length > 1 && out.length < 4) {
      const a = sorted.shift()!;
      const b = sorted.pop()!;
      const gap = b.year! - a.year!;
      if (gap >= 15) out.push({ films: [a, b], why: `${gap} years apart. Same evening, different worlds.` });
    }
  } else {
    for (let i = 0; i + 2 < films.length && out.length < 3; i += 3) {
      const trio = films.slice(i, i + 3).sort(byYear);
      out.push({ films: trio, why: trio[0].year === trio[2].year ? `Three from ${trio[0].year}, back to back.` : `From ${trio[0].year} to ${trio[2].year}, in the order they came out.` });
    }
  }
  return out;
}
