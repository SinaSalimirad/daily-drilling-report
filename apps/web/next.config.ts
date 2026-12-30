import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      { source: "/pit-readings", destination: "/pits", permanent: true },
      { source: "/mud", destination: "/pits#mud-management", permanent: true },
    ];
  },
  async rewrites() {
    const apiUrl = "http://127.0.0.1:3001";
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
  transpilePackages: [
    "@daily-drilling-report/calc",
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
