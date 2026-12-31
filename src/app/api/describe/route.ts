import { NextResponse } from "next/server";

import { parseDescription } from "@/lib/describe";
import { searchDescription } from "@/lib/describeSearch";
import { rateLimit } from "@/lib/rateLimit";
import { describeRequestSchema } from "@/lib/schemas";
import { tmdbKey } from "@/lib/tmdb";

/** POST /api/describe: find films from a sentence. Rules, not a language model. */
export async function POST(request: Request) {
  const limited = rateLimit(request, "browse");
  if (limited) return limited;
  const body = describeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0].message }, { status: 400 });
  if (!tmdbKey()) return NextResponse.json({ error: "Film search isn't set up on this site yet." }, { status: 503 });
  const genres = new Map(Object.entries(body.data.affinity).map(([g, d]) => [Number(g), d]));
  const found = await searchDescription(parseDescription(body.data.text), { average: null, genres, decades: new Map() });
  if (!found) return NextResponse.json({ error: "TMDB didn't answer. Try again in a minute." }, { status: 502 });
  return NextResponse.json(found);
}
