import { test, expect, type Page } from "@playwright/test";
import {
  base,
  primary,
  sales,
  balances,
  storefront,
  business,
} from "../src/mocks/business";
import { newMarket, key } from "../src/mocks/market";
import { command, moderate, view } from "../src/api/merchant";
import { useShop } from "../src/stores/shop";
import { quote, available } from "../src/lib/pricing";
import type { Market } from "../src/types/market";
const second = "adireya-plus-market";
async function login(p: Page, id = "store") {
  await p.goto("/login");
  await p.getByRole("button", { name: new RegExp(id + "@demo.ng") }).click();
  await expect(p).toHaveURL(
    id === "ada" ? /\/account$/ : id === "catalog" ? /\/admin$/ : /\/seller$/,
  );
}
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const fromBrowser = (p: Page): Promise<Market> =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
function fixture(db: Market, owner: string) {
  const values = new Map<string, string>([
    [key, JSON.stringify(db)],
    ["kasuwa-shop", JSON.stringify({ state: { owner } })],
  ]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (s: string) => values.get(s),
      setItem: (s: string, v: string) => values.set(s, v),
    },
  });
  useShop.setState({ owner });
  return (): Market => JSON.parse(values.get(key)!);
}
test("Isolated shipments, restricted commands, campaign pricing, settlement and payout", () => {
  const db = newMarket(),
    o = db.orders[0],
    phone = base.products[0];
  o.lines.push({
    ...o.lines[0],
    sku: phone.variants[0].sku,
    seller: primary,
    productId: phone.id,
    unitPrice: 10000,
    name: phone.name,
  });
  o.created = Date.now();
  o.events = [{ stage: "Placed", at: o.created }];
  const staff = fixture(db, "staff");
  expect(view("staff", primary).orders[0].lines).toHaveLength(1);
  expect(() => view("staff", second)).toThrow();
  expect(() =>
    command("staff", primary, { type: "payout", amount: 1 }),
  ).toThrow();
  command("staff", primary, { type: "ship", number: o.number, from: "Placed" });
  expect(() =>
    command("staff", primary, {
      type: "ship",
      number: o.number,
      from: "Placed",
    }),
  ).toThrow();
  const current = fixture(staff(), "store");
  expect(view("store", second).orders[0].state).toBe("Placed");
  expect(view("store", primary).orders[0].state).toBe("Confirmed");
  for (const from of ["Confirmed", "Packed", "Shipped", "Out for delivery"])
    command("store", primary, { type: "ship", number: o.number, from });
  const data = current(),
    s = business(data).shops[0];
  expect(balances(sales(data, s), s).pending).toBe(9500);
  data.orders[0].shipments![primary].events.at(-1)!.at -= 8 * 86400000;
  const settled = fixture(data, "store");
  command("store", primary, { type: "payout", amount: 9500 });
  expect(() =>
    command("store", primary, { type: "payout", amount: 1 }),
  ).toThrow();
  for (const kind of ["Campaign", "Percent"] as const)
    command("store", primary, {
      type: "promo",
      promo: {
        kind,
        code: kind.toUpperCase(),
        value: 10,
        min: 0,
        start: "2025-01-01",
        end: "2099-12-31",
        product: phone.id,
        limit: 2,
        paused: false,
      },
    });
  const { products } = storefront(settled());
  const price = products[0].price;
  expect(price).toBe(Math.round(phone.price * 0.9));
  const line = { ...o.lines[1], unitPrice: price };
  expect(quote([line], products, "Lagos", "Standard", "PERCENT").discount).toBe(
    Math.round(price * 0.1),
  );
  command("store", primary, {
    type: "stock",
    items: [{ sku: line.sku, amount: 0 }],
  });
  expect(available([line], storefront(settled()).products)).toBe(false);
  expect(() =>
    command("store", primary, {
      type: "stock",
      items: [{ sku: line.sku, amount: -1 }],
    }),
  ).toThrow();
});
test("Merchant permissions, responsive sidebar, stock and public settings persist", async ({
  page: p,
}) => {
  await p.goto("/seller");
  await expect(p.getByRole("heading", { name: /403/ })).toBeVisible();
  await login(p, "staff");
  await p.goto("/seller/payouts");
  await expect(p.getByRole("heading", { name: /403/ })).toBeVisible();
  await login(p);
  await expect(p.getByText("Gross sales")).toBeVisible();
  await field(p, "Search store").fill("K10001-0");
  await field(p, "Search store").press("Enter");
  await expect(p).toHaveURL(/products\?q=K10001-0/);
  await expect(p.locator("tbody tr")).toHaveCount(1);
  await expect(p.locator("tbody")).toContainText("K10001-0");
  await p.setViewportSize({ width: 390, height: 850 });
  await button(p, "Toggle sidebar").click();
  await p.getByRole("link", { name: "inventory", exact: true }).click();
  await field(p, "Stock K10001-0").fill("1");
  await button(p, "Update stock (1)").click();
  await expect(
    p.getByRole("cell", { name: /Stock K10001-0 · 3/ }),
  ).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await p.goto("/p/" + base.products[0].slug);
  await expect(p.locator(".buybox")).toContainText("Only 1 left");
  await p.goto("/seller/settings");
  for (const [label, value] of Object.entries({
    "Store name": "Demo River Retail",
    Description: "River electronics",
    "Business contact": "demo@example.test",
    "Opening hours": "9 to 6",
    "Shipping preferences": "Pickup",
    "Return policy": "7 days",
  }))
    await field(p, label).fill(value);
  await button(p, "Save settings").click();
  await expect(p.getByText("Store updated")).toBeVisible();
  await p.goto("/store/" + primary);
  await expect(
    p.getByRole("heading", { name: "Demo River Retail" }),
  ).toBeVisible();
});
test("Five-step merchant registration resumes and waits for demo verification", async ({
  page: p,
}) => {
  await p.goto("/seller/onboarding");
  const fill = async (d: Record<string, string>) => {
    for (const [k, v] of Object.entries(d)) await field(p, k).fill(v);
  };
  const next = () => button(p, "Continue").click();
  await fill({
    "Owner name": "Demo Shop",
    Email: "shop@example.test",
    Phone: "08012345678",
  });
  await next();
  await p.reload();
  await p
    .getByRole("combobox", { name: "Business type" })
    .selectOption("Individual");
  await fill({
    "Business name": "River co",
    "Business address": "Demo street",
    City: "Lagos",
    "Demo TIN": "12345",
  });
  await p.getByRole("combobox", { name: "Goods" }).selectOption({ index: 1 });
  await next();
  await fill({ "Store name": "Demo Orchard", Description: "Home supplies" });
  await next();
  for (const k of [
    "Demo document",
    "Identity number",
    "Fictional bank record",
    "Demo account",
  ])
    await p.getByRole("combobox", { name: k }).selectOption({ index: 1 });
  await next();
  await p.getByRole("checkbox").check();
  await fill({
    "Signature (owner name)": "Demo Shop",
    "Demo password": "demo789",
    "Demo OTP · 123456": "123456",
  });
  await button(p, "Submit application").click();
  await expect(p.getByText("Pending review")).toBeVisible();
  await login(p, "catalog");
  await p.goto("/admin/merchants");
  await p
    .getByPlaceholder("Filter records by name, ID or detail")
    .fill("demo-orchard");
  await p.locator(".record summary").first().click();
  p.once("dialog", (dialog) => dialog.accept("Documents checked"));
  await button(p, "Approve").click();
  await expect(p.getByText(/Approve completed/)).toBeVisible();
  await p.goto("/login");
  await p.locator("input[name=identity]").fill("shop@example.test");
  await p.locator("input[type=password]").fill("demo789");
  await p
    .locator("form")
    .filter({ has: p.locator("input[type=password]") })
    .getByRole("button", { name: /sign in|log in/i })
    .click();
  await expect(p.getByText("Gross sales")).toBeVisible();
  await p.reload();
  await expect(field(p, "Switch store")).toHaveValue("demo-orchard");
});
test("Draft, variant edit, moderation and authorized catalogue fixture", async ({
  page: p,
}) => {
  await login(p);
  await p.goto("/seller/products/new");
  for (const [k, v] of Object.entries({
    "Product name": "River handset",
    Brand: "River",
    Description: "Dual SIM",
    Storage: "128 GB",
    "Weight (kg)": "0.4",
    Dimensions: "12 x 8 cm",
    Shipping: "Standard",
    Warranty: "1 year",
    SKU: "RIVER-01",
    RAM: "4 GB",
    "Regular price": "40000",
    Stock: "10",
  }))
    await field(p, k).fill(v);
  await button(p, "Add variant").click();
  await field(p, "SKU").last().fill("RIVER-02");
  await field(p, "Colour").last().fill("White");
  await button(p, "Save draft").click();
  const row = p.getByRole("row").filter({ hasText: "River handset" });
  await row.getByText("Edit").click();
  await field(p, "Product name").fill("River handset 2");
  await button(p, "Submit for review").click();
  await expect(row).toContainText("Pending");
  const db = await fromBrowser(p),
    item = business(db).shops[0].drafts[0].product;
  expect(item.variants.length).toBe(2);
  expect(storefront(db).products.some((x) => x.id === item.id)).toBe(false);
  fixture(db, "store");
  expect(() => moderate("store", primary, item.id)).toThrow();
  await login(p, "catalog");
  await p.goto("/admin/products");
  await p
    .getByPlaceholder("Filter records by name, ID or detail")
    .fill(item.id);
  await p.locator(".record summary").first().click();
  p.once("dialog", (dialog) => dialog.accept("Listing checked"));
  await button(p, "Approve").click();
  await expect(p.getByText(/Approve completed/)).toBeVisible();
  await login(p, "ada");
  await p.goto("/p/" + item.slug);
  await expect(p.locator(".buybox")).toContainText("River handset 2");
  await p.locator(".purchase button").click();
  await p.getByRole("link", { name: "Checkout", exact: true }).click();
  for (let i = 0; i < 3; i++) await button(p, "Continue").click();
  await p.getByLabel(/I accept/).check();
  await button(p, "Place order").click();
  await expect(
    p.getByRole("heading", { name: "Order confirmed" }),
  ).toBeVisible();
  expect((await fromBrowser(p)).orders[0].lines[0].productId).toBe(item.id);
});
test("Customer checkout to merchant shipment and delivery to customer return", async ({
  page: p,
}) => {
  test.setTimeout(150000);
  await login(p, "ada");
  await p.goto("/p/" + base.products[0].slug);
  await p.locator(".purchase button").click();
  await p.getByRole("link", { name: "Checkout", exact: true }).click();
  for (let i = 0; i < 3; i++) await button(p, "Continue").click();
  await p.getByLabel(/I accept/).check();
  await button(p, "Place order").click();
  await expect(
    p.getByRole("heading", { name: "Order confirmed" }),
  ).toBeVisible();
  const ref = p.url().split("/").pop()!;
  expect(ref).not.toEqual("KSW-DEMO-01");
  await login(p);
  await p.goto("/seller/orders/" + ref);
  for (const label of [
    "Confirm order",
    "Mark packed",
    "Create demo shipment",
    "Out for delivery",
    "Mark delivered",
  ])
    await button(p, label).click();
  await expect(p.getByText(/KX-/)).toBeVisible();
  await login(p, "catalog");
  await p.goto("/admin/orders");
  await p.getByLabel("Filter records").fill(ref);
  await expect(p.locator(".record")).toContainText("Delivered");
  await p.locator(".record summary").click();
  await expect(p.locator(".record")).toContainText("KX-");
  await login(p, "ada");
  await p.goto("/account/orders/" + ref);
  await expect(p.locator(".timeline")).toContainText("Delivered");
  await p.goto("/account/returns/new/" + ref);
  await field(p, "Reason").fill("Faulty screen");
  await button(p, "Submit return").click();
  await expect(p.getByText(/Requested/)).toBeVisible();
  await login(p);
  await p.goto("/seller/returns");
  for (const status of ["Approved", "Picked up", "Inspected", "Refunded"]) {
    await p.getByRole("combobox", { name: /Decision/ }).selectOption(status);
    await field(p, "Response").fill("Demo inspection");
    await button(p, "Update return").click();
  }
  await expect(p.getByRole("heading", { name: /Refunded/ })).toBeVisible();
  expect((await fromBrowser(p)).sold["K10001-0"]).toBe(0);
  await login(p, "ada");
  await p.goto("/account/returns");
  await expect(p.getByRole("heading", { name: /Refunded/ })).toBeVisible();
});

