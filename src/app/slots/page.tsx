import type { Metadata } from "next";

import { Slots } from "@/components/games/Slots";

export const metadata: Metadata = { title: "Lucky Slots" };

export default function Page() {
  return <Slots />;
}
