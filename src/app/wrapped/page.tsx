import type { Metadata } from "next";

import { Wrapped } from "@/components/Wrapped";

export const metadata: Metadata = { title: "Your year in film" };

export default function Page() {
  return <Wrapped />;
}
