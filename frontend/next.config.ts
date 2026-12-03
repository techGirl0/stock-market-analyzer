import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // The AI chat widget (SCRUM-132) lives in the bottom-left corner, so the
  // development-only Next.js indicator moves out of its way.
  devIndicators: { position: "bottom-right" },
  // Silence the "multiple lockfiles" warning when frontend lives inside a monorepo root.
  outputFileTracingRoot: path.join(__dirname, ".."),
  async rewrites() {
    return [
      {
        // The browser always calls /api/... on the frontend's own origin; this
        // server-side rewrite proxies to the backend. BACKEND_INTERNAL_URL is
        // deliberately not NEXT_PUBLIC_: the browser must never see the
        // Docker-network hostname, which it cannot resolve.
        source: "/api/:path*",
        destination: `${process.env.BACKEND_INTERNAL_URL ?? "http://localhost:8000"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
