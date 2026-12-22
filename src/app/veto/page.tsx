import type { Metadata } from "next";

import { VetoDraft } from "@/components/games/VetoDraft";

export const metadata: Metadata = { title: "Veto Draft" };

export default function Page() {
  return <VetoDraft />;
}
