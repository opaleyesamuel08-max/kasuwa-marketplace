import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kasuwa Marketplace",
    short_name: "Kasuwa",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F7F5",
    theme_color: "#0B6E4F",
    icons: [192, 512].map((size) => ({
      src: "/images/icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
