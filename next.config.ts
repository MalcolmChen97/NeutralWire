import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
  // Story share card route reads these font files at runtime.
  outputFileTracingIncludes: {
    '/api/**': ['./src/app/api/og-image/fonts/*.ttf'],
  },
};

export default nextConfig;
