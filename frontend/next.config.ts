import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep standalone output rooted at frontend/ inside Docker.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
