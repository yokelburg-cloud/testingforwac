import type { Metadata } from "next";

import { Double } from "@/components/games/Double";

export const metadata: Metadata = { title: "Double Feature" };

export default function Page() {
  return <Double />;
}
