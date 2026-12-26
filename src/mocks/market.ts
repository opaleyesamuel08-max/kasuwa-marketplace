import { galleryFor } from "@/lib/selection";
import type { Market, Profile, Role, User, Order, Stage } from "@/types/market";
import type { Catalogue } from "@/types/catalogue";

export const demos: [string, Role, string][] = [
  ["ada", "customer", "Ada Okafor"],
  ["store", "owner", "Chidi Stores"],
  ["staff", "staff", "Bola Ade"],
  ["admin", "admin", "Amina Yusuf"],
  ["support", "support", "Efe James"],
  ["catalog", "catalog", "Tunde Bello"],
  ["finance", "finance", "Bisi Lawal"],
];
export const key = "kasuwa-market-v2";
export function profile(): Profile {
  return {
    addresses: [],
    wallet: 0,
    ledger: [],
    points: 0,
    used: [],
    rewards: [],
    notifications: [],
    preferences: {},
    cards: [],
    reviews: {},
    threads: {},
    tickets: [],
  };
}
import { stage, sync } from "@/lib/shipments";
export { stage };
export function newMarket(): Market {
  const users: Record<string, User> = {},
    profiles: Record<string, Profile> = {};
  demos.forEach(([id, role, name], i) => {
    users[id] = {
      id,
      role,
      name,
      email: id + "@demo.ng",
      phone: "0800000000" + i,
    };
    profiles[id] = profile();
  });
  const at = Date.now() - 2 * 86400000;
  const address = {
    name: users.ada.name,
    email: users.ada.email,
    phone: users.ada.phone,
    state: "Lagos",
    city: "Ikeja",
    street: "12 Demo Street",
    landmark: "",
  };
  const ada = profiles.ada;
  ada.addresses = [address];
  ada.wallet = 25000;
  ada.ledger = [{ label: "Demo credit", amount: 25000, at }];
  ada.points = 750;
  ada.notifications = [
    { label: "Your sample order was delivered.", read: false },
  ];
  ada.cards = ["Demo Visa •••• 4242"];
  const order: Order = {
    number: "KSW-DEMO-01",
    requestId: "sample",
    customerId: "ada",
    created: at,
    address,
    delivery: "Standard",
    station: "",
    payment: "Card",
    walletPaid: 0,
    voucher: "",
    deliveryFee: 1500,
    subtotal: 6200,
    total: 7700,
    discount: 0,
    lines: [
      {
        sku: "K10033-0",
        productId: "K10033",
        unitPrice: 6200,
        quantity: 1,
        image: "/images/item-32.webp",
        options: { Colour: "Black", Size: "XS" },
        name: "Adireya Plus Men’s Crew Neck T-shirt · Cotton jersey",
        seller: "adireya-plus-market",
      },
    ],
    events: (
      [
        "Placed",
        "Confirmed",
        "Packed",
        "Shipped",
        "Out for delivery",
        "Delivered",
      ] as Stage[]
    ).map((stage, i) => ({ stage, at: at + i * 3600000 })),
  };
  return {
    profiles,
    users,
    credentials: {},
    orders: [order],
    returns: [],
    sold: {},
  };
}
export function readMarket(): Market {
  const data = localStorage.getItem(key);
  if (data) {
    const db: Market = JSON.parse(data);
    // Advance demo tracking against elapsed time, retaining an immutable event history.
    for (const order of db.orders) {
      if (["Cancelled", "Delivered"].includes(stage(order))) continue;
      const stages: Stage[] = [
        "Confirmed",
        "Packed",
        "Shipped",
        "Out for delivery",
        "Delivered",
      ];
      const hours = [1, 3, 8, 22, 24];
      const parts = order.shipments
        ? Object.entries(order.shipments)
            .filter(
              ([key]) =>
                !db.business?.shops.some((s) => s.owner && s.slug === key),
            )
            .map(([, part]) => part)
        : [order];
      for (const part of parts) {
        if (part.events.at(-1)?.stage === "Cancelled") continue;
        stages.forEach((next, i) => {
          const at = order.created + hours[i] * 3600000;
          if (Date.now() >= at && !part.events.some((e) => e.stage === next))
            part.events.push({ stage: next, at });
        });
      }
      if (order.shipments) sync(order);
    }
    return db;
  }
  const initial = newMarket();
  writeMarket(initial);
  return initial;
}
export function track(product: string, event: "views" | "carts") {
  try {
    const db = readMarket();
    const counters = ((db.traffic ??= {})[product] ??= { views: 0, carts: 0 });
    counters[event]++;
    writeMarket(db);
  } catch {
    /* Analytics cannot block shopping when storage is full. */
  }
}
export function writeMarket(data: Market) {
  localStorage.setItem(key, JSON.stringify(data));
}
// Apply deltas to the immutable seed. Repeated queries never subtract twice.
export function inventory(base: Catalogue, sold: Market["sold"]) {
  return {
    ...base,
    products: base.products.map((p) => {
      const variants = p.variants.map((v) => ({
        ...v,
        stock: Math.max(0, v.stock - (sold[v.sku] || 0)),
      }));
      const first = variants.find((v) => v.stock) || variants[0];
      return {
        ...p,
        variants,
        images: p.custom
          ? [first.image, ...p.images.filter((x) => x !== first.image)]
          : galleryFor(first),
        stock: first.stock,
        price: first.price,
        oldPrice: p.oldPrice
          ? Math.round((p.oldPrice * first.price) / p.price)
          : undefined,
      };
    }),
  };
}
