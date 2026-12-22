import { NextResponse } from "next/server";

import { rateLimit } from "@/lib/rateLimit";
import { FeedError, fetchFeed } from "@/lib/rss";
import { usernameSchema } from "@/lib/schemas";

/** GET /api/feed?user=…: someone's public Letterboxd diary feed. */
export async function GET(request: Request) {
  const limited = rateLimit(request, "feed");
  if (limited) return limited;
  const user = usernameSchema.safeParse(new URL(request.url).searchParams.get("user") ?? "");
  if (!user.success) return NextResponse.json({ error: user.error.issues[0].message }, { status: 400 });
  try {
    return NextResponse.json(await fetchFeed(user.data));
  } catch (e) {
    const known = e instanceof FeedError;
    return NextResponse.json(
      { error: known ? e.message : "Couldn't read that feed. Try again in a minute." },
      { status: known ? e.status : 502 }
    );
  }
}
