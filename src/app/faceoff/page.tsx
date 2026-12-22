import type { Metadata } from "next";

import { FinalCut } from "@/components/games/FinalCut";

export const metadata: Metadata = { title: "Final Cut" };

export default function Page() {
  return <FinalCut />;
}
