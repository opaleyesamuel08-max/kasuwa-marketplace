"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useShop } from "@/stores/shop";
import type {
  Checkout,
  Market,
  Order,
  Profile,
  ReturnRequest,
  User,
} from "@/types/market";
import { readMarket, writeMarket, profile, stage, demos } from "@/mocks/market";
import {
  available,
  quote,
  voucherError,
  validPhone,
  phoneNumber,
} from "@/lib/pricing";

export { stage, demos };
export const id = () => crypto.randomUUID();
export const roles = (role: string) =>
  role === "customer"
    ? "/account"
    : ["owner", "staff"].includes(role)
      ? "/seller"
      : "/admin";
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
export function active(owner: string) {
  const stored =
    JSON.parse(localStorage.getItem("kasuwa-shop") || "null")?.state?.owner ??
    "guest";
  check(
    !readMarket().disabled?.includes(owner) &&
      owner === stored &&
      owner === useShop.getState().owner,
    "Your account changed. Reload this page.",
  );
}
function guestId() {
  let token = sessionStorage.getItem("kasuwa-guest");
  if (!token) {
    token = id();
    sessionStorage.setItem("kasuwa-guest", token);
  }
  return "guest-" + token;
}
export function ask(
  owner: string,
  product: string,
  seller: string,
  text: string,
) {
  active(owner);
  const db = readMarket();
  check(
    db.users[owner]?.role === "customer" && text.trim() && text.length <= 500,
    "Enter a question",
  );
  (db.questions ??= []).push({
    id: id(),
    buyer: owner,
    product,
    seller,
    text: text.trim(),
  });
  writeMarket(db);
}
function snapshot(owner: string) {
  const db = readMarket(),
    user: User | undefined = db.disabled?.includes(owner)
      ? undefined
      : db.users[owner];
  const customer = user?.role === "customer";
  const identity = customer ? owner : owner === "guest" ? guestId() : "";
  return {
    user,
    person: customer ? db.profiles[owner] : profile(),
    orders: db.orders.filter((o) => o.customerId === identity),
    returns: db.returns.filter((r) => r.customerId === identity),
  };
}
export function useMarket() {
  const owner = useShop((s) => s.owner);
  const cache = useQueryClient();
  const key = ["market", owner];
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => snapshot(owner),
    initialData: () => snapshot(owner),
    staleTime: Infinity,
  });
  function save(db: Market, stock = false) {
    active(owner);
    writeMarket(db);
    cache.setQueryData(key, snapshot(owner));
    if (stock) void cache.invalidateQueries({ queryKey: ["catalogue"] });
  }
  function edit(fn: (person: Profile, user: User) => void, message?: string) {
    active(owner);
    const db = readMarket();
    check(db.users[owner]?.role === "customer", "Sign in as a customer.");
    fn(db.profiles[owner], db.users[owner]);
    save(db);
    if (message) useShop.getState().tell(message);
  }
  function switchTo(next: string) {
    cache.removeQueries({ queryKey: ["market"] });
    cache.removeQueries({ queryKey: ["merchant"] });
    useShop.getState().switchOwner(next);
  }
  function cancel(number: string, reason: string, refund: string) {
    active(owner);
    const db = readMarket();
    const order = db.orders.find(
      (o) =>
        o.number === number &&
        o.customerId === (owner === "guest" ? guestId() : owner),
    );
    if (
      !order ||
      !["Placed", "Confirmed", "Packed"].includes(stage(order)) ||
      Object.values(order.shipments || {}).some(
        (x) =>
          !["Placed", "Confirmed", "Packed"].includes(x.events.at(-1)!.stage),
      ) ||
      !reason
    )
      return false;
    for (const part of Object.values(order.shipments || {}))
      part.events.push({ stage: "Cancelled", at: Date.now() });
    order.cancellation = { reason, refund };
    order.events.push({ stage: "Cancelled", at: Date.now() });
    for (const l of order.lines)
      db.sold[l.sku] = (db.sold[l.sku] || 0) - l.quantity;
    const p = db.profiles[owner];
    if (p) {
      const amount =
        refund === "Wallet" && order.payment !== "Pay on delivery"
          ? order.total
          : order.walletPaid;
      if (amount) credit(p, amount, "Refund " + number);
      p.points = Math.max(0, p.points - Math.floor(order.total / 100));
      if (order.voucher) p.used = p.used.filter((x) => x !== order.voucher);
      notify(p, "Order " + number + " cancelled");
    }
    save(db, true);
    return true;
  }
  function requestReturn(
    input: Omit<ReturnRequest, "id" | "customerId" | "status">,
  ) {
    active(owner);
    const db = readMarket(),
      o = db.orders.find(
        (x) => x.number === input.order && x.customerId === owner,
      );
    if (
      !o ||
      !returnable(o) ||
      !o.lines.some(
        (l) =>
          l.sku === input.sku &&
          o.shipments?.[l.seller]?.events.at(-1)?.stage !== "Cancelled",
      ) ||
      db.returns.some((x) => x.order === input.order && x.sku === input.sku)
    )
      return false;
    db.returns.unshift({
      ...input,
      history: [],
      partial: undefined,
      resolved: false,
      requestedAt: Date.now(),
      id: id(),
      customerId: owner,
      status: "Requested",
    });
    notify(db.profiles[owner], "Return requested for " + o.number);
    save(db);
    return true;
  }
  function respond(request: string, message: string) {
    active(owner);
    const db = readMarket(),
      r = db.returns.find((x) => x.id === request && x.customerId === owner);
    check(
      r &&
        message.trim() &&
        ["Rejected", "Information requested", "Disputed"].includes(r.status) &&
        !(
          r.status === "Rejected" &&
          r.history?.some((h) => h.status === "Disputed")
        ),
      "Response unavailable",
    );
    check(!r.resolved, "Case closed");
    if (r.status === "Rejected") r.status = "Disputed";
    (r.history ??= []).push({
      status: r.status,
      at: Date.now(),
      message: "Buyer · " + message,
    });
    const seller = db.orders
      .find((o) => o.number === r.order)
      ?.lines.find((l) => l.sku === r.sku)?.seller;
    db.business?.shops
      .find((s) => s.slug === seller)
      ?.log.unshift({
        at: Date.now(),
        actor: owner,
        detail: r.order + " · " + message,
      });
    save(db);
  }
  async function place(input: Checkout) {
    const { currentCatalogue } = await import("@/mocks/browser");
    const { business, split } = await import("@/mocks/business");
    function commit() {
      active(owner);
      const db = readMarket(),
        customerId = owner === "guest" ? guestId() : owner;
      check(!db.rules?.maintenance, "Checkout paused for maintenance");
      const existing = db.orders.find(
        (o) => o.requestId === input.requestId && o.customerId === customerId,
      );
      if (existing) return existing;
      check(
        owner === "guest" || db.users[owner]?.role === "customer",
        "Switch to a customer account.",
      );
      const { cart, address, delivery, payment, voucher, station } = input;
      const { products } = currentCatalogue();
      check(
        available(cart, products),
        "Availability changed. Review your cart before ordering.",
      );
      check(
        validPhone(address.phone) &&
          address.street.trim() &&
          address.city &&
          address.name.trim(),
        "Check your delivery address.",
      );
      check(
        delivery !== "Pickup" ||
          [
            address.city + " Central",
            address.city + " Market Road",
            ...(db.rules?.stations ?? []),
          ].includes(station),
        "Choose a pickup station.",
      );
      const person = db.profiles[owner];
      const totals = quote(
        cart,
        products,
        address.state,
        delivery,
        voucher,
        person,
      );
      const problem = voucherError(
        voucher,
        totals.subtotal,
        person,
        cart,
        products,
      );
      check(!problem, problem);
      check(
        payment !== "Pay on delivery" ||
          totals.total <= (db.rules?.podLimit ?? 200000),
        "Pay on delivery exceeds the marketplace limit.",
      );
      check(
        payment !== "Wallet" || person?.wallet > 0,
        "Wallet balance unavailable.",
      );
      const walletPaid =
        payment === "Wallet" ? Math.min(person.wallet, totals.total) : 0;
      const number = "KSW-" + id().slice(0, 13).toUpperCase();
      const eligible = cart.filter((l) =>
        products
          .find((p) => p.id === l.productId)
          ?.coupons?.some((c) => c.code === voucher),
      );
      let remaining = totals.discount,
        base = eligible.reduce((n, l) => n + l.quantity * l.unitPrice, 0);
      const lines = cart.map((line) => {
        const product = products.find((p) => p.id === line.productId)!;
        check(
          product.saleLimit === undefined ||
            cart
              .filter((l) => l.productId === product.id)
              .reduce((n, l) => n + l.quantity, 0) <= product.saleLimit,
          "Campaign stock limit exceeded",
        );
        const variant = product.variants.find((x) => x.sku === line.sku)!;
        const value = line.unitPrice * line.quantity;
        const reduction = eligible.includes(line)
          ? Math.round((remaining * value) / base)
          : 0;
        if (eligible.includes(line)) {
          remaining -= reduction;
          base -= value;
        }
        db.sold[line.sku] = (db.sold[line.sku] || 0) + line.quantity;
        return {
          ...line,
          category: product.category,
          rate:
            business(db).shops.find((s) => s.slug === product.seller)?.rate ??
            db.categories?.find((c) => c.slug === product.category)
              ?.commission ??
            db.rate ??
            5,
          campaign: product.campaign,
          reduction,
          options: variant.options,
          image: variant.image,
          name: product.name,
          seller: product.seller,
        };
      });
      const created = Date.now();
      const order: Order = {
        ...totals,
        rates: Object.fromEntries(
          lines.map((l) => [
            l.seller,
            business(db).shops.find((s) => s.slug === l.seller)?.rate ??
              db.rate ??
              5,
          ]),
        ),
        number,
        requestId: input.requestId,
        customerId,
        created,
        lines,
        address,
        delivery,
        station,
        payment,
        voucher,
        walletPaid,
        events: [{ stage: "Placed", at: created }],
      };
      if (
        lines.some((l) => business(db).shops.some((s) => s.slug === l.seller))
      )
        split(order);
      db.orders.unshift(order);
      if (person) {
        if (walletPaid) credit(person, -walletPaid, "Order " + number);
        if (input.save)
          person.addresses = [
            address,
            ...person.addresses.filter((x) => x.street !== address.street),
          ];
        if (voucher) person.used.push(voucher);
        person.points += Math.floor(totals.total / 100);
        notify(person, "Order " + number + " placed");
      }
      save(db, true);
      const shop = useShop.getState();
      shop.update({
        cart: shop.cart.flatMap((l) => {
          const quantity =
            l.quantity - (cart.find((x) => x.sku === l.sku)?.quantity || 0);
          return quantity > 0 ? [{ ...l, quantity }] : [];
        }),
        voucher: "",
      });
      console.info("purchase", number);
      return order;
    }
    return navigator.locks
      ? navigator.locks.request("kasuwa-orders", commit)
      : commit();
  }
  return {
    ...data,
    owner,
    edit,
    switchTo,
    place,
    cancel,
    respond,
    requestReturn,
  };
}
export function returnable(o: Order) {
  return (
    stage(o) === "Delivered" &&
    Date.now() - o.events[o.events.length - 1].at <
      (readMarket().rules?.days ?? 7) * 86400000
  );
}
export function notify(p: Profile, label: string) {
  p.notifications.unshift({ label, read: false });
}
export function credit(p: Profile, amount: number, label: string) {
  p.wallet += amount;
  p.ledger.unshift({ amount, label, at: Date.now() });
}
export function track(number: string, phone: string) {
  const o = readMarket().orders.find(
    (o) =>
      o.number === number.trim().toUpperCase() &&
      phoneNumber(o.address.phone) === phoneNumber(phone),
  );
  if (!o) return null;
  return { number: o.number, events: o.events, shipments: o.shipments };
}
// Local-only verification for a teaching demo. Passwords never go into the persisted store.
export async function fingerprint(userId: string, password: string) {
  const bytes = new TextEncoder().encode(userId + ":" + password);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
  ).join("-");
}
function lookup(value: string) {
  const q = value.trim().toLowerCase();
  return Object.values(readMarket().users).find(
    (u) =>
      u.email === q ||
      (phoneNumber(u.phone) === phoneNumber(q) && validPhone(q)),
  );
}
export async function login(value: string, password: string) {
  const u = lookup(value);
  check(u, "No demo account found.");
  check(!readMarket().disabled?.includes(u.id), "Account suspended");
  const credentials = readMarket().credentials[u.id];
  const ok = credentials
    ? (await fingerprint(u.id, password)) === credentials
    : password === "demo123";
  check(ok, "Incorrect demo password.");
  return u;
}
type Pending = { user: User; digest: string; register: boolean };
let pending: Pending | undefined;
let challenge: User | undefined;
export function challengeLogin(user: User) {
  pending = undefined;
  challenge =
    readMarket().profiles[user.id]?.preferences["Two-step sign-in"] === "On"
      ? user
      : undefined;
  return !!challenge;
}
export async function prepare(
  name: string,
  email: string,
  phone: string,
  password: string,
  register: boolean,
) {
  challenge = undefined;
  const match = lookup(email);
  if (register) {
    check(
      name.trim() && validPhone(phone) && !match && !lookup(phone),
      "Check your name and phone, or use a different demo email.",
    );
  } else check(match, "No account found.");
  const user: User = match || {
    id: id(),
    name,
    email: email.trim().toLowerCase(),
    phone,
    role: "customer",
  };
  pending = { user, digest: await fingerprint(user.id, password), register };
}
export function verify(otp: string) {
  if (challenge && otp === "123456") {
    const user = challenge;
    challenge = undefined;
    return user;
  }
  check(
    otp === "123456" && pending,
    "Use demo code 123456. Restart the form if it expired.",
  );
  const { user, digest, register } = pending;
  const db = readMarket();
  if (register) {
    check(
      !lookup(user.email) && !lookup(user.phone),
      "Account already registered.",
    );
    db.users[user.id] = { ...user, joined: Date.now() };
    db.profiles[user.id] = profile();
  }
  db.credentials[user.id] = digest;
  writeMarket(db);
  pending = undefined;
  return user;
}
export function deleteProfile(owner: string) {
  active(owner);
  const db = readMarket();
  check(
    owner !== "ada" && db.users[owner]?.role === "customer",
    "The built-in demo profile cannot be deleted.",
  );
  delete db.users[owner];
  delete db.profiles[owner];
  delete db.credentials[owner];
  writeMarket(db);
}
