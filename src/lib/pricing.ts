import type { Delivery, Profile } from "@/types/market";
import type { CartLine } from "@/stores/shop";
import type { Product } from "@/types/catalogue";
export const vouchers: Record<
  string,
  { min: number; label: string; discount: (n: number) => number }
> = {
  KASUWA10: {
    min: 5000,
    label: "10% off up to ₦10,000",
    discount: (n) => Math.min(10000, Math.round(n * 0.1)),
  },
  WELCOME: { min: 10000, label: "₦2,000 off", discount: () => 2000 },
  LOYAL500: { min: 2500, label: "₦500 loyalty reward", discount: () => 500 },
};
export function voucherError(
  code: string,
  subtotal: number,
  profile?: Profile,
) {
  if (!code) return "";
  if (!Object.hasOwn(vouchers, code)) return "Unknown voucher";
  if (profile?.used.includes(code)) return "Voucher already used";
  if (code === "LOYAL500" && !profile?.rewards.includes(code))
    return "Redeem points before using this voucher";
  if (subtotal < vouchers[code].min)
    return "Minimum spend ₦" + vouchers[code].min.toLocaleString("en-NG");
  return "";
}
export function quote(
  lines: CartLine[],
  products: Product[],
  state: string,
  method: Delivery,
  code: string,
  profile?: Profile,
) {
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0);
  const shipments = new Set(
    lines.map((l) => products.find((p) => p.id === l.productId)?.seller),
  ).size;
  const discount =
    code && !voucherError(code, subtotal, profile)
      ? vouchers[code].discount(subtotal)
      : 0;
  const base = method === "Pickup" ? 650 : method === "Express" ? 3200 : 1500;
  const deliveryFee =
    state === "Lagos" && subtotal >= 25000 && method !== "Express"
      ? 0
      : shipments * (base + (state === "Lagos" ? 0 : 1200));
  return {
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
  };
}
export function estimate(method: Delivery, state: string, at = Date.now()) {
  const offset =
    (state === "Lagos" ? 1 : 3) +
    (method === "Standard" ? 2 : method === "Pickup" ? 1 : 0);
  return [offset, offset + 1]
    .map((n) =>
      new Date(at + n * 86400000).toLocaleDateString("en-NG", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    )
    .join(" – ");
}
export function available(lines: CartLine[], products: Product[]) {
  return (
    lines.length > 0 &&
    new Set(lines.map((l) => l.sku)).size === lines.length &&
    lines.every((line) => {
      const v = products
        .find((p) => p.id === line.productId)
        ?.variants.find((v) => v.sku === line.sku);
      return (
        v &&
        v.price === line.unitPrice &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0 &&
        line.quantity <= v.stock
      );
    })
  );
}
export const phoneNumber = (phone: string) =>
  phone.replace(/\D/g, "").replace(/^234/, "0");
export const validPhone = (phone: string) =>
  /^0[789]\d{9}$/.test(phoneNumber(phone));
