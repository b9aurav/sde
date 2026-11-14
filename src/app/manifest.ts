import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shree Dwarkadhish Enterprises - Solar Portal",
    short_name: "SDE Solar",
    description: "Official Solar Rooftop ROI Quotation and GST Tax Invoice Portal",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#0f172a",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    categories: ["business", "productivity", "utilities"],
    shortcuts: [
      {
        name: "Create Solar Quotation",
        short_name: "New Quotation",
        description: "Generate 4-page solar proposal with ROI",
        url: "/quotations/new",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Create GST Tax Invoice",
        short_name: "New Invoice",
        description: "Generate official commercial GST tax invoice",
        url: "/invoices/new",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
      {
        name: "Document Archives",
        short_name: "History",
        description: "Browse all saved quotations and invoices",
        url: "/history",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192" }],
      },
    ],
  };
}

