import { expect, test } from "@playwright/test";
import { seed } from "../src/mocks/db";

test("Preview routes use the deployment origin and serve the local mock catalogue", async ({
  page,
  request,
  baseURL,
}) => {
  const product = seed().products[0];
  const url = "/p/" + product.slug;
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL
        ? "https://" + process.env.VERCEL_URL
        : baseURL!);
  const expected = new URL(origin).origin;
  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    expect(await response.text()).toContain(
      expected + (path === "/robots.txt" ? "/sitemap.xml" : url),
    );
  }
  const worker = await request.get("/mockServiceWorker.js");
  expect(worker.ok()).toBeTruthy();
  expect(worker.headers()["content-type"]).toContain("javascript");
  const catalogue = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/mock/products",
  );
  const response = await page.goto(url);
  expect(response?.status()).toBe(200);
  const data = await catalogue;
  expect(data.fromServiceWorker()).toBe(true);
  expect((await data.json()).products).toHaveLength(1200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    expected + url,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    expected + product.images[0],
  );
  await expect(page.locator(".buybox")).toContainText(product.name);
  await page
    .locator(".gallery img")
    .evaluate((el) => (el as HTMLImageElement).decode());
  const missing = await request.get("/p/not-a-real-kasuwa-product");
  expect(missing.status()).toBe(404);
});
