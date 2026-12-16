import type { NextConfig } from "next";

const isGithubActions = process.env.GITHUB_ACTIONS === "true";
const repoName = "CostaAzul-Rodrigo";
const basePath = isGithubActions ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  ...(isGithubActions
    ? {
        output: "export",
        basePath,
        assetPrefix: basePath,
        trailingSlash: true,
      }
    : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_STATIC_PREVIEW: isGithubActions ? "true" : "false",
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  ...(!isGithubActions
    ? {
        async rewrites() {
          return [
            {
              source: "/api/ical/export.ics",
              destination: "/api/ical/export",
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
