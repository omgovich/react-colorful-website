import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets the dev server be opened through bb connect shares (https://<handle>--<port>.getbb.app)
  allowedDevOrigins: ["**.getbb.app"],
};

export default nextConfig;
