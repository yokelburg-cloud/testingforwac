import type { Metadata } from "next";

import { Gauntlet } from "@/components/games/Gauntlet";

export const metadata: Metadata = { title: "The Gauntlet" };

export default function Page() {
  return <Gauntlet />;
}
