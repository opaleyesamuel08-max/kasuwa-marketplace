import { seed } from "./db";
import { inventory, stage } from "./market";
import type { Market, Order } from "@/types/market";
import type { Store, Promo } from "@/types/merchant";
import type { Seller } from "@/types/catalogue";
export const base = seed();
export const primary = "oriki-official-store";
export function shop(s: Seller, owner: string): Store {
  return {
    ...s,
    owner,
    verified: true,
    business: {},
    approved: [],
    drafts: [],
    archived: [],
    staff: [],
    promos: [],
    payouts: [],
    log: [],
    replies: {},
  };
}
export function business(db: Market) {
  if (!db.business) {
    const shops = [primary, "adireya-plus-market"].map((slug) =>
      shop(
        base.sellers.find((s) => s.slug === slug)!,
        "store",
      ),
    );
    shops[0].staff.push({
      id: "staff",
      email: "staff@demo.ng",
      title: "Manager",
      active: true,
      permissions: ["products", "orders"],
    });
    db.business = { shops, stock: {} };
  }
  return db.business;
}
export const listings = (s: Store) => [
  ...s.approved,
  ...base.products.filter(
    (p) => p.seller === s.slug && !s.approved.some((a) => a.id === p.id),
  ),
];
export const activeOrders = (db: Market) =>
  db.orders.filter((o) => stage(o) !== "Cancelled");
export const used = (db: Market, code: string) =>
  activeOrders(db).filter(
    (o) => o.voucher === code || o.lines.some((l) => l.campaign === code),
  );
export const today = (at = Date.now()) =>
  new Date(at + 3600000).toISOString().slice(0, 10);
export const live = (x: Promo, db: Market) =>
  !x.paused &&
  x.start <= today() &&
  x.end >= today() &&
  used(db, x.code).length < x.limit;
function remaining(db: Market, title: string, product: string, cap: number) {
  return (
    cap -
    activeOrders(db)
      .flatMap((o) => o.lines)
      .filter((l) => l.productId === product && l.campaign === title)
      .reduce((n, l) => n + l.quantity, 0)
  );
}
export function storefront(db: Market) {
  const { shops, stock } = business(db),
    verified = shops.filter(
      (s) =>
        s.verified &&
        !s.suspended &&
        !s.closed &&
        (!s.business.holiday || s.business.holiday < today()),
    );
  const sellers = [
    ...base.sellers.filter((x) => !shops.some((s) => s.slug === x.slug)),
    ...verified.map(
      ({
        slug,
        storeName,
        city,
        followers,
        score,
        isOfficial,
        joinedAt,
        banner,
        logo,
        hours,
        contact,
        policy,
        description,
        shipping,
        business,
      }) => ({
        sections: business.sections?.split(","),
        slug,
        storeName,
        city,
        followers,
        score,
        isOfficial,
        joinedAt,
        banner,
        logo,
        hours,
        contact,
        policy,
        description,
        shipping,
      }),
    ),
  ];
  const categories = (db.categories ?? base.categories).filter(
    (c) => !c.hidden,
  );
  const content =
    db.rules?.promotions === false
      ? []
      : (db.content?.filter(
          (c) => c.published && c.start <= today() && today() <= c.end,
        ) ?? []);
  const replacements = verified.flatMap((s) => s.approved);
  const products = [
    ...base.products.map((p) => replacements.find((a) => a.id === p.id) || p),
    ...replacements.filter((a) => !base.products.some((p) => p.id === a.id)),
  ]
    .filter(
      (p) =>
        !db.hidden?.includes(p.id) &&
        categories.some((c) => c.slug === p.category) &&
        sellers.some((s) => s.slug === p.seller),
    )
    .filter((p) => !verified.some((s) => s.archived.includes(p.id)))
    .map((p) => {
      const s = verified.find((s) => s.slug === p.seller);
      const platform: Promo[] = content
        .filter(
          (c) =>
            c.kind === "Voucher" ||
            (((c.kind === "Flash" && c.target === p.id) ||
              (c.kind === "Campaign" &&
                (!c.target || c.target === p.category) &&
                db.applications?.some(
                  (a) =>
                    a.campaign === c.id &&
                    a.state === "Approved" &&
                    a.product === p.id,
                ))) &&
              (!c.cap || remaining(db, c.title, p.id, c.cap) > 0)),
        )
        .map((c) => ({
          value: c.value,
          start: c.start,
          end: c.end,
          code: c.title,
          kind: c.kind !== "Voucher" ? "Campaign" : "Percent",
          min: 0,
          limit: 10000,
          paused: false,
          product: p.id,
        }));
      const promos = [...platform, ...(s?.promos ?? [])].filter(
        (x) => (!x.product || x.product === p.id) && live(x, db),
      );
      const deal = promos.find((x) => x.kind === "Campaign");
      const cap = content.find((x) => x.title === deal?.code)?.cap;
      return {
        ...p,
        regional: Object.fromEntries(
          (s?.business.regions || "")
            .split(",")
            .filter(Boolean)
            .map((row) => {
              const [zone, fee] = row.split("=");
              return [zone.trim(), Number(fee)];
            }),
        ),
        saleLimit:
          deal && cap ? remaining(db, deal.code, p.id, cap) : undefined,
        rules: db.rules
          ? {
              threshold: db.rules.threshold,
              zones: db.rules.zones,
              days: db.rules.days,
            }
          : undefined,
        flash: p.flash || !!deal,
        campaign: deal?.code,
        coupons: promos.filter((x) => x.kind !== "Campaign"),
        oldPrice: deal ? p.price : p.oldPrice,
        variants: p.variants.map((v) => ({
          ...v,
          stock: stock[v.sku] ?? v.stock,
          price: deal
            ? Math.max(1, Math.round((v.price * (100 - deal.value)) / 100))
            : v.price,
        })),
      };
    });
  const result = inventory(
    {
      ...base,
      categories,
      content,
      rules: db.rules,
      products,
      sellers,
      brands: Array.from(
        new Set([
          ...(db.brands ?? []),
          ...base.brands,
          ...products.map((p) => p.brand),
        ]),
      ),
    },
    db.sold,
  );
  for (const p of result.products)
    if (p.campaign || p.custom) {
      const original = products.find((x) => x.id === p.id)!;
      const v =
        original.variants.find((x) => x.stock > (db.sold[x.sku] || 0)) ||
        original.variants[0];
      const raw = (
        replacements.find((x) => x.id === p.id) ||
        base.products.find((x) => x.id === p.id)
      )?.variants.find((x) => x.sku === v.sku);
      p.oldPrice = raw?.regular || raw?.price;
      if (p.oldPrice === p.price) p.oldPrice = undefined;
    }
  return result;
}
export { steps, split, sync, status } from "@/lib/shipments";
import { status } from "@/lib/shipments";
export const amount = (l: Order["lines"][number]) =>
  l.unitPrice * l.quantity - (l.reduction || 0);
