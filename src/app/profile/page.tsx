import type { Metadata } from "next";

import { Profile } from "@/components/Profile";

export const metadata: Metadata = { title: "You" };

export default function Page() {
  return <Profile />;
}
