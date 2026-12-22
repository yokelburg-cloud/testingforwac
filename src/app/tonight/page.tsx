import type { Metadata } from "next";

import { TicketScreen } from "@/components/TicketScreen";

export const metadata: Metadata = { title: "Tonight's ticket" };

export default function TonightPage() {
  return <TicketScreen />;
}
