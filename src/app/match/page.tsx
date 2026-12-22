import type { Metadata } from "next";

import { Match } from "@/components/games/Match";

export const metadata: Metadata = { title: "Movie Match" };

export default function Page() {
  return <Match />;
}
