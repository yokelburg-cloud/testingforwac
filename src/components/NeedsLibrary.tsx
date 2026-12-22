"use client";

import Link from "next/link";

import { Empty } from "@/components/ui";
import { useLibrary } from "@/lib/library";

/** Holds a page back until there are films to work with. */
export function NeedsLibrary({
  title,
  above,
  lede,
  className = "",
  children,
}: {
  title: string;
  /** Tabs or a back link, shown from the first paint so the heading doesn't move when the films arrive. */
  above?: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const { status, startWithSample } = useLibrary();
  if (status === "ready") return children;
  if (status === "loading") {
    return (
      <div className={`page ${className}`}>
        {above}
        <h1 className="h1">{title}</h1>
        {lede}
        <div className="skeleton mt-8 h-72 rounded-lg" aria-hidden />
      </div>
    );
  }
  return (
    <div className={`page ${className}`}>
      {above}
      <h1 className="h1 mb-8">{title}</h1>
      <Empty title="This needs some films first">
        <p>Bring your Letterboxd library in, or have a look around with a sample one.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link href="/setup" className="btn-ticket">
            Bring my films
          </Link>
          <button type="button" className="btn-text" onClick={() => void startWithSample()}>
            Use the sample library
          </button>
        </div>
      </Empty>
    </div>
  );
}
