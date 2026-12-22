import type { Metadata } from "next";

import { Stats } from "@/components/Stats";

export const metadata: Metadata = { title: "Your stats" };

export default function Page() {
  return <Stats />;
}
