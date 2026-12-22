import type { Metadata } from "next";

import { Coming } from "@/components/Coming";

export const metadata: Metadata = { title: "In cinemas" };

export default function Page() {
  return <Coming />;
}
