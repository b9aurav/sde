import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["pdfkit", "ws"],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
