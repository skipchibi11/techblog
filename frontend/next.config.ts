import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // 本番用イメージに必要なファイルのみを .next/standalone に出力する
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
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
