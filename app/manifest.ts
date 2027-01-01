import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GritGrid Company Dashboard",
    short_name: "GritGrid",
    description:
      "GritGrid Technologies company operations dashboard — workforce, attendance, customer conversations, delivery, automation and governance in one workspace.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0E0B15",
    theme_color: "#0E0B15",
    categories: ["business", "productivity"],
    icons: [
      { src: "/brand/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/brand/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/brand/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
