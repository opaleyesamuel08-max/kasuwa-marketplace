import { test, expect, type Page } from "@playwright/test";
import { seed } from "../src/mocks/db";
import { quote } from "../src/lib/pricing";
const products = seed().products;
const phone = products[0];
const product = "/p/" + phone.slug;
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
async function add(page: Page) {
  await page.goto(product);
  await page.locator(".purchase button").click();
  await expect(page.locator("dialog")).toContainText("K10001-0");
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
}
async function signIn(page: Page, id = "ada") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(id + "@demo.ng") }).click();
  await expect(page).toHaveURL(id === "ada" ? /\/account$/ : /\/seller$/);
}
async function steps(page: Page, guest: boolean) {
  await page.getByRole("link", { name: "Checkout", exact: true }).click();
  if (guest) {
    await page.getByLabel("Full name").fill("Udo Demo");
    await page
      .getByLabel("Email", { exact: true })
      .fill("shopper@example.test");
    await page.getByLabel("Phone (+234)").fill("08012345678");
    await page.getByLabel("Street address").fill("1 Example Street");
  }
  await click(page, "Continue");
  await page.getByLabel(/Pickup ·/).check();
  await page.getByLabel("Pickup station").selectOption({ index: 1 });
  await click(page, "Continue");
}
async function confirmOrder(page: Page) {
  await click(page, "Continue");
  await page.getByLabel(/I accept/).check();
  await click(page, "Place order");
}
test("Voucher minimum, cap and delivery calculations", () => {
  const line = {
    productId: phone.id,
    sku: phone.variants[0].sku,
    unitPrice: 189500,
    quantity: 1,
    options: {},
    image: "",
  };
  expect(quote([line], products, "Lagos", "Standard", "KASUWA10")).toEqual({
    subtotal: 189500,
    deliveryFee: 0,
    discount: 10000,
    total: 179500,
  });
  expect(
    quote(
      [{ ...line, unitPrice: 4000 }],
      products,
      "FCT",
      "Standard",
      "KASUWA10",
    ).discount,
  ).toBe(0);
});
test("Mobile guest checkout retries, locks submission and restores stock once", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 860 });
  await add(page);
  await click(page, "Increase quantity");
  await expect(page.locator(".cartLine")).toContainText("2 ×");
  await page.reload();
  await click(page, "Decrease quantity");
  await page.getByLabel("Voucher").fill("KASUWA10");
  await click(page, "Apply");
  await expect(page.locator(".breakdown")).toContainText("₦179,500");
  await click(page, "Remove KASUWA10 ×");
  await expect(page.locator(".breakdown")).toContainText("₦189,500");
  await steps(page, true);
  await page.getByLabel("Demo debit card").selectOption("0000");
  await confirmOrder(page);
  await expect(
    page.getByRole("heading", { name: "Demo payment failed" }),
  ).toBeVisible();
  await click(page, "Retry payment");
  await page.getByLabel("Demo debit card").selectOption("4242");
  await confirmOrder(page);
  await expect(page.getByRole("button", { name: /Processing/ })).toBeDisabled();
  await expect(
    page.getByRole("heading", { name: "Order confirmed", exact: true }),
  ).toBeVisible();
  const url = page.url();
  const ref = url.split("/").pop()!;
  const stats = () =>
    page.evaluate(() => {
      const db = JSON.parse(localStorage.getItem("kasuwa-market-v2")!);
      return [db.orders.length, db.sold["K10001-0"]];
    });
  expect(await stats()).toEqual([2, 1]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.goto(product);
  await expect(page.locator(".buybox")).toContainText("Only 2 left");
  await page.goto("/track");
  await page.getByLabel("Order number").fill(ref);
  await page.getByLabel("Phone", { exact: true }).fill("08012345678");
  await click(page, "Find order");
  await expect(page.locator(".timeline")).toContainText("Placed");
  await page.goto(url);
  await page.getByLabel("Cancellation reason").selectOption({ index: 1 });
  await page.getByLabel("Confirm cancellation").check();
  await click(page, "Cancel order");
  await expect(page.locator(".timeline")).toContainText("Cancelled");
  await page.reload();
  await expect(page.locator(".timeline")).toContainText("Cancelled");
  await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(
    0,
  );
  expect(await stats()).toEqual([2, 0]);
  await page.goto(product);
  await expect(page.locator(".buybox")).toContainText("Only 3 left");
});
test("Customer purchases persist, return and switching roles", async ({
  page,
}) => {
  await signIn(page);
  await add(page);
  await steps(page, false);
  await page.getByLabel("Transfer", { exact: true }).check();
  await confirmOrder(page);
  await expect(
    page.getByRole("heading", { name: "Order confirmed", exact: true }),
  ).toBeVisible();
  const ref = page.url().split("/").pop()!;
  await page.goto("/account/orders");
  await expect(page.getByText(new RegExp(ref))).toBeVisible();
  await page.goto("/account/returns/new/KSW-DEMO-01");
  await page.getByLabel("Reason", { exact: true }).fill("Wrong size");
  await click(page, "Submit return");
  await expect(page.getByText(/Requested/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Wrong size/)).toBeVisible();
  await signIn(page, "staff");
  await page.goto("/account/orders/" + ref);
  await expect(page.locator("main").getByText(/403 · Access denied/)).toBeVisible();
  await expect(page.locator("main")).not.toContainText(ref);
  await page.goto("/admin");
  await expect(page.locator("main").getByText(/403 · Access denied/)).toBeVisible();
});
test("Registration, OTP, login, logout and customer isolation", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("New Shopper");
  await page.getByLabel("Phone", { exact: true }).fill("08012345678");
  await page.getByLabel("Email", { exact: true }).fill("new@example.test");
  await page.getByLabel("New password").fill("demo456");
  await page.getByLabel("Accept demo terms").check();
  await click(page, "Send demo OTP");
  await page.getByLabel("Verification code").fill("123456");
  await click(page, "Verify");
  await expect(page.locator("main").getByText(/Welcome, New/)).toBeVisible();
  await click(page, "Sign out");
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/login");
  await page.getByLabel("Email or phone").fill("new@example.test");
  await page.getByLabel("Password", { exact: true }).fill("demo456");
  await click(page, "Sign in");
  await expect(page).toHaveURL(/\/account$/);
  await page.reload();
  await expect(page.locator("main").getByText(/Welcome, New/)).toBeVisible();
  await page.goto("/account/orders/KSW-DEMO-01");
  await expect(page.locator("main").getByText(/403 · Access denied/)).toBeVisible();
});

