"use client";

import { Camera, Check, ChevronDown, Download, ExternalLink, RefreshCw, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import { AddFriend } from "@/components/AddFriend";
import { Avatar } from "@/components/Avatar";
import { NeedsLibrary } from "@/components/NeedsLibrary";
import { PosterCard } from "@/components/Poster";
import { YouTabs } from "@/components/StatsTabs";
import { AskFirst, AskTwice, ErrorNote, Shown, Spinner } from "@/components/ui";
import { squarePhoto } from "@/lib/avatar";
import { iosMode } from "@/lib/ios";
import { Replaces, useLibrary, type Friend } from "@/lib/library";
import { inRow } from "@/lib/near";
import { APP_LABEL } from "@/lib/site";
import { badges, computeSnapshot, movieBuffProfile } from "@/lib/stats";

const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const nf = (n: number) => n.toLocaleString("en-GB");

export function Profile() {
  return (
    <NeedsLibrary title="You" above={<YouTabs />} early>
      <Body />
    </NeedsLibrary>
  );
}

function Body() {
  const { profile, films, friends, updateProfile } = useLibrary();
  const [error, setError] = useState<string | null>(null);
  const s = useMemo(() => computeSnapshot(films), [films]);
  const awards = useMemo(() => badges(films), [films]);
  const reviews = useMemo(
    () =>
      [...new Map(films.filter((f) => f.review).map((f) => [f.film_slug + f.review, f])).values()].sort((a, b) => ((b.watched_date ?? "") < (a.watched_date ?? "") ? -1 : 1)),
    [films]
  );
  const [allReviews, setAllReviews] = useState(false);
  const p = profile!;
  const name = p.username ?? (p.origin === "sample" ? "Sample viewer" : "Your library");

  return (
    <div className="page">
      <YouTabs />
      <header className="flex items-center gap-5">
        <label className="group relative shrink-0 cursor-pointer rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-4">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Change your photo"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setError(null);
              try {
                await updateProfile({ avatar: await squarePhoto(file) });
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          />
          <Avatar src={p.avatar} name={name} className="h-20 w-20 text-5xl sm:h-28 sm:w-28 sm:text-6xl" />
          <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-ticket text-ticket-ink" aria-hidden>
            <Camera className="h-5 w-5" />
          </span>
        </label>
        <div className="min-w-0">
          <h1 className="break-words text-[clamp(2.5rem,9vw,5rem)] leading-[0.92]">{name}</h1>
          <p className="mt-1.5 text-dust">
            {nf(s.totalFilms)} films seen, {nf(s.watchlistCount)} on the watchlist
          </p>
        </div>
      </header>
      {error && (
        <div className="mt-5 max-w-lg">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      {p.origin === "sample" && (
        <div className="panel mt-8 flex flex-wrap items-center justify-between gap-4">
          <p>This is a made-up library, so you can look around.</p>
          <Link href="/setup" className="btn-ticket">
            Bring my own films
          </Link>
        </div>
      )}

      <div className="mt-12 space-y-14">
        {s.recentWatches.length > 0 && (
          <section>
            <h2 className="h2 mb-5">Lately</h2>
            <div className="scroll-row -mx-4 scroll-pl-4 px-4 sm:-mx-6 sm:scroll-pl-6 sm:px-6">
              {s.recentWatches.slice(0, 14).map((f, i) => (
                <div key={f.slug + f.watched_date} className="w-28 md:w-36">
                  <PosterCard film={f} note={f.rating ? `${f.rating} stars` : "Not rated"} eager={i < inRow(4, 8)} sizes="(min-width: 768px) 144px, 108px" />
                </div>
              ))}
            </div>
          </section>
        )}

        <Friends friends={friends} />

        {s.topRated.length > 0 && (
          <section>
            <h2 className="h2 mb-5">Your favourites</h2>
            <div className="scroll-row -mx-4 scroll-pl-4 px-4 sm:-mx-6 sm:scroll-pl-6 sm:px-6">
              {s.topRated.map((f) => (
                <div key={f.slug} className="w-28 md:w-36">
                  <PosterCard film={f} note={`${f.rating} stars`} sizes="(min-width: 768px) 144px, 108px" />
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="h2">
            {awards.filter((a) => a.have >= a.need).length} of {awards.length} achievements
          </h2>
          <ul className="mt-5 grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {awards.map((a) => {
              const got = a.have >= a.need;
              return (
                <li key={a.label} className="flex min-h-14 items-center gap-4 border-b border-velvet-800 py-2.5">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${got ? "bg-ticket text-ticket-ink" : "border-2 border-velvet-600"}`}>
                    {got && <Check className="h-5 w-5" aria-hidden />}
                    <span className="sr-only">{got ? "Earned" : "Not yet"}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-medium leading-tight ${got ? "" : "text-dust"}`}>{a.label}</span>
                    <span className="block text-sm text-dust">{a.desc}</span>
                  </span>
                  {!got && (
                    <span className="text-sm tabular-nums text-dust">
                      {nf(a.have)} of {nf(a.need)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {reviews.length > 0 && (
          <section>
            <h2 className="h2 mb-5">{reviews.length === 1 ? "Your review" : `Your ${nf(reviews.length)} reviews`}</h2>
            <ul className="grid gap-x-10 gap-y-7 md:grid-cols-2">
              {reviews.slice(0, allReviews ? undefined : 6).map((r) => (
                <li key={r.film_slug + r.watched_date + r.review!.slice(0, 20)}>
                  <h3 className="text-2xl leading-none">{r.title}</h3>
                  <p className="mt-1 text-sm text-dust">
                    {[r.rating ? `${r.rating} stars` : null, r.watched_date ? day(r.watched_date) : null].filter(Boolean).join(", ")}
                  </p>
                  <p className="mt-2 line-clamp-6 whitespace-pre-line">{r.review!.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")}</p>
                </li>
              ))}
            </ul>
            {reviews.length > 6 && !allReviews && (
              <button type="button" className="btn-quiet mt-7" onClick={() => setAllReviews(true)}>
                Show all {nf(reviews.length)}
              </button>
            )}
          </section>
        )}

        <LibraryTools />
      </div>
    </div>
  );
}

function Friends({ friends }: { friends: Friend[] }) {
  const { removeFriend } = useLibrary();
  return (
    <section className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <div>
        <h2 className="h2 mb-4">Friends</h2>
        {friends.length === 0 ? (
          <p className="max-w-lg text-dust">Add a friend to see what they&apos;ve been watching, and to find films that suit you both.</p>
        ) : (
          <>
            <ul className="space-y-2">
              {friends.map((f) => (
                <FriendRow key={f.username} friend={f} onRemove={() => removeFriend(f.username)} />
              ))}
            </ul>
            <Link href="/compare" className="btn-ticket mt-6">
              Find a film for us
            </Link>
          </>
        )}
      </div>
      <AddFriend />
    </section>
  );
}

function FriendRow({ friend, onRemove }: { friend: Friend; onRemove: () => void }) {
  const s = useMemo(() => computeSnapshot(friend.films), [friend.films]);
  const build = useMemo(() => movieBuffProfile(friend.films), [friend.films]);
  return (
    <li className="rounded-lg bg-velvet-900">
      <details className="group">
        <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center gap-4 rounded-lg p-3 pr-4 [&::-webkit-details-marker]:hidden">
          <Avatar src={friend.avatar} name={friend.username} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{friend.username}</span>
            <span className="block text-sm text-dust">
              {nf(s.totalFilms)} films{friend.origin === "zip" ? `, ${build.title}` : ", recent ones only"}
            </span>
          </span>
          <ChevronDown className="h-5 w-5 text-dust transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-6 px-4 pb-5 pt-2">
          {[
            { title: "Watched lately", list: s.recentWatches },
            { title: "Their favourites", list: s.topRated },
          ].map(
            (g) =>
              g.list.length > 0 && (
                <div key={g.title}>
                  <h3 className="mb-3 text-2xl">{g.title}</h3>
                  <div className="scroll-row">
                    {g.list.slice(0, 10).map((f) => (
                      <div key={f.slug} className="w-24">
                        <PosterCard film={f} note={f.rating ? `${f.rating} stars` : f.year} sizes="96px" />
                      </div>
                    ))}
                  </div>
                </div>
              )
          )}
          <div className="flex flex-wrap items-center gap-x-6">
            {!friend.unnamed && (
              <a href={`https://letterboxd.com/${encodeURIComponent(friend.username)}/`} target="_blank" rel="noreferrer" className="btn-text">
                Their Letterboxd <ExternalLink className="h-4 w-4" aria-hidden />
              </a>
            )}
            <AskTwice sure={`Yes, remove ${friend.username}`} onYes={onRemove}>
              Remove
            </AskTwice>
          </div>
        </div>
      </details>
    </li>
  );
}

function LibraryTools() {
  const { profile, sync, exportBackup, restoreBackup, reset } = useLibrary();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [ask, setAsk] = useState<{ text: string; yes: () => void } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const p = profile!;
  const canSync = Boolean(p.username) && p.origin !== "sample";

  async function run(job: (sure: boolean) => Promise<string>, sure = false) {
    setBusy(true);
    setNote(null);
    setError(null);
    setAsk(null);
    try {
      setNote(await job(sure));
    } catch (e) {
      if (e instanceof Replaces) setAsk({ text: e.message, yes: () => void run(job, true) });
      else setError(e instanceof Error ? e.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2 className="h2">Your library</h2>
      <p className="mt-2 max-w-2xl text-dust">
        {p.origin === "zip" ? `From the export you added on ${day(p.importedAt)}.` : p.origin === "feed" ? "From your public diary, so there's no watchlist in it." : "A sample."}{" "}
        {canSync && p.syncedAt && `Last checked for new films on ${day(p.syncedAt)}.`} It lives in this browser, on this device.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {canSync && (
          <button
            type="button"
            className="btn-quiet"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const n = await sync();
                return n === 0 ? "You're up to date." : `Added ${n} new ${n === 1 ? "entry" : "entries"}.`;
              })
            }
          >
            {busy ? <Spinner label="Working" /> : (<><RefreshCw className="h-4 w-4" aria-hidden /> Check for new films</>)}
          </button>
        )}
        <Link href="/setup" className="btn-quiet">
          <Upload className="h-4 w-4" aria-hidden /> New export
        </Link>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            setError(null);
            const name = `${APP_LABEL.toLowerCase().replace(/\W+/g, "-")}-backup-${new Date().toISOString().slice(0, 10)}.json`;
            const backup = new File([exportBackup()], name, { type: "application/json" });
            // From an iPhone's Home Screen a download takes over the app, with no way back. Nothing may be awaited before share().
            if (iosMode() === "app" && navigator.canShare?.({ files: [backup] })) {
              navigator.share({ files: [backup] }).catch((e: Error) => {
                // Closed again, or tapped twice while it was opening. Neither went wrong.
                if (!["AbortError", "InvalidStateError"].includes(e.name)) setError("The share sheet didn't open. Tap Save a backup again.");
              });
              return;
            }
            const url = URL.createObjectURL(backup);
            const a = document.createElement("a");
            a.href = url;
            a.download = name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
          }}
        >
          <Download className="h-4 w-4" aria-hidden /> Save a backup
        </button>
      </div>
      {ask && (
        <Shown>
          <AskFirst text={ask.text} onYes={ask.yes} onNo={() => setAsk(null)} />
        </Shown>
      )}
      {error && (
        <Shown>
          <ErrorNote>{error}</ErrorNote>
        </Shown>
      )}
      <p role="status" className={note ? "mt-4 font-medium" : "sr-only"}>
        {note}
      </p>
      <p className="mt-4 max-w-2xl text-sm text-dust">
        Using another phone or computer? Save a backup here, then{" "}
        <button type="button" className="font-medium text-ticket underline underline-offset-4" onClick={() => file.current?.click()}>
          open it there
        </button>
        . Friends come with it.
      </p>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void run(async (sure) => (await restoreBackup(f, sure), "Backup restored."));
        }}
      />
      <p className="if-ios-tab mt-4 max-w-2xl text-sm text-dust">
        Safari can clear a site you haven&apos;t opened for a while. To keep your library, save a backup here first. Then tap Share (it may be behind the &hellip; button) and Add to Home Screen, open the new icon and choose the backup there.
      </p>
      <div className="mt-6 border-t border-velvet-700 pt-4">
        {sure ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="w-full sm:w-auto sm:pr-3">This deletes the library, friends and saved films kept here. Your Letterboxd account isn&apos;t touched.<span className="if-ios"> Safari and the app on your Home Screen each keep their own copy, so if you&apos;ve used both, delete it in both.</span></p>
            <button
              type="button"
              className="btn-quiet !bg-curtain"
              onClick={() =>
                run(async () => {
                  await reset();
                  router.push("/");
                  return "";
                })
              }
            >
              Delete everything here
            </button>
            <button type="button" className="btn-text px-2" onClick={() => setSure(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button type="button" className="btn-text" onClick={() => setSure(true)}>
            Delete my library
          </button>
        )}
      </div>
    </section>
  );
}
