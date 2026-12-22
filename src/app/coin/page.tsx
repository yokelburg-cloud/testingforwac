import type { Metadata } from "next";

import { Coin } from "@/components/games/Coin";

export const metadata: Metadata = { title: "Coin Flip" };

export default function Page() {
  return <Coin />;
}
