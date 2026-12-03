import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep standalone output rooted at frontend/ inside Docker.
  outputFileTracingRoot: __dirname,
  // The AI chat widget (SCRUM-132) lives in the bottom-left corner, so the
  // development-only Next.js indicator moves out of its way.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
