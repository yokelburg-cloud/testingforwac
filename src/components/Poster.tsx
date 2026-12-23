"use client";

import { Bookmark, Eye } from "lucide-react";
import { useState } from "react";

import { useFilmSheet } from "@/components/FilmSheet";
import { useLibrary } from "@/lib/library";
import { findFilm, useMeta } from "@/lib/meta";
import { useNear } from "@/lib/near";
import { posterSrc, type FilmMeta, type FilmRef } from "@/lib/types";

/** A film's poster. Looks its own picture up, and draws a title card if there isn't one. */
export function Poster({
  film,
  meta: known,
  // A touch under the real 31vw, so 3x phones take the 342px file and not one twice the weight.
  sizes = "(min-width: 768px) 180px, 26vw",
  eager = false,
  titled = true,
  className = "",
}: {
  film: FilmRef;
  meta?: FilmMeta | null;
  sizes?: string;
  eager?: boolean;
  /** Whether the title card names the film. Off where the name is written over it. */
  titled?: boolean;
  className?: string;
}) {
  const meta = useMeta(film, known);
  const [failed, setFailed] = useState(false);
  const [box, near] = useNear(eager);
  const path = failed ? null : meta?.poster;
  return (
    <div ref={box} className={`relative aspect-[2/3] overflow-hidden rounded-md bg-velvet-800 ${className}`}>
      {path && !near ? null : path ? (
        // TMDB already serves these at set sizes from a CDN, so an image proxy
        // would only add a hop.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterSrc(path)}
          srcSet={`${posterSrc(path, "w185")} 185w, ${posterSrc(path, "w342")} 342w, ${posterSrc(path, "w500")} 500w`}
          sizes={sizes}
          width={342}
          height={513}
          alt=""
          // In step with the first-paint copy it takes over from, so it never blinks.
          decoding={eager ? "sync" : "async"}
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : meta === undefined && !failed ? (
        <div className="skeleton h-full w-full" />
      ) : !titled ? null : (
        <div className="flex h-full flex-col justify-between bg-screen p-[9%] text-ticket-ink">
          <span className="line-clamp-5 break-words pb-[0.15em] font-display text-[clamp(1.1rem,15cqw,2.4rem)] leading-[0.95]">{film.title}</span>
          <span className="text-xs font-medium">{film.year}</span>
        </div>
      )}
    </div>
  );
}

/** A tappable poster with its title below. Opens the film's page. */
export function PosterCard({
  film,
  meta,
  note,
  status = false,
  sizes,
  eager,
}: {
  film: FilmRef;
  meta?: FilmMeta | null;
  note?: React.ReactNode;
  /** Mark films already seen or on the watchlist. */
  status?: boolean;
  sizes?: string;
  eager?: boolean;
}) {
  const { open } = useFilmSheet();
  const { index } = useLibrary();
  const known = status ? findFilm(index, { ...film, meta }) : undefined;
  return (
    <button type="button" onClick={() => open(film, meta)} className="group flex w-full flex-col justify-start text-left" style={{ containerType: "inline-size" }}>
      <div className="relative w-full transition-transform duration-200 group-active:scale-[0.97] md:group-hover:-translate-y-1">
        <Poster film={film} meta={meta} sizes={sizes} eager={eager} />
        {known && (known.seen || known.watchlist) && (
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-velvet-950/90 px-1.5 py-1 text-xs font-medium">
            {known.seen ? <Eye className="h-3.5 w-3.5" aria-hidden /> : <Bookmark className="h-3.5 w-3.5" aria-hidden />}
            {known.seen ? "Seen" : "Listed"}
          </span>
        )}
      </div>
      <span className="mt-2 line-clamp-2 text-sm font-medium leading-tight">{film.title}</span>
      <span className="mt-0.5 block text-xs text-dust">{note ?? film.year ?? "Year unknown"}</span>
    </button>
  );
}

export function PosterGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-4 sm:gap-x-4 md:grid-cols-5 lg:grid-cols-6 lg:gap-y-7">{children}</div>
  );
}

export function PosterSkeletons({ count = 6 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} aria-hidden>
      <div className="skeleton aspect-[2/3] rounded-md" />
      <div className="skeleton mt-2 h-4 w-4/5 rounded" />
    </div>
  ));
}

