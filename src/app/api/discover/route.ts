import { NextResponse } from "next/server";

import { discover } from "@/lib/discover";
import { rateLimit } from "@/lib/rateLimit";
import { discoverRequestSchema } from "@/lib/schemas";

/** POST /api/discover: films for tonight from outside the library. */
export async function POST(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  const body = discoverRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That request didn't make sense." }, { status: 400 });
  const { filters, seeds, affinity, page } = body.data;
  const genres = new Map(Object.entries(affinity).map(([g, d]) => [Number(g), d]));
  const films = await discover(filters, seeds, { average: null, genres, decades: new Map() }, page);
  if (!films) return NextResponse.json({ error: "TMDB didn't answer. Try again in a minute." }, { status: 502 });
  return NextResponse.json({ films });
}
