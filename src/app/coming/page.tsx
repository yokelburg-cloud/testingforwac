import type { Metadata } from "next";

import { Coming } from "@/components/Coming";
import { cinemaListings } from "@/lib/cinemas";

export const metadata: Metadata = { title: "In cinemas" };

/** The listings are built into the page and refreshed every six hours, so posters start loading straight away. */
export const revalidate = 21600;

export default async function Page() {
  return <Coming built={await cinemaListings()} />;
}
