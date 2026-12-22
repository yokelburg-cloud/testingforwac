"use client";

import { useMemo, useState } from "react";

import { AddFriend } from "@/components/AddFriend";
import { Avatar } from "@/components/Avatar";
import { NeedsLibrary } from "@/components/NeedsLibrary";
import { PosterCard, PosterGrid } from "@/components/Poster";
import { YouTabs } from "@/components/StatsTabs";
import { compareShelves } from "@/lib/compareStats";
import { useLibrary } from "@/lib/library";

const MAX = 3;

export function Compare() {
  return (
    <NeedsLibrary title="Watch together" above={<YouTabs />}>
      <Body />
    </NeedsLibrary>
  );
}

function Body() {
  const { films, profile, friends } = useLibrary();
  const [off, setOff] = useState<string[]>([]);
  const [shown, setShown] = useState(12);
  const me = "You";
  const chosen = friends.filter((f) => !off.includes(f.username)).slice(0, MAX);
  const names = chosen.map((f) => f.username).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const r = useMemo(() => compareShelves([{ username: me, films }, ...chosen.map((f) => ({ username: f.username, films: f.films }))]), [films, friends, names]);
  const feedOnly = chosen.filter((f) => f.origin === "feed").map((f) => f.username);

  return (
    <div className="page">
      <YouTabs />
      <h1 className="h1">Watch together</h1>
      <p className="lede mt-3">Add up to three friends and find a film that suits all of you.</p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
        <div>
          <h2 className="h2 mb-4">Who&apos;s watching?</h2>
          <ul className="flex flex-wrap gap-3">
            <li className="flex min-h-14 items-center gap-3 rounded-full bg-velvet-700 py-1.5 pl-1.5 pr-5 font-medium">
              <Avatar src={profile?.avatar ?? null} name={profile?.username ?? me} className="h-11 w-11 text-xl" />
              You
            </li>
            {friends.map((f) => {
              const on = chosen.includes(f);
              return (
                <li key={f.username}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!on && chosen.length >= MAX}
                    onClick={() => setOff((o) => (on ? [...o, f.username] : o.filter((x) => x !== f.username)))}
                    className={`flex min-h-14 items-center gap-3 rounded-full py-1.5 pl-1.5 pr-5 font-medium transition-colors ${on ? "bg-velvet-700" : "bg-velvet-900 text-dust hover:text-screen"}`}
                  >
                    <Avatar src={f.avatar} name={f.username} className={`h-11 w-11 text-xl ${on ? "" : "opacity-50"}`} />
                    {f.username}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <AddFriend onAdded={(f) => setOff((o) => o.filter((x) => x !== f.username))} />
        </div>
      </div>

      {chosen.length > 0 && (
        <div className="mt-14 space-y-14">
          <section>
            <h2 className="h2">Films for {chosen.length === 1 ? "the two of you" : "all of you"}</h2>
            {r.picks.length > 0 ? (
              <>
                <p className="mb-5 mt-2 text-dust">On more than one watchlist, or wanted by one of you and loved by another.</p>
                <PosterGrid>
                  {r.picks.slice(0, shown).map((p) => (
                    <PosterCard key={p.slug} film={p} note={p.why} />
                  ))}
                </PosterGrid>
                {r.picks.length > shown && (
                  <button type="button" className="btn-quiet mt-7" onClick={() => setShown((n) => n + 24)}>
                    Show more
                  </button>
                )}
              </>
            ) : (
              <p className="mt-3 max-w-2xl text-dust">
                Nothing overlaps yet.
                {feedOnly.length > 0 && ` I only have recent films for ${feedOnly.join(" and ")}. Add an export ZIP and their watchlist counts too.`}
              </p>
            )}
          </section>

          <section className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <h2 className="h2 mb-4">How alike are you?</h2>
              <ul className="space-y-5">
                {r.agreement
                  .filter((a) => a.pair[0] === me || chosen.length > 1)
                  .map((a) => (
                    <li key={a.pair.join()}>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-medium">{a.pair.join(" and ")}</span>
                        <span className="font-display text-3xl leading-none">{a.percent === null ? "?" : `${a.percent}%`}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-velvet-700" aria-hidden>
                        <div className="h-full rounded-full bg-ticket" style={{ width: `${a.percent ?? 0}%` }} />
                      </div>
                      <p className="mt-1.5 text-sm text-dust">
                        {a.percent === null ? `Only ${a.shared} ${a.shared === 1 ? "film" : "films"} rated by both, so it's too soon to say.` : `From ${a.shared} films you've both rated.`}
                      </p>
                    </li>
                  ))}
              </ul>
            </div>
            {r.rows.some((x) => x.gap >= 1) && (
              <div>
                <h2 className="h2 mb-4">Worth an argument</h2>
                <ul className="divide-y divide-velvet-700">
                  {r.rows
                    .filter((x) => x.gap >= 1)
                    .map((f) => (
                      <li key={f.slug} className="py-3">
                        <span className="font-medium">{f.title}</span>
                        <span className="block text-sm text-dust">{f.ratings.map((x) => `${x.username} ${x.rating}`).join(", ")}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {r.loved.length > 0 && (
            <section>
              <h2 className="h2 mb-5">{chosen.length === 1 ? "You both loved these" : "You all loved these"}</h2>
              <PosterGrid>
                {r.loved.map((f) => (
                  <PosterCard key={f.slug} film={f} />
                ))}
              </PosterGrid>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
