import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "pdfkit"],
  },
  webpack: (config, { isServer }) => {
    // Handle canvas for pdfkit
    if (isServer) {
      config.externals = [...(config.externals || []), "canvas"];
    }
    
    // Fix for pdf-parse and other node modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };

    return config;
  },
};

export default nextConfig;

