import { siteOrigin } from "@/api/indexing";
export default async function robots() {
  const site = await siteOrigin();
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: site + "/sitemap.xml",
  };
}
