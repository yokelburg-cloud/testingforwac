import Link from "next/link";

import { ImportPanel } from "@/components/ImportPanel";

/** What someone sees before this device has a library. Mostly static HTML. */
export function Welcome() {
  return (
    <>
      <section className="house">
        <div className="valance" aria-hidden />
        <div className="drape" aria-hidden />
        <div className="drape drape-right" aria-hidden />
        <div className="tab-curtain" aria-hidden />
        <div className="tab-curtain tab-curtain-right" aria-hidden />
        <div className="px-10 pb-24 pt-20 sm:px-16 md:pb-32 md:pt-28">
          <div className="still-blank mx-auto max-w-[56rem] rounded-sm px-5 py-10 text-center text-ticket-ink shadow-[0_0_90px_rgb(255_185_196/0.28)] sm:px-12 md:py-16">
            <h1 className="text-[clamp(3rem,10.5vw,7rem)] leading-[0.88]">What are we watching tonight?</h1>
            <p className="mx-auto mt-5 max-w-[30rem] text-lg leading-snug">
              Bring your Letterboxd watchlist. Leave with one film, and a reason to watch it.
            </p>
            <a href="#start" className="btn-ticket mt-7 [&::before]:bg-curtain [&]:text-white hover:[&::before]:!bg-curtain-deep">
              Pick my film
            </a>
          </div>
        </div>
        <div className="seats" aria-hidden />
      </section>

      <div id="start" className="page scroll-mt-4 !pt-10">
        <ImportPanel sample />
        <p className="mt-6 max-w-[44rem] text-dust">
          No account needed. Your export is opened on this device and stays in this browser. Film titles, your username and
          how you score each genre are sent off to look up posters, new diary entries and suggestions, but nothing is saved
          about you.{" "}
          <Link href="/about" className="font-medium text-ticket underline underline-offset-4">
            More on privacy
          </Link>
        </p>
      </div>
    </>
  );
}