// Split customer-paid merchandise and wallet units without losing rounding remainders.
export function reimbursements(o: Order) {
  let gross = o.lines.reduce((sum, l) => sum + amount(l), 0),
    paid = o.subtotal - o.discount,
    wallet = o.walletPaid;
  return o.lines.map((l) => {
    const merchandise = gross ? Math.round((paid * amount(l)) / gross) : 0;
    const walletShare = Math.min(wallet, merchandise);
    gross -= amount(l);
    paid -= merchandise;
    wallet -= walletShare;
    return { ...l, merchandise, walletShare };
  });
}
export function sales(db: Market, s: Store) {
  return db.orders
    .filter((o) => o.lines.some((l) => l.seller === s.slug))
    .map((o) => {
      const lines = o.lines.filter((l) => l.seller === s.slug);
      const state = status(o, s.slug);
      const shipment = o.shipments?.[s.slug];
      const events =
        stage(o) === "Cancelled" ? o.events : shipment?.events || o.events;
      const returned = db.returns.filter(
        (r) => r.order === o.number && lines.some((l) => l.sku === r.sku),
      );
      const gross =
        state === "Cancelled" ? 0 : lines.reduce((n, l) => n + amount(l), 0);
      const refund = gross
        ? lines
            .filter((l) =>
              returned.some((r) => r.sku === l.sku && r.status === "Refunded"),
            )
            .reduce(
              (n, l) =>
                n +
                (returned.find((r) => r.sku === l.sku)?.partial ?? amount(l)),
              0,
            )
        : 0;
      const fee = Math.round(
        !gross
          ? 0
          : lines.reduce((sum, l) => {
              const r = returned.find(
                (r) => r.sku === l.sku && r.status === "Refunded",
              );
              return (
                sum +
                ((amount(l) - (r ? (r.partial ?? amount(l)) : 0)) *
                  (l.rate ?? o.rates?.[s.slug] ?? 5)) /
                  100
              );
            }, 0),
      );
      const release =
        state === "Delivered"
          ? events.at(-1)!.at + (db.rules?.days ?? 7) * 86400000
          : 0;
      const settled =
        release > 0 &&
        release <= Date.now() &&
        returned.every((r) => ["Rejected", "Refunded"].includes(r.status));
      return {
        number: o.number,
        created: o.created,
        city: o.address.city,
        buyer: o.address.name.split(" ")[0],
        method: o.delivery,
        station: o.station,
        state,
        events,
        tracking: shipment?.tracking,
        reason: shipment?.reason,
        lines,
        gross,
        refund,
        fee,
        net: gross - refund - fee,
        settled,
        release,
        returned: returned.map(
          ({
            id,
            order,
            reason,
            sku,
            condition,
            method,
            status,
            history,
            evidence,
            resolved,
            partial,
          }) => ({
            id,
            evidence,
            resolved,
            partial,
            order,
            reason,
            sku,
            condition,
            method,
            status,
            history,
          }),
        ),
      };
    });
}
export function settleWeekly(db: Market, now = Date.now()) {
  let changed = false;
  for (const s of db.business?.shops ?? []) {
    if (
      !s.verified ||
      s.suspended ||
      s.business.weekly !== "On" ||
      now - (s.lastSettlement ?? 0) < 7 * 86400000
    )
      continue;
    const { available } = balances(sales(db, s), s);
    if (available <= 0) continue;
    s.payouts.unshift({ amount: available, at: now, status: "Pending" });
    s.log.unshift({
      at: now,
      actor: "system",
      detail: "Weekly payout requested · " + available,
    });
    s.lastSettlement = now;
    changed = true;
  }
  return changed;
}
export function balances(rows: ReturnType<typeof sales>, s: Store) {
  const paid = s.payouts
    .filter((x) => x.status !== "Rejected")
    .reduce((a, b) => a + b.amount, 0);
  const net = rows.reduce((n, r) => n + r.net, 0),
    pending = rows.reduce((n, r) => n + (r.settled ? 0 : r.net), 0);
  return { paid, net, pending, available: net - paid - pending };
}
