"use client";

import { ExternalLink, Play, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Poster } from "@/components/Poster";
import { ErrorNote } from "@/components/ui";
import { minutes } from "@/lib/filters";
import { GENRE_NAMES } from "@/lib/genres";
import { useLibrary } from "@/lib/library";
import { findFilm, isDoubtful, metaOf, seedMeta, useMeta } from "@/lib/meta";
import { setTonight } from "@/lib/tonight";
import { letterboxdUrl, posterSrc, stillSrc, STREMIO_SEARCH_URL, type FilmDetails, type FilmMeta, type FilmRef, type Provider } from "@/lib/types";

const cache = new Map<string, FilmDetails>();

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function Providers({ label, list }: { label: string; list: Provider[] }) {
  if (list.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 font-sans text-sm font-medium text-dust">{label}</h4>
      <ul className="flex flex-wrap gap-2">
        {list.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-md bg-velvet-800 p-1 pr-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://image.tmdb.org/t/p/w92${p.logo}`} alt="" width={36} height={36} className="h-9 w-9 rounded" />
            {p.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function FilmSheetBody({
  film,
  known,
  onClose,
  onLeave,
}: {
  film: FilmRef;
  known?: FilmMeta | null;
  onClose: () => void;
  /** Close without going back, because we're moving to another page. */
  onLeave: () => void;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const { index } = useLibrary();
  const meta = useMeta(film, known);
  const mine = findFilm(index, { ...film, meta });
  const [details, setDetails] = useState<FilmDetails | null>(cache.get(film.slug) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    // Otherwise Safari rings the Close button, even after a tap.
    dialog.focus({ preventScroll: true });
    // Stop the page behind from scrolling, without it jumping sideways.
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = "hidden";
    document.body.style.paddingRight = `${gap}px`;
    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.paddingRight = "";
      // Put keyboard users back on the film they opened.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  // A film in the library goes by what's saved for it. The card may have been drawn before that was put right.
  const saved = metaOf(film.slug);
  const id = (mine && saved !== undefined ? saved : (known ?? meta))?.id;
  useEffect(() => {
    const kept = cache.get(film.slug);
    if (kept) {
      // An earlier request can come back after a later one has failed.
      setDetails(kept);
      setError(null);
      return;
    }
    if (meta === undefined && !known) return; // wait for the lookup to say which film this is
    let live = true;
    setError(null);
    // Suggestions come with TMDB's own details. Only a film from Letterboxd can have been taken for another.
    const unsure = isDoubtful(film.slug) && (mine || !known);
    // By its number if it's a film and we're sure which. Otherwise by name, which also finds series.
    const query = id && id > 0 && !unsure ? `id=${id}` : new URLSearchParams({ title: film.title, year: String(film.year ?? "") }).toString();
    fetch(`/api/film?${query}`)
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error ?? "Couldn't load the details.");
        cache.set(film.slug, json);
        seedMeta([{ slug: film.slug, meta: json.meta }]);
        if (live) setDetails(json);
      })
      .catch((e: Error) => live && setError(e instanceof TypeError ? "You're offline, so there are no details to show." : e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film.slug, id, meta === undefined, attempt]);

  const m = details?.meta ?? meta ?? known;
  const genres = details?.genres ?? (m?.genres ?? []).map((g) => GENRE_NAMES[g]).filter(Boolean).slice(0, 3);
  const facts = [film.year, m?.runtime ? minutes(m.runtime) : null, details?.certificate, genres.join(", ")].filter(Boolean);
  const watch = () => {
    setTonight({ slug: film.slug, title: film.title, year: film.year, meta: m ?? undefined, uri: mine?.uri, startedAt: Date.now() });
    onLeave();
    router.push("/tonight");
  };

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={film.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-velvet-900 p-0 text-screen md:inset-0 md:m-auto md:h-fit md:max-h-[88dvh] md:max-w-[min(52rem,calc(100vw-2*env(safe-area-inset-left)))] outline-none md:rounded-2xl"
    >
      {/* YouTube asks for nothing to sit on top of its player, so Close gets a row to itself. */}
      <div className={`relative ${playing ? "pt-[4.25rem]" : ""}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-velvet-950/85 transition-colors hover:bg-velvet-700"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        <div className="relative aspect-video min-h-[200px] w-full overflow-hidden bg-velvet-800">
          {playing && details?.trailer ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${details.trailer.key}?autoplay=1&rel=0&playsinline=1`}
              title={`${film.title}: ${details.trailer.name}`}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          ) : (
            <>
              {m?.backdrop && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={stillSrc(m.backdrop, "w780")} srcSet={`${stillSrc(m.backdrop, "w780")} 780w, ${stillSrc(m.backdrop)} 1280w`} sizes="(min-width: 832px) 832px, 70vw" alt="" className="h-full w-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-velvet-900 via-velvet-900/10 to-transparent" />
              {details?.trailer && (
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  className="absolute left-1/2 top-[42%] flex min-h-12 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-velvet-950/85 py-2 pl-4 pr-5 font-medium transition-colors hover:bg-curtain"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden />
                  Play trailer
                </button>
              )}
            </>
          )}
        </div>

        {playing && (
          <p className="px-5 pt-3 text-sm text-dust sm:px-8">
            Playing from YouTube, under its{" "}
            <a className="underline underline-offset-4 hover:text-screen" href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
              terms
            </a>{" "}
            and{" "}
            <a className="underline underline-offset-4 hover:text-screen" href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
              Google&apos;s privacy policy
            </a>
            .
          </p>
        )}
        <div className={`relative flex gap-5 px-5 sm:px-8 ${playing ? "mt-6" : "-mt-14 sm:-mt-20"}`}>
          <Poster film={film} meta={m} sizes="144px" eager className="w-24 shrink-0 self-start sm:w-36" />
          <div className="flex min-w-0 flex-col justify-end">
            <h2 className="text-[clamp(2.25rem,7vw,3.5rem)] leading-[0.92]">{film.title}</h2>
            <p className="mt-2 text-sm text-dust sm:text-base">{facts.join(" · ")}</p>
          </div>
        </div>

        <div className="space-y-7 px-5 pb-10 pt-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" className="btn-ticket" onClick={watch}>
              Watch this tonight
            </button>
            <a className="btn-text" href={letterboxdUrl(film.title, mine?.uri, m?.id)} target="_blank" rel="noreferrer">
              Letterboxd <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
            <a className="btn-text" href={STREMIO_SEARCH_URL(film.title)} target="_blank" rel="noreferrer">
              Stremio <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </div>

          {(mine || m?.vote) && (
            <p className="font-medium">
              {mine?.seen
                ? `${mine.rating ? `You gave it ${mine.rating} stars` : "You've seen it"}${mine.lastWatched ? `, last watched ${longDate(mine.lastWatched)}` : ""}.`
                : mine?.watchlist
                  ? "It's on your watchlist."
                  : ""}{" "}
              {m?.vote ? <span className="text-dust">TMDB voters give it {m.vote.toFixed(1)} out of 10.</span> : null}
            </p>
          )}

          {error && !details && <ErrorNote onRetry={() => setAttempt((n) => n + 1)}>{error}</ErrorNote>}
          {!details && !error && (
            <div className="space-y-2.5" aria-hidden>
              <div className="skeleton h-4 w-full rounded" />
              <div className="skeleton h-4 w-11/12 rounded" />
              <div className="skeleton h-4 w-3/5 rounded" />
            </div>
          )}

          {details && (
            <>
              {(details.tagline || details.overview) && (
                <div className="max-w-[42rem] space-y-2">
                  {details.tagline && <p className="font-medium">{details.tagline}</p>}
                  {details.overview && <p className="leading-relaxed text-screen/90">{details.overview}</p>}
                </div>
              )}

              <section>
                <h3 className="mb-3 text-2xl">Where to watch in the UK</h3>
                {details.watch.stream.length + details.watch.rent.length === 0 ? (
                  <p className="text-dust">Nowhere listed right now.</p>
                ) : (
                  <div className="space-y-4">
                    <Providers label="Stream" list={details.watch.stream} />
                    <Providers label="Rent or buy" list={details.watch.rent} />
                  </div>
                )}
                <p className="mt-3 text-sm text-dust">
                  Listings from JustWatch.{" "}
                  {details.watch.link && (
                    <a href={details.watch.link} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-screen">
                      See prices and links
                    </a>
                  )}
                </p>
              </section>

              {(details.directors.length > 0 || details.cast.length > 0) && (
                <section>
                  <h3 className="mb-3 text-2xl">Who made it</h3>
                  {details.directors.length > 0 && (
                    <p className="mb-4">
                      Directed by{" "}
                      {details.directors.map((d, i) => (
                        <span key={d.id}>
                          {i > 0 && (i === details.directors.length - 1 ? " and " : ", ")}
                          <Link href={`/people?id=${d.id}`} onClick={onLeave} className="font-medium text-ticket underline underline-offset-4">
                            {d.name}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                  <ul className="scroll-row -mx-5 scroll-pl-5 px-5 sm:-mx-8 sm:scroll-pl-8 sm:px-8">
                    {details.cast.map((c) => (
                      <li key={c.id} className="w-[5.5rem]">
                        <Link href={`/people?id=${c.id}`} onClick={onLeave} className="block">
                          {c.photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={posterSrc(c.photo, "w185")} alt="" width={88} height={110} loading="lazy" className="aspect-[4/5] w-full rounded-md object-cover" />
                          ) : (
                            <span className="flex aspect-[4/5] w-full items-center justify-center rounded-md bg-velvet-800 font-display text-3xl text-dust">
                              {c.name[0]}
                            </span>
                          )}
                          <span className="mt-1.5 block text-sm font-medium leading-tight">{c.name}</span>
                          {c.role && <span className="line-clamp-2 block text-xs text-dust">{c.role}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
