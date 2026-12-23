import type { Metadata, Viewport } from "next";
import { Instrument_Sans, League_Gothic } from "next/font/google";

import { EarlyKeeper } from "@/components/EarlyKeeper";
import { FilmSheetProvider } from "@/components/FilmSheet";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { EARLY_PAGE_SCRIPT } from "@/lib/early";
import { EARLY_SCRIPT, HERO_KEY } from "@/lib/hero";
import { LibraryProvider } from "@/lib/library";
import { APP_DESCRIPTION, APP_LABEL, APP_NAME } from "@/lib/site";

import "./globals.css";

const display = League_Gothic({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: pick tonight's film`, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  // The words an iPhone puts under the icon.
  appleWebApp: { title: APP_LABEL },
  openGraph: {
    title: APP_NAME,
    description: APP_DESCRIPTION,
    type: "website",
    locale: "en_GB",
    images: [{ url: "/social.png", width: 1200, height: 630, alt: "What are we watching tonight? Bring your watchlist. Leave with one film." }],
  },
  twitter: { card: "summary_large_image", images: ["/social.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a0409",
};

/**
 * Runs before anything is painted. Marks iPhones and iPads, phones with little
 * height, and whether this device has a library and a ticket for tonight, so the
 * right things show first. Then it starts loading tonight's picture early. The
 * height is only read here, because Chrome on an iPhone changes it as you scroll
 * and the page would jump.
 */
const BOOT = `try{var d=document,n=navigator;if(/iP(hone|ad|od)/.test(n.userAgent)||/Mac/.test(n.userAgent)&&n.maxTouchPoints>1)d.documentElement.dataset.ios=n.standalone||matchMedia("(display-mode:standalone)").matches?"app":"tab";
if(matchMedia("(max-width:639px) and (max-height:700px)").matches)d.documentElement.dataset.short="yes";
var l=localStorage;if(l.getItem("ln-has-library")){d.documentElement.dataset.library="yes";if(l.getItem("ln-tonight"))d.documentElement.dataset.ticket="yes";${EARLY_PAGE_SCRIPT}
var h=JSON.parse(l.getItem("${HERO_KEY}")||"null");if(h&&h.day===new Date().toDateString()&&location.pathname==="/"){${EARLY_SCRIPT}}}
if(!sessionStorage.getItem("ln-curtain")){sessionStorage.setItem("ln-curtain","1");d.documentElement.dataset.curtain="yes"}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ticket focus:px-4 focus:py-3 focus:text-ticket-ink"
        >
          Skip to content
        </a>
        <LibraryProvider>
          <FilmSheetProvider>
            <Nav />
            <main id="main" tabIndex={-1} className="outline-none">
              {children}
            </main>
            <Footer />
            <EarlyKeeper />
          </FilmSheetProvider>
        </LibraryProvider>
      </body>
    </html>
  );
}
