import type { NextConfig } from "next";

const tracedFiles = ["./templates/**/*", "./public/assets/**/*", "./public/fonts/**/*", "./data/**/*", "./node_modules/@sparticuz/chromium/bin/**/*"];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core", "@electric-sql/pglite", "sharp"],
  outputFileTracingIncludes: {
    "/api/render/**/*": tracedFiles,
    "/proposals/**/*": tracedFiles,
  },
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
