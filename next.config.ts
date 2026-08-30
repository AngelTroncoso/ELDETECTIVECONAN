import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@langchain/langgraph",
    "@langchain/core",
    "@langchain/openai",
    "openai",
  ],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Resolver abort-controller para CJS porque openai@4 lo importa como ESM
      config.resolve.alias = {
        ...config.resolve.alias,
        "abort-controller": path.resolve("node_modules/abort-controller/dist/abort-controller.js"),
        "abort-controller/polyfill": path.resolve("node_modules/abort-controller/polyfill.js"),
      };
    } else {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
