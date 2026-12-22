import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HTTPS only. Browsers ignore this header over plain http. includeSubDomains and preload are deliberately omitted until the domain setup is confirmed, because they are hard to reverse.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // In-process PostgreSQL for development and tests only. It must load from node_modules, not the bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  reactStrictMode: true,
  experimental: {
    // CSV import uploads up to 1 MB of text plus form fields; the default server-action limit is 1 MB.
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    // Account pages and authentication responses must never be stored by a browser or shared cache.
    const privateHeaders = [{ key: "Cache-Control", value: "private, no-store, max-age=0" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/dashboard/:path*", headers: privateHeaders },
      { source: "/sign-in", headers: privateHeaders },
      { source: "/sign-up", headers: privateHeaders },
      { source: "/verify-email", headers: privateHeaders },
      { source: "/forgot-password", headers: privateHeaders },
      { source: "/reset-password", headers: privateHeaders },
    ];
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
