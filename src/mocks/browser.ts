import { http, HttpResponse, delay } from "msw";
import { setupWorker } from "msw/browser";
import { seed, reviews } from "./db";
import { slug } from "@/lib/format";
const db = seed();
const worker = setupWorker(
  http.get("/mock/products", async () => {
    await delay(200 + Math.random() * 400);
    if (localStorage.getItem("simulate") && Math.random() < 0.02)
      return HttpResponse.error();
    return HttpResponse.json(db);
  }),
  http.get("/mock/reviews/:id", ({ params }) => {
    const product = db.products.find((p) => p.id === params.id);
    return HttpResponse.json(product ? reviews(product) : []);
  }),
  http.get("/mock/search/suggest", ({ request }) => {
    const q = slug(new URL(request.url).searchParams.get("q") || "");
    return HttpResponse.json(
      db.products.filter((p) => p.slug.includes(q)).slice(0, 4),
    );
  }),
);
export const start = () =>
  worker.start({ onUnhandledRequest: "bypass", quiet: true });
