import type { Metadata } from "next";
import { Suspense } from "react";

import { People } from "@/components/People";

export const metadata: Metadata = { title: "Directors and actors" };

export default function Page() {
  return (
    <Suspense>
      <People />
    </Suspense>
  );
}
