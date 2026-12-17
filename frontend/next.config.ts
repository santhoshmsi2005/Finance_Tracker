import type { NextConfig } from "next";

const backendOrigin =
  process.env.BACKEND_API_URL?.replace(/\/$/, "") || "http://localhost:3001";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
