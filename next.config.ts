import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "production" ? ".next-build" : ".next-dev",
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(process.cwd()),
};

export default nextConfig;
