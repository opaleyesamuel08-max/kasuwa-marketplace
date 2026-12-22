import { site } from "@/api/indexing";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: site + "/sitemap.xml",
  };
}
