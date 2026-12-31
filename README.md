# Film at Last

Bring your Letterboxd watchlist. Leave with one film to watch tonight.

There is no account and no database. Your library is read in the browser from the official
Letterboxd export and stays on your device.

## What it does

- **Tonight:** one film picked from your watchlist, with a reason. Change the mood, era, length or
  language, or say when you need to be finished by. You can also describe what you fancy in words.
- **Games:** Final Cut, Veto Draft, Coin Flip, Movie Match, Spin the Wheel, Lucky Slots,
  Double Feature and The Gauntlet.
- **Cinemas:** what's coming out and when, plus how much of a director's or actor's work you've seen.
- **Stats:** your habits in charts (each with a table view) and a year in review.
- **You:** badges, friends, films that suit everyone watching, backup and restore.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then add your TMDB key
npm run dev                  # http://localhost:3000
```

`npm run typecheck` checks the types. `npm run build` makes the production version.

## Settings

| Variable | Notes |
| --- | --- |
| `TMDB_API_KEY` | Server only. Free from [TMDB](https://www.themoviedb.org/settings/api). |

The Supabase and Gemini variables from earlier versions are no longer used.

## How it fits together

- Every page is built ahead of time and served as a static file, apart from
  Cinemas, which is rebuilt with fresh listings every six hours.
- `src/lib/hero.ts` puts today's film in the very first paint, before the app's code has loaded.
- `src/lib/early.ts` does the same for Stats, You and Spin the Wheel: their first screens are drawn
  ahead of time and kept on the device. They're redrawn when the library or the design changes.
- `src/lib/near.ts` holds posters back until they're about to be seen, and tabs fetch their page
  when you reach for them.
- `src/lib/library.tsx` holds the library, saved in the browser's IndexedDB.
- `src/lib/import.ts` reads the export ZIP in the browser. The file is never uploaded.
- `src/lib/match.ts` decides which TMDB entry a film from Letterboxd is. Letterboxd has some series among its
  films. TMDB numbers those separately, so here they have numbers below zero.
- `src/app/api/*` are small, rate-limited routes that look things up on TMDB and read public
  Letterboxd feeds. They save nothing about the visitor. The limits count requests from each internet
  address, in memory only.
- `src/lib/site.ts` holds the app's name and its phone label. To rename the app, change those two and
  the heading above. The hidden `letterboxd-night` markers in `store.ts` and `library.tsx`, and the saved
  items that start `ln-`, must stay as they are, or people lose their libraries and backups.

## Limits worth knowing

- A public Letterboxd username gives only that person's latest diary entries, and no watchlist.
  The full picture needs the export ZIP.
- Libraries don't sync between devices. Save a backup on the You page and open it on the other one.
- On an iPhone, the app on the Home Screen keeps its own library, separate from Safari's. Safari can clear
  a site that hasn't been opened for a while, and the Home Screen app is safe from that.

## Credits and terms

- Film details and pictures come from TMDB. This application uses TMDB and the TMDB APIs but is not
  endorsed, certified, or otherwise approved by TMDB. The free key is for non-commercial use.
- Where-to-watch listings come from JustWatch, by way of TMDB.
- This is an independent project. It isn't made by, endorsed by or connected to Letterboxd.
- Fonts: League Gothic and Instrument Sans, both SIL Open Font License.
- Icons: Lucide (ISC). Confetti: canvas-confetti (ISC). ZIP reading: JSZip (used under MIT). The licence
  texts are in `public/licences.txt`.
- Trailers are embedded with YouTube API Services, so YouTube's terms apply to them. Keep anything from
  covering the player.
