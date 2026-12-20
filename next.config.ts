import type { NextConfig } from "next";

const config: NextConfig = {
  // mammoth and pg use node APIs, keep them out of the bundle
  serverExternalPackages: ["mammoth", "pg"],
};

export default config;
