import { readMarket, writeMarket, profile } from "@/mocks/market";
import { active, id, notify, credit, fingerprint } from "./market";
import {
  business,
  base,
  listings,
  sales,
  balances,
  today,
  reimbursements,
  split,
  sync,
  status,
  steps,
  amount,
  used,
  shop,
} from "@/mocks/business";
import type { Action, Store, Access } from "@/types/merchant";
import type { Product } from "@/types/catalogue";
import type { Market, ReturnRequest } from "@/types/market";
import { slug } from "@/lib/format";
import { validPhone, vouchers } from "@/lib/pricing";
export function ensure(ok: unknown, message = "Access denied"): asserts ok {
  if (!ok) throw Error(message);
}
export const integer = (n: number, min = 0) =>
  Number.isSafeInteger(n) && n >= min && n <= 1000000000;
export function permissions(s: Store, user: string) {
  return s.owner === user
    ? ["owner", "orders", "inventory", "products"]
    : s.staff.find((x) => x.active && x.id === user)?.permissions || [];
}
export function stores(user: string) {
  active(user);
  return business(readMarket())
    .shops.filter((s) => permissions(s, user).length)
    .map((s) => ({ slug: s.slug, name: s.storeName }));
}
const catalogue = (db: Market, s: Store) =>
  listings(s).map((p) => ({
    ...p,
    variants: p.variants.map((v) => ({
      ...v,
      stock: Math.max(
        0,
        (business(db).stock[v.sku] ?? v.stock) - (db.sold[v.sku] || 0),
      ),
    })),
  }));
function scoped(db: Market, user: string, key: string) {
  active(user);
  const s = business(db).shops.find((x) => x.slug === key);
  ensure(s && permissions(s, user).length);
  return s;
}
export function view(user: string, key: string) {
  const db = readMarket(),
    s = scoped(db, user, key),
    access = permissions(s, user),
    owner = access.includes("owner");
  const items = access.some((a) => ["products", "inventory"].includes(a))
    ? catalogue(db, s)
    : [];
  const orders = access.includes("orders") ? sales(db, s) : [];
  const threads = owner
    ? Object.entries(db.profiles).flatMap(([id, p]) =>
        p.threads[key] ? [{ id, lines: p.threads[key] }] : [],
      )
    : [];
  const feedback = owner
    ? Object.entries(db.profiles).flatMap(([id, p]) =>
        Object.entries(p.reviews).flatMap(([sku, r]) =>
          items.some((x) => x.variants.some((v) => v.sku === sku))
            ? [{ id: id + "/" + sku, sku, ...r }]
            : [],
        ),
      )
    : [];
  const safe = shop(safeSeller(s), s.owner);
  return {
    access,
    items,
    threads,
    cohorts: owner
      ? Object.keys(db.profiles)
          .map(
            (customer) =>
              db.orders.filter(
                (o) =>
                  o.customerId === customer &&
                  o.lines.some((l) => l.seller === key),
              ).length,
          )
          .filter(Boolean)
      : [],
    feedback,
    questions: owner
      ? (db.questions?.filter((q) => q.seller === key) ?? [])
      : [],
    campaigns: owner
      ? (db.content?.filter((c) => c.kind === "Campaign" && c.published) ?? [])
      : [],
    applications: owner
      ? (db.applications?.filter((a) => a.seller === key) ?? [])
      : [],
    traffic: owner
      ? items.map((p) => ({ id: p.id, name: p.name, ...db.traffic?.[p.id] }))
      : [],
    orders: owner
      ? orders
      : orders.map((o) => ({ ...o, fee: 0, net: 0, refund: 0, returned: [] })),
    store: owner
      ? s
      : {
          ...safe,
          verified: s.verified,
          suspended: s.suspended,
          closed: s.closed,
          archived: s.archived,
          drafts: access.includes("products") ? s.drafts : [],
          log: s.log.filter((x) => x.detail.startsWith("Stock ")),
        },
    performance: owner
      ? s.promos.map((p) => ({
          code: p.code,
          uses: used(db, p.code).length,
          revenue: used(db, p.code)
            .flatMap((o) => o.lines)
            .filter(
              (l) =>
                l.seller === key && (!p.product || p.product === l.productId),
            )
            .reduce((n, l) => n + amount(l), 0),
        }))
      : [],
  };
}
function safeSeller({
  slug,
  storeName,
  score,
  followers,
  city,
  isOfficial,
  joinedAt,
}: Store) {
  return { slug, storeName, score, followers, city, isOfficial, joinedAt };
}
export type Workspace = ReturnType<typeof view>;
export const attribute = (category: string) =>
  ({
    "phones-tablets": "Storage",
    electronics: "Model",
    computing: "RAM",
    fashion: "Material",
    appliances: "Capacity",
    "health-beauty": "Formula",
    supermarket: "Weight",
    "baby-products": "Age range",
    "home-office": "Material",
    "sporting-goods": "Sport",
    gaming: "Platform",
    automobile: "Compatibility",
  })[category] || "Model";
