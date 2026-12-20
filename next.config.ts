import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (Partial Prerendering) is not enabled: the nonce-based
  // Content Security Policy planned for WP6 requires dynamic rendering.
  // See docs/adr/0013-versionen-und-reihenfolge.md.
  poweredByHeader: false,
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
