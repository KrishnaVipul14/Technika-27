import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  async headers() {
    return [
      {
        // Baseline hardening for every response. The CSP only restricts
        // framing, <base>, form targets and plugins, so it cannot break the
        // site's scripts, styles, analytics or Supabase calls.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
          },
        ],
      },
      {
        // Files in /public are not content-hashed, so "immutable" would pin a
        // replaced image in browsers for a year. Cache for a week and
        // revalidate in the background instead. (/_next/static assets are
        // hashed and get Next.js's own immutable headers.)
        source: "/:path*.(woff2|webp|avif|png|jpg|jpeg|svg|mp4)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=2592000",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/home", destination: "/", statusCode: 301 },
      { source: "/contact-us", destination: "/contact", statusCode: 301 },
      { source: "/team", destination: "/members", statusCode: 301 },
      { source: "/art-craft", destination: "/events", permanent: true },
      { source: "/frame-focus", destination: "/events", permanent: true },
      // The legacy registration page handles its own redirect and drops its query string.
      {
        source: "/events/:path((?!register$).+)",
        destination: "/events",
        statusCode: 301,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ibb.co",
      },
    ],
  },
  experimental: {
    cpus: 2,
    webpackMemoryOptimizations: true,
    agentUpgrade: "security",
  },
};

export default nextConfig;
