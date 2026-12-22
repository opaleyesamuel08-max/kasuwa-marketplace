export const formatNaira = (n: number) =>
  "₦" + n.toLocaleString("en-NG", { maximumFractionDigits: 0 });
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export const discount = (p: { price: number; oldPrice?: number }) =>
  p.oldPrice ? Math.round(100 * (1 - p.price / p.oldPrice)) : 0;
export const image = (i: number) => "/images/item-" + i + ".webp";
