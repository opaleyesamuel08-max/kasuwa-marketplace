import type { Product, Variant } from "@/types/catalogue";
export type CartLine = {
  productId: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  image: string;
  options: Record<string, string>;
};
export type Selection = {
  product: Product;
  variant: Variant;
  quantity: number;
};
import { create } from "zustand";
import { track } from "@/mocks/market";
import { persist } from "zustand/middleware";
type Lists = "saved" | "compare" | "following" | "votes" | "reminders";
const initial = {
  owner: "guest",
  voucher: "",
  later: [] as CartLine[],
  cart: [] as CartLine[],
  city: "Lagos",
  state: "Lagos",
  recent: [] as string[],
  searches: [] as string[],
  saved: [] as string[],
  compare: [] as string[],
  following: [] as string[],
  votes: [] as string[],
  reminders: [] as string[],
  dismissed: false,
  newsletter: false,
};
type State = typeof initial & {
  panel: string;
  notice: string;
  update: (values: Partial<typeof initial>) => void;
  open: (panel: string) => void;
  tell: (notice: string) => void;
  toggle: (key: Lists, id: string) => void;
  reset: () => void;
  switchOwner: (owner: string) => void;
  add: (...items: Selection[]) => void;
  removeLine: (sku: string) => void;
};
export const useShop = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      panel: "",
      notice: "",
      open: (panel) => set({ panel }),
      tell: (notice) => set({ notice }),
      update: (values) => set(values),
      toggle: (key, id) => {
        const list = get()[key],
          remove = list.includes(id);
        if (!remove && key === "compare" && list.length >= 4)
          return get().tell("Compare up to four products");
        set({ [key]: remove ? list.filter((x) => x !== id) : [...list, id] });
      },

      removeLine: (sku) =>
        set({ cart: get().cart.filter((item) => item.sku !== sku) }),
      add: (...items) => {
        const cart = [...get().cart];
        for (const { product, variant, quantity } of items) {
          const existing = cart.find((line) => line.sku === variant.sku);
          const total = (existing?.quantity ?? 0) + quantity;
          if (
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            total > variant.stock
          ) {
            get().tell(
              "Only " +
                variant.stock +
                " available for this option, including units already in your cart.",
            );
            return;
          }
          const line = {
            productId: product.id,
            sku: variant.sku,
            unitPrice: variant.price,
            quantity: total,
            image: variant.image,
            options: variant.options,
          };
          if (existing) cart[cart.indexOf(existing)] = line;
          else cart.push(line);
        }
        set({ cart, panel: "Cart", notice: "" });
        for (const item of items) track(item.product.id, "carts");
      },
      switchOwner: (owner) => {
        const prev = get();
        if (prev.owner === owner) {
          set({ panel: "" });
          return;
        }
        const key = (id: string) => "kasuwa-basket-" + id;
        const incoming: typeof initial = JSON.parse(
          localStorage.getItem(key(owner)) || "null",
        ) || { ...initial };
        if (prev.owner === "guest" && owner !== "guest") {
          const lines = [...incoming.cart];
          for (const line of prev.cart) {
            const found = lines.find((x) => x.sku === line.sku);
            if (found) found.quantity += line.quantity;
            else lines.push(line);
          }
          incoming.cart = lines;
          incoming.saved = Array.from(
            new Set([...incoming.saved, ...prev.saved]),
          );
          incoming.later = [
            ...incoming.later,
            ...prev.later.filter(
              (l) => !incoming.later.some((i) => i.sku === l.sku),
            ),
          ];
          localStorage.removeItem(key("guest"));
        } else {
          const copy = Object.fromEntries(
            Object.keys(initial).map((k) => [
              k,
              prev[k as keyof typeof initial],
            ]),
          );
          localStorage.setItem(key(prev.owner), JSON.stringify(copy));
        }
        set({ ...initial, ...incoming, owner, notice: "", panel: "" });
      },
      reset: () => {
        localStorage.removeItem("simulate");
        set({
          ...initial,
          owner: get().owner,
          panel: "",
          notice: "Demo preferences reset",
        });
      },
    }),
    {
      name: "kasuwa-shop",
      version: 1,
      // The previous generator assigned every 32nd ID to the same family.
      // Keep legacy preferences attached to that product rather than an unrelated new ID.
      migrate: (raw, version) => {
        const old = raw as State;
        if (version !== 0) return old;
        const legacy = (id: string) =>
          id.replace(
            /^K(\d+)/,
            (_, n) => "K" + (10001 + ((Number(n) - 10001) % 32)),
          );
        const ids = (values: string[] = []) =>
          Array.from(new Set(values.map(legacy)));
        return {
          ...old,
          saved: ids(old.saved),
          recent: ids(old.recent),
          compare: ids(old.compare),
          votes: ids(old.votes),
          cart: [],
        };
      },
      partialize: (s) => ({ ...s, panel: "", notice: "" }),
    },
  ),
);
