import { headers } from "next/headers";
import { seed } from "@/mocks/db";
import { image, slug } from "@/lib/format";
// Static snapshot for metadata and discovery before browser interception starts.
export const index = seed();
// Vercel supplies hostnames without a protocol. Keep preview links on their deployment.
export async function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const deployment =
    process.env.VERCEL_ENV === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      : process.env.VERCEL_URL;
  if (configured || deployment) {
    const url = new URL(configured || "https://" + deployment);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw Error("Use an HTTP(S) site origin without credentials.");
    return url.origin;
  }

  const request = await headers();
  const host = request.get("host");
  if (!host || !/^[a-z0-9.\-\[\]:]+$/i.test(host))
    throw Error("Missing site host. Configure NEXT_PUBLIC_SITE_URL.");
  const protocol =
    request.get("x-forwarded-proto") === "http" ? "http" : "https";
  return new URL(protocol + "://" + host).origin;
}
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
