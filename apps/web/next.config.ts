import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@daily-drilling-report/constants",
    "@daily-drilling-report/validations",
  ],
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
