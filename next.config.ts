import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is generated at build time into `out/`, so it can be served
  // by any plain web server and needs no Node.js process at request time.
  output: "export",

  // Cache Components and Partial Prefetching are not supported with a static
  // export (see node_modules/next/dist/docs/app/guides/static-exports.md), so
  // they stay off while `output: "export"` is set.

  // `out/r/<slug>/index.html` rather than `out/r/<slug>.html`, which static
  // hosts serve more reliably from a folder.
  trailingSlash: true,

  images: {
    // No image optimisation server exists in a static export.
    unoptimized: true,
  },

  experimental: {
    agentFeedback: true,
  },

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
