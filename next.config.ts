import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel expects the default ".next" output. Keep custom dirs locally to avoid
  // dev/prod artifact collisions (APP-022).
  distDir: process.env.VERCEL
    ? ".next"
    : process.env.NODE_ENV === "production"
      ? ".next-build"
      : ".next-dev",
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(process.cwd()),
};

export default nextConfig;
