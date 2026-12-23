import { specifications } from "./specifications";
import { simpleFaker as faker } from "@faker-js/faker";
import type { Product, Catalogue, Review } from "@/types/catalogue";
import { slug } from "@/lib/format";

import { templates } from "./templates";
import { design } from "./models";
import { galleryFor } from "@/lib/selection";
import { variantsFor } from "./variants";

const departments = [
  "Phones & Tablets",
  "Electronics",
  "Computing",
  "Appliances",
  "Fashion",
  "Health & Beauty",
  "Home & Office",
  "Supermarket",
  "Baby Products",
  "Sporting Goods",
  "Gaming",
  "Automobile",
];
const targets = [120, 100, 96, 108, 260, 98, 80, 108, 60, 60, 60, 50];
const categories = departments.map((name, i) => ({
  name,
  slug: slug(name),
  image: i === 4 ? 104 : i,
  subs: Array.from(
    new Set(templates.filter((t) => t[0] === i).map((t) => t[1])),
  ),
}));
const roots =
  "Oriki Zuno Kora Vela Adireya Omi Iroko Farmora Tinu Kiki Rayo Faro".split(
    " ",
  );
const labels = [
  "Arovia Nexali Vantio Mobeka Asteriq",
  "Sonetra Echona Tonala Lumera Nuviko",
  "Bytevia Datari KwekuTech Nodea Tekori",
  "Kitchi Simora Hearthly TovaCook Freska",
  "LagosLoom SadeLane Kanva Doyin RueIfe",
  "OyinGlow AmaraLeaf NayaSkin Scentori Bimpe",
  "Woodara IleHome CozyNest CasaEko Palmstead",
  "BenueBasket NriFresh DeltaPantry NaijaHarvest JosOrchard",
  "BambiniKo NunuNest TinyOla LittleTayo Totori",
  "FitEko RunRidge PaceOri Fieldcraft KineticNG",
  "NexPlay PadZone Joystar Arcadea PixelOre",
  "RoadIfe Motora AxleBay DriveKraft TurboEko",
];
// Keep existing store slugs stable. The extra five brands in each department are independent labels.
const brands = Array.from({ length: 120 }, (_, i) => {
  const d = i % 12,
    n = Math.floor(i / 12);
  return n < 5
    ? roots[d] + ["", " One", " Lagos", " Studio", " Plus"][n]
    : labels[d].split(" ")[n - 5];
});
const cities = ["Lagos", "Ibadan", "Abuja", "Kano", "Enugu", "Port Harcourt"];
const sellers = Array.from({ length: 60 }, (_, i) => {
  const storeName = brands[i] + (i < 10 ? " Official Store" : " Market");
  return {
    slug: slug(storeName),
    storeName,
    isOfficial: i < 10,
    followers: 280 + i * 313,
    score: 99 - (i % 10),
    city: cities[i % 6],
    joinedAt: String(2018 + (i % 7)),
  };
});
// Allocate the category budget evenly across its families before starting another model round.
export function seed(): Catalogue {
  faker.seed(2026);
  const products: Product[] = [];
  const remaining = [...targets];
  const groups = categories.map((_, d) => templates.filter((t) => t[0] === d));
  for (
    let round = 0;
    round <
    Math.max(...targets.map((count, d) => Math.ceil(count / groups[d].length)));
    round++
  ) {
    for (const row of templates) {
      const [dept, sub, title, base, photo, , axis, , feature] = row;
      const position = groups[dept].indexOf(row);
      // List the original fashion photos once, including the orange shirt and bags.
      if (
        !remaining[dept] ||
        (round > 0 && dept === 4 && (photo < 32 || sub === "Handbags"))
      )
        continue;
      remaining[dept]--;
      const i = products.length;
      const id = "K" + (10001 + i);
      const category = categories[dept].slug;
      const label = (round + (photo < 32 ? 0 : position)) % 10;
      const brand = brands[dept + 12 * label];
      const seller = sellers[dept + 12 * (label % 5)];
      const [property, model] = design(row, round);
      const name = brand + " " + title + " · " + model;
      const initial = Math.round((base * (1 + round * 0.065)) / 50) * 50;
      const variants = variantsFor(
        row,
        id,
        round,
        initial,
        i === 39 || (i >= 200 && (i - 200) % 10 === 0 && i < 1150),
      );
      const first = variants[0];
      const specs: Record<string, string> = {
        Category: sub,
        Brand: brand,
        [property]: model,
        Feature: feature,
        ...specifications(row, round),
        ...first.options,
      };
      if (sub === "Smartphones" || sub === "Tablets" || sub === "Laptops")
        specs.Screen = feature.split(" ")[0];
      const details = Object.entries(specifications(row, round))
        .map(([k, v]) => k + ": " + v)
        .join(" · ");
      const description = [
        brand + " " + title + " — " + model + ".",
        feature + ".",
        details,
        axis +
          " options: " +
          Array.from(new Set(variants.map((v) => v.size))).join(", ") +
          ".",
      ]
        .filter(Boolean)
        .join(" ");
      const price = first.price;
      products.push({
        id,
        name,
        slug: slug(name + "-" + i),
        family: slug(title),
        brand,
        seller: seller.slug,
        category,
        sub,
        description,
        specs,
        variants,
        images: galleryFor(first),
        price,
        stock: first.stock,
        oldPrice:
          i < 40 || (i >= 40 && (i - 40) % 4 === 0 && i < 1080)
            ? Math.round(price / [0.65, 0.75, 0.5, 0.8, 0.6][i % 5] / 100) * 100
            : undefined,
        rating: faker.number.int({ min: 19, max: 25 }) / 5,
        express: i % 3 !== 2,
        official: seller.isOfficial,
        origin: dept === 7 || round % 4 !== 3 ? "Nigeria" : "Abroad",
        flash: i < 40,
        daysOld: (i * 17) % 95,
        sales:
          i < 32
            ? 2000 - i
            : 1900 - round * 180 - ((position * 67 + dept * 19) % 173),
      });
    }
  }
  if (remaining.some(Boolean)) throw Error("Catalogue allocation incomplete");
  const endsAt = (Math.floor(Date.now() / 86400000) + 1) * 86400000;
  return { products, brands, categories, sellers, endsAt };
}
export function reviews(p: Product): Review[] {
  return [
    "Ada Okafor",
    "Tunde Bello",
    "Amina Yusuf",
    "Efe James",
    "Bisi Lawal",
  ].map((name, i) => ({
    name,
    verified: i !== 3,
    photo: i === 0 && p.sales % 4 !== 0,
    score: Math.floor(p.rating) + Number(i < Math.round((p.rating % 1) * 5)),
    text: [
      "Looks just like the photos. Arrived safely in Ibadan.",
      "Good value for the price.",
      "The seller answered my questions quickly.",
      "Packaging could be better.",
      "Happy with my purchase.",
    ][i],
  }));
}
