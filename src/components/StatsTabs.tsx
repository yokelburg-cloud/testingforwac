"use client";

import { usePathname } from "next/navigation";
import { useContext } from "react";

import { IntentLink } from "@/components/IntentLink";
import { PrintPath } from "@/lib/printPath";

export function Tabs({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const here = usePathname();
  const path = useContext(PrintPath) ?? here;
  return (
    <nav aria-label={label} className="mb-6 flex w-fit rounded-lg bg-velvet-900 p-1">
      {items.map((t) => (
        <IntentLink
          key={t.href}
          href={t.href}
          aria-current={path === t.href ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-md px-4 font-medium transition-colors ${path === t.href ? "bg-ticket text-ticket-ink" : "text-dust hover:text-screen"}`}
        >
          {t.label}
        </IntentLink>
      ))}
    </nav>
  );
}

export const StatsTabs = () => (
  <Tabs
    label="Stats"
    items={[
      { href: "/stats", label: "All time" },
      { href: "/wrapped", label: "Year by year" },
    ]}
  />
);
export const CinemaTabs = () => (
  <Tabs
    label="Browse films"
    items={[
      { href: "/coming", label: "In cinemas" },
      { href: "/people", label: "Directors and actors" },
    ]}
  />
);
export const YouTabs = () => (
  <Tabs
    label="You and friends"
    items={[
      { href: "/profile", label: "You" },
      { href: "/compare", label: "Watch together" },
    ]}
  />
);
