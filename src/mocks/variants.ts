import { image } from "@/lib/format";
import type { Variant } from "@/types/catalogue";
import type { Template } from "./templates";

const ranges: Record<string, string[]> = {
  adult: ["XS", "S", "M", "L", "XL", "XXL"],
  shoes: Array.from({ length: 11 }, (_, i) => "EU " + (36 + i)),
  kids: ["3–4Y", "5–6Y", "7–8Y", "9–10Y"],
  waist: ["28″", "30″", "32″", "34″", "36″", "38″"],
};
// Legacy photos are separate from the new paired colour photos.
const secondPhoto: Record<number, number> = {
  0: 28,
  28: 0,
  1: 144,
  4: 240,
  13: 241,
  16: 133,
  20: 243,
  29: 242,
};

export function variantsFor(
  row: Template,
  id: string,
  round: number,
  initial: number,
  soldOut: boolean,
) {
  const [dept, sub, , , photo, palette, axis, values] = row;
  const colours = palette.split(" ");
  const choices = ranges[values] || values.split(",");
  const memory =
    axis === "Storage" &&
    ["Smartphones", "Tablets", "Laptops", "Desktops"].includes(sub);
  const group =
    photo === 176 || photo === 178
      ? "Fragrance"
      : photo === 180 || photo === 182
        ? "Shade"
        : dept === 3
          ? "Finish"
          : "Colour";
  const result: Variant[] = [];
  for (let j = 0; j < colours.length; j++) {
    const c = (round + j) % colours.length;
    const colour = colours[c];
    const src = image(c ? (secondPhoto[photo] ?? photo + 1) : photo);
    choices.forEach((size, k) => {
      const sku = id + "-" + result.length;
      const options: Record<string, string> = { [axis]: size };
      if (colour) options[group] = colour;
      if (memory)
        options.RAM = (
          dept === 2 ? ["8GB", "16GB", "32GB"] : ["6GB", "8GB", "12GB"]
        )[k];
      const unavailable =
        soldOut || (k > 0 && (photo + round + k + 2 * j) % 9 === 2);
      const stock = unavailable
        ? 0
        : 3 + ((photo + round * 13 + k * 7 + j * 17) % 46);
      const multiplier =
        dept === 7
          ? packRatio(size, choices[0])
          : 1 + k * (dept === 4 ? 0.025 : axis === "Storage" ? 0.17 : 0.24);
      const price = Math.round((initial * (multiplier + j * 0.04)) / 50) * 50;
      result.push({ sku, options, price, stock, size, colour, image: src });
    });
  }
  return result;
}
function packRatio(value: string, base: string) {
  const amount = (s: string) => {
    const n = parseFloat(s);
    if (Number.isNaN(n)) return s.startsWith("Two") ? 2 : 1;
    return /kg$|\dL$/.test(s) ? n * 1000 : n;
  };
  const ratio = amount(value) / amount(base);
  return ratio === 1 ? 1 : ratio * 0.94;
}
