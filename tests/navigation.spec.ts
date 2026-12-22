import { test, expect } from "@playwright/test";
test("Mobile discovery, comparison and persisted settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/");
  await page.locator(".bottom button").first().click();
  await page.locator(".drawer > div a").nth(4).click();
  await page.getByText("All Fashion", { exact: true }).click();
  await expect(page).toHaveURL(/c\/fashion/);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.locator("dialog").getByText("Express delivery").click();
  await expect(page).toHaveURL(/express=yes/);
  await page.getByRole("button", { name: /Show .* results/ }).click();
  await page.locator(".gridProducts article a").first().click();
  await page.locator(".buybox .save").click();
  await page.locator(".buybox").getByText("Compare", { exact: true }).click();
  await page.locator(".tray a").click();
  await expect(page.locator("table")).toBeVisible();
  await page.reload();
  await expect(page.locator("table")).toBeVisible();
  await page.getByLabel("Wishlist").click();
  await expect(page.locator("dialog a").first()).toBeVisible();
});
test("Tablet seller, brand, search empty and help", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 960 });
  await page.goto("/official-stores");
  await page.locator(".tiles a").first().click();
  await expect(page.locator("h1").first()).toContainText("Official Store");
  await page.locator(".rail article a").first().click();
  await page.locator(".buybox a").first().click();
  await expect(page).toHaveURL(/brand/);
  await page.goto("/search?q=zzzzzzzz");
  await expect(page.getByText("No matching products")).toBeVisible();
  await page.goto("/help/delivery");
  await expect(page.locator("details[open]")).toContainText("Lagos");
});
