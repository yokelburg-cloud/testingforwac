import type { Metadata, Viewport } from "next";
import { Instrument_Sans, League_Gothic } from "next/font/google";

import { FilmSheetProvider } from "@/components/FilmSheet";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { LibraryProvider } from "@/lib/library";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/site";

import "./globals.css";

const display = League_Gothic({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: pick tonight's film`, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  openGraph: {
    title: APP_NAME,
    description: APP_DESCRIPTION,
    type: "website",
    locale: "en_GB",
    images: [{ url: "/social.png", width: 1200, height: 630, alt: `${APP_NAME}. Bring your watchlist. Leave with one film to watch tonight.` }],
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
 * Runs before anything is painted. Marks whether this device has a library, so
 * the right page shows first, and starts loading tonight's picture early.
 */
const BOOT = `try{var d=document,l=localStorage;if(l.getItem("ln-has-library")){d.documentElement.dataset.library="yes";
var h=JSON.parse(l.getItem("ln-hero")||"null");if(h&&h.day===new Date().toDateString()&&location.pathname==="/"){
var k=d.createElement("link");k.rel="preload";k.as="image";k.fetchPriority="high";var b="https://image.tmdb.org/t/p/";
k.imageSrcset=b+"w780"+h.path+" 780w, "+b+"w1280"+h.path+" 1280w";k.imageSizes="(min-width: 768px) 90vw, 60vw";d.head.appendChild(k)}}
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
          </FilmSheetProvider>
        </LibraryProvider>
      </body>
    </html>
  );
}
