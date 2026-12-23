"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { FilmMeta, FilmRef } from "@/lib/types";

const Sheet = dynamic(() => import("@/components/FilmSheetBody"), { ssr: false });

interface SheetValue {
  open: (film: FilmRef, meta?: FilmMeta | null) => void;
}
const Ctx = createContext<SheetValue>({ open: () => {} });
export const useFilmSheet = () => useContext(Ctx);

/** Holds the one film page that slides up over whatever you're doing. */
export function FilmSheetProvider({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState<{ film: FilmRef; meta?: FilmMeta | null } | null>(null);

  const open = useCallback((film: FilmRef, meta?: FilmMeta | null) => {
    // A history entry, so the phone's back button closes the sheet.
    if (!window.history.state?.filmSheet) window.history.pushState({ ...window.history.state, filmSheet: true }, "");
    setShown({ film, meta });
  }, []);

  useEffect(() => {
    const onPop = () => setShown(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const close = useCallback(() => {
    setShown(null);
    if (window.history.state?.filmSheet) window.history.back();
  }, []);

  // Fetch the sheet's code at the first sign of use, so it's there by the time a film is tapped.
  useEffect(() => {
    const signs = ["pointermove", "pointerdown", "scroll", "keydown"] as const;
    const stop = () => signs.forEach((s) => window.removeEventListener(s, fetchIt, true));
    const fetchIt = () => {
      stop();
      void import("@/components/FilmSheetBody");
    };
    signs.forEach((s) => window.addEventListener(s, fetchIt, { capture: true, passive: true }));
    return stop;
  }, []);

  return (
    <Ctx.Provider value={useMemo(() => ({ open }), [open])}>
      {children}
      {shown && <Sheet key={shown.film.slug} film={shown.film} known={shown.meta} onClose={close} onLeave={() => setShown(null)} />}
    </Ctx.Provider>
  );
}
