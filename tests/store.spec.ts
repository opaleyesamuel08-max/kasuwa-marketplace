import { test, expect } from "@playwright/test";
test("Browse, search, filter and inspect a variant", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("body")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if ([360, 1280].includes(width))
      await page.screenshot({ path: "node_modules/home" + width + ".png" });
  }
  await page.getByLabel("Slide 2", { exact: true }).click();
  await expect(page.getByLabel("Slide 2", { exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Next slide").click();
  await expect(page.getByLabel("Slide 3", { exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const input = page.getByRole("combobox", { name: "Search products" });
  await input.fill("phone");
  await expect(page.locator(".suggest img").first()).toBeVisible();
  await input.press("Enter");
  await expect(page.locator(".gridProducts")).toBeVisible();
  await page.getByLabel("Sort by").selectOption({ index: 2 });
  await expect(page).toHaveURL(/sort=/);
  await page.getByText("Express delivery", { exact: true }).first().click();
  await expect(page).toHaveURL(/express=yes/);
  await page.locator(".categoryNav a").first().click();
  await expect(page).toHaveURL(/phones-tablets/);
  await page.locator(".gridProducts article a").first().click();
  await expect(page.locator(".buybox")).toBeVisible();
  await page.getByRole("button", { name: "256GB" }).click();
  await expect(page.locator(".buybox")).toContainText("K10001-1");
  await page.locator(".thumb").last().click();
  await expect(page.locator(".gallery img")).toHaveAttribute("src", /finish/);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator(".bottom button").first().click();
  await page
    .locator(".drawer a")
    .filter({ hasText: "Fashion" })
    .first()
    .click();
  await page.getByText("All Fashion", { exact: true }).click();
  await expect(page).toHaveURL(/c\/fashion/);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await expect(page.locator("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
