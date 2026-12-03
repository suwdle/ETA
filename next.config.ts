import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    PUBLISHABLE_KEY: process.env.PUBLISHABLE_KEY ?? "",
  },
};

export default nextConfig;
