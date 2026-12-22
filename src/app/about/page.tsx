import type { Metadata } from "next";

import { PageHead } from "@/components/ui";
import { APP_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "About and privacy" };

export default function AboutPage() {
  return (
    <div className="page">
      <PageHead title="About and privacy">
        {APP_NAME} picks a film from your own watchlist, so you spend the evening watching rather than choosing.
      </PageHead>
      <div className="max-w-[42rem] space-y-9 leading-relaxed">
        <section className="space-y-3">
          <h2 className="h2">What happens to your films</h2>
          <p>
            Your export is opened on your device and saved in your browser. There are no accounts and no database, so nobody else can see your ratings, diary or reviews.
          </p>
          <p>Some things do leave your device, because the app needs them to work:</p>
          <ul className="list-disc space-y-1.5 pl-5 marker:text-dust">
            <li>Film titles and years go to this site&apos;s server, which looks up posters, running times and genres on TMDB.</li>
            <li>To suggest something new, up to three films you love and your average score for each genre go to the same place.</li>
            <li>If you add a username, the server reads that person&apos;s public Letterboxd diary feed.</li>
            <li>Posters load straight from TMDB. Trailers load from YouTube, and only when you press play.</li>
          </ul>
          <p>The server doesn&apos;t save any of it against you. There are no ads, no tracking and no analytics.</p>
          <p>To remove everything, open You and choose Delete my library, or clear this site&apos;s data in your browser.</p>
        </section>
        <section className="space-y-3">
          <h2 className="h2">How it chooses</h2>
          <p>
            Your ratings set the tone. If you score thrillers half a star above your average, thrillers move up. Films that have just gone on your watchlist get a nudge, so do well-reviewed ones, and there&apos;s a little luck so tomorrow&apos;s pick isn&apos;t today&apos;s. It&apos;s all simple sums that run on your device. There&apos;s no AI in it.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="h2">Credits</h2>
          <p>
            Film details and pictures come from{" "}
            <a className="text-ticket underline underline-offset-4" href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
              TMDB
            </a>
            . Where-to-watch listings come from{" "}
            <a className="text-ticket underline underline-offset-4" href="https://www.justwatch.com/uk" target="_blank" rel="noreferrer">
              JustWatch
            </a>
            . Icons are from Lucide. The lettering is League Gothic and Instrument Sans.
          </p>
          <p>{APP_NAME} is an independent project. It isn&apos;t made by, endorsed by or connected to Letterboxd.</p>
        </section>
      </div>
    </div>
  );
}
