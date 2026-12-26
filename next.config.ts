import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.mangabaka.org", pathname: "/**" },
      { protocol: "https", hostname: "cdn.mangabaka.dev", pathname: "/**" },
      { protocol: "https", hostname: "images.mangabaka.dev", pathname: "/**" },
      {
        protocol: "https",
        hostname: "cdn.atsu.moe",
        pathname: "/static/posters/**",
      },
      {
        protocol: "https",
        hostname: "cdn.discordapp.com",
        pathname: "/avatars/**",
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
};

export default nextConfig;
