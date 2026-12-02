import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // camera=(self): the signature capture step needs getUserMedia.
    value: "camera=(self), microphone=(), geolocation=(), payment=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  transpilePackages: ["@meninges/ui", "@meninges/db"],
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion"],
    // Keep the client router cache warm so back/forward and repeat navigation
    // are instant instead of refetching every RSC payload. Mutations still
    // call revalidatePath, which busts this immediately.
    staleTimes: { dynamic: 30, static: 300 },
  },
};

export default nextConfig;
