"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Tabs({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="mb-6 flex w-fit rounded-lg bg-velvet-900 p-1">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={path === t.href ? "page" : undefined}
          className={`flex min-h-11 items-center rounded-md px-4 font-medium transition-colors ${path === t.href ? "bg-ticket text-ticket-ink" : "text-dust hover:text-screen"}`}
        >
          {t.label}
        </Link>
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
