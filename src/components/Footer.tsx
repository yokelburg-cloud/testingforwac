import { IntentLink } from "@/components/IntentLink";
import { APP_NAME, TMDB_NOTICE } from "@/lib/site";

/** TMDB asks for its logo and notice wherever its data is used, and in the credits. */
export function TmdbLogo() {
  return (
    <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" aria-label="TMDB" className="inline-flex min-h-11 items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" width={154} height={20} className="h-5 w-auto" loading="lazy" />
    </a>
  );
}

/** The credits our data sources ask for, plus how the app treats your data. */
export function Footer() {
  return (
    <footer className="border-t border-velvet-800 pb-28 pt-8 text-sm text-dust md:pb-10">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-[max(1rem,env(safe-area-inset-left))] sm:px-[max(1.5rem,env(safe-area-inset-left))] md:flex-row md:items-start md:justify-between md:gap-12">
        <div className="max-w-[46rem] space-y-2">
          <p>
            {APP_NAME} is an independent project. It isn&apos;t made by, endorsed by or connected to Letterboxd.
          </p>
          <p>
            Film details and pictures come from TMDB. {TMDB_NOTICE} Where-to-watch listings come from JustWatch.
          </p>
        </div>
        <div className="flex items-center gap-6">
          <IntentLink href="/about" className="btn-text whitespace-nowrap text-sm">
            About and privacy
          </IntentLink>
          <TmdbLogo />
        </div>
      </div>
    </footer>
  );
}
