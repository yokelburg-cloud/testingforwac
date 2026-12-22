import type { Metadata } from "next";

import { ImportPanel } from "@/components/ImportPanel";
import { PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Bring your films" };

export default function SetupPage() {
  return (
    <div className="page">
      <PageHead title="Bring your films">
        A new export replaces the old one, and keeps anything you&apos;ve logged since.
      </PageHead>
      <ImportPanel sample />
    </div>
  );
}
