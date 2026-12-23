import { readMarket, inventory } from "./market";
import { http, HttpResponse, delay } from "msw";
import { setupWorker } from "msw/browser";
import { seed, reviews } from "./db";
import { searchMatch } from "@/lib/selection";
const db = seed();
export const currentCatalogue = () => inventory(db, readMarket().sold);
const worker = setupWorker(
  http.get("/mock/products", async () => {
    await delay(200 + Math.random() * 400);
    if (localStorage.getItem("simulate") && Math.random() < 0.02)
      return HttpResponse.error();
    return HttpResponse.json(currentCatalogue());
  }),
  http.get("/mock/reviews/:id", ({ params }) => {
    const product = db.products.find((p) => p.id === params.id);
    return HttpResponse.json(product ? reviews(product) : []);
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
