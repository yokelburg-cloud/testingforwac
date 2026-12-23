import type { Metadata } from "next";

import { TmdbLogo } from "@/components/Footer";
import { PageHead } from "@/components/ui";
import { APP_NAME, TMDB_NOTICE } from "@/lib/site";

export const metadata: Metadata = { title: "About and privacy" };

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="text-ticket underline underline-offset-4" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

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
            <li>To suggest something new, up to three films you love and your average score for each genre go to the same place. So does what you type when you search.</li>
            <li>Your Letterboxd username, typed or found in your export, goes there too, so the server can check your public diary feed for new films. If you add a friend by username, it reads their feed too.</li>
            <li>Posters load straight from TMDB.</li>
          </ul>
          <p>
            The server keeps copies of TMDB&apos;s answers, to save asking twice, but not who asked. To stop anyone overloading it, it counts recent requests from each internet address, in memory only. The app has no ads, tracking or analytics of its own. Vercel, which hosts it, can see your device&apos;s internet address and what it asks for, as any website&apos;s host can.
          </p>
          <p>To remove everything, open You and choose Delete my library, or clear this site&apos;s data in your browser.<span className="if-ios"> Safari and the app on your Home Screen each keep their own copy, so if you&apos;ve used both, do it in both.</span></p>
        </section>
        <section className="space-y-3">
          <h2 className="h2">Trailers</h2>
          <p>
            Trailers are played with YouTube API Services, and nothing loads from YouTube until you press play. YouTube may then show its own ads and store information on your device. By playing a trailer you agree to{" "}
            <Out href="https://www.youtube.com/t/terms">YouTube&apos;s Terms of Service</Out>, and{" "}
            <Out href="https://policies.google.com/privacy">Google&apos;s Privacy Policy</Out> applies.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="h2">How it chooses</h2>
          <p>
            Your ratings set the tone. If you score thrillers half a star above your average, thrillers move up. Films that have just gone on your watchlist get a nudge, so do well-reviewed ones, and there&apos;s a little luck so tomorrow&apos;s pick isn&apos;t today&apos;s. It&apos;s all simple sums. There&apos;s no AI in it.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="h2">Credits</h2>
          <p>
            Film details and pictures come from <Out href="https://www.themoviedb.org">TMDB</Out>. {TMDB_NOTICE}
          </p>
          <TmdbLogo />
          <p>
            Where-to-watch listings come from <Out href="https://www.justwatch.com/uk">JustWatch</Out>. Icons are from Lucide. The lettering is League Gothic and Instrument Sans. The code it&apos;s built with is free and open source:{" "}
            <Out href="/licences.txt">read the licences</Out>.
          </p>
          <p>{APP_NAME} is an independent project. It isn&apos;t made by, endorsed by or connected to Letterboxd.</p>
        </section>
      </div>
    </div>
  );
}
