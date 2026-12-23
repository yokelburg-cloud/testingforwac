"use client";

import { ArrowLeft, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PosterCard, PosterGrid, PosterSkeletons } from "@/components/Poster";
import { CinemaTabs } from "@/components/StatsTabs";
import { ErrorNote, Segmented, Spinner } from "@/components/ui";
import { closeKeyboard } from "@/lib/ios";
import { useLibrary } from "@/lib/library";
import { findFilm, seedMeta } from "@/lib/meta";
import { posterSrc, type PersonFilm, type PersonSummary } from "@/lib/types";

const IDEAS = ["Greta Gerwig", "Bong Joon Ho", "Florence Pugh", "Denis Villeneuve"];

async function get<T>(query: string): Promise<T> {
  const r = await fetch(`/api/person?${query}`).catch(() => {
    throw new Error("You're offline. Connect and try again.");
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.error ?? "That didn't work. Try again.");
  return json as T;
}

function Face({ person, className }: { person: PersonSummary; className: string }) {
  return person.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={posterSrc(person.photo, "w185")} alt="" className={`shrink-0 rounded-md object-cover ${className}`} />
  ) : (
    <span className={`flex shrink-0 items-center justify-center rounded-md bg-velvet-700 font-display text-4xl text-dust ${className}`} aria-hidden>
      {person.name[0]}
    </span>
  );
}

/** The address holds the search and the person, so back and share both work. */
export function People() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const id = params.get("id");
  const [text, setText] = useState(q);
  const [people, setPeople] = useState<{ q: string; list: PersonSummary[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const busy = Boolean(q) && people?.q !== q && !error;

  useEffect(() => {
    setText(q);
    if (!q || people?.q === q) return;
    let live = true;
    setError(null);
    get<{ people: PersonSummary[] }>(`q=${encodeURIComponent(q)}`)
      .then((r) => live && setPeople({ q, list: r.people }))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, attempt]);

  if (id) return <Filmography id={id} back={q ? `/people?q=${encodeURIComponent(q)}` : "/people"} />;

  const search = (name: string) => name.trim() && router.push(`/people?q=${encodeURIComponent(name.trim())}`);
  return (
    <div className="page">
      <CinemaTabs />
      <h1 className="h1">Directors and actors</h1>
      <p className="lede mt-3">See everything someone has made, and how much of it you&apos;ve seen.</p>
      <form
        className="mt-7 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          closeKeyboard();
          search(text);
        }}
      >
        <label htmlFor="person" className="sr-only">
          Name
        </label>
        <input id="person" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="A name" maxLength={100} enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} />
        <button type="submit" className="btn-quiet shrink-0" disabled={!text.trim()} aria-label="Search">
          {busy ? <Spinner label="" /> : <Search className="h-5 w-5" aria-hidden />}
        </button>
      </form>
      {error && (
        <div className="mt-5 max-w-xl">
          <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>
        </div>
      )}
      {!q && (
        <div className="mt-6 flex flex-wrap gap-2.5">
          {IDEAS.map((n) => (
            <button key={n} type="button" className="btn-quiet" onClick={() => search(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite">
        {q && people?.q === q && people.list.length === 0 && <p className="mt-8 text-lg">Nobody found for &ldquo;{q}&rdquo;. Check the spelling?</p>}
        {q && people?.q === q && people.list.length > 0 && (
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {people.list.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => router.push(`/people?q=${encodeURIComponent(q)}&id=${p.id}`)}
                  className="flex w-full items-center gap-4 rounded-lg bg-velvet-900 p-3 text-left transition-colors hover:bg-velvet-800"
                >
                  <Face person={p} className="h-20 w-16" />
                  <span className="min-w-0">
                    <span className="block text-lg font-semibold leading-tight">{p.name}</span>
                    <span className="mt-0.5 block text-sm text-dust">
                      {[p.role, p.knownFor.join(", ")].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

type Show = "all" | "unseen" | "seen";

function Filmography({ id, back }: { id: string; back: string }) {
  const router = useRouter();
  const { index, status } = useLibrary();
  const [data, setData] = useState<{ person: PersonSummary; films: PersonFilm[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [show, setShow] = useState<Show>("all");
  const [role, setRole] = useState<"director" | "actor" | null>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    setRole(null);
    get<{ person: PersonSummary; films: PersonFilm[] }>(`id=${encodeURIComponent(id)}`)
      .then((r) => {
        seedMeta(r.films);
        if (live) setData(r);
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const groups = useMemo(() => {
    const directed = data?.films.filter((f) => f.role === "Director") ?? [];
    const acted = data?.films.filter((f) => f.role !== "Director") ?? [];
    return { directed, acted, both: directed.length > 0 && acted.length > 0 };
  }, [data]);
  const mode = role ?? (data?.person.role === "Director" && groups.directed.length > 0 ? "director" : groups.acted.length > 0 ? "actor" : "director");
  const films = mode === "director" ? groups.directed : groups.acted;
  const seen = films.filter((f) => findFilm(index, f)?.seen);
  const listed = show === "seen" ? seen : show === "unseen" ? films.filter((f) => !findFilm(index, f)?.seen) : films;

  return (
    <div className="page !pt-4 md:!pt-8">
      <button type="button" className="btn-text mb-4 !text-dust" onClick={() => router.push(back)}>
        <ArrowLeft className="h-4 w-4" aria-hidden /> {back === "/people" ? "Find someone else" : "Back to results"}
      </button>
      {error && (
        <div className="max-w-xl">
          <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>
        </div>
      )}
      {!error && !data && (
        <>
          <div className="skeleton mb-8 h-28 max-w-md rounded-lg" aria-hidden />
          <PosterGrid>
            <PosterSkeletons count={12} />
          </PosterGrid>
        </>
      )}
      {data && (
        <>
          <div className="flex items-center gap-5">
            <Face person={data.person} className="h-32 w-24 sm:h-40 sm:w-32" />
            <div className="min-w-0 flex-1">
              <h1 className="h1">{data.person.name}</h1>
              {status === "ready" && films.length > 0 && (
                <div className="mt-3 max-w-md">
                  <p>
                    You&apos;ve seen {seen.length} of {films.length}
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-velvet-700" aria-hidden>
                    <div className="h-full rounded-full bg-ticket" style={{ width: `${(seen.length / films.length) * 100}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="mb-6 mt-7 flex flex-wrap gap-3">
            {groups.both && (
              <Segmented
                label="Role"
                value={mode}
                onChange={setRole}
                options={[
                  { value: "director", label: "Directed" },
                  { value: "actor", label: "Acted in" },
                ]}
              />
            )}
            {status === "ready" && seen.length > 0 && (
              <Segmented<Show>
                label="Show"
                value={show}
                onChange={setShow}
                options={[
                  { value: "all", label: "All" },
                  { value: "unseen", label: "Not seen" },
                  { value: "seen", label: "Seen" },
                ]}
              />
            )}
          </div>
          {listed.length === 0 ? (
            <p className="text-dust">{films.length === 0 ? "No films to show for them." : show === "unseen" ? "You've seen every one of them." : "None yet."}</p>
          ) : (
            <PosterGrid>
              {listed.map((f) => (
                <PosterCard key={f.slug} film={f} meta={f.meta} status />
              ))}
            </PosterGrid>
          )}
        </>
      )}
    </div>
  );
}
