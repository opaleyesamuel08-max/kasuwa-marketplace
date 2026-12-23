import type { Template } from "./templates";

// These measurements describe a model. Customer choices such as storage or
// capacity are applied separately in variantsFor.
export function specifications(
  row: Template,
  n: number,
): Record<string, string> {
  const [dept, sub, , , photo, , , range] = row;
  const pair = (key: string, value: string) => ({ [key]: value });
  if (sub === "Smartphones" || sub === "Tablets")
    return {
      Battery: (sub === "Tablets" ? 6000 : 4000) + 200 * n + " mAh",
      "Refresh rate": [60, 90, 120][n % 3] + " Hz",
    };
  if (sub === "Laptops" || sub === "Desktops")
    return {
      Graphics: ["Integrated", "4GB dedicated", "6GB dedicated"][n % 3],
      "Memory type": n < 4 ? "DDR4" : "DDR5",
    };
  if (dept === 4) {
    if (range === "adult" || range === "kids" || range === "waist")
      return {
        Fit: ["Regular", "Relaxed", "Fitted", "Easy", "Classic"][n],
        "Fabric weight": [180, 205, 195, 210, 225][n] + " g/m²",
      };
    if (range === "shoes")
      return pair("Sole thickness", [18, 22, 26, 20, 24][n] + " mm");
    if (
      sub === "Handbags" ||
      sub === "Crossbody bags" ||
      sub === "Backpacks" ||
      sub === "Wallets"
    )
      return pair("Compartments", String(n + 2));
  }
  if (dept === 3) {
    const power: Record<string, [number, number]> = {
      "Air fryers": [1200, 100],
      Kettles: [1400, 100],
      Blenders: [400, 100],
      Mixers: [500, 80],
      Microwaves: [700, 50],
      "Rice cookers": [400, 75],
      Fans: [45, 5],
      "Coffee machines": [850, 100],
    };
    if (power[sub])
      return pair("Rated power", power[sub][0] + n * power[sub][1] + " W");
    if (sub === "Laundry") return pair("Spin speed", 800 + n * 100 + " rpm");
    if (sub === "Refrigerators") return pair("Freezer share", 20 + 2 * n + "%");
    return pair("Cord length", (1.1 + 0.1 * n).toFixed(1) + " m");
  }
  if (dept === 7)
    return pair(
      "Packaging",
      [
        "Market wrap",
        "Family pack",
        "Reusable container",
        "Sealed pack",
        "Paper wrap",
        "Bulk pack",
      ][n],
    );
  if (dept === 5)
    return pair(
      "Presentation",
      ["Travel", "Everyday", "Gift box", "Refill", "Duo", "Classic", "Salon"][
        n
      ],
    );
  if (dept === 6) {
    if (photo === 22)
      return pair("Cable length", (1 + n * 0.2).toFixed(1) + " m");
    if (photo === 212) return pair("Thread count", String(180 + n * 40));
    if (photo === 213) return pair("Pile height", 4 + n + " mm");
    if (photo === 214) return pair("Base thickness", 3 + n + " mm");
    if (photo === 215) return pair("Diameter", 18 + n + " cm");
    return pair("Depth", 45 + n * 4 + " cm");
  }
  if (dept === 8)
    return pair(
      "Collection",
      [
        "Little Steps",
        "First Days",
        "Little Explorers",
        "Nest",
        "Mini",
        "Growing Up",
      ][n],
    );
  if (dept === 9)
    return pair(
      "Finish",
      ["Matte", "Textured", "Satin", "Soft touch", "Two tone", "Smooth"][n],
    );
  if (dept === 10) {
    if (sub === "Gaming chairs") return pair("Recline", 110 + n * 5 + "°");
    return pair("Warranty period", 6 + n * 3 + " months");
  }
  if ([1, 12, 30, 150, 146].includes(photo))
    return pair(
      "Frequency response",
      [
        "20 Hz – 16 kHz",
        "20 Hz – 18 kHz",
        "20 Hz – 20 kHz",
        "16 Hz – 20 kHz",
        "15 Hz – 20 kHz",
        "18 Hz – 22 kHz",
        "20 Hz – 22 kHz",
        "20 Hz – 24 kHz",
        "18 Hz – 24 kHz",
        "16 Hz – 24 kHz",
      ][n],
    );
  if (photo === 17) return pair("HDMI inputs", String(2 + (n % 3)));
  if (photo === 154)
    return pair(
      "Refresh rate",
      [60, 75, 90, 100, 120, 144, 165, 180, 240][n] + " Hz",
    );
  if (photo === 152)
    return pair(
      "Rated speed",
      [300, 450, 600, 750, 900, 1200, 1500, 1800, 2400][n] + " Mbps",
    );
  if (photo === 159) return pair("Print speed", 18 + n * 2 + " ppm");
  if (photo === 11) return pair("Load index", String(88 + n));
  return {};
}
