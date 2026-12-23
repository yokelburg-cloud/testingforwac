"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { EARLY_PAGES, printedFor, printedToday, signPrints, type EarlyPath } from "@/lib/early";
import { useLibrary } from "@/lib/library";
import { usePendingLookups } from "@/lib/meta";

const EarlyPrints = dynamic(() => import("@/components/EarlyPrints"), { ssr: false });

/** Redraws the saved first screens when the library, or the day, has changed. */
export function EarlyKeeper() {
  const { status, profile, films, friends } = useLibrary();
  const looking = usePendingLookups() > 0;
  const path = usePathname();
  const [jobs, setJobs] = useState<EarlyPath[]>([]);

  const library =
    status === "ready" &&
    JSON.stringify([process.env.LN_DESIGN, looking, profile?.importedAt, profile?.syncedAt, profile?.username, profile?.avatar?.length, films.length, friends.map((f) => [f.username, f.films.length])]);

  useEffect(() => {
    if (!library) return;
    const t = setTimeout(() => {
      const here = EARLY_PAGES.find((p) => p === path);
      if (printedFor() !== library) {
        setJobs([...EARLY_PAGES]);
      } else if (here && (here === "/wheel" || !printedToday(here))) {
        setJobs([here]); // The next reel, or a new day on the calendar.
      }
    }, 3000);
    return () => clearTimeout(t);
  }, [library, path]);

  // Signed off only once they're all done, so leaving halfway means they're drawn next time.
  const finished = () => {
    if (jobs.length === 1 && library) signPrints(library);
    setJobs(jobs.slice(1));
  };
  return library && jobs.length > 0 ? <EarlyPrints key={jobs[0]} path={jobs[0]} onDone={finished} /> : null;
}
