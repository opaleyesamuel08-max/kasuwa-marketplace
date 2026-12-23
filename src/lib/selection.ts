import type { Product, Variant } from "@/types/catalogue";
export function galleryFor(variant: Variant) {
  return [
    variant.image,
    ...["detail", "close", "side", "finish"].map((view) =>
      variant.image.replace(/item-(\d+)\.webp$/, "$1-" + view + ".webp"),
    ),
  ];
}
export function matchOptions(p: Product, get: (key: string) => string) {
  const keys = [
    "RAM",
    "Storage",
    "Screen",
    "Colour",
    "Size",
    "Capacity",
    "Weight",
    "Volume",
    "Pack",
    "Fragrance",
    "Shade",
    "Finish",
  ].filter((key) => get(key === "Size" ? "size" : key));
  return (
    !keys.length ||
    p.variants.some(
      (v) =>
        v.stock > 0 &&
        keys.every(
          (key) =>
            (v.options[key] ?? p.specs[key]) ===
            get(key === "Size" ? "size" : key),
        ),
    )
  );
}
// Reserve a family and its lead photograph once across all promotional rails.
export function homeRails(products: Product[], viewed: Product[]) {
  const seen = new Set(viewed.map((p) => p.family));
  const photos = new Set(viewed.map((p) => p.images[0]));
  function pick(pool: Product[], flashOnly = false) {
    const items: Product[] = [];
    for (const p of pool) {
      if (
        p.flash !== flashOnly ||
        !p.stock ||
        seen.has(p.family) ||
        photos.has(p.images[0])
      )
        continue;
      seen.add(p.family);
      photos.add(p.images[0]);
      items.push(p);
      if (items.length === 14) break;
    }
    return items;
  }
  const category = (key: string) => products.filter((p) => p.category === key);
  const flash = pick(products, true);
  const phones = pick(category("phones-tablets").slice(2));
  const appliances = pick(category("appliances").slice(2));
  const fashion = pick(
    category("fashion")
      .filter((p) => p.oldPrice)
      .slice(8),
  );

  const cheap = pick(products.filter((p) => p.oldPrice && p.price < 10000));
  const top = pick([...products].sort((a, b) => b.sales - a.sales));
  const interests = new Set(viewed.map((p) => p.category));
  const recommended = pick(
    [...products].sort(
      (a, b) =>
        Number(interests.has(b.category)) - Number(interests.has(a.category)) ||
        b.rating - a.rating,
    ),
  );
  return { phones, appliances, fashion, flash, cheap, top, recommended };
}

export function searchMatch(p: Product, query: string) {
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .toLowerCase()
      .replace(/[\u0300-\u036f’']/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const text = normalize(
    [
      p.name,
      p.sub,
      p.category,
      p.specs.Feature,
      ...p.variants.map((v) => Object.values(v.options).join(" ")),
    ].join(" "),
  );
  const words = normalize(query);
  return !!words && words.split(" ").every((word) => text.includes(word));
}
