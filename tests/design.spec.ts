import { test, expect } from "@playwright/test";

test("Campaign and catalogue images render across storefront widths", async ({
  page,
}, info) => {
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") failures.push(m.text());
  });
  page.on("response", (r) => {
    if (r.request().resourceType() === "image" && !r.ok())
      failures.push(r.url());
  });
  await page.goto("/");
  await page.locator(".hero").waitFor();
  const pause = page.getByLabel("Pause carousel");
  if (await pause.isVisible()) await pause.click();
  for (const width of [1280, 360, 768]) {
    await page.setViewportSize({ width, height: 960 });
    await page
      .locator(".hero img")
      .first()
      .evaluate((el) => (el as HTMLImageElement).decode());
    await page.screenshot({ path: info.outputPath("hero-" + width + ".png") });
    for (let i = 0; i < 5; i++) {
      await page.getByLabel("Slide " + (i + 1), { exact: true }).click();
      const active = page.locator(".slide").nth(i);
      await expect(active).toHaveAttribute("aria-hidden", "false");
      await active
        .locator("img")
        .evaluate((el) => (el as HTMLImageElement).decode());
      expect(
        await active
          .locator("a")
          .evaluate(
            (a) =>
              a.getBoundingClientRect().bottom <=
              a.closest(".hero")!.getBoundingClientRect().bottom,
          ),
      ).toBeTruthy();
    }
    await page.getByLabel("Slide 1", { exact: true }).click();
    await page.waitForTimeout(500);
  }
  await page.locator(".rail").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("cards.png") });
  await page.goto("/c/electronics");
  await page.locator(".product a").first().click();
  await page
    .locator(".gallery img")
    .evaluate((el) => (el as HTMLImageElement).decode());
  await page.locator(".buybox .buy").first().click();
  const cart = page.getByRole("dialog");
  await expect(cart).toContainText(/SKU K\d+-\d+/);
  await expect(cart.getByRole("link", { name: "Checkout" })).toHaveAttribute(
    "href",
    "/checkout",
  );
  expect(failures).toEqual([]);
});

test("Quick view adds the chosen in-stock SKU on desktop and mobile", async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.locator(".rail .optionLink").first().click();
    const dialog = page.getByRole("dialog", { name: "Quick view" });
    await dialog.locator("select").selectOption({ index: 1 });
    await expect(dialog).toContainText("K10001-1");
    await dialog.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("dialog")).toContainText("SKU K10001-1");
  }
});
