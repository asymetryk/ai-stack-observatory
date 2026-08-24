import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ai-stack-observatory/core", "@ai-stack-observatory/db"],
  output: "standalone",
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
