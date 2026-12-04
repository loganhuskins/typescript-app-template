import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `next build` prerenders every page into a static export in `out/`; no server runs it.
  output: "export",
  // The e2e dev server uses its own folder so it can run beside `pnpm dev`. Builds keep `.next`:
  // any other distDir would also move the export out of `out/`.
  distDir: process.env["NEXT_DIST_DIR"] ?? ".next",
  // `/about` exports as `/about/index.html`, which every static host serves.
  trailingSlash: true,
  // The default image loader needs a server.
  images: { unoptimized: true },
};

export default nextConfig;