function validate(db: Market, s: Store, p: Product) {
  ensure(
    p.seller === s.slug &&
      /^M-[a-f0-9-]+$|^K\d+$/.test(p.id) &&
      !base.products.some((x) => x.id === p.id && x.seller !== s.slug) &&
      !business(db).shops.some(
        (x) =>
          x.slug !== s.slug &&
          [...x.approved, ...x.drafts.map((d) => d.product)].some(
            (y) => y.id === p.id,
          ),
      ),
  );
  ensure(
    p.name.trim() &&
      p.brand.trim() &&
      p.description.trim() &&
      p.images.length &&
      p.images.length <= 8 &&
      p.variants.length &&
      (db.categories ?? base.categories).some(
        (c) => c.slug === p.category && c.subs.includes(p.sub),
      ),
    "Complete all product fields and select a valid subcategory.",
  );
  ensure(
    p.specs[
      db.categories?.find((c) => c.slug === p.category)?.attribute ||
        attribute(p.category)
    ]?.trim() &&
      Number(p.specs["Weight (kg)"]) > 0 &&
      ["Dimensions", "Shipping", "Warranty"].every((k) => p.specs[k]?.trim()),
    "Check attributes, weight, dimensions, shipping and warranty.",
  );
  const cat = (db.categories ?? base.categories).find(
    (c) => c.slug === p.category,
  )!;
  ensure(
    !p.leaf || cat.children?.[p.sub]?.includes(p.leaf),
    "Check your product group",
  );
  for (const [name, type] of Object.entries(cat.attributes ?? {})) {
    const value = p.specs[name]?.trim();
    ensure(
      value && (type !== "number" || Number.isFinite(Number(value))),
      "Check " + name,
    );
  }
  ensure(
    !p.video || p.video.startsWith("https://"),
    "Enter an HTTPS video URL",
  );
  const other = [
    ...base.products,
    ...business(db).shops.flatMap((x) => [
      ...x.approved,
      ...x.drafts.map((d) => d.product),
    ]),
  ].filter((x) => x.id !== p.id);
  const taken = new Set(other.flatMap((x) => x.variants.map((v) => v.sku)));
  const combos = new Set<string>();
  for (const v of p.variants) {
    ensure(
      /^[A-Z0-9_-]{2,48}$/.test(v.sku) &&
        !taken.has(v.sku) &&
        !db.orders.some((o) =>
          o.lines.some((l) => l.sku === v.sku && l.productId !== p.id),
        ),
      "Use unique uppercase SKUs.",
    );
    ensure(
      v.size.trim() &&
        v.colour.trim() &&
        !combos.has(JSON.stringify([v.size, v.colour, v.options.RAM])),
      "Each variant needs a different colour or option.",
    );
    ensure(
      integer(v.stock) &&
        integer(v.price, 1) &&
        (!v.regular || (integer(v.regular, 1) && v.price < v.regular)) &&
        p.images.includes(v.image),
      "Check image, price, discount and stock.",
    );
    taken.add(v.sku);
    combos.add(JSON.stringify([v.size, v.colour, v.options.RAM]));
  }
}
export function moderate(
  user: string,
  key: string,
  productId: string,
  reason = "",
  changes?: { name: string; description: string; brand: string },
  reviewNote = reason,
) {
  active(user);
  const db = readMarket(),
    s = business(db).shops.find((x) => x.slug === key);
  ensure(
    s?.verified &&
      !s.suspended &&
      !db.blocked?.[user]?.includes("products") &&
      ["admin", "catalog"].includes(db.users[user]?.role),
  );
  const d = s.drafts.find((x) => x.product.id === productId);
  ensure(d?.state === "Pending", "No pending product");
  if (reason) {
    d.state = "Rejected";
    d.reason = reason;
  } else {
    const p = d.product;
    if (changes) {
      p.name = changes.name;
      p.description = changes.description;
      p.brand = changes.brand;
    }
    validate(db, s, p);
    const previous = listings(s).find((x) => x.id === p.id);
    for (const v of p.variants) {
      if (previous?.variants.some((x) => x.sku === v.sku)) continue;
      business(db).stock[v.sku] = v.stock + (db.sold[v.sku] || 0);
    }
    s.approved = [p, ...s.approved.filter((x) => x.id !== p.id)];
    s.drafts = s.drafts.filter((x) => x !== d);
  }
  s.log.unshift({
    at: Date.now(),
    actor: user,
    detail: (reason ? "Rejected " : "Approved ") + productId + " " + reason,
  });
  (db.audit ??= []).unshift({
    actor: user,
    at: Date.now(),
    area: "products",
    target: productId,
    action: reason ? "Reject" : changes ? "Edit and approve" : "Approve",
    reason: reviewNote,
    before: "Pending",
    after: reason ? "Rejected" : "Approved",
  });
  writeMarket(db);
}
export const transitions: Partial<
  Record<ReturnRequest["status"], ReturnRequest["status"][]>
