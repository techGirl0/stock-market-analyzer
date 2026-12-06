import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep standalone output rooted at frontend/ inside Docker.
  outputFileTracingRoot: __dirname,
  // The AI chat widget (SCRUM-132) lives in the bottom-left corner, so the
  // development-only Next.js indicator moves out of its way.
  devIndicators: { position: "bottom-right" },
  // SCRUM-141: the /account page was replaced by the header account menu.
  // Old links and bookmarks land on the home page instead of a 404.
  async redirects() {
    return [{ source: "/account", destination: "/", permanent: false }];
  },
};

export default nextConfig;
