import type { Metadata } from "next";

import { Wheel } from "@/components/games/Wheel";

export const metadata: Metadata = { title: "Spin the Wheel" };

export default function Page() {
  return <Wheel />;
}
