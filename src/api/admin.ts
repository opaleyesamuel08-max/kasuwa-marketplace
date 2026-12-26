import { active, credit, notify, id } from "./market";
import { ensure, moderate, transitions, integer } from "./merchant";
import { readMarket, writeMarket, profile, stage } from "@/mocks/market";
import {
  base,
  business,
  listings,
  shop,
  sales,
  balances,
  split,
  status,
  steps,
  sync,
  reimbursements,
  today,
  amount,
  storefront,
} from "@/mocks/business";
import { slug } from "@/lib/format";
import { vouchers } from "@/lib/pricing";
import type { Role, Market } from "@/types/market";
export const grants: Record<string, string> = {
  overview: "111",
  customers: "201",
  merchants: "121",
  products: "120",
  catalogue: "020",
  orders: "211",
  returns: "201",
  logistics: "000",
  finance: "002",
  promotions: "021",
  content: "020",
  reviews: "020",
  notifications: "000",
  reports: "112",
  staff: "000",
  settings: "000",
  audit: "000",
};
const roles = ["support", "catalog", "finance", "admin"];
export function access(role: string, area: string) {
  if (!Object.hasOwn(grants, area)) return 0;
  return role === "admin" ? 2 : Number(grants[area][roles.indexOf(role)] || 0);
}
type Fields = Record<string, string>;
type Commands = Record<string, (v: Fields, reason: string) => void>;
type Row = {
  key: string;
  name: string;
  state: string;
  details: Record<string, unknown>;
  commands: Commands;
  fields: Fields;
  images: string[];
  date: string;
};
function number(s: string, max = 1000000000, min = 0) {
  const n = Number(s);
  ensure(s?.trim() && integer(n, min) && n <= max, "Check numeric limits");
  return n;
}
function required(s: string) {
  ensure(s?.trim(), "Complete the form");
  return s.trim();
}
function toggle(a: string[], key: string) {
  if (a.includes(key)) a.splice(a.indexOf(key), 1);
  else a.push(key);
}
function build(db: Market, user: string, area: string, from = "", to = "") {
  const role = db.users[user]?.role;
  ensure(access(role, area) && !db.blocked?.[user]?.includes(area));
  const rows: Row[] = [],
    shops = business(db).shops;
  for (const s of base.sellers)
    if (!shops.some((x) => x.slug === s.slug)) shops.push(shop(s, ""));
  const all = Object.values(db.users),
    customers = all.filter((x) => x.role === "customer");
  const rules = (db.rules ??= {}),
    disabled = (db.disabled ??= []),
    hidden = (db.hidden ??= []),
    flags = (db.flags ??= []);
  const orders = db.orders.filter(
    (o) => today(o.created) >= from && (!to || today(o.created) <= to),
  );
  function add(
    key: string,
    name: string,
    state: string,
    details: Row["details"],
    commands: Commands = {},
    fields: Fields = {},
    images: string[] = [],
    date = "",
  ) {
    rows.push({
      key,
      name,
      state,
      details,
      commands: access(role, area) === 2 ? commands : {},
      fields,
      images,
      date,
    });
  }
  const log = (key: string, detail: string) =>
    shops
      .find((s) => s.slug === key)
      ?.log.unshift({ at: Date.now(), actor: user, detail });
  const ping = (uid: string, msg: string) => {
    if (rules.notifications !== false && db.profiles[uid])
      notify(db.profiles[uid], msg);
  };
  if (area === "customers" || area === "staff") {
    for (const u of area === "staff"
      ? all.filter((x) => roles.includes(x.role))
      : customers) {
      const p = db.profiles[u.id],
        history = db.orders.filter((o) => o.customerId === u.id);
      const commands: Commands =
        u.id === user
          ? {}
          : {
              [disabled.includes(u.id) ? "Reactivate" : "Suspend"]: () =>
                toggle(disabled, u.id),
            };
      if (area === "staff" && u.id !== user && u.role !== "admin")
        commands["Restrict modules"] = (v) => {
          const list = v.restricted
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
          ensure(
            list.every((x) => Object.hasOwn(grants, x) && x !== "overview"),
            "Enter module names separated by commas",
          );
          (db.blocked ??= {})[u.id] = list;
        };
      if (area === "staff" && user !== u.id)
        commands.Assign = (v) => {
          ensure(roles.includes(v.role));
          u.role = v.role as Role;
        };
      if (area === "customers") {
        commands["Reset demo password"] = () => {
          delete db.credentials[u.id];
          ping(u.id, "Demo password reset");
        };
        commands.Note = () => {};
        commands["Wallet adjustment"] = (v) => {
          const n = Number(v.adjustment);
          ensure(
            integer(Math.abs(n), 1) && p.wallet + n >= 0,
            "Invalid balance",
          );
          credit(p, n, "Administrative adjustment");
        };
      }
      add(
        u.id,
        u.name,
        disabled.includes(u.id) ? "Suspended" : "Active",
        area === "staff"
          ? { email: u.email, role: u.role }
          : {
              email: u.email,
              wallet: p.wallet,
              orders: history.map((o) => [o.number, stage(o), o.total]),
              spend: history.reduce(
                (n, o) => n + (stage(o) === "Cancelled" ? 0 : o.total),
                0,
              ),
              returns: db.returns
                .filter((r) => r.customerId === u.id)
                .map((r) => ({ order: r.order, status: r.status, sku: r.sku })),
              ledger: p.ledger,
              tickets: p.tickets.map((t) => t.topic),
            },
        commands,
        area === "staff"
          ? { role: u.role, restricted: db.blocked?.[u.id]?.join(",") || "" }
          : { adjustment: "0" },
      );
    }
    if (area === "staff")
      add(
        "invite",
        "Invite administrator",
        "New",
        {},
        {
          Invite: (v) => {
            const email = required(v.email).toLowerCase();
            ensure(
              roles.includes(v.role) &&
                /^\S+@\S+\.\S+$/.test(email) &&
                !all.some((x) => x.email.toLowerCase() === email),
              "Check email and role",
            );
            const key = id();
            db.users[key] = {
              name: required(v.name),
              id: key,
              email,
              phone: "",
              role: v.role as Role,
            };
            db.profiles[key] = profile();
          },
        },
        { name: "", email: "", role: "support" },
      );
  }
  if (["merchants", "finance", "products"].includes(area))
    for (const s of shops) {
      const key = s.slug,
        ledger = sales(db, s),
        balance = balances(ledger, s);
      if (area === "merchants") {
        const commands: Commands = {
          Note: () => {},
          Message: (_, r) => log(key, r),
          Warning: (_, r) => log(key, "Warning · " + r),
          Tier: () => {
            s.isOfficial = !s.isOfficial;
          },
        };
        if (role === "admin")
          commands.Commission = (v) => {
            s.rate = number(v.percent, 100);
          };
        if (s.closed) delete commands.Tier;
        else if (s.verified)
          commands[s.suspended ? "Reactivate" : "Suspend"] = (_, r) => {
            s.suspended = !s.suspended;
            log(key, r);
          };
        else
          for (const action of ["Approve", "Reject", "Request changes"])
            commands[action] = (_, r) => {
              s.verified = action === "Approve";
              s.review = s.verified ? undefined : action;
              log(key, action + " · " + r);
            };
        add(
          key,
          s.storeName,
          s.closed
            ? "Closed"
            : s.suspended
              ? "Suspended"
              : s.verified
                ? "Active"
                : s.review || "Pending",
          {
            city: s.city,
            owner: db.users[s.owner]?.name,
            rating: s.score,
            official: s.isOfficial,
            products: listings(s).length,
            orders: ledger.length,
            gmv: ledger.reduce((n, x) => n + x.gross, 0),
            ...(role === "admin" || role === "catalog"
              ? {
                  document: s.business.document,
                  identity: s.business.identity,
                  registeredName: s.business.name,
                  clarification: s.business.clarification,
                  businessType: s.business.type,
                  description: s.description,
                  activity: s.log,
                }
              : {}),
          },
          commands,
          role === "admin" ? { percent: String(s.rate ?? db.rate ?? 5) } : {},
          (role === "admin" || role === "catalog") && s.business.kyc
            ? [s.business.kyc]
            : [],
        );
      }
      if (area === "finance") {
        add(
          key,
          s.storeName,
          "Balance",
          balance,
          {
            Commission: (v) => {
              s.rate = number(v.percent, 100);
            },
          },
          { percent: String(s.rate ?? db.rate ?? 5) },
        );
        for (const x of ledger)
          add(
            key + "/" + x.number,
            s.storeName,
            x.state === "Cancelled"
              ? "Cancelled"
              : x.settled
                ? "Settled"
                : "Pending settlement",
            {
              gross: x.gross,
              commission: x.fee,
              refund: x.refund,
              earnings: x.net,
            },
            {},
            {},
            [],
            today(x.created),
          );
        for (const p of s.payouts)
          add(
            key + "/" + p.at,
            s.storeName,
            p.status || "Paid",
            { amount: p.amount },
            p.status === "Pending"
              ? {
                  Hold: (_, r) => {
                    p.status = "Held";
                    log(key, "Held · " + r);
                  },
                  Approve: (_, r) => {
                    ensure(balance.available >= 0, "Insufficient funds");
                    p.status = "Paid";
                    log(key, "Paid · " + r);
                  },
                  Reject: (_, r) => {
                    p.status = "Rejected";
                    log(key, "Rejected payout · " + r);
                  },
                }
              : p.status === "Held"
                ? {
                    Release: (_, r) => {
                      p.status = "Pending";
                      log(key, "Released · " + r);
                    },
                  }
                : {},
            {},
            [],
            today(p.at),
          );
      }
      if (area === "products") {
        for (const { product: p, state, reason } of [
          ...s.drafts.filter((d) => d.state !== "Draft"),
          ...listings(s).map((product) => ({
            product,
            state: "Approved",
            reason: "",
          })),
        ]) {
          const commands: Commands = {};
          if (state === "Pending" && s.verified && !s.suspended)
            for (const action of ["Approve", "Reject", "Request corrections"])
              commands[action] = (_, r) =>
                moderate(
                  user,
                  key,
                  p.id,
                  action === "Approve" ? "" : action + " · " + r,
                  undefined,
                  r,
                );
          if (state === "Pending" && s.verified && !s.suspended)
            commands["Edit and approve"] = (v, r) =>
              moderate(
                user,
                key,
                p.id,
                "",
                {
                  name: required(v.name),
                  brand: required(v.brand),
                  description: required(v.description),
                },
                r,
              );
          if (state === "Approved") {
            commands[hidden.includes(p.id) ? "Publish" : "Unpublish"] = (
              _,
              r,
            ) => {
              toggle(hidden, p.id);
              log(key, p.name + " · " + r);
            };
            commands[flags.includes(p.id) ? "Clear flag" : "Flag"] = () =>
              toggle(flags, p.id);
          }
          add(
            p.id + (state === "Approved" ? "" : "/revision"),
            p.name,
            state !== "Approved"
              ? state
              : hidden.includes(p.id)
                ? "Unpublished"
                : flags.includes(p.id)
                  ? "Flagged"
                  : state,
            {
              seller: key,
              category: p.category,
              sub: p.sub,
              brand: p.brand,
              price: p.price,
              description: p.description,
              specifications: p.specs,
              variants: p.variants.map(
                ({ sku, price, stock, options, size, colour }) => ({
                  sku,
                  price,
                  stock,
                  options,
                  size,
                  colour,
                }),
              ),
              reason,
            },
            commands,
            state === "Pending"
              ? { name: p.name, brand: p.brand, description: p.description }
              : {},
            p.images,
          );
        }
      }
    }
  if (area === "finance") {
    const pending = shops.filter((s) =>
      s.payouts.some((p) => p.status === "Pending"),
    );
    if (pending.length)
      add(
        "batch",
        "Pending payout batch",
        "Batch",
        {
          stores: pending.map((s) => [
            s.storeName,
            s.payouts
              .filter((p) => p.status === "Pending")
              .reduce((n, p) => n + p.amount, 0),
          ]),
        },
        {
          "Mark batch paid": (_, r) => {
            for (const s of pending) {
              ensure(
                balances(sales(db, s), s).available >= 0,
                "Insufficient settled funds",
              );
              for (const p of s.payouts)
                if (p.status === "Pending") p.status = "Paid";
              log(s.slug, "Batch paid · " + r);
            }
          },
        },
      );
  }
  if (area === "orders" || area === "logistics")
    for (const o of orders)
      for (const [seller, shipment] of Object.entries(split(o))) {
        const state = status(o, seller),
          next = steps[steps.indexOf(state) + 1],
          commands: Commands = { Note: () => {} };
        if (state !== "Cancelled" && next)
          commands["Assign courier"] = (v, r) => {
            ensure(
              [
                rules.partner || "Kasuwa Express",
                ...(rules.partners ?? []),
              ].includes(v.courier),
              "Choose a registered partner",
            );
            shipment.partner = v.courier;
            log(seller, v.courier + " · " + r);
            ping(o.customerId, o.number + " · " + v.courier);
          };
        if (state !== "Cancelled" && next)
          commands["Advance to " + next] = () => {
            if (next === "Shipped")
              shipment.tracking ??= "KX-" + id().slice(0, 8);
            shipment.events.push({ stage: next, at: Date.now() });
            sync(o);
            ping(o.customerId, o.number + " · " + next);
            log(seller, o.number + " · " + next);
          };
        if (
          area === "orders" &&
          state === "Delivered" &&
          db.profiles[o.customerId]
        ) {
          for (const line of reimbursements(o).filter(
            (l) =>
              l.seller === seller &&
              !db.returns.some((r) => r.order === o.number && r.sku === l.sku),
          )) {
            commands["Refund " + line.sku] = (v, reason) => {
              const full = !v.partial?.trim();
              const value = full
                ? line.merchandise
                : number(v.partial, line.merchandise - 1, 1);
              ensure(value > 0, "No refundable value");
              const payout = Math.min(line.walletShare, value);
              if (payout)
                credit(db.profiles[o.customerId], payout, "Refund " + o.number);
              if (full)
                db.sold[line.sku] = (db.sold[line.sku] || 0) - line.quantity;
              const at = Date.now();
              db.returns.unshift({
                id: id(),
                customerId: o.customerId,
                order: o.number,
                sku: line.sku,
                reason,
                condition: "Administrative adjustment",
                method: full ? "Returned" : "Buyer keeps item",
                refund: "Original method",
                partial: full ? undefined : value,
                status: "Refunded",
                resolved: true,
                requestedAt: at,
                history: [{ at, status: "Refunded", message: reason }],
              });
              const message = o.number + " · Refund ₦" + value + " · " + reason;
              ping(o.customerId, message);
              log(seller, message);
            };
          }
        }
        if (state === "Shipped" || state === "Out for delivery")
          commands["Delivery failed"] = (_, r) => {
            shipment.reason = r;
            ping(o.customerId, "Delivery failed · " + r);
            log(seller, r);
          };
        add(
          o.number + "/" + seller,
          seller,
          state,
          {
            seller,
            customer: o.customerId,
            zone: o.address.state,
            payment: o.payment,
            status:
              state === "Cancelled"
                ? "Cancelled"
                : o.payment === "Pay on delivery" && state !== "Delivered"
                  ? "Due"
                  : "Paid",
            items: o.lines.filter((l) => l.seller === seller),
            delivery: o.delivery,
            partner: shipment.partner || rules.partner || "Kasuwa Express",
            partners: [
              rules.partner || "Kasuwa Express",
              ...(rules.partners ?? []),
            ],
            tracking: shipment.tracking,
            failed: shipment.reason,
            timeline: shipment.events,
          },
          commands,
          state === "Delivered"
            ? { partial: "" }
            : {
                courier: shipment.partner || rules.partner || "Kasuwa Express",
              },
          [],
          today(o.created),
        );
      }
  if (area === "logistics") {
    const parts = orders.flatMap((o) => Object.values(split(o)));
    add("performance", "Delivery performance", "Summary", {
      shipments: parts.length,
      delivered: parts.filter((x) => x.events.at(-1)?.stage === "Delivered")
        .length,
      failed: parts.filter(
        (x) => x.reason && x.events.at(-1)?.stage !== "Cancelled",
      ).length,
    });
  }
  if (area === "logistics")
    add(
      "delivery",
      "Delivery network",
      "Configuration",
      {
        partner: rules.partner,
        partners: rules.partners,
        zones: rules.zones,
        stations: rules.stations,
      },
      {
        Save: (v) => {
          rules.partner = required(v.partner);
          rules.partners = (v.partners || "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
          rules.stations = v.stations
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
          if (v.zone) (rules.zones ??= {})[v.zone] = number(v.surcharge);
        },
      },
      {
        partner: rules.partner || "Kasuwa Express",
        partners: rules.partners?.join(",") || "",
        stations: rules.stations?.join(",") || "",
        zone: "",
        surcharge: "1200",
      },
    );
  if (area === "returns")
    for (const r of db.returns) {
      const o = db.orders.find((x) => x.number === r.order),
        line = o && reimbursements(o).find((x) => x.sku === r.sku);
      if (!o || !line) continue;
      const commands: Commands = {};
      const resolved =
        r.resolved ||
        (r.history?.some((x) => x.status === "Disputed") &&
          r.status === "Rejected");
      if (
        !resolved &&
        status(o, line.seller) === "Delivered" &&
        r.status === "Disputed" &&
        line.merchandise > 1
      ) {
        commands["Partial refund"] = (v, reason) => {
          ensure(
            !db.returns.some(
              (x) =>
                x.order === r.order &&
                x.sku === r.sku &&
                x.status === "Refunded",
            ),
          );
          const n = number(v.partial, line.merchandise - 1, 1);
          r.partial = n;
          r.status = "Refunded";
          r.resolved = true;
          const wallet =
            r.refund === "Wallet" ? n : Math.min(n, line.walletShare);
          if (wallet)
            credit(
              db.profiles[r.customerId],
              wallet,
              "Partial refund " + r.order,
            );
          const message = "Partial refund " + n + " · " + reason;
          (r.history ??= []).push({
            at: Date.now(),
            status: "Refunded",
            message,
          });
          ping(r.customerId, r.order + " · " + message);
          log(line.seller, r.order + " · " + message);
        };
      }
      if (!resolved && status(o, line.seller) === "Delivered")
        for (const next of r.status === "Disputed"
          ? (["Refunded", "Rejected"] as const)
          : (transitions[r.status] ?? []))
          commands[next] = (_, reason) => {
            if (next === "Refunded") {
              ensure(
                !db.returns.some(
                  (x) =>
                    x.order === r.order &&
                    x.sku === r.sku &&
                    x.status === "Refunded",
                ),
              );
              db.sold[line.sku] = (db.sold[line.sku] || 0) - line.quantity;
              const n =
                r.refund === "Wallet" ? line.merchandise : line.walletShare;
              if (n) credit(db.profiles[r.customerId], n, "Refund " + r.order);
            }
            if (r.status === "Disputed" || next === "Refunded")
              r.resolved = true;
            r.status = next;
            (r.history ??= []).push({
              at: Date.now(),
              status: next,
              message: reason,
            });
            ping(r.customerId, r.order + " · " + next + " · " + reason);
            log(line.seller, r.order + " · " + next + " · " + reason);
          };
      add(
        r.id,
        line.name,
        resolved ? "Resolved" : r.status,
        {
          ...r,
          evidence: r.evidence ? "Attached" : "Product image",
          seller: line.seller,
          amount: line.merchandise,
          priority: r.status === "Disputed" ? "High" : "Normal",
          reviewDue: (r.requestedAt ?? o.created) + 48 * 3600000,
        },
        commands,
        r.status === "Disputed" ? { partial: "" } : {},
        [r.evidence || line.image],
        today(r.requestedAt ?? o.created),
      );
    }
  if (area === "reviews") {
    const hidden = (db.hiddenReviews ??= []);
    for (const [uid, p] of Object.entries(db.profiles))
      for (const [sku, r] of Object.entries(p.reviews)) {
        const key = uid + "/" + sku;
        add(
          key,
          r.title,
          hidden.includes(key) ? "Hidden" : r.score < 3 ? "Flagged" : "Visible",
          { sku, score: r.score, text: r.text },
          {
            [hidden.includes(key) ? "Restore" : "Hide"]: () =>
              toggle(hidden, key),
          },
        );
      }
  }
  if (area === "notifications")
    add(
      "compose",
      "Compose demo notification",
      "Draft",
      { channels: "Inbox, Email, SMS", audiences: "customers, merchants, all" },
      {
        Send: (v) => {
          ensure(
            ["Inbox", "Email", "SMS"].includes(v.channel) &&
              ["customers", "merchants", "all"].includes(v.audience),
            "Check audience and channel",
          );
          const message = required(v.message);
          if (v.audience !== "merchants")
            for (const u of customers) ping(u.id, v.channel + " · " + message);
          if (v.audience !== "customers")
            for (const s of shops)
              if (s.owner) log(s.slug, v.channel + " · " + message);
          (db.broadcasts ??= []).unshift({
            at: Date.now(),
            channel: v.channel,
            message,
            audience: v.audience,
          });
        },
      },
      { channel: "Inbox", audience: "customers", message: "" },
    );
  if (area === "notifications")
    db.broadcasts?.forEach((x, i) => add("sent/" + i, x.message, "Sent", x));
  if (area === "catalogue") {
    const cats = (db.categories ??= structuredClone(base.categories));
    add(
      "new",
      "Add category or brand",
      "New",
      {},
      {
        Category: (v) => {
          const name = required(v.name),
            key = slug(name);
          ensure(key && key !== "new" && !cats.some((c) => c.slug === key));
          cats.push({
            name,
            slug: key,
            image: number(v.image, 255),
            subs: [required(v.sub)],
          });
        },
        Brand: (v) => {
          const name = required(v.name);
          ensure(
            slug(name) &&
              ![...base.brands, ...(db.brands ?? [])].some(
                (b) => slug(b) === slug(name),
              ),
            "Choose a unique brand name",
          );
          (db.brands ??= []).push(name);
        },
      },
      { name: "", image: "1", sub: "" },
    );
    cats.forEach((c, i) =>
      add(
        c.slug,
        c.name,
        c.hidden ? "Hidden" : "Visible",
        {
          subcategories: c.subs,
          children: c.children,
          attributes: c.attributes,
          position: i + 1,
        },
        {
          Save: (v) => {
            c.name = required(v.name);
            c.image = number(v.image, 255);
            c.description = v.description;
            if (v.commission) c.commission = number(v.commission, 100);
            else c.commission = undefined;
            if (v.leaf) {
              ensure(
                c.subs.includes(v.parent),
                "Select an existing parent subcategory",
              );
              const list = ((c.children ??= {})[v.parent] ??= []);
              if (!list.includes(v.leaf)) list.push(required(v.leaf));
            }
            if (v.field) {
              ensure(
                ["text", "number", "select", "multi-select", "colour"].includes(
                  v.dataType,
                ),
                "Choose an attribute type",
              );
              (c.attributes ??= {})[required(v.field)] = v.dataType;
            }
            c.attribute = v.attribute;
            c.option = v.option;
            if (v.sub && !c.subs.includes(v.sub)) c.subs.push(required(v.sub));
            cats.splice(i, 1);
            cats.splice(number(v.position, cats.length + 1, 1) - 1, 0, c);
          },
          [c.hidden ? "Show" : "Hide"]: () => {
            ensure(c.hidden || cats.filter((x) => !x.hidden).length > 1);
            c.hidden = !c.hidden;
          },
        },
        {
          name: c.name,
          image: String(c.image),
          description: c.description || "",
          commission: String(c.commission ?? ""),
          parent: c.subs[0],
          leaf: "",
          field: "",
          dataType: "text",
          attribute: c.attribute || "",
          option: c.option || "",
          sub: "",
          position: String(i + 1),
        },
      ),
    );
    for (const b of [...new Set([...base.brands, ...(db.brands ?? [])])]) {
      const info = rules.brandProfiles?.[b];
      add(
        "brand/" + b,
        b,
        "Brand",
        { description: info?.description, store: info?.store },
        {
          Save: (v) => {
            ensure(
              !v.store ||
                shops.some(
                  (s) => s.slug === v.store && s.verified && !s.suspended,
                ),
              "Enter a verified store slug",
            );
            ensure(!v.logo || v.logo.startsWith("data:image/webp;base64,"));
            (rules.brandProfiles ??= {})[b] = {
              description: v.description,
              store: v.store,
              logo: v.logo,
            };
          },
        },
        {
          logo: info?.logo || "",
          description: info?.description || "",
          store: info?.store || "",
        },
      );
    }
  }
  if (area === "content") {
    const sections = [
      "Hero",
      "Shortcuts",
      "Flash",
      "Categories",
      "Top",
      "Deals",
      "Cheap",
      "Phones",
      "Home",
      "Appliances",
      "Fashion",
      "Grocery",
      "Recommended",
      "Stores",
      "Recent",
      "Brands",
      "About",
    ];
    add(
      "home",
      "Homepage builder",
      "Layout",
      {
        instructions:
          "Drag sections or use the arrows. Enter hidden section names separated by commas.",
      },
      {
        Save: (v) => {
          const home = v.home.split(",");
          ensure(
            home.length === sections.length &&
              sections.every((x) => home.includes(x)),
          );
          rules.home = home;
          rules.disabledSections = v.disabledSections
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
          ensure(rules.disabledSections.every((x) => sections.includes(x)));
        },
      },
      {
        home: (rules.home ?? sections).join(","),
        disabledSections: rules.disabledSections?.join(",") || "",
      },
    );
  }
  if (area === "promotions")
    for (const a of db.applications ?? []) {
      const c = db.content?.find((c) => c.id === a.campaign);
      if (!c) continue;
      add(
        a.id,
        c.title + " · " + a.seller,
        a.state,
        { product: a.product, discount: c.value },
        a.state === "Pending"
          ? {
              Approve: (_, r) => {
                ensure(c.published && c.end >= today());
                a.state = "Approved";
                log(a.seller, c.title + " approved · " + r);
              },
              Reject: (_, r) => {
                a.state = "Rejected";
                log(a.seller, c.title + " rejected · " + r);
              },
            }
          : {},
      );
    }
  if (area === "promotions" || area === "content") {
    const kinds =
      area === "content"
        ? ["Hero", "Banner", "FAQ", "Page", "Merchant", "Product", "Category"]
        : ["Voucher", "Flash", "Campaign"];
    const items = (db.content ??= []);
    for (const c of [
      {
        id: "new",
        kind: kinds[0],
        title: "",
        target: "",
        start: today(),
        end: today(),
        value: 0,
        published: false,
      },
      ...items.filter((x) => kinds.includes(x.kind)),
    ]) {
      const save = (v: Fields, published: boolean) => {
        const title = required(v.title),
          value = number(v.value, 99, area === "promotions" ? 1 : 0);
        ensure(
          kinds.includes(v.kind) &&
            v.start <= v.end &&
            [v.start, v.end].every(
              (d) =>
                /^\d{4}-\d\d-\d\d$/.test(d) &&
                Number.isFinite(Date.parse(d)) &&
                new Date(d).toISOString().slice(0, 10) === d,
            ),
          "Invalid schedule",
        );
        if (v.kind === "Flash")
          ensure(
            !items.some(
              (x) =>
                x !== c &&
                x.published &&
                x.kind === "Flash" &&
                x.target === v.target &&
                x.start <= v.end &&
                x.end >= v.start,
            ),
            "Conflicting flash sale",
          );
        if (v.kind === "Voucher")
          ensure(
            /^[A-Z0-9]{3,20}$/.test(title) &&
              !Object.hasOwn(vouchers, title) &&
              !shops.some((s) => s.promos.some((p) => p.code === title)) &&
              !items.some((x) => x !== c && x.title === title),
            "Use a unique uppercase code",
          );
        if (["Product", "Flash"].includes(v.kind))
          ensure(
            storefront(db).products.some((p) => p.id === v.target),
            "Enter a live product ID",
          );
        if (v.kind === "Merchant")
          ensure(
            shops.some(
              (s) => s.slug === v.target && s.verified && !s.suspended,
            ),
          );
        if (v.kind === "Category")
          ensure(
            (db.categories ?? base.categories).some(
              (x) => x.slug === v.target && !x.hidden,
            ),
          );
        if (["Hero", "Banner"].includes(v.kind))
          ensure(
            /^\/[a-z0-9/-]*$/i.test(v.target) && !v.target.startsWith("//"),
            "Enter a local path",
          );
        if (v.kind === "Campaign" && v.target)
          ensure(
            (db.categories ?? base.categories).some(
              (x) => x.slug === v.target && !x.hidden,
            ),
            "Enter an eligible category slug or leave blank",
          );
        if (["Page", "FAQ"].includes(v.kind)) required(v.target);
        for (const src of [v.image, v.mobile])
          if (src)
            ensure(
              src.startsWith("data:image/webp;base64,") && src.length < 900000,
              "Upload a smaller image",
            );
        Object.assign(c, {
          image: v.image,
          mobile: v.mobile,
          cap: v.cap ? number(v.cap, 100000, 1) : undefined,
          kind: v.kind,
          title,
          target: v.target,
          start: v.start,
          end: v.end,
          value,
          published,
        });
        if (c.id === "new") {
          c.id = id();
          items.unshift(c);
        }
      };
      add(
        c.id,
        c.title || "Create " + area,
        c.published ? "Published" : "Draft",
        {
          types: kinds,
          target: c.target,
          start: c.start,
          end: c.end,
          discount: c.value,
          uses: db.orders.filter(
            (o) =>
              o.voucher === c.title ||
              o.lines.some((l) => l.campaign === c.title),
          ).length,
        },
        {
          Publish: (v) => save(v, true),
          "Save as draft": (v) => save(v, false),
        },
        {
          kind: c.kind,
          image: c.image || "",
          mobile: c.mobile || "",
          cap: String(c.cap ?? ""),
          title: c.title,
          target: c.target,
          start: c.start,
          end: c.end,
          value: String(c.value),
        },
      );
    }
  }
  if (area === "settings")
    add(
      "rules",
      "Marketplace preferences",
      "Active",
      rules,
      {
        Save: (v) => {
          db.rate = number(v.percent, 100);
          rules.name = v.name?.trim() || "Kasuwa";
          const vat = Number(v.vat ?? 7.5);
          ensure(Number.isFinite(vat) && vat >= 0 && vat <= 100);
          rules.vat = vat;
          rules.podLimit = number(v.podLimit);
          rules.threshold = number(v.threshold);
          rules.days = number(v.days, 90, 1);
        },
        "Toggle maintenance": () => {
          rules.maintenance = !rules.maintenance;
        },
        "Toggle notifications": () => {
          rules.notifications = rules.notifications === false;
        },
        "Toggle promotions": () => {
          rules.promotions = rules.promotions === false;
        },
      },
      {
        name: rules.name || "Kasuwa",
        vat: String(rules.vat ?? 7.5),
        percent: String(db.rate ?? 5),
        podLimit: String(rules.podLimit ?? 200000),
        threshold: String(rules.threshold ?? 25000),
        days: String(rules.days ?? 7),
      },
    );
  if (area === "audit")
    db.audit?.forEach((a, i) =>
      add(
        String(i),
        a.action + " · " + a.target,
        a.area,
        { ...a, outcome: a.failed ? "Failed" : "Success" },
        {},
        {},
        [],
        today(a.at),
      ),
    );
  if (area === "finance") {
    const entries = shops.flatMap((s) => sales(db, s));
    for (const month of new Set(
      entries.map((x) => today(x.created).slice(0, 7)),
    )) {
      const list = entries.filter((x) => today(x.created).startsWith(month));
      add("month/" + month, month, "Monthly commission", {
        gross: list.reduce((n, x) => n + x.gross, 0),
        commission: list.reduce((n, x) => n + x.fee, 0),
        refunds: list.reduce((n, x) => n + x.refund, 0),
      });
    }
    for (const r of db.returns.filter((r) => r.status === "Refunded")) {
      const o = db.orders.find((o) => o.number === r.order);
      if (!o) continue;
      const line = reimbursements(o).find((x) => x.sku === r.sku);
      if (line)
        add(
          "refund/" + r.id,
          r.order,
          "Refund",
          {
            seller: line.seller,
            sku: r.sku,
            amount: r.partial ?? line.merchandise,
            method: r.refund,
            wallet:
              r.refund === "Wallet"
                ? (r.partial ?? line.merchandise)
                : Math.min(r.partial ?? line.merchandise, line.walletShare),
          },
          {},
          {},
          [],
          today(r.history?.at(-1)?.at ?? o.created),
        );
    }
  }
  if (area === "overview" || area === "reports") {
    const ledger = shops
      .flatMap((s) => sales(db, s))
      .filter((x) => orders.some((o) => o.number === x.number));
    const lines = orders
      .filter((o) => stage(o) !== "Cancelled")
      .flatMap((o) =>
        o.lines.filter((l) => status(o, l.seller) !== "Cancelled"),
      );
    const totals = (list: typeof ledger) => ({
      GMV: list.reduce((n, x) => n + x.gross, 0),
      Revenue: list.reduce((n, x) => n + x.fee, 0),
      Refunds: list.reduce((n, x) => n + x.refund, 0),
    });
    const returns = db.returns.filter((r) =>
      orders.some((o) => o.number === r.order),
    );
    add("metrics", "Overview", "Totals", {
      ...totals(ledger),
      Orders: orders.length,
      "Pending orders": orders.filter(
        (o) => !["Cancelled", "Delivered"].includes(stage(o)),
      ).length,
      Customers: customers.length,
      "Active customers": customers.filter((u) => !disabled.includes(u.id))
        .length,
      Merchants: shops.length,
      "Active merchants": shops.filter((s) => s.verified && !s.suspended)
        .length,
      "Pending verification": shops.filter((s) => !s.verified).length,
      "Active products": storefront(db).products.length,
      "Pending products": shops
        .flatMap((s) => s.drafts)
        .filter((d) => d.state === "Pending").length,
      "Open disputes": returns.filter((r) => r.status === "Disputed").length,
      "Pending payouts": shops
        .flatMap((s) => s.payouts)
        .filter((p) => p.status === "Pending").length,
      "Return rate %": lines.length
        ? Math.round((100 * returns.length) / lines.length)
        : 0,
    });
    for (const o of orders.slice(0, 5))
      add("recent/" + o.number, o.number, "Recent", {
        status: stage(o),
        total: o.total,
        created: o.created,
      });
    for (let hour = 0; hour < 24; hour++) {
      const count = orders.filter(
        (o) =>
          today(o.created) === today() &&
          new Date(o.created + 3600000).getUTCHours() === hour,
      ).length;
      if (count) add("hour/" + hour, hour + "h", "Hourly", { Orders: count });
    }
    if (from && to && to >= from) {
      const prior = today(
        Date.parse(from) - (Date.parse(to) - Date.parse(from) + 86400000),
      );
      const previous = db.orders.filter(
        (o) => today(o.created) >= prior && today(o.created) < from,
      );
      add("comparison", prior + " until " + from, "Previous period", {
        Orders: previous.length,
        ...totals(
          shops
            .flatMap((s) => sales(db, s))
            .filter((x) => previous.some((o) => o.number === x.number)),
        ),
      });
    }
    for (const day of [...new Set(orders.map((o) => today(o.created)))].sort())
      add(day, day, "Daily", {
        ...totals(ledger.filter((x) => today(x.created) === day)),
        Orders: orders.filter((o) => today(o.created) === day).length,
      });
    const joined = all.filter(
      (u) =>
        u.joined &&
        ["owner", "customer"].includes(u.role) &&
        today(u.joined) >= from &&
        (!to || today(u.joined) <= to),
    );
    for (const day of new Set(joined.map((u) => today(u.joined)))) {
      const daily = joined.filter((u) => today(u.joined) === day);
      add("growth/" + day, day, "Registrations", {
        Customers: daily.filter((u) => u.role === "customer").length,
        Merchants: daily.filter((u) => u.role === "owner").length,
      });
    }
    for (const field of ["state", "payment"] as const) {
      const label = (o: (typeof orders)[number]) =>
        field === "state" ? o.address.state : o.payment;
      for (const key of new Set(orders.map(label))) {
        const group = orders.filter((o) => label(o) === key);
        add(field + "/" + key, key, field, {
          Orders: group.length,
          ...totals(
            ledger.filter((x) => group.some((o) => o.number === x.number)),
          ),
        });
      }
    }
    for (const field of ["category", "seller", "name"] as const)
      for (const key of new Set(lines.map((l) => l[field])))
        add(field + key, key || "Other", field, {
          GMV: lines
            .filter((l) => l[field] === key)
            .reduce((n, l) => n + amount(l), 0),
        });
    for (const state of [...steps, "Cancelled"])
      add(state, state, "Fulfilment", {
        Orders: orders.filter((o) => stage(o) === state).length,
      });
  }
  return rows;
}
export function directory(user: string, area: string, from = "", to = "") {
  active(user);
  const db = readMarket(),
    role = db.users[user]?.role;
  const rows = build(db, user, area, from, to).map(({ commands, ...r }) => ({
    ...r,
    actions: Object.keys(commands),
  }));
  return {
    rows,
    role,
    activity: (db.audit || [])
      .filter(
        (a) =>
          !db.blocked?.[user]?.includes(a.area) &&
          access(role, a.area) &&
          (area === "overview" || area === a.area),
      )
      .slice(0, 100)
      .map((a) => ({
        ...a,
        reason: access(role, a.area) === 2 ? a.reason : "",
      })),
  };
}
function execute(
  user: string,
  area: string,
  key: string,
  action: string,
  v: Fields,
  reason: string,
) {
  active(user);
  const db = readMarket();
  ensure(
    access(db.users[user]?.role, area) === 2 && reason.trim(),
    "Access denied or reason missing",
  );
  const row = build(db, user, area).find((x) => x.key === key);
  ensure(
    row && Object.hasOwn(row.commands, action),
    "Action unavailable. Refresh the record.",
  );
  const summary = (fields: Fields) =>
    JSON.stringify(fields, (_, v) =>
      typeof v === "string" && v.startsWith("data:") ? "Attachment" : v,
    );
  const before =
    row.state +
    (["settings", "catalogue", "staff", "logistics"].includes(area)
      ? " " + summary(row.fields)
      : "");
  row.commands[action](v, reason);
  if (area === "products" && key.endsWith("/revision")) return;
  const updated = build(db, user, area).find((x) => x.key === key);
  const after =
    (updated?.state || "Updated") +
    (["settings", "catalogue", "staff", "logistics"].includes(area)
      ? " " + summary(updated?.fields ?? {})
      : "");
  (db.audit ??= []).unshift({
    actor: user,
    area,
    at: Date.now(),
    action,
    target: key,
    before,
    after,
    reason,
  });
  writeMarket(db);
}

export function administer(...args: Parameters<typeof execute>) {
  try {
    execute(...args);
  } catch (error) {
    const [user, area, target, action] = args;
    try {
      active(user);
      const db = readMarket();
      if (roles.includes(db.users[user]?.role)) {
        (db.audit ??= []).unshift({
          actor: user,
          area,
          target,
          action,
          at: Date.now(),
          before: "Unchanged",
          after: "Unchanged",
          failed: true,
          reason: String(error),
        });
        writeMarket(db);
      }
    } catch {}
    throw error;
  }
}
