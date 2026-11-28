import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const nextConfig: NextConfig = {
  // Off: nearly every screen is per-user/role-filtered data (chat, schedule,
  // announcements, tasks), so there's nothing here that benefits from static
  // caching, and cacheComponents forces every dynamic read into a Suspense
  // boundary for no payoff.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist(nextConfig);
