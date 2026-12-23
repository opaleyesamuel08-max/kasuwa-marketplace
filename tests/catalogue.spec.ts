import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { seed } from "../src/mocks/db";
import { slug, formatNaira } from "../src/lib/format";
import { galleryFor, homeRails, matchOptions } from "../src/lib/selection";
const db = seed();

test("Every department, product, SKU and gallery has a consistent source", () => {
  const { categories, products, sellers, brands } = db;
  const variants = products.flatMap((p) => p.variants);
  expect(products).toHaveLength(1200);
  expect(new Set(products.map((p) => p.family)).size).toBe(177);
  for (const key of ["name", "slug", "id", "description"] as const)
    expect(new Set(products.map((p) => p[key])).size).toBe(1200);
  expect(new Set(products.map((p) => p.brand)).size).toBe(brands.length);
  expect(new Set(products.map((p) => p.seller)).size).toBe(sellers.length);
  expect(new Set(variants.map((v) => v.sku)).size).toBe(variants.length);
  expect(
    variants.every(
      (v) => v.price > 0 && v.stock >= 0 && Number.isInteger(v.stock),
    ),
  ).toBeTruthy();
  expect(categories).toHaveLength(12);
  const paths = new Set<string>();
  for (const c of categories) {
    expect(c.slug).toBe(slug(c.name));
    for (const sub of c.subs) {
      const url = "/c/" + c.slug + "/" + slug(sub);
      expect(paths.has(url)).toBe(false);
      paths.add(url);
      expect(
        products.some(
          (p) => p.category === c.slug && p.sub === sub && p.stock > 0,
        ),
      ).toBeTruthy();
    }
  }
  expect(
    products.every(
      (p) =>
        paths.has("/c/" + p.category + "/" + slug(p.sub)) &&
        p.images[0] === p.variants[0].image &&
        p.price === p.variants[0].price,
    ),
  ).toBeTruthy();
  expect(new Set(variants.map((v) => v.image)).size).toBe(256);
  const files = new Set(variants.flatMap(galleryFor));
  expect([...files].filter((f) => !existsSync("public" + f))).toEqual([]);
  for (const history of [[], products.slice(0, 5)]) {
    const items = Object.values(homeRails(products, history)).flat();
    expect(new Set(items.map((p) => p.family)).size).toBe(items.length);
    expect(new Set(items.map((p) => p.images[0])).size).toBe(items.length);
  }
  const phone = products[0];
  expect(
    matchOptions(
      phone,
      (k) =>
        (({ Storage: "512GB", Colour: "Teal" }) as Record<string, string>)[k],
    ),
  ).toBeFalsy();
  expect(
    matchOptions(
      phone,
      (k) =>
        (({ Storage: "512GB", Colour: "Gold" }) as Record<string, string>)[k],
    ),
  ).toBeTruthy();
});
test("Fashion choices control photo, price, SKU, quantity and persisted lines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 890 });
  await page.goto("/c/fashion/t-shirts");
  const first = page
    .locator(".gridProducts article a")
    .filter({ hasText: "Crew Neck" })
    .first();
  await expect(first).toContainText("T-shirt");
  await first.click();
  const buy = page.locator(".buybox");
  const button = (name: string) =>
    buy.getByRole("button", { name, exact: true });
  const cart = page.locator("dialog");
  await expect(buy).toBeVisible();
  const oldImage = await page.locator(".gallery img").getAttribute("src");
  await button("White").click();
  await expect(page.locator(".gallery img")).not.toHaveAttribute(
    "src",
    oldImage!,
  );
  await button("M").click();
  const p = db.products.find((p) => p.sub === "T-shirts")!;
  const white = p.variants.find((v) => v.size === "M" && v.colour === "White")!;
  await expect(buy).toContainText(white.sku);
  await expect(buy).toContainText(formatNaira(white.price));
  await expect(buy).toContainText("In stock (" + white.stock + ")");
  await button("+").click();
  await button("Add to cart").click();
  await expect(cart).toContainText("2 × " + formatNaira(white.price));
  await cart.getByLabel("Close").click();
  await button("Black").click();
  await button("+").click();
  await button("+").click();
  await expect(button("+")).toBeDisabled();
  await button("Add to cart").click();
  await expect(cart.locator("article")).toHaveCount(2);
  await cart.getByLabel("Close").click();
  await button("Add to cart").click();
  await expect(page.getByRole("status")).toContainText("Only 3 available");
  await page.reload();
  await page.getByLabel("Shopping cart").click();
  await expect(cart.locator("article")).toHaveCount(2);
  await expect(cart).toContainText("2 × " + formatNaira(white.price));
  await expect(cart).toContainText("3 × ₦6,500");
  await cart.getByLabel("Remove " + white.sku).click();
  await expect(cart.locator("article")).toHaveCount(1);
});
test("Unavailable storage, variant pricing and colour are bound to a single phone", async ({
  page,
}) => {
  await page.goto("/c/phones-tablets/smartphones");
  await page.locator(".gridProducts article a").first().click();
  const buy = page.locator(".buybox");
  const button = (name: string) =>
    buy.getByRole("button", { name, exact: true });
  await expect(button("512GB")).toBeDisabled();
  await button("Gold").click();
  await button("512GB").click();
  await expect(button("Teal")).toBeDisabled();
  await expect(buy).toContainText("12GB RAM");
  await expect(buy).toContainText("K10001-5");
  await button("Add to cart").click();
  await expect(page.locator("dialog")).toContainText("512GB · Gold · 12GB");
});
