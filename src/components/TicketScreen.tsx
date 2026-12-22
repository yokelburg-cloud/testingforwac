"use client";

import { Check, ExternalLink, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Auditorium } from "@/components/Auditorium";
import { useFilmSheet } from "@/components/FilmSheet";
import { minutes } from "@/lib/filters";
import { useMeta } from "@/lib/meta";
import { shareText } from "@/lib/share";
import { setTonight, useTonight } from "@/lib/tonight";
import { letterboxdUrl, STREMIO_SEARCH_URL } from "@/lib/types";

const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The film you chose, as an admission ticket. */
export function TicketScreen() {
  const film = useTonight();
  const router = useRouter();
  const { open } = useFilmSheet();
  const meta = useMeta(film, film?.meta);
  const [shared, setShared] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  if (!film) {
    return (
      <Auditorium>
        <div className={ready ? "" : "invisible"}>
          <h1 className="text-[clamp(3rem,9vw,6rem)] leading-[0.92]">No ticket yet</h1>
          <p className="mt-3 max-w-[30rem] text-dust">Pick a film and choose Watch this. Your ticket will be waiting here.</p>
          <Link href="/" className="btn-ticket mt-6">
            Find a film
          </Link>
        </div>
      </Auditorium>
    );
  }

  const ends = meta?.runtime ? film.startedAt + meta.runtime * 60_000 : null;
  const share = async () => {
    const text = `Tonight: ${film.title}${film.year ? ` (${film.year})` : ""}, ${clock(film.startedAt)}${ends ? ` to ${clock(ends)}` : ""}.`;
    if ((await shareText(text, letterboxdUrl(film.title, film.uri, meta?.id))) === "copied") {
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    }
  };

  return (
    <Auditorium still={meta?.backdrop} loading={meta === undefined}>
      <div className="ticket mx-auto max-w-[44rem] md:flex">
        <div className="min-w-0 flex-1 p-6 sm:p-8">
          <p className="font-medium">Tonight&apos;s film</p>
          <h1 className={`mt-1 leading-[0.9] ${film.title.length > 24 ? "text-[clamp(2.5rem,8vw,4rem)]" : "text-[clamp(3.25rem,11vw,5.5rem)]"}`}>{film.title}</h1>
          <p className="mt-2 font-medium">
            {[film.year, meta?.runtime ? minutes(meta.runtime) : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex gap-10 border-t-2 border-dashed border-ticket-ink/40 p-6 sm:p-8 md:w-48 md:flex-col md:justify-center md:gap-5 md:border-l-2 md:border-t-0">
          <label className="block">
            <span className="block text-sm font-medium">Starts</span>
            <input
              type="time"
              value={clock(film.startedAt)}
              onChange={(e) => {
                if (!e.target.value) return;
                const [h, m] = e.target.value.split(":").map(Number);
                const start = new Date(film.startedAt);
                start.setHours(h, m, 0, 0);
                setTonight({ ...film, startedAt: start.getTime() });
              }}
              className="time-field -ml-1 h-11 rounded bg-transparent px-1 font-display text-[2.5rem] leading-none outline-ticket-ink"
            />
          </label>
          {ends && (
            <div>
              <span className="block text-sm font-medium">Ends</span>
              <span className="flex h-11 items-center font-display text-[2.5rem] leading-none">{clock(ends)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-7 flex max-w-[44rem] flex-wrap items-center gap-x-6 gap-y-2">
        <a className="btn-text" href={letterboxdUrl(film.title, film.uri, meta?.id)} target="_blank" rel="noreferrer">
          Log it on Letterboxd <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
        <a className="btn-text" href={STREMIO_SEARCH_URL(film.title)} target="_blank" rel="noreferrer">
          Find on Stremio <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
        <button type="button" className="btn-text" onClick={() => open(film, meta)}>
          Where to watch
        </button>
        <button type="button" className="btn-text" onClick={share}>
          {shared ? <Check className="h-4 w-4" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
          <span role="status">{shared ? "Copied" : "Share"}</span>
        </button>
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            setTonight(null);
            router.push("/");
          }}
        >
          Change film
        </button>
      </div>
    </Auditorium>
  );
}
