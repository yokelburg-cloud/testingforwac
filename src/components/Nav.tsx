"use client";

import { ChartColumn, Clapperboard, Dices, Ticket, UserRound } from "lucide-react";
import { usePathname } from "next/navigation";

import { IntentLink } from "@/components/IntentLink";
import { useLibrary } from "@/lib/library";
import { APP_NAME } from "@/lib/site";

const TABS = [
  { href: "/", label: "Tonight", icon: Ticket, also: ["/tonight"] },
  {
    href: "/play",
    label: "Games",
    icon: Dices,
    also: ["/faceoff", "/veto", "/wheel", "/slots", "/match", "/double", "/coin", "/gauntlet"],
  },
  { href: "/coming", label: "Cinemas", icon: Clapperboard, also: ["/people"] },
  { href: "/stats", label: "Stats", icon: ChartColumn, also: ["/wrapped"] },
  { href: "/profile", label: "You", icon: UserRound, also: ["/compare", "/setup"] },
];

function Logo() {
  return (
    <IntentLink href="/" className="flex min-h-11 shrink-0 items-center gap-2.5" aria-label={`${APP_NAME}, home`}>
      <svg viewBox="0 0 92 48" className="h-6 w-auto -rotate-6" aria-hidden>
        <path fill="#ffb9c4" d="M0 0h92v14a10 10 0 0 0 0 20v14H0V34a10 10 0 0 0 0-20z" />
        <path stroke="#7d0f22" strokeWidth="4" strokeDasharray="6 6" d="M64 2v44" />
        <path fill="#7d0f22" d="M26 10v28l24-14z" />
      </svg>
      <span className="font-display text-[1.625rem] leading-none">{APP_NAME}</span>
    </IntentLink>
  );
}

export function Nav() {
  const path = usePathname();
  const { profile, status } = useLibrary();
  const active = (t: (typeof TABS)[number]) => path === t.href || t.also.some((a) => path.startsWith(a));

  return (
    <>
      <header className="relative z-20 bg-velvet-950 md:sticky md:top-0 [@media(display-mode:standalone)]:sticky [@media(display-mode:standalone)]:top-0">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between px-[max(1rem,env(safe-area-inset-left))] sm:px-[max(1.5rem,env(safe-area-inset-left))] md:h-16">
          <Logo />
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            {TABS.map((t) => (
              <IntentLink
                key={t.href}
                href={t.href}
                aria-current={active(t) ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-md px-3 font-medium transition-colors lg:px-4 ${
                  active(t) ? "bg-velvet-700 text-screen" : "text-dust hover:text-screen"
                }`}
              >
                {t.href === "/profile" && status === "ready" && profile?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar} alt="" width={24} height={24} className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <t.icon className="h-[1.125rem] w-[1.125rem]" aria-hidden />
                )}
                {t.label}
              </IntentLink>
            ))}
          </nav>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-velvet-700 bg-velvet-950 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((t) => (
            <li key={t.href}>
              <IntentLink
                href={t.href}
                aria-current={active(t) ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  active(t) ? "text-ticket" : "text-dust"
                }`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active(t) ? "bg-velvet-700" : ""}`}>
                  <t.icon className="h-5 w-5" aria-hidden />
                </span>
                {t.label}
              </IntentLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
