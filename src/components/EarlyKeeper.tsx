"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { EARLY_PAGES, printedFor, printedToday, signPrints, type EarlyPath } from "@/lib/early";
import { useLibrary } from "@/lib/library";
import { useLookups } from "@/lib/meta";

const EarlyPrints = dynamic(() => import("@/components/EarlyPrints"), { ssr: false });

/** Redraws the saved first screens when the library, or the day, has changed. */
export function EarlyKeeper() {
  const { status, profile, films, friends } = useLibrary();
  const lookups = useLookups();
  const path = usePathname();
  /** The pages still to draw, and what the library was like when that began. */
  const [jobs, setJobs] = useState<{ pages: EarlyPath[]; library: string }>({ pages: [], library: "" });

  const library =
    status === "ready" &&
    JSON.stringify([process.env.LN_DESIGN, lookups, profile?.importedAt, profile?.syncedAt, profile?.username, profile?.avatar?.length, films.length, friends.map((f) => [f.username, f.films.length])]);

  useEffect(() => {
    if (!library) return;
    const t = setTimeout(() => {
      const here = EARLY_PAGES.find((p) => p === path);
      if (printedFor() !== library) {
        setJobs({ pages: [...EARLY_PAGES], library });
      } else if (here && (here === "/wheel" || !printedToday(here))) {
        setJobs({ pages: [here], library }); // The next reel, or a new day on the calendar.
      }
    }, 3000);
    return () => clearTimeout(t);
  }, [library, path]);

  const [page, ...rest] = jobs.pages;
  // Signed off only once they're all done, so leaving halfway means they're drawn next time.
  // If details came in meanwhile, the library isn't the one they were begun for, and they're drawn again.
  const finished = () => {
    if (rest.length === 0) signPrints(jobs.library);
    setJobs({ ...jobs, pages: rest });
  };
  return library && page ? <EarlyPrints key={page} path={page} onDone={finished} /> : null;
}
