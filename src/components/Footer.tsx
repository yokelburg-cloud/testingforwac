import { IntentLink } from "@/components/IntentLink";
import { APP_NAME } from "@/lib/site";

/** The credits our data sources ask for, plus how the app treats your data. */
export function Footer() {
  return (
    <footer className="border-t border-velvet-800 pb-28 pt-8 text-sm text-dust md:pb-10">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 sm:px-6 md:flex-row md:items-start md:justify-between md:gap-12">
        <div className="max-w-[46rem] space-y-2">
          <p>
            {APP_NAME} is an independent project. It isn&apos;t made by, endorsed by or connected to Letterboxd.
          </p>
          <p>
            Film details and pictures come from TMDB. This application uses TMDB and the TMDB APIs but is not endorsed,
            certified, or otherwise approved by TMDB. Where-to-watch listings come from JustWatch.
          </p>
        </div>
        <div className="flex items-center gap-6">
          <IntentLink href="/about" className="btn-text whitespace-nowrap text-sm">
            About and privacy
          </IntentLink>
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" aria-label="TMDB" className="flex min-h-11 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width={133} height={57} className="h-5 w-auto" loading="lazy" />
          </a>
        </div>
      </div>
    </footer>
  );
}
