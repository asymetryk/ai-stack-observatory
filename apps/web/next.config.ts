import type { NextConfig } from "next";

const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  transpilePackages: ["@ai-stack-observatory/core", "@ai-stack-observatory/db"],
  serverExternalPackages: ["@modelcontextprotocol/server", "@modelcontextprotocol/core"],
  output: "standalone",
  experimental: { cpus: 2 },
  basePath,
  env: {
    BASE_PATH: basePath,
  },
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
