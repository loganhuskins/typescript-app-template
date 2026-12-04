import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next build` prerenders every page into a static export in `out/`; no server runs it.
  output: "export",
  // `/about` exports as `/about/index.html`, which every static host serves.
  trailingSlash: true,
  // The default image loader needs a server.
  images: { unoptimized: true },
};

export default nextConfig;
