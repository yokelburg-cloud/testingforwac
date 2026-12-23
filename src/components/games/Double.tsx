"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { DealProblem, GameShell, NotEnough, useDeal, useSource } from "@/components/games/shared";
import { PosterCard } from "@/components/Poster";
import { ErrorNote, Segmented, Spinner } from "@/components/ui";
import { shuffle } from "@/lib/engine";
import { minutes } from "@/lib/filters";
import { closeKeyboard } from "@/lib/ios";
import { metaOf, seedMeta, useMetaVersion } from "@/lib/meta";
import { pairUp, type Pairing, type Strategy } from "@/lib/pairings";
import type { Candidate, PersonFilm, PersonSummary } from "@/lib/types";

const PLANS: { value: Strategy; label: string }[] = [
  { value: "era", label: "Same era" },
  { value: "contrast", label: "Worlds apart" },
  { value: "marathon", label: "Marathon" },
  { value: "person", label: "One person" },
];

function Bill({ pairing }: { pairing: Pairing }) {
  useMetaVersion();
  const times = pairing.films.map((f) => (f.meta ?? metaOf(f.slug))?.runtime ?? metaOf(f.slug)?.runtime ?? null);
  const total = times.reduce<number>((s, t) => s + (t ?? 0), 0);
  const names = pairing.films.length === 3 ? ["First", "Second", "Third"] : ["First", "Then"];
  return (
    <article className="panel rise">
      <div className={`grid gap-4 ${pairing.films.length === 3 ? "grid-cols-3" : "mx-auto max-w-sm grid-cols-2"}`}>
        {pairing.films.map((f, i) => (
          <div key={f.slug}>
            <p className="mb-2 text-sm font-medium text-dust">{names[i]}</p>
            <PosterCard film={f} meta={f.meta} sizes="(min-width: 768px) 180px, 42vw" />
          </div>
        ))}
      </div>
      <p className="mt-5">{pairing.why}</p>
      {total > 0 && (
        <p className="mt-1 text-dust">
          {times.includes(null) ? "At least " : ""}
          {minutes(total)} in all.
        </p>
      )}
    </article>
  );
}

/** Two or three films that make a good evening together. */
export function Double() {
  const [plan, setPlan] = useState<Strategy>("era");
  const [source, setSource] = useSource(6);
  const deal = useDeal(source, 40);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [person, setPerson] = useState<{ name: string; films: Candidate[] } | null>(null);

  const bills = useMemo<Pairing[]>(() => {
    if (plan !== "person") return deal.films ? pairUp(deal.films, plan) : [];
    if (!person) return [];
    const out: Pairing[] = [];
    for (let i = 0; i + 1 < person.films.length && out.length < 4; i += 2) {
      const pair = person.films.slice(i, i + 2).sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
      const gap = (pair[1].year ?? 0) - (pair[0].year ?? 0);
      const when = gap === 0 ? "from the same year" : gap === 1 ? "a year apart" : `${gap} years apart`;
      out.push({ films: pair, why: `Two from ${person.name}, ${when}.` });
    }
    return out;
  }, [plan, deal.films, person]);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !query.trim()) return;
    closeKeyboard();
    setBusy(true);
    setError(null);
    try {
      const get = async (q: string) => {
        const r = await fetch(`/api/person?${q}`);
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error ?? "That search didn't work. Try again.");
        return json;
      };
      const { people }: { people: PersonSummary[] } = await get(`q=${encodeURIComponent(query.trim())}`);
      if (!people[0]) throw new Error("Nobody by that name. Check the spelling?");
      const { films }: { films: PersonFilm[] } = await get(`id=${people[0].id}`);
      const good = films.filter((f) => (f.meta.vote ?? 0) >= 6);
      const list = (good.length >= 4 ? good : films).map((f) => ({ ...f, score: 0, reasons: [], seen: false }));
      if (list.length < 2) throw new Error(`There aren't two films by ${people[0].name} to pair.`);
      seedMeta(list);
      setPerson({ name: people[0].name, films: shuffle(list) });
    } catch (err) {
      setError(err instanceof TypeError ? "You're offline. Connect and try again." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const byPerson = plan === "person";
  return (
    <GameShell
      title="Double Feature"
      blurb="Make a night of it. Pairs and trios that belong together, with the running time added up."
      source={byPerson ? undefined : source}
      onSource={setSource}
      controls={<Segmented label="Type of night" value={plan} onChange={setPlan} options={PLANS} />}
    >
      {byPerson && (
        <form onSubmit={find} className="mb-8 max-w-xl">
          <label htmlFor="double-person" className="mb-1.5 block font-medium">
            Director or actor
          </label>
          <div className="flex gap-2">
            <input id="double-person" className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Greta Gerwig" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} />
            <button type="submit" className="btn-quiet shrink-0" disabled={busy || !query.trim()} aria-label="Find films">
              {busy ? <Spinner label="" /> : <Search className="h-5 w-5" aria-hidden />}
            </button>
          </div>
          {error && (
            <div className="mt-4">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </form>
      )}
      {!byPerson && <DealProblem deal={deal} />}
      {!byPerson && !deal.films && !deal.error && <div className="skeleton h-96 rounded-lg" aria-hidden />}
      {!byPerson && deal.films && bills.length === 0 && <NotEnough source={source} onSource={setSource} />}
      {bills.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            {bills.map((b) => (
              <Bill key={b.films.map((f) => f.slug).join()} pairing={b} />
            ))}
          </div>
          <button
            type="button"
            className="btn-ticket mt-7"
            onClick={() => (byPerson ? setPerson((p) => p && { ...p, films: shuffle(p.films) }) : deal.redeal())}
          >
            Shuffle
          </button>
        </>
      )}
    </GameShell>
  );
}
