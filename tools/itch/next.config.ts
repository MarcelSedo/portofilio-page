import type { NextConfig } from "next";

// Used only by tools/itch/build.sh, which copies it into a temporary folder.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
