import { index, siteOrigin } from "@/api/indexing";
import { slug } from "@/lib/format";
export default async function sitemap() {
  const site = await siteOrigin();
  return [
    "/",
    "/deals",
    "/flash-sales",
    "/sell",
    "/official-stores",
    "/help",
    "/about",
    ...index.products.map((p) => "/p/" + p.slug),
    ...index.categories.flatMap((c) => [
      "/c/" + c.slug,
      ...c.subs.map((s) => "/c/" + c.slug + "/" + slug(s)),
    ]),
    ...index.sellers.map((s) => "/store/" + s.slug),
    ...index.brands.map((b) => "/brand/" + slug(b)),
  ].map((path) => ({ url: site + path }));
}