test("Saved cart lines retain their SKU and quantity across reloads", async ({ page }) => {
  await add(page);
  await click(page, "Increase quantity");
  await click(page, "Save for later");
  await page.reload();
  await click(page, "Move to cart");
  await page.getByRole("dialog").getByLabel("Close").click();
  await expect(page.locator(".cartLine")).toContainText("K10001-0");
  await expect(page.locator(".cartLine")).toContainText("2 ×");
  await click(page, "Increase quantity");
  await expect(page.getByLabel("Increase quantity")).toBeDisabled();
});

test("Password recovery requires the demo OTP and updates login", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email or phone").fill("ada@demo.ng");
  await page.getByLabel("New password").fill("demo789");
  await click(page, "Send demo OTP");
  await page.getByLabel("Verification code").fill("111111");
  await click(page, "Verify");
  await expect(page.locator("form").getByRole("alert")).toContainText("Use demo code");
  await page.getByLabel("Verification code").fill("123456");
  await click(page, "Verify");
  await expect(page).toHaveURL(/\/account$/);
  await click(page, "Sign out");
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/login");
  await page.getByLabel("Email or phone").fill("ada@demo.ng");
  await page.getByLabel("Password", { exact: true }).fill("demo789");
  await click(page, "Sign in");
  await expect(page).toHaveURL(/\/account$/);
});
