import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: true,
  cacheComponents: true,
  experimental: { agentFeedback: true },
  output: "standalone",
  partialPrefetching: true,
  reactStrictMode: true,
  turbopack: {
    rules: {
      "*.css": {
        as: "*.css",
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
