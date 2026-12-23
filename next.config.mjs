import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Security headers. No full content policy on purpose: Next needs inline
 * scripts, and a policy with 'unsafe-inline' looks safer than it is. Framing,
 * sniffing and referrer leaks are the ones worth closing.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * A fingerprint of how the pages look. First screens saved on a device (see
 * src/lib/early.ts) are thrown away when it changes, and survive every other update.
 */
function designOf(paths) {
  const hash = createHash("sha256");
  const add = (p) => (statSync(p).isDirectory() ? readdirSync(p).sort().forEach((f) => add(join(p, f))) : hash.update(readFileSync(p, "utf8").replaceAll("\r\n", "\n")));
  paths.forEach((p) => add(join(import.meta.dirname, p)));
  return hash.digest("hex").slice(0, 10);
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { LN_DESIGN: designOf(["src/components", "src/app/globals.css", "tailwind.config.ts"]) },
  // The styles are small. In the page itself, they save a round trip before anything shows.
  experimental: { inlineCss: true },
  // JSZip's own browser file. The default one brings along stand-ins for parts of Node, at twice the size.
  turbopack: { resolveAlias: { jszip: "jszip/dist/jszip.min.js" } },
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    // Addresses from the first version.
    return [{ source: "/dashboard", destination: "/", permanent: false }, { source: "/join/:code", destination: "/compare", permanent: false }];
  },
};

export default nextConfig;
