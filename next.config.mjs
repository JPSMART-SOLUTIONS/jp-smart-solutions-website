/** @type {import('next').NextConfig} */

// Content-Security-Policy notes:
// - script-src keeps 'unsafe-inline' because Next.js emits inline RSC/bootstrap
//   scripts and this static site has no nonce middleware. Removing it would
//   break hydration. Add nonce-based CSP via middleware before dropping it.
// - img-src allows the two real image hosts used by the site
//   (images.unsplash.com and the JP Supabase storage host for logo/favicon/
//   project images). No external fonts or analytics are loaded: layout uses
//   system fonts (Arial/Helvetica) and no analytics script is present.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://wloxgtyqwktyksgqiitu.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://wloxgtyqwktyksgqiitu.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig = {
  images: { unoptimized: true },
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};
export default nextConfig;
