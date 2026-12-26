import { readMarket } from "./market";
import { http, HttpResponse, delay } from "msw";
import { setupWorker } from "msw/browser";
import { business, storefront } from "./business";
import { reviews } from "./db";
import { searchMatch } from "@/lib/selection";

export const currentCatalogue = () => storefront(readMarket());
const worker = setupWorker(
  http.get("/mock/products", async () => {
    await delay(200 + Math.random() * 400);
    if (localStorage.getItem("simulate") && Math.random() < 0.02)
      return HttpResponse.error();
    return HttpResponse.json(currentCatalogue());
  }),
  http.get("/mock/reviews/:id", ({ params }) => {
    const product = currentCatalogue().products.find((p) => p.id === params.id);
    const db = readMarket();
    if (!product) return HttpResponse.json([]);
    const shop = business(db).shops.find((s) => s.slug === product.seller);
    const submitted = Object.entries(db.profiles).flatMap(([uid, profile]) =>
      Object.entries(profile.reviews)
        .filter(
          ([sku]) =>
            !db.hiddenReviews?.includes(uid + "/" + sku) &&
            product.variants.some((v) => v.sku === sku),
        )
        .map(([sku, r]) => ({
          ...r,
          name: "Buyer " + sku,
          photo: false,
          verified: true,
          reply: shop?.replies[uid + "/" + sku],
        })),
    );
    return HttpResponse.json([
      ...submitted,
      ...(product.custom ? [] : reviews(product)),
    ]);
  }),
  http.get("/mock/search/suggest", ({ request }) => {
    const q = new URL(request.url).searchParams.get("q") || "";
    return HttpResponse.json(
      currentCatalogue()
        .products.filter((p) => searchMatch(p, q))
        .slice(0, 4),
    );
  }),
);
export const start = () =>
  worker.start({ onUnhandledRequest: "bypass", quiet: true });
