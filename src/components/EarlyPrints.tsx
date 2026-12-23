"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Wheel } from "@/components/games/Wheel";
import { Profile } from "@/components/Profile";
import { Stats } from "@/components/Stats";
import { DEAL_KEY, savePrint, type EarlyPath } from "@/lib/early";
import { PrintPath } from "@/lib/printPath";

const PAGES = { "/stats": Stats, "/profile": Profile, "/wheel": Wheel };

/** Draws one page into a document nobody sees, where pictures don't download, and keeps the markup. */
export default function EarlyPrints({ path, onDone }: { path: EarlyPath; onDone: () => void }) {
  const [host] = useState(() => {
    // The reel is dealt afresh each time, so the next visit gets new films.
    if (path === "/wheel") localStorage.removeItem(DEAL_KEY);
    return document.implementation.createHTMLDocument("").createElement("div");
  });
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => {
      const ready = host.querySelector("h1") && !host.querySelector(".skeleton");
      savePrint(path, ready ? host.innerHTML : null);
      done.current();
    }, 500);
    return () => clearTimeout(t);
  }, [host, path]);
  const Page = PAGES[path];
  return createPortal(
    <PrintPath.Provider value={path}>
      <Page />
    </PrintPath.Provider>,
    host
  );
}
