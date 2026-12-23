import { seed } from "@/mocks/db";
import { image, slug } from "@/lib/format";
// Static snapshot for metadata and discovery before browser interception starts.
export const index = seed();
export const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export function metadataFor([area, id, sub]: string[]) {
  const p =
    area === "p" ? index.products.find((x) => x.slug === id) : undefined;
  const c =
    area === "c" ? index.categories.find((x) => x.slug === id) : undefined;
  const name =
    p?.name ||
    c?.subs.find((x) => slug(x) === sub) ||
    c?.name ||
    id?.replaceAll("-", " ") ||
    area.replaceAll("-", " ");
  return {
    p,
    c,
    name,
    photo: p?.images[0] || (c ? image(c.image) : "/images/hero-0.webp"),
  };
}
