import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    // Some versions of Next.js have this in experimental
  },
  // Allow local network IP for external access (e.g. from smartphone on Wi-Fi)
  allowedDevOrigins: ["192.168.0.40", "localhost"],
};

export default nextConfig;
