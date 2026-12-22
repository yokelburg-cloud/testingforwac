import { NextResponse } from "next/server";

import { cinemaListings } from "@/lib/cinemas";
import { rateLimit } from "@/lib/rateLimit";
import { tmdbKey } from "@/lib/tmdb";

/** GET /api/upcoming: cinema listings, for when the page was built without them. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  if (!tmdbKey()) return NextResponse.json({ error: "Cinema listings aren't set up on this site yet." }, { status: 503 });
  const listings = await cinemaListings();
  if (!listings) return NextResponse.json({ error: "TMDB didn't answer. Try again in a minute." }, { status: 502 });
  return NextResponse.json(listings, {
    headers: { "Cache-Control": "public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
