"use client";

import { useState } from "react";

/** The numbers behind a chart, for anyone who'd rather read them. */
export function AsTable({ head, rows }: { head: [string, string]; rows: [string, string | number][] }) {
  return (
    <details className="group mt-4">
      <summary className="btn-text cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Show as a table</span>
        <span className="hidden group-open:inline">Hide the table</span>
      </summary>
      <div className="mt-2 max-h-72 max-w-sm overflow-y-auto rounded-md bg-velvet-800" tabIndex={0} role="region" aria-label={`${head[1]} by ${head[0].toLowerCase()}`}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={h} scope="col" className={`sticky top-0 bg-velvet-700 px-4 py-2 font-medium ${i ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-t border-velvet-700">
                <th scope="row" className="px-4 py-2 font-normal">
                  {k}
                </th>
                <td className="px-4 py-2 text-right tabular-nums">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export interface Bar {
  key: string;
  label: string;
  value: number;
  /** What the tooltip says. */
  tip: string;
}

/** Upright bars, one hue, with the peak labelled and the rest on hover. */
export function Bars({ bars, height = 168, label }: { bars: Bar[]; height?: number; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const peak = bars.findIndex((b) => b.value === max);
  return (
    <figure aria-label={label} className="m-0" onPointerLeave={() => setActive(null)}>
      <div className="flex border-b border-velvet-500" style={{ height: height + 26 }}>
        {bars.map((b, i) => (
          <button
            key={b.key}
            type="button"
            tabIndex={-1}
            aria-hidden
            onPointerEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            className="group flex h-full min-w-0 flex-1 cursor-default flex-col items-center justify-end"
          >
            {(active === null ? i === peak : i === active) && b.value > 0 && <span className="mb-1 text-sm font-semibold tabular-nums">{b.value}</span>}
            <span
              className={`w-[min(28px,72%)] rounded-t transition-colors ${active === i ? "bg-screen" : "bg-ticket-deep"}`}
              style={{ height: b.value ? Math.max(3, (b.value / max) * height) : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="flex pt-2" aria-hidden>
        {bars.map((b) => (
          <span key={b.key} className="min-w-0 flex-1 text-center text-xs text-dust">
            {b.label}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 min-h-6 text-sm text-dust" aria-hidden>
        {active !== null ? bars[active].tip : ""}
      </figcaption>
    </figure>
  );
}