test("Return credits exclude platform vouchers and cannot be repeated", () => {
  const db = newMarket(),
    o = db.orders[0];
  o.discount = 1000;
  o.total -= 1000;
  db.returns.push({
    id: "R1",
    customerId: "ada",
    order: o.number,
    sku: o.lines[0].sku,
    status: "Inspected",
    reason: "Damaged",
    condition: "New",
    method: "Pickup",
    refund: "Wallet",
  });
  const get = fixture(db, "store");
  const refund = {
    type: "return",
    id: "R1",
    from: "Inspected",
    status: "Refunded",
    message: "Confirmed",
  } as const;
  expect(() => command("store", primary, refund)).toThrow();
  command("store", second, refund);
  expect(() => command("store", second, refund)).toThrow();
  expect(get().profiles.ada.wallet).toBe(25000 + 5200);
  expect(get().sold[o.lines[0].sku]).toBe(-1);
  expect(view("store", second).orders[0].net).toBe(0);
});
test("Staff invitation, scoped permissions, deactivation and archive restoration", () => {
  const current = fixture(newMarket(), "store");
  command("store", primary, {
    type: "staff",
    staff: {
      id: "",
      title: "Order handler",
      permissions: ["orders"],
      active: true,
      email: "handler@example.test",
    },
  });
  const member = business(current()).shops[0].staff.at(-1)!;
  const snapshot = current();
  fixture(snapshot, member.id);
  expect(view(member.id, primary).items).toHaveLength(0);
  expect(() =>
    command(member.id, primary, { type: "stock", items: [] }),
  ).toThrow();
  const updated = fixture(snapshot, "store");
  command("store", primary, {
    type: "staff",
    staff: { ...member, active: false },
  });
  const id = base.products[0].id;
  command("store", primary, { type: "archive", ids: [id] });
  expect(storefront(updated()).products.some((p) => p.id === id)).toBe(false);
  command("store", primary, { type: "restore", ids: [id] });
  expect(storefront(updated()).products.some((p) => p.id === id)).toBe(true);
  fixture(updated(), member.id);
  expect(() => view(member.id, primary)).toThrow();
});
import { administer, directory } from "../src/api/admin";
test("Admin access, payout reservation, refunds and audit", () => {
  const db = newMarket(),
    s = business(db).shops[1],
    o = db.orders[0],
    l = o.lines[0];
  fixture(db, "support");
  expect(() => directory("support", "finance")).toThrow();
  expect(() =>
    administer("support", "merchants", primary, "Suspend", {}, "test"),
  ).toThrow();
  expect(() => directory("admin", "settings")).toThrow();
  fixture(db, "catalog");
  expect(() => directory("catalog", "customers")).toThrow();
  expect(directory("catalog", "orders").rows[0].actions).toEqual([]);
  o.events.at(-1)!.at = Date.now() - 9 * 86400000;
  const current = fixture(db, "store");
  command("store", s.slug, { type: "payout", amount: 500 });
  const settled = fixture(current(), "finance");
  const payment = directory("finance", "finance").rows.find(
    (x) => x.state === "Pending",
  )!;
  const pay = () =>
    administer("finance", "finance", payment.key, "Approve", {}, "verified");
  pay();
  expect(pay).toThrow();
  expect(settled().business?.shops[1].payouts[0].status).toBe("Paid");
  const fresh = newMarket();
  fresh.sold[l.sku] = 1;
  fresh.returns.push({
    id: "case",
    customerId: "ada",
    order: o.number,
    sku: l.sku,
    reason: "Fault",
    condition: "New",
    method: "Pickup",
    refund: "Wallet",
    status: "Disputed",
    history: [{ at: Date.now(), message: "fault", status: "Disputed" }],
  });
  const result = fixture(fresh, "support");
  const resolve = () =>
    administer("support", "returns", "case", "Refunded", {}, "Fault confirmed");
  resolve();
  expect(resolve).toThrow();
  expect(result().profiles.ada.wallet).toBe(fresh.profiles.ada.wallet + 6200);
  expect(result().sold[l.sku]).toBe(0);
  expect(result().audit?.filter((a) => !a.failed)).toHaveLength(1);
  expect(result().audit?.[0].failed).toBe(true);
});
test("Admin mobile navigation, restricted routes and settings", async ({
  page,
}) => {
  await login(page, "catalog");
  await expect(page.getByRole("heading", { name: "overview" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Navigation").click();
  await page.locator("aside").getByText("products", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "products" })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.goto("/admin/settings");
  await expect(page.getByText(/403 · Access denied/)).toBeVisible();
});
test("Console configuration reaches catalogue, checkout and merchant access", () => {
  const db = newMarket(),
    read = fixture(db, "admin");
  const save = (
    area: string,
    key: string,
    action: string,
    values: Record<string, string> = {},
  ) => administer("admin", area, key, action, values, "Demo configuration");
  const p = base.products[0];
  save("catalogue", p.category, "Hide");
  expect(storefront(read()).products.some((x) => x.id === p.id)).toBe(false);
  save("catalogue", p.category, "Show");
  save("logistics", "delivery", "Save", {
    partner: "City courier",
    stations: "Centre",
    zone: "Lagos",
    surcharge: "500",
  });
  save("settings", "rules", "Save", {
    podLimit: "15000",
    days: "14",
    threshold: "1000000000",
    percent: "8",
  });
  const offer = {
    kind: "Voucher",
    title: "WEEK10",
    start: "2025-01-01",
    end: "2099-01-01",
    value: "10",
    target: "",
  };
  expect(() =>
    save("promotions", "new", "Publish", { ...offer, end: "2024-01-01" }),
  ).toThrow();
  save("promotions", "new", "Publish", offer);
  const catalog = storefront(read()),
    v = catalog.products[0].variants[0];
  const price = quote(
    [
      {
        ...db.orders[0].lines[0],
        productId: p.id,
        sku: v.sku,
        unitPrice: v.price,
      },
    ],
    catalog.products,
    "Lagos",
    "Standard",
    "WEEK10",
  );
  expect(price.deliveryFee).toBe(2000);
  expect(price.discount).toBe(Math.round(v.price * 0.1));
  save("merchants", primary, "Suspend");
  expect(storefront(read()).products.some((x) => x.seller === primary)).toBe(
    false,
  );
  const current = fixture(read(), "store");
  expect(() => command("store", primary, { type: "verify" })).toThrow();
  expect(current().business?.shops[0].suspended).toBeTruthy();
});
test("Partial dispute award keeps stock and debits the right merchant once", () => {
  const db = newMarket(),
    o = db.orders[0],
    line = o.lines[0];
  db.sold[line.sku] = 1;
  db.returns.push({
    id: "case",
    customerId: "ada",
    order: o.number,
    sku: line.sku,
    reason: "Damage",
    condition: "Used",
    method: "Pickup",
    refund: "Wallet",
    status: "Disputed",
  });
  const get = fixture(db, "support");
  const award = (partial: string) =>
    administer(
      "support",
      "returns",
      "case",
      "Partial refund",
      { partial },
      "Buyer keeps item",
    );
  expect(() => award("9000")).toThrow();
  award("1200");
  expect(() => award("1200")).toThrow();
  const current = get(),
    s = business(current).shops.find((s) => s.slug === line.seller)!;
  expect(current.sold[line.sku]).toEqual(1);
  expect(current.profiles.ada.wallet - db.profiles.ada.wallet).toEqual(1200);
  expect(sales(current, s)[0]).toMatchObject({
    refund: 1200,
    fee: 250,
    net: 4750,
  });
});
test("Campaign approval changes only the selected listing and restrictions apply to reads and writes", () => {
  const db = newMarket(),
    p = base.products[0];
  const get = fixture(db, "catalog");
  administer(
    "catalog",
    "promotions",
    "new",
    "Publish",
    {
      kind: "Campaign",
      title: "Weekend",
      target: p.category,
      start: "2025-01-01",
      end: "2099-12-31",
      value: "10",
      cap: "4",
    },
    "Scheduled",
  );
  const seller = fixture(get(), "store");
  command("store", primary, {
    type: "enrol",
    campaign: get().content![0].id,
    product: p.id,
  });
  const review = fixture(seller(), "catalog");
  const a = review().applications![0];
  administer("catalog", "promotions", a.id, "Approve", {}, "Eligible");
  const listing = storefront(review()).products[0];
  expect(listing.saleLimit).toBe(4);
  expect(listing.variants[0].price).toBe(Math.round(p.variants[0].price * 0.9));
  const admin = fixture(review(), "admin");
  administer(
    "admin",
    "staff",
    "catalog",
    "Restrict modules",
    { restricted: "products,promotions" },
    "Access review",
  );
  fixture(admin(), "catalog");
  expect(() => directory("catalog", "products")).toThrow();
  expect(() =>
    administer("catalog", "products", p.id, "Unpublish", {}, "Blocked"),
  ).toThrow();
});
test("Finance can hold, release and approve an eligible weekly batch once", async () => {
  const { settleWeekly } = await import("../src/mocks/business");
  const db = newMarket(),
    s = business(db).shops[1];
  s.business.weekly = "On";
  db.orders[0].events.at(-1)!.at = Date.now() - 10 * 86400000;
  expect(settleWeekly(db)).toBe(true);
  expect(settleWeekly(db)).toBe(false);
  const get = fixture(db, "finance");
  const key = s.slug + "/" + s.payouts[0].at;
  const act = (target: string, action: string) =>
    administer("finance", "finance", target, action, {}, "Batch review");
  act(key, "Hold");
  expect(() => act("batch", "Mark batch paid")).toThrow();
  act(key, "Release");
  act("batch", "Mark batch paid");
  expect(() => act("batch", "Mark batch paid")).toThrow();
  expect(get().business?.shops[1].payouts[0].status).toBe("Paid");
});
test("CMS form publishes a formatted FAQ and persists dashboard access", async ({
  page: p,
}) => {
  await login(p, "catalog");
  await p.goto("/admin/content");
  const row = p.locator(".record").filter({ hasText: "Create content" });
  await row.locator("summary").first().click();
  await row.locator("[name=kind]").selectOption("FAQ");
  await row.locator("[name=title]").fill("Where is my delivery?");
  await row.locator("[name=target]").fill("Open **Orders** to track delivery.");
  p.once("dialog", (d) => d.accept("Help content"));
  await row.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(p.getByText(/Publish completed/)).toBeVisible();
  await p.goto("/help");
  await p.getByText("Where is my delivery?").click();
  await expect(
    p.locator("details b").filter({ hasText: "Orders" }),
  ).toBeVisible();
});
test("Admin refunds are scoped to delivered lines and reconcile wallet share", () => {
  const db = newMarket(),
    o = db.orders[0],
    line = o.lines[0];
  db.sold[line.sku] = 1;
  o.walletPaid = 900;
  const get = fixture(db, "support");
  const refund = () =>
    administer(
      "support",
      "orders",
      o.number + "/" + line.seller,
      "Refund " + line.sku,
      {},
      "Returned in full",
    );
  refund();
  expect(refund).toThrow();
  expect(get().sold[line.sku]).toBe(0);
  expect(get().profiles.ada.wallet - db.profiles.ada.wallet).toBe(900);
  expect(get().returns).toHaveLength(1);
});
test("Merchant can correct KYC without self-approval and seller-only data stays private", () => {
  const db = newMarket(),
    s = business(db).shops[0];
  s.verified = false;
  s.business.kyc = "fictional-id-sensitive";
  s.costs = { [base.products[0].id]: 15151 };
  const review = fixture(db, "catalog");
  administer(
    "catalog",
    "merchants",
    primary,
    "Request changes",
    {},
    "More evidence",
  );
  const merchant = fixture(review(), "store");
  command("store", primary, {
    type: "verify",
    clarification: "Updated information",
  });
  expect(merchant().business?.shops[0].verified).toBe(false);
  const approved = fixture(merchant(), "catalog");
  expect(
    directory("catalog", "merchants").rows.find((r) => r.key === primary)
      ?.details.clarification,
  ).toBe("Updated information");
  administer("catalog", "merchants", primary, "Approve", {}, "Confirmed");
  const catalog = storefront(approved());
  expect(catalog.products.some((p) => p.seller === primary)).toBeTruthy();
  expect(JSON.stringify(catalog)).not.toContain("fictional-id-sensitive");
  expect(JSON.stringify(catalog)).not.toContain('"costs"');
});
test("Admin modules open on a narrow screen without browser errors", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/login");
  await page.getByRole("button", { name: /admin@demo.ng/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const area of [
    "overview",
    "customers",
    "merchants",
    "products",
    "catalogue",
    "orders",
    "returns",
    "logistics",
    "finance",
    "promotions",
    "content",
    "reviews",
    "notifications",
    "reports",
    "staff",
    "settings",
    "audit",
  ]) {
    await page.goto("/admin/" + area);
    await expect(
      page.getByRole("heading", { name: area, exact: true }),
    ).toBeVisible();
    const first = page.locator(".record summary").first();
    if (await first.count()) await first.click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      area,
    ).toBeLessThanOrEqual(390);
  }
  expect(errors).toEqual([]);
});
test("Two checkout tabs compete for the last unit without overselling", async ({
  page: p,
  context,
}) => {
  await login(p);
  await p.goto("/seller/inventory");
  await field(p, "Stock K10001-0").fill("1");
  await button(p, "Update stock (1)").click();
  await expect(p.getByRole("cell", { name: /Stock K10001-0/ })).toBeVisible();
  await login(p, "ada");
  await p.goto("/p/" + base.products[0].slug);
  await p.locator(".purchase button").click();
  await p.getByRole("link", { name: "Checkout", exact: true }).click();
  await expect(button(p, "Continue")).toBeVisible();
  const other = await context.newPage();
  await other.goto("/checkout");
  await Promise.all(
    [p, other].map(async (tab) => {
      for (let i = 0; i < 3; i++) await button(tab, "Continue").click();
      await tab.getByLabel(/I accept/).check();
    }),
  );
  await Promise.all(
    [p, other].map((tab) => button(tab, "Place order").click()),
  );
  await expect
    .poll(
      async () =>
        [p, other].filter((t) => t.url().includes("/checkout/success/")).length,
    )
    .toBe(1);
  const loser = [p, other].find(
    (t) => !t.url().includes("/checkout/success/"),
  )!;
  await expect(loser.locator("#checkout-error")).toContainText(/availability/i);
  const after = await fromBrowser(p);
  expect(after.orders).toHaveLength(2);
  expect(after.sold["K10001-0"]).toBe(1);
});
test("Quota exhaustion leaves inventory and prior market records intact", async ({
  page: p,
}) => {
  await login(p);
  await p.goto("/seller/inventory");
  await field(p, "Stock K10001-0").fill("1");
  const before = await fromBrowser(p);
  await p.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "kasuwa-market-v2")
        throw new DOMException("Storage quota exhausted", "QuotaExceededError");
      original.call(this, k, v);
    };
  });
  await button(p, "Update stock (1)").click();
  await expect(p.locator(".mc").getByRole("alert")).toContainText(
    "Storage quota exhausted",
  );
  expect(await fromBrowser(p)).toEqual(before);
});
