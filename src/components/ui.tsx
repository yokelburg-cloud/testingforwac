"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="scroll-row -mx-4 scroll-px-4 px-4 !gap-0 sm:mx-0 sm:scroll-px-0 sm:px-0">
      <div className="flex rounded-lg bg-velvet-900 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-11 whitespace-nowrap rounded-md px-4 text-base font-medium transition-colors ${
              value === o.value ? "bg-ticket text-ticket-ink" : "text-dust hover:text-screen"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ErrorNote({ children, onRetry }: { children: React.ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md bg-velvet-800 px-4 py-3 text-base">
      <CircleAlert className="h-5 w-5 shrink-0 text-ticket" aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
      {onRetry && (
        <button type="button" className="btn-text" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/** Scrolls an answer into view as it appears. On a phone it can land behind the tabs. */
export function Shown({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // In braces, because newer browsers return a promise here and React would take it for a clean-up.
    box.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div ref={box} className="mt-4 scroll-mb-28 scroll-mt-20">
      {children}
    </div>
  );
}

/** Asks in the page. On an iPhone, confirm() can answer no by itself once you've gone back a page. */
export function AskFirst({ text, onYes, onNo }: { text: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alert" className="rounded-md bg-velvet-800 px-4 py-3">
      <p>{text}</p>
      <div className="mt-1 flex flex-wrap gap-x-6">
        <button type="button" className="btn-text" onClick={onYes}>
          Yes, replace them
        </button>
        <button type="button" className="btn-text" onClick={onNo}>
          Keep what I have
        </button>
      </div>
    </div>
  );
}

/** A button for things that can't be undone: it wants a second tap. It backs down by itself, as Safari doesn't notice a tap elsewhere. */
export function AskTwice({ sure, onYes, children }: { sure: string; onYes: () => void; children: React.ReactNode }) {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const t = asked ? setTimeout(() => setAsked(false), 6000) : undefined;
    return () => clearTimeout(t);
  }, [asked]);
  return (
    <button
      type="button"
      className="btn-text"
      onClick={() => {
        if (asked) onYes();
        setAsked(!asked);
      }}
      onBlur={() => setAsked(false)}
    >
      {asked ? sure : children}
    </button>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
      {label}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel max-w-2xl">
      <h2 className="h2">{title}</h2>
      <div className="mt-3 space-y-4 text-dust">{children}</div>
    </div>
  );
}

export function PageHead({ title, children, aside }: { title: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="h1">{title}</h1>
        {children && <p className="lede mt-3">{children}</p>}
      </div>
      {aside}
    </div>
  );
}
