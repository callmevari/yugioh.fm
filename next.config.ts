import type { NextConfig } from "next";

const staticExport = !!process.env.STATIC_EXPORT;

const nextConfig: NextConfig = {
  // STATIC_EXPORT=1 (npm run export) writes a plain static site to out/, for S3, Cloudflare Pages and similar.
  output: staticExport ? "export" : undefined,
  // Each page becomes <route>/index.html, which static hosts serve without rewrite rules.
  trailingSlash: true,
  // Next does not support these two together with a static export.
  cacheComponents: !staticExport,
  partialPrefetching: !staticExport,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
