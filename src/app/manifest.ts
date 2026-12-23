import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kasuwa Marketplace",
    short_name: "Kasuwa",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F6FA",
    theme_color: "#071D49",
    icons: [192, 512].map((size) => ({
      src: "/images/icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
