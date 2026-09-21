import type { NextConfig } from "next"

const nextConfig: NextConfig = {
    images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.atsu.moe",
        pathname: "/static/posters/**",
      },
      {
        protocol: "https",
        hostname: "cdn.myanimelist.net",
        pathname: "/images/manga/**",
      },
      {
        protocol: "https",
        hostname: "s4.anilist.co",
        pathname: "**",
      },
    ],
  },
}

export default nextConfig
