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

/** @type {import('next').NextConfig} */
const nextConfig = {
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
