import type { NextConfig } from "next";
import { trendsConfig } from "./src/config";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite loads its WebAssembly and data files from its own package folder, so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // TRD-12: the Figures page sends both data files in one Server Action.
  experimental: {
    serverActions: { bodySizeLimit: trendsConfig.upload.serverActionBodyLimit },
  },
  async redirects() {
    return [
      // The Job market page became part of the Best platforms page on 23 November 2026. Permanent (308),
      // so saved links and search results move with it.
      { source: "/market", destination: "/platforms", permanent: true },
      // The Experts page had a tab per platform on 30 November 2026 for an hour; now every platform
      // and its expert are on one page (owner's request). Temporary, as /experts/<name> may be reused.
      { source: "/experts/:platform", destination: "/experts", permanent: false },
    ];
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