> = {
  Requested: ["Approved", "Rejected", "Information requested"],
  "Information requested": ["Approved", "Rejected"],
  Approved: ["Picked up"],
  "Picked up": ["Inspected"],
  Inspected: ["Refunded", "Rejected"],
  Rejected: ["Disputed"],
};
export function command(user: string, key: string, a: Action) {
  const db = readMarket(),
    s = scoped(db, user, key);
  const access = permissions(s, user);
  const needed: Record<string, string> = {
    prices: "products",
    save: "products",
    archive: "products",
    restore: "products",
    discard: "products",
    submit: "products",
    stock: "inventory",
    ship: "orders",
  };
  ensure(
    access.includes(needed[a.type] || "owner") &&
      !s.closed &&
      !s.suspended &&
      (s.verified || a.type === "verify"),
  );
  const items = catalogue(db, s),
    data = business(db);
  const record = (detail: string) =>
    s.log.unshift({ at: Date.now(), actor: user, detail });
  switch (a.type) {
    case "cost":
      ensure(
        integer(a.amount) && s.drafts.some((d) => d.product.id === a.product),
      );
      (s.costs ??= {})[a.product] = a.amount;
      break;
    case "bank":
      ensure(
        a.otp === "123456" &&
          ["GTBank demo", "UBA demo", "Access Bank demo"].includes(a.bank),
        "Check the bank and demo OTP",
      );
      s.business.bank = a.bank;
      record("Settlement account verified");
      break;
    case "close":
      ensure(
        a.confirmation === s.storeName &&
          sales(db, s).every((o) => o.state === "Cancelled" || o.settled) &&
          balances(sales(db, s), s).available === 0 &&
          !s.payouts.some((p) => p.status === "Pending" || p.status === "Held"),
        "Confirm the name and clear all outstanding orders and balances",
      );
      s.closed = true;
      s.suspended = true;
      break;
    case "caseReply": {
      const r = db.returns.find(
        (x) => x.id === a.id && x.status === "Disputed",
      );
      ensure(
        r &&
          a.message.trim() &&
          db.orders.some(
            (o) =>
              o.number === r.order &&
              o.lines.some((l) => l.sku === r.sku && l.seller === key),
          ),
      );
      (r.history ??= []).push({
        at: Date.now(),
        message: "Seller · " + a.message.trim(),
        status: "Disputed",
      });
      if (db.profiles[r.customerId])
        notify(db.profiles[r.customerId], "Seller responded to " + r.order);
      break;
    }
    case "answer": {
      const q = db.questions?.find((q) => q.id === a.id && q.seller === key);
      ensure(q && a.text.trim());
      q.answer = a.text.trim();
      if (db.profiles[q.buyer])
        notify(db.profiles[q.buyer], s.storeName + " answered your question");
      break;
    }
    case "enrol": {
      const c = db.content?.find(
        (c) => c.id === a.campaign && c.kind === "Campaign" && c.published,
      );
      const product = items.find(
        (p) => p.id === a.product && !s.archived.includes(p.id),
      );
      ensure(
        c &&
          c.end >= today() &&
          product &&
          (!c.target || product.category === c.target) &&
          !db.applications?.some(
            (x) =>
              x.product === a.product &&
              x.campaign === c.id &&
              x.state !== "Rejected",
          ),
        "Check campaign dates, eligibility and previous submissions",
      );
      (db.applications ??= []).push({
        id: id(),
        seller: key,
        campaign: c.id,
        product: product.id,
        state: "Pending",
      });
      break;
    }
    case "verify":
      ensure(!s.verified && !!s.review);
      if (a.kyc) {
        ensure(a.kyc.startsWith("data:image/webp;base64,"));
        s.business.kyc = a.kyc;
      }
      s.business.clarification = a.clarification?.trim() || "";
      s.review = undefined;
      record("Review requested");
      break;
    case "prices": {
      ensure(
        Number.isInteger(a.percent) &&
          a.percent >= -90 &&
          a.percent <= 100 &&
          a.ids.length,
        "Enter a percentage from -90 to 100",
      );
      for (const key of new Set(a.ids)) {
        const draft = s.drafts.find((x) => x.product.id === key);
        ensure(draft?.state !== "Pending", "Wait for pending review");
        const source = draft?.product || items.find((x) => x.id === key);
        ensure(source);
        const product = structuredClone(source);
        for (const variant of product.variants) {
          variant.price = Math.max(
            1,
            Math.round((variant.price * (100 + a.percent)) / 100),
          );
          if (variant.regular && variant.price >= variant.regular)
            variant.regular = undefined;
        }
        product.price = product.variants[0].price;
        s.drafts = [
          { product, state: "Draft" },
          ...s.drafts.filter((x) => x.product.id !== key),
        ];
      }
      break;
    }
    case "save": {
      const p = a.product;
      if (a.submit) validate(db, s, p);
      else
        ensure(
          p.seller === key &&
            p.name.trim() &&
            p.variants.length &&
            p.images.length &&
            (!p.id.startsWith("K") || items.some((x) => x.id === p.id)),
          "Enter a product name before saving.",
        );
      const original = items.find((x) => x.id === p.id);
      p.slug = original?.slug || slug(p.name) + "-" + p.id.toLowerCase();
      p.official = s.isOfficial;
      p.custom = true;
      p.family = p.id;
      p.price = p.variants[0].price;
      p.stock = p.variants[0].stock;
      s.drafts = [
        { product: p, state: a.submit ? "Pending" : "Draft" },
        ...s.drafts.filter((x) => x.product.id !== p.id),
      ];
      record((a.submit ? "Submitted " : "Saved ") + p.name);
      break;
    }
    case "discard":
    case "archive":
    case "restore":
    case "submit":
      for (const id of a.ids) {
        const d = s.drafts.find((x) => x.product.id === id);
        if (a.type === "discard") {
          ensure(d);
          s.drafts = s.drafts.filter((x) => x !== d);
        } else if (a.type === "submit") {
          ensure(d && d.state !== "Pending");
          validate(db, s, d.product);
          d.state = "Pending";
        } else {
          ensure(items.some((x) => x.id === id));
          s.archived = s.archived.filter((x) => x !== id);
          if (a.type === "archive") s.archived.push(id);
        }
      }
      break;
    case "stock":
      for (const { sku, amount } of a.items) {
        const v = items.flatMap((p) => p.variants).find((x) => x.sku === sku);
        ensure(
          v && integer(amount),
          "Use a valid SKU and whole non-negative stock.",
        );
        data.stock[sku] = amount + (db.sold[sku] || 0);
        record("Stock " + sku + " · " + v.stock + " → " + amount);
      }
      break;
    case "ship": {
      const o = db.orders.find((x) => x.number === a.number);
      ensure(
        o && o.lines.some((l) => l.seller === key) && status(o, key) === a.from,
        "Order changed. Refresh and try again.",
      );
      const part = split(o)[key],
        i = steps.indexOf(status(o, key));
      ensure(i >= 0 && i < steps.length - 1, "Order closed");
      if (a.cancel !== undefined) {
        ensure(
          i < 3 && a.cancel.trim(),
          "Enter a cancellation reason before shipping",
        );
        part.reason = a.cancel;
        const lines = o.lines.filter((l) => l.seller === key);
        for (const l of lines)
          db.sold[l.sku] = (db.sold[l.sku] || 0) - l.quantity;
        const p = db.profiles[o.customerId];
        if (p && o.walletPaid) {
          const paid = reimbursements(o),
            last = Object.keys(split(o)).every(
              (k) => k === key || status(o, k) === "Cancelled",
            );
          const share =
            paid
              .filter((l) => l.seller === key)
              .reduce((n, l) => n + l.walletShare, 0) +
            (last
              ? o.walletPaid - paid.reduce((n, l) => n + l.walletShare, 0)
              : 0);
          if (share) credit(p, share, "Cancellation " + o.number);
        }
      }
      const next = a.cancel ? "Cancelled" : steps[i + 1];
      if (next === "Shipped")
        part.tracking = "KX-" + id().slice(0, 8).toUpperCase();
      part.events.push({ stage: next, at: Date.now() });
      sync(o);
      if (db.profiles[o.customerId])
        notify(
          db.profiles[o.customerId],
          s.storeName + " · " + o.number + " " + next,
        );
      record(o.number + " · " + next);
      break;
    }
    case "return": {
      const r = db.returns.find((x) => x.id === a.id),
        o = db.orders.find((x) => x.number === r?.order);
      const l = o?.lines.find((x) => x.sku === r?.sku && x.seller === key);
      const next = a.status as ReturnRequest["status"];
      ensure(
        r &&
          l &&
          o &&
          status(o, key) === "Delivered" &&
          !(
            r.status === "Rejected" &&
            r.history?.some((h) => h.status === "Disputed")
          ) &&
          !r.resolved &&
          a.from === r.status &&
          transitions[r.status]?.includes(next) &&
          a.message.trim(),
        "Enter a response for an eligible return.",
      );
      r.status = next;
      (r.history ??= []).push({
        status: next,
        at: Date.now(),
        message: a.message,
      });
      const p = db.profiles[r.customerId];
      if (next === "Refunded") {
        db.sold[l.sku] = (db.sold[l.sku] || 0) - l.quantity;
        const part = reimbursements(o).find((x) => x.sku === l.sku)!;
        const refund =
          r.refund === "Wallet" ? part.merchandise : part.walletShare;
        if (refund) credit(p, refund, "Refund " + o.number);
      }
      notify(p, o.number + " · " + next + " · " + a.message);
      record(o.number + " · " + next);
      break;
    }
    case "payout":
      ensure(
        integer(a.amount, 1) && a.amount <= balances(sales(db, s), s).available,
        "Insufficient settled balance",
      );
      s.payouts.unshift({
        status: "Pending",
        at: Date.now(),
        amount: a.amount,
      });
      break;
    case "promo": {
      const p = a.promo;
      ensure(
        /^[A-Z0-9_-]{3,24}$/.test(p.code) &&
          !Object.hasOwn(vouchers, p.code) &&
          !data.shops.some((x) => x.promos.some((y) => y.code === p.code)),
        "Choose a unique campaign code.",
      );
      ensure(
        integer(p.value, 1) &&
          (p.kind === "Fixed" || p.value < 100) &&
          integer(p.limit, 1) &&
          integer(p.min) &&
          p.start <= p.end &&
          Number.isFinite(Date.parse(p.start)) &&
          Date.parse(p.end + "T23:00:00Z") > Date.now() &&
          (!p.product || items.some((x) => x.id === p.product)),
        "Check dates, value, eligibility and usage limit.",
      );
      if (p.kind === "Campaign")
        ensure(
          p.product &&
            !p.min &&
            !s.promos.some(
              (x) =>
                x.kind === p.kind &&
                x.product === p.product &&
                x.start <= p.end &&
                p.start <= x.end,
            ),
          "Select one item, zero minimum and non-overlapping dates.",
        );
      s.promos.push(p);
      break;
    }
    case "pause": {
      const p = s.promos.find((x) => x.code === a.code);
      ensure(p);
      p.paused = !p.paused;
      break;
    }
    case "staff": {
      const m = a.staff;
      ensure(
        m.permissions.every((x) =>
          (["products", "inventory", "orders"] as Access[]).includes(x),
        ),
      );
      const existing = s.staff.find((x) => x.id === m.id);
      if (existing) {
        existing.active = m.active;
        existing.title = m.title;
        existing.permissions = m.permissions;
      } else {
        ensure(
          !Object.values(db.users).some((u) => u.email === m.email),
          "This email already has an account.",
        );
        m.id = id();
        db.users[m.id] = {
          id: m.id,
          name: m.email,
          email: m.email,
          phone: "",
          role: "staff",
        };
        db.profiles[m.id] = profile();
        s.staff.push(m);
      }
      record(
        "Staff · " +
          m.email +
          " · " +
          m.title +
          (m.active ? " active" : " disabled"),
      );
      break;
    }
    case "settings": {
      ensure(
        a.data.storeName?.trim() && !taken(db, a.data.storeName, key),
        "Store name unavailable",
      );
      for (const k of [
        "storeName",
        "logo",
        "banner",
        "description",
        "contact",
        "hours",
        "shipping",
        "policy",
        "city",
      ] as const)
        if (k in a.data) s[k] = a.data[k];
      if (a.data.regions)
        for (const row of a.data.regions.split(",")) {
          const [zone, value] = row.split("=");
          ensure(
            zone?.trim() && value?.trim() && integer(Number(value)),
            "Use State=amount, separated by commas",
          );
        }
      if (a.data.low) ensure(integer(+a.data.low), "Enter a whole threshold");
      s.business = {
        ...s.business,
        ...a.data,
        bank: s.business.bank || "Demo bank",
        account: s.business.account || "0000000000",
      };
      break;
    }
    case "review":
    case "message": {
      ensure(a.text.trim());
      if (a.type === "message") {
        const t = db.profiles[a.id]?.threads[key];
        ensure(t);
        t.push(s.storeName + " · " + a.text);
      } else {
        const [customer, sku] = a.id.split("/");
        ensure(
          db.profiles[customer]?.reviews[sku] &&
            items.some((p) => p.variants.some((v) => v.sku === sku)),
        );
        s.replies[a.id] = a.text;
      }
      break;
    }
  }
  record(a.type);
  writeMarket(db);
}
function taken(db: Market, name: string, key = "") {
  return [...base.sellers, ...business(db).shops].some(
    (x) =>
      x.slug !== key &&
      (slug(x.storeName) === slug(name) || x.slug === slug(name)),
  );
}
export function unavailable(name: string) {
  return !slug(name) || taken(readMarket(), name);
}
export async function register(
  data: Record<string, string>,
  password: string,
  otp: string,
) {
  const user = id(),
    digest = await fingerprint(user, password),
    db = readMarket(),
    email = data.email.trim().toLowerCase();
  ensure(
    password.length >= 6 &&
      otp === "123456" &&
      validPhone(data.phone) &&
      data.signature.trim() === data.name.trim() &&
      data.terms &&
      data.account === "0000000000" &&
      data.identity === "DEMO-1234",
    "Check demo identity, OTP, signature, phone and terms.",
  );
  ensure(
    !unavailable(data.storeName) &&
      !Object.values(db.users).some(
        (u) => u.email === email || u.phone === data.phone,
      ),
    "Store, phone or email already registered.",
  );
  const s = shop(
    {
      slug: slug(data.storeName),
      storeName: data.storeName,
      city: data.city,
      description: data.description,
      logo: data.logo,
      banner: data.banner,
      joinedAt: String(new Date().getFullYear()),
      score: 0,
      followers: 0,
      isOfficial: false,
    },
    user,
  );
  s.business = data;
  s.verified = false;
  business(db).shops.push(s);
  db.users[user] = {
    id: user,
    name: data.name,
    email,
    phone: data.phone,
    role: "owner",
    joined: Date.now(),
  };
  db.credentials[user] = digest;
  db.profiles[user] = profile();
  writeMarket(db);
  return user;
}
