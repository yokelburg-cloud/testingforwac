"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * A link that fetches its page when you reach for it, not before. The tabs are
 * on every screen, so fetching all of them up front costs every visit.
 */
export function IntentLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const router = useRouter();
  const fetchIt = () => router.prefetch(href);
  return <Link href={href} prefetch={false} onPointerEnter={fetchIt} onTouchStart={fetchIt} onFocus={fetchIt} {...rest} />;
}
